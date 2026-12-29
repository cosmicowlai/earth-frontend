export type DeviceCoordinates = { latitude: number; longitude: number };

type LocationResult = { point: DeviceCoordinates } | { error: string };

export function deviceCoordinates(): Promise<LocationResult> {
  if (!globalThis.isSecureContext || !navigator.geolocation)
    return Promise.resolve({
      error:
        'Device location is unavailable on this page. Choose a city instead.',
    });

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        resolve({
          point: {
            latitude: Math.round(coords.latitude * 10) / 10,
            longitude: Math.round(coords.longitude * 10) / 10,
          },
        }),
      (error) => {
        switch (error.code) {
          case error.PERMISSION_DENIED:
            resolve({
              error:
                'Location access was denied. Allow it in your browser or choose a city.',
            });
            break;
          case error.TIMEOUT:
            resolve({
              error:
                'Finding your location took too long. Try again or choose a city.',
            });
            break;
          default:
            resolve({
              error:
                'Your browser couldn’t determine your location. Check that device location services are on, then try again or choose a city.',
            });
        }
      },
      { maximumAge: 300_000, timeout: 15_000 },
    );
  });
}
