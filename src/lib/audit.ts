import { getDb, newId, nowIso } from './db';

/**
 * Audit summary strings must never contain secrets, tokens or receipt contents.
 * Callers pass short, human-readable descriptions only.
 */
export function recordAudit(input: {
  actor: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  summary: string;
}): void {
  getDb()
    .prepare(
      'INSERT INTO audit_events (id, actor, action, entity_type, entity_id, summary, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    )
    .run(
      newId('evt'),
      input.actor,
      input.action,
      input.entityType,
      input.entityId ?? null,
      input.summary.slice(0, 500),
      nowIso(),
    );
}

export type AuditEvent = {
  id: string;
  actor: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  summary: string;
  created_at: string;
};

export function listAuditEvents(limit = 100): AuditEvent[] {
  return getDb()
    .prepare('SELECT * FROM audit_events ORDER BY created_at DESC LIMIT ?')
    .all(limit) as AuditEvent[];
}

export function listAuditForEntity(
  entityType: string,
  entityId: string,
  limit = 20,
): AuditEvent[] {
  return getDb()
    .prepare(
      'SELECT * FROM audit_events WHERE entity_type = ? AND entity_id = ? ORDER BY created_at DESC LIMIT ?',
    )
    .all(entityType, entityId, limit) as AuditEvent[];
}
