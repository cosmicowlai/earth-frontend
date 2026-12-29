import { useEffect, useState } from 'react';
import { api } from './http';
import { useAuth } from './auth-context';
export type MagnetRelease = 'out-of-range' | 'day' | 'week' | 'never';
export type Settings = {
  gender: string;
  vixenMode: boolean;
  canUseVixen: boolean;
  peersMode: boolean;
  magnetAvailable?: boolean;
  magnetMode: boolean;
  magnetRadiusKm: number;
  magnetRelease: MagnetRelease;
  location: boolean;
  profilePicture: boolean;
  lastSeen: boolean;
  active: boolean;
  readReceipts: boolean;
  notifications: boolean;
  language: string;
  country: string;
};
export function useAccountSettings() {
  const { user } = useAuth();
  const [settings, setSettings] = useState<{
    userId: string;
    value: Settings;
  } | null>(null);
  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    const load = () => {
      void api<Settings>('/settings', { signal: controller.signal })
        .then((value) => setSettings({ userId: user.id, value }))
        .catch(() => {});
    };
    load();
    window.addEventListener('earth-settings-changed', load);
    return () => {
      controller.abort();
      window.removeEventListener('earth-settings-changed', load);
    };
  }, [user]);
  return user && settings?.userId === user.id ? settings.value : null;
}
