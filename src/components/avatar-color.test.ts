import { describe, expect, it } from 'vitest';
import { avatarStyle } from './avatar-color';

describe('name-based avatar colors', () => {
  it('keeps a name consistent across renders and formatting differences', () => {
    expect(avatarStyle('Alex Morgan')).toEqual(avatarStyle('Alex Morgan'));
    expect(avatarStyle('  ALEX   MORGAN ')).toEqual(avatarStyle('Alex Morgan'));
  });
  it('varies colors across different names', () => {
    const colors = [
      'Alex Morgan',
      'Sam Rivera',
      'Priya Sharma',
      '李明',
      'Zoë Martin',
    ].map((name) => avatarStyle(name).backgroundColor);
    expect(new Set(colors).size).toBe(colors.length);
  });
  it('uses globally configurable avatar colors for Unicode and empty names', () => {
    for (const name of ['', '李明', '🧭 Traveler']) {
      expect(avatarStyle(name).backgroundColor).toContain(
        'var(--avatar-lightness)',
      );
      expect(avatarStyle(name).color).toContain('var(--avatar-ink-lightness)');
      expect(avatarStyle(name).backgroundColor).not.toContain('NaN');
    }
  });
});
