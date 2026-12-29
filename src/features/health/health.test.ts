import { afterEach, describe, expect, it, vi } from 'vitest';
import { getHealth } from './health';

afterEach(() => vi.unstubAllGlobals());

describe('health API boundary', () => {
  it('accepts a healthy response and forwards cancellation', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ status: 'ok' })));
    vi.stubGlobal('fetch', fetchMock);
    const signal = new AbortController().signal;
    await expect(getHealth(signal)).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenCalledWith('/api/health', {
      signal,
      headers: { Accept: 'application/json' },
    });
  });
  it('rejects failed HTTP responses', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(null, { status: 503 })),
    );
    await expect(getHealth()).rejects.toThrow('503');
  });
  it.each([null, {}, { status: 'down' }])(
    'rejects malformed payload %j',
    async (payload) => {
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue(new Response(JSON.stringify(payload))),
      );
      await expect(getHealth()).rejects.toThrow('Unexpected health response');
    },
  );
});
