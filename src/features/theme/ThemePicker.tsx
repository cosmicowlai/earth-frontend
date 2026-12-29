import { Select } from '../../components/Select';
import { useEffect, useState } from 'react';
import {
  applyTheme,
  readThemePreference,
  themeStorageKey,
  type ThemePreference,
} from './theme';

export function ThemePicker() {
  const [preference, setPreference] = useState(readThemePreference);

  useEffect(() => {
    applyTheme(preference);
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const systemChanged = () => applyTheme(preference);
    const storageChanged = (event: StorageEvent) => {
      if (event.key === themeStorageKey || event.key === null) {
        const next = readThemePreference();
        applyTheme(next);
        setPreference(next);
      }
    };
    media.addEventListener('change', systemChanged);
    window.addEventListener('storage', storageChanged);
    return () => {
      media.removeEventListener('change', systemChanged);
      window.removeEventListener('storage', storageChanged);
    };
  }, [preference]);

  function change(next: ThemePreference) {
    applyTheme(next);
    setPreference(next);
    try {
      localStorage.setItem(themeStorageKey, next);
    } catch {
      // Theme changes still work when browser storage is unavailable.
    }
  }

  return (
    <label className="theme-picker">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="8" />
        <path d="M12 4a8 8 0 0 1 0 16Z" />
      </svg>
      <span className="sr-only">Color theme</span>
      <Select
        value={preference}
        onChange={(event) => change(event.target.value as ThemePreference)}
      >
        <option value="light">Light</option>
        <option value="dark">Dark</option>
        <option value="system">System</option>
      </Select>
    </label>
  );
}
