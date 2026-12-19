const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isOwnedStoragePath(storagePath: string, userId: string): boolean {
  if (!storagePath || !userId) return false;
  if (storagePath.includes('\\') || storagePath.includes('\0') || storagePath.startsWith('/')) {
    return false;
  }

  const segments = storagePath.split('/');
  if (segments.length !== 3) return false;
  if (segments.some((segment) => !segment || segment === '.' || segment === '..')) {
    return false;
  }

  return segments[0] === userId && UUID_PATTERN.test(segments[1]);
}
