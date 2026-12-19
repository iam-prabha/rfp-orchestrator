import { isOwnedStoragePath } from '@/lib/storage-path';
import { checkRateLimit } from '@/lib/rate-limit';

describe('isOwnedStoragePath', () => {
  const userId = '11111111-1111-1111-1111-111111111111';

  it('accepts the upload path format for the owning user', () => {
    expect(isOwnedStoragePath(`${userId}/22222222-2222-2222-2222-222222222222/rfp.pdf`, userId)).toBe(true);
  });

  it('rejects paths owned by another user or containing traversal', () => {
    expect(isOwnedStoragePath('other-user/22222222-2222-2222-2222-222222222222/rfp.pdf', userId)).toBe(false);
    expect(isOwnedStoragePath(`${userId}/../other-user/rfp.pdf`, userId)).toBe(false);
    expect(isOwnedStoragePath(`${userId}/folder/rfp.pdf`, userId)).toBe(false);
    expect(isOwnedStoragePath(`${userId}/22222222-2222-2222-2222-222222222222/..`, userId)).toBe(false);
    expect(isOwnedStoragePath(`/${userId}/22222222-2222-2222-2222-222222222222/rfp.pdf`, userId)).toBe(false);
    expect(isOwnedStoragePath(`${userId}\\22222222-2222-2222-2222-222222222222\\rfp.pdf`, userId)).toBe(false);
  });
});

describe('checkRateLimit', () => {
  it('allows requests up to the limit and blocks the next one', () => {
    const key = `test:${Date.now()}:${Math.random()}`;
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    const blocked = checkRateLimit(key, 2, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterMs).toBeGreaterThan(0);
  });
});
