import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from '../community/http';
import { listTrips } from './api';
afterEach(() => vi.unstubAllGlobals());
describe('authenticated community API', () => {
  it('sends cookies and CSRF request metadata without browser identity tokens', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ threadId: 'conversation' })),
      );
    vi.stubGlobal('fetch', fetchMock);
    await api('/trips/trip-id/request', { body: { seats: 2, text: 'Hello!' } });
    const [url, request] = fetchMock.mock.calls[0]!;
    expect(url).toBe('/api/trips/trip-id/request');
    expect(request.credentials).toBe('same-origin');
    expect(request.headers['X-Earth-Client']).toBe('web');
    expect(JSON.parse(request.body)).toEqual({ seats: 2, text: 'Hello!' });
    expect(request.headers['X-Traveler-Key']).toBeUndefined();
  });
  it('surfaces authentication and validation errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ message: 'Log in to connect.' }), {
          status: 401,
        }),
      ),
    );
    await expect(api('/messages')).rejects.toMatchObject({
      status: 401,
      message: 'Log in to connect.',
    });
  });
  it('preserves the status of an HTML gateway error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response('<h1>Bad Gateway</h1>', {
          status: 502,
          headers: { 'Content-Type': 'text/html' },
        }),
      ),
    );
    await expect(api('/messages')).rejects.toMatchObject({
      status: 502,
      message: 'Unable to complete this request.',
    });
  });
  it('does not prompt for login after a background key registration fails', async () => {
    const window = new EventTarget();
    const prompt = vi.fn();
    window.addEventListener('earth-auth-required', prompt);
    vi.stubGlobal('window', window);
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockImplementation(async () => new Response('{}', { status: 401 })),
    );
    await expect(
      api('/messaging-keys/traveler', { notifyAuthRequired: false }),
    ).rejects.toMatchObject({ status: 401 });
    expect(prompt).not.toHaveBeenCalled();
    await expect(api('/messages')).rejects.toMatchObject({ status: 401 });
    expect(prompt).toHaveBeenCalledOnce();
  });
  it('rejects malformed trip results', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify([{ id: 'broken', budget: '100' }])),
        ),
    );
    await expect(listTrips()).rejects.toThrow('Unexpected trip response');
  });
  it.each([null, 0])(
    'accepts a flexible or explicit zero budget (%s)',
    async (budget) => {
      vi.stubGlobal(
        'fetch',
        vi
          .fn()
          .mockResolvedValue(
            new Response(JSON.stringify([{ id: 'plan', budget, photos: [] }])),
          ),
      );
      expect((await listTrips())[0]?.budget).toBe(budget);
    },
  );
  it('preserves optional filters on public trip search', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('[]'));
    vi.stubGlobal('fetch', fetchMock);
    await expect(listTrips('location=Bali&members=2')).resolves.toEqual([]);
    expect(fetchMock.mock.calls[0]![0]).toBe(
      '/api/trips?location=Bali&members=2',
    );
  });
});
