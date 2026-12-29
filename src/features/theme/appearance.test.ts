import { afterEach, describe, expect, it, vi } from 'vitest';
import { applyAppearance, parseAppearance, readAppearance } from './appearance';

afterEach(() => vi.unstubAllGlobals());
describe('global appearance', () => {
  it('accepts only supported fonts and complete hex colors from storage', () => {
    expect(
      parseAppearance({
        primary: '#aB1234',
        secondary: 'red',
        tertiary: '#123',
        bodyFont: 'serif',
        headingFont: 'toString',
        extra: 'ignored',
      }),
    ).toEqual({ primary: '#aB1234', bodyFont: 'serif' });
    expect(parseAppearance(null)).toEqual({});
  });
  it('recovers from malformed or unavailable browser storage', () => {
    vi.stubGlobal('localStorage', { getItem: () => '{broken' });
    expect(readAppearance()).toEqual({});
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked');
      },
    });
    expect(readAppearance()).toEqual({});
  });
  it('applies preferences globally and removes overrides when reset', () => {
    const properties = new Map<string, string>();
    vi.stubGlobal('document', {
      documentElement: {
        style: {
          setProperty: (key: string, value: string) =>
            properties.set(key, value),
          removeProperty: (key: string) => properties.delete(key),
        },
      },
    });
    applyAppearance({
      primary: '#abcdef',
      secondary: '#123456',
      tertiary: '#654321',
      bodyFont: 'serif',
    });
    expect(properties.get('--color-primary')).toBe('#abcdef');
    expect(properties.get('--color-tertiary')).toBe('#654321');
    expect(properties.has('--custom-on-primary')).toBe(false);
    expect(properties.get('--custom-on-secondary')).toBe('var(--color-white)');
    expect(properties.get('--font-family')).toBe('var(--type-serif)');
    applyAppearance({});
    expect(properties.size).toBe(0);
  });
});
