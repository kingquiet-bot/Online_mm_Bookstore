export function coverUrl(key: string | null): string | null {
  if (!key) return null;
  const file = key.split('/').pop();
  if (!file) return null;
  return `/api/covers/${encodeURIComponent(file)}`;
}
