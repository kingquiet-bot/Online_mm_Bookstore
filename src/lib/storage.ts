import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { dataPath } from './db';

/**
 * Storage adapter boundary.
 *
 * The demo implementation keeps bytes on the local filesystem under DATA_DIR.
 * A Supabase adapter (private `books` + `receipts` buckets, public `covers`
 * bucket) implements this same interface — see docs/PRODUCTION_MIGRATION.md.
 */
export interface StorageAdapter {
  put(key: string, bytes: Uint8Array, contentType: string): Promise<void>;
  get(key: string): Promise<Buffer>;
  delete(key: string): Promise<void>;
  exists(key: string): Promise<boolean>;
  /** Short-lived URL, only meaningful for remote adapters. */
  getSignedUrl?(key: string, expiresInSeconds: number): Promise<string>;
}

function assertSafeKey(key: string): void {
  if (!/^[a-z0-9][a-z0-9/_.-]*$/i.test(key) || key.includes('..') || path.isAbsolute(key)) {
    throw new Error('Invalid storage key');
  }
}

class LocalStorageAdapter implements StorageAdapter {
  private root = dataPath('uploads');

  private resolve(key: string): string {
    assertSafeKey(key);
    const full = path.resolve(this.root, key);
    if (!full.startsWith(path.resolve(this.root) + path.sep)) {
      throw new Error('Path traversal blocked');
    }
    return full;
  }

  async put(key: string, bytes: Uint8Array): Promise<void> {
    const full = this.resolve(key);
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, bytes);
  }

  async get(key: string): Promise<Buffer> {
    return fs.readFile(this.resolve(key));
  }

  async delete(key: string): Promise<void> {
    try {
      await fs.unlink(this.resolve(key));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
  }

  async exists(key: string): Promise<boolean> {
    try {
      await fs.access(this.resolve(key));
      return true;
    } catch {
      return false;
    }
  }
}

export const storage: StorageAdapter = new LocalStorageAdapter();

/** Random, non-guessable storage key. Never derived from user input. */
export function randomStorageKey(folder: string, extension: string): string {
  return `${folder}/${crypto.randomBytes(24).toString('hex')}.${extension}`;
}

const MAGIC: Array<{ mime: string; ext: string; test: (b: Buffer) => boolean }> = [
  {
    mime: 'image/jpeg',
    ext: 'jpg',
    test: (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  {
    mime: 'image/png',
    ext: 'png',
    test: (b) =>
      b.length > 8 &&
      b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  },
  {
    mime: 'image/webp',
    ext: 'webp',
    test: (b) =>
      b.length > 12 && b.subarray(0, 4).toString('ascii') === 'RIFF' && b.subarray(8, 12).toString('ascii') === 'WEBP',
  },
];

/**
 * Validates an uploaded image by magic bytes, ignoring the browser-supplied
 * MIME type and filename extension. Returns null when unsupported.
 */
export function sniffImage(bytes: Buffer): { mime: string; ext: string } | null {
  for (const candidate of MAGIC) {
    if (candidate.test(bytes)) return { mime: candidate.mime, ext: candidate.ext };
  }
  return null;
}

export const MAX_RECEIPT_BYTES = 5 * 1024 * 1024;
export const MAX_COVER_BYTES = 4 * 1024 * 1024;
export const MAX_PDF_BYTES = 25 * 1024 * 1024;
