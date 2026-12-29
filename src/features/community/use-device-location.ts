import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { displayCityName } from './display-city';
import {
  deviceCoordinates,
  type DeviceCoordinates,
} from './device-coordinates';
import { api, type ResolvedLocation, type User } from './http';
import { readSelectedCity } from './selected-city';

const locationKey = 'earth.deviceLocation';
const cityKey = 'earth.nearbyCity';
const countryKey = 'earth.nearbyCityCountry';

function storedLocation(): ResolvedLocation | null {
  try {
    return JSON.parse(localStorage.getItem(locationKey) ?? 'null');
  } catch {
    return null;
  }
}

function storedCountry(): string | null {
  try {
    return localStorage.getItem(countryKey);
  } catch {
    return null;
  }
}

function knownCity(city?: string | null) {
  return city && city !== 'All' && city !== 'Other' ? city : null;
}

export function useDeviceLocation(user: User | null, sharingEnabled: boolean) {
  const [deviceLocation, setDeviceLocation] = useState(storedLocation);
  const [selection, setSelection] = useState(
    () => knownCity(readSelectedCity('')) ?? '',
  );
  const [selectedCountry, setSelectedCountry] = useState(storedCountry);
  const location = deviceLocation ?? user?.location;
  const lastCity = knownCity(location?.city) ?? knownCity(user?.city);
  const city = displayCityName(
    selection || lastCity || 'All',
    selection && selection !== lastCity
      ? selectedCountry
      : (location?.countryCode ?? null),
  );
  const [coordinates, setCoordinates] = useState<DeviceCoordinates>();
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState('');
  const request = useRef(0);
  const [permission, setPermission] = useState<PermissionState>();
  const [sharingPaused, setSharingPaused] = useState(false);

  function stopLocation() {
    request.current++;
    setCoordinates(undefined);
    setLocating(false);
    setError('');
  }

  async function locate() {
    const id = ++request.current;
    setLocating(true);
    setError('');
    try {
      const result = await deviceCoordinates();
      if (id !== request.current) return false;
      if ('error' in result) {
        setError(result.error);
        return false;
      }
      setPermission('granted');
      const { point } = result;
      const resolved = user
        ? (
            await api<{ location: ResolvedLocation }>('/auth/location', {
              body: point,
            })
          ).location
        : await api<ResolvedLocation>('/location/resolve', { body: point });
      if (id !== request.current) return false;
      setDeviceLocation(resolved);
      setSelection(resolved.city ?? 'All');
      setSelectedCountry(null);
      setCoordinates(point);
      try {
        localStorage.setItem(locationKey, JSON.stringify(resolved));
        localStorage.removeItem(cityKey);
        localStorage.removeItem(countryKey);
      } catch {
        /* Location still works during this visit. */
      }
      return true;
    } catch {
      if (id === request.current)
        setError(
          'We couldn’t look up your location. Try again or choose a city.',
        );
      return false;
    } finally {
      if (id === request.current) setLocating(false);
    }
  }

  const syncPermission = useEffectEvent(
    (state: PermissionState, previous?: PermissionState) => {
      setPermission(state);
      if (
        state === 'granted' &&
        previous &&
        previous !== 'granted' &&
        !locating &&
        !sharingPaused &&
        (sharingEnabled || !user)
      ) {
        void locate();
      } else if (
        state === 'denied' ||
        (state === 'prompt' && previous === 'granted')
      ) {
        if (locating && state === 'denied') setCoordinates(undefined);
        else stopLocation();
      }
    },
  );
  useEffect(() => {
    let active = true;
    let status: PermissionStatus | undefined;
    let previous: PermissionState | undefined;
    function update() {
      if (!status || status.state === previous) return;
      syncPermission(status.state, previous);
      previous = status.state;
    }
    if (navigator.permissions)
      void navigator.permissions
        .query({ name: 'geolocation' })
        .then((result) => {
          if (!active) return;
          status = result;
          update();
          status.addEventListener('change', update);
        })
        .catch(() => {});
    window.addEventListener('focus', update);
    return () => {
      active = false;
      status?.removeEventListener('change', update);
      window.removeEventListener('focus', update);
    };
  }, []);

  const userId = user?.id;
  useEffect(() => {
    if (!userId || !selection) return;
    const controller = new AbortController();
    void api('/location/selected-city', {
      body: { city: selection, countryCode: selectedCountry ?? undefined },
      signal: controller.signal,
    }).catch(() => {
      /* The city remains selected on this device. */
    });
    return () => controller.abort();
  }, [selectedCountry, selection, userId]);

  function selectCity(value: string, countryCode?: string) {
    request.current++;
    setSelection(value);
    setSelectedCountry(countryCode ?? null);
    setCoordinates(undefined);
    setLocating(false);
    setError('');
    try {
      localStorage.setItem(cityKey, value);
      if (countryCode) localStorage.setItem(countryKey, countryCode);
      else localStorage.removeItem(countryKey);
    } catch {
      /* Selection is still available during this visit. */
    }
  }

  return {
    city,
    coordinates,
    location,
    countryCode: location?.countryCode ?? selectedCountry,
    selectedCountryCode:
      selectedCountry ??
      (location?.city === city ? location?.countryCode : null),
    locating,
    error,
    selectCity,
    locate,
    permission,
    sharingPaused,
    setSharingPaused,
    stopLocation,
  };
}

export type DeviceLocation = ReturnType<typeof useDeviceLocation>;
