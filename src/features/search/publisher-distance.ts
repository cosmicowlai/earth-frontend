import type { DeviceLocation } from '../community/use-device-location';

export const defaultAroundYouRadiusKm = 50;
export const maxRadiusKm = 500;

export function publisherDistanceParams(
  device: Pick<DeviceLocation, 'city' | 'coordinates' | 'selectedCountryCode'>,
  radius: number,
) {
  const params = new URLSearchParams({ originCity: device.city || 'All' });
  if (device.selectedCountryCode)
    params.set('originCountry', device.selectedCountryCode);
  if (device.coordinates) {
    params.set('latitude', String(device.coordinates.latitude));
    params.set('longitude', String(device.coordinates.longitude));
  }
  if (radius) params.set('radiusKm', String(radius));
  return params;
}

export function aroundYouParams(
  device: Parameters<typeof publisherDistanceParams>[0],
) {
  const params = publisherDistanceParams(device, defaultAroundYouRadiusKm);
  params.set('aroundYou', 'true');
  return params;
}

export function hasSearchCenter(
  device: Pick<DeviceLocation, 'city' | 'coordinates'>,
) {
  return Boolean(
    device.coordinates ||
    (device.city && device.city !== 'All' && device.city !== 'Other'),
  );
}
