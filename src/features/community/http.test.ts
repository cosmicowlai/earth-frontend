import { afterEach, expect, it, vi } from 'vitest';
import { api } from './http';
afterEach(() => vi.unstubAllGlobals());
it('rejects malformed session, list and checkout responses', async () => {
  vi.stubGlobal('fetch', async () => Response.json({}));
  for (const path of [
    '/auth/me',
    '/quickies?featured=true',
    '/messages/abc',
    '/billing/offers/boost',
    '/billing/checkout/boost/USD',
  ]) {
    await expect(api(path)).rejects.toMatchObject({ status: 502 });
  }
});
it('keeps an uncertain write distinct from a rejected change', async () => {
  const request = vi.fn().mockRejectedValue(new TypeError('network failure'));
  vi.stubGlobal('fetch', request);
  await expect(
    api('/quickies', { body: {}, idempotencyKey: 'stable-key' }),
  ).rejects.toMatchObject({ status: 0 });
  expect(request.mock.calls[0]?.[1].headers['Idempotency-Key']).toBe(
    'stable-key',
  );
});
