import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { applyTheme, readThemePreference, resolveTheme } from './theme';

afterEach(() => vi.unstubAllGlobals());

describe('theme preferences', () => {
  it('resolves explicit preferences independently of the OS', () => {
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
  });

  it.each(['light', 'dark', 'system', null, 'invalid'])(
    'reads saved preference %s and safely defaults invalid data',
    (saved) => {
      vi.stubGlobal('localStorage', { getItem: () => saved });
      expect(readThemePreference()).toBe(
        saved === 'light' || saved === 'dark' ? saved : 'system',
      );
    },
  );

  it('works when storage is blocked', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('Blocked');
      },
    });
    expect(readThemePreference()).toBe('system');
  });

  it('updates both page theme and native form controls', () => {
    const root = { dataset: {}, style: {} };
    vi.stubGlobal('document', { documentElement: root });
    vi.stubGlobal('window', { matchMedia: () => ({ matches: true }) });
    applyTheme('system');
    expect(root).toEqual({
      dataset: { theme: 'dark' },
      style: { colorScheme: 'dark' },
    });
    applyTheme('light');
    expect(root).toEqual({
      dataset: { theme: 'light' },
      style: { colorScheme: 'light' },
    });
  });

  it('bootstraps the same theme before React, including blocked storage', () => {
    const script = readFileSync(
      new URL('../../../public/theme-init.js', import.meta.url),
      'utf8',
    );
    for (const saved of [
      'light',
      'dark',
      'system',
      null,
      'invalid',
      'blocked',
    ]) {
      for (const systemDark of [true, false]) {
        const root = {
          dataset: {} as Record<string, string>,
          style: {} as Record<string, string>,
        };
        runInNewContext(script, {
          document: { documentElement: root },
          window: { matchMedia: () => ({ matches: systemDark }) },
          localStorage: {
            getItem: () => {
              if (saved === 'blocked') throw new Error('Blocked');
              return saved;
            },
          },
        });
        const expected = resolveTheme(
          saved === 'light' || saved === 'dark' ? saved : 'system',
          systemDark,
        );
        expect(root.dataset.theme).toBe(expected);
        expect(root.style.colorScheme).toBe(expected);
      }
    }
  });
});
