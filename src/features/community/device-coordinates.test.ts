import { afterEach, expect, it, vi } from 'vitest';
import { deviceCoordinates } from './device-coordinates';

afterEach(() => vi.unstubAllGlobals());

it.each([
  [1, 'Location access was denied.'],
  [2, 'Your browser couldn’t determine your location.'],
  [3, 'Finding your location took too long.'],
])('explains browser geolocation error %i', async (code, message) => {
  vi.stubGlobal('isSecureContext', true);
  vi.stubGlobal('navigator', {
    geolocation: {
      getCurrentPosition: (
        _success: PositionCallback,
        fail: PositionErrorCallback,
      ) =>
        fail({
          code,
          message: '',
          PERMISSION_DENIED: 1,
          POSITION_UNAVAILABLE: 2,
          TIMEOUT: 3,
        }),
    },
  });
  await expect(deviceCoordinates()).resolves.toEqual({
    error: expect.stringContaining(message),
  });
});

it('accepts a recent browser position and rounds coordinates before use', async () => {
  vi.stubGlobal('isSecureContext', true);
  const getCurrentPosition = vi.fn((success: PositionCallback) =>
    success({
      timestamp: Date.now(),
      coords: { latitude: 51.534, longitude: -0.153 } as GeolocationCoordinates,
      toJSON: () => ({}),
    }),
  );
  vi.stubGlobal('navigator', { geolocation: { getCurrentPosition } });
  await expect(deviceCoordinates()).resolves.toEqual({
    point: { latitude: 51.5, longitude: -0.2 },
  });
  expect(getCurrentPosition).toHaveBeenCalledWith(
    expect.any(Function),
    expect.any(Function),
    { maximumAge: 300_000, timeout: 15_000 },
  );
});
