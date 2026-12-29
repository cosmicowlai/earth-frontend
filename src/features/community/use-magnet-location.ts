import { useEffect, useState } from 'react';
import { api } from './http';

export function useMagnetLocation(
  userId: string | undefined,
  enabled: boolean,
) {
  const [issue, setIssue] = useState<{ id: string; message: string }>();
  useEffect(() => {
    if (!userId || !enabled || !navigator.geolocation) return;
    const controller = new AbortController();
    const fail = (error?: GeolocationPositionError) => {
      if (!controller.signal.aborted)
        setIssue({
          id: userId,
          message:
            error?.code === 1
              ? 'Location permission denied. Enable it to resume Magnet.'
              : 'Magnet couldn’t update your location. Retrying automatically.',
        });
    };
    let lastSent = 0;
    let sending = false;
    const publish: PositionCallback = async ({ coords }) => {
      if (
        document.hidden ||
        controller.signal.aborted ||
        sending ||
        Date.now() - lastSent < 10_000
      )
        return;
      sending = true;
      try {
        await api('/magnet/location', {
          body: {
            latitude: Math.round(coords.latitude * 1000) / 1000,
            longitude: Math.round(coords.longitude * 1000) / 1000,
          },
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        setIssue(undefined);
        lastSent = Date.now();
        window.dispatchEvent(new Event('earth-magnet-location'));
      } catch {
        fail();
      } finally {
        sending = false;
      }
    };
    const options = {
      enableHighAccuracy: false,
      maximumAge: 0,
      timeout: 15_000,
    };
    let watch: number | undefined;
    function updateWatch() {
      if (document.hidden) {
        if (watch !== undefined) navigator.geolocation.clearWatch(watch);
        watch = undefined;
      } else if (watch === undefined) {
        watch = navigator.geolocation.watchPosition(publish, fail, options);
      }
    }
    function refresh() {
      if (!document.hidden && Date.now() - lastSent >= 60_000)
        navigator.geolocation.getCurrentPosition(publish, fail, options);
    }
    updateWatch();
    document.addEventListener('visibilitychange', updateWatch);
    const timer = window.setInterval(refresh, 60_000);
    window.addEventListener('focus', refresh);
    return () => {
      controller.abort();
      if (watch !== undefined) navigator.geolocation.clearWatch(watch);
      document.removeEventListener('visibilitychange', updateWatch);
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
    };
  }, [userId, enabled]);
  return enabled && issue && issue.id === userId ? issue.message : null;
}
