import { afterEach, describe, expect, it, vi } from 'vitest';
import { readSelectedCity } from './selected-city';

afterEach(() => vi.unstubAllGlobals());

describe('shared discovery city selection', () => {
  it('defaults to All without a selected city, even if a profile has a home city', () => {
    vi.stubGlobal('localStorage', { getItem: () => null });
    expect(readSelectedCity()).toBe('All');
  });
  it('preserves an explicit city or All choice', () => {
    for (const city of ['Mumbai', 'All', 'Other']) {
      vi.stubGlobal('localStorage', { getItem: () => city });
      expect(readSelectedCity()).toBe(city);
    }
  });
  it('defaults to All for empty values or unavailable storage', () => {
    vi.stubGlobal('localStorage', { getItem: () => '  ' });
    expect(readSelectedCity()).toBe('All');
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('Storage unavailable');
      },
    });
    expect(readSelectedCity()).toBe('All');
  });
});
