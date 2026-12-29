import type { CSSProperties } from 'react';

/** Name-seeded color stays consistent across cards, profiles, and sessions. */
export function avatarStyle(name: string): CSSProperties {
  const normalized = name.trim().replace(/\s+/g, ' ').toLocaleLowerCase('en');
  let hash = 2166136261;
  for (const character of normalized) {
    hash = Math.imul(hash ^ character.codePointAt(0)!, 16777619);
  }
  const hue = (((hash >>> 0) / 4294967296) * 360).toFixed(3);
  return {
    backgroundColor: `hsl(${hue} var(--avatar-saturation) var(--avatar-lightness))`,
    color: `hsl(${hue} var(--avatar-ink-saturation) var(--avatar-ink-lightness))`,
  };
}
