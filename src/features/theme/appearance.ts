export const appearanceStorageKey = 'earth.appearance';
export const fonts = {
  'dm-sans': 'var(--type-dm-sans)',
  system: 'var(--type-system)',
  serif: 'var(--type-serif)',
  mono: 'var(--type-mono)',
};
export const colorRoles = ['primary', 'secondary', 'tertiary'] as const;
export type ColorRole = (typeof colorRoles)[number];

export type Appearance = Partial<Record<ColorRole, string>> & {
  bodyFont?: keyof typeof fonts;
  headingFont?: keyof typeof fonts;
};
export function parseAppearance(value: unknown): Appearance {
  if (!value || typeof value !== 'object') return {};
  const result: Appearance = {};
  const source = value as Record<string, unknown>;
  for (const key of colorRoles) {
    const color = source[key];
    if (typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color))
      result[key] = color;
  }
  for (const key of ['bodyFont', 'headingFont'] as const) {
    const font = source[key];
    if (typeof font === 'string' && Object.hasOwn(fonts, font))
      result[key] = font as keyof typeof fonts;
  }
  return result;
}
export function readAppearance(): Appearance {
  try {
    return parseAppearance(
      JSON.parse(localStorage.getItem(appearanceStorageKey) || '{}'),
    );
  } catch {
    return {};
  }
}
function contrastInk(hex: string) {
  const [red, green, blue] = [1, 3, 5].map((index) => {
    const channel = Number.parseInt(hex.slice(index, index + 2), 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  return luminance >= Math.sqrt(1.05 * 0.05) - 0.05
    ? 'var(--color-black)'
    : 'var(--color-white)';
}

export function applyAppearanceColors(value: Appearance) {
  const appearance = parseAppearance(value);
  const root = document.documentElement.style;
  for (const key of colorRoles) {
    const color = appearance[key];
    if (color) {
      root.setProperty(`--color-${key}`, color);
      if (key === 'secondary') {
        root.setProperty(`--custom-on-${key}`, contrastInk(color));
      }
    } else {
      root.removeProperty(`--color-${key}`);
      if (key === 'secondary') root.removeProperty(`--custom-on-${key}`);
    }
  }
}

export function applyAppearance(value: Appearance) {
  const appearance = parseAppearance(value);
  applyAppearanceColors(appearance);
  const root = document.documentElement.style;
  for (const key of ['bodyFont', 'headingFont'] as const) {
    const property =
      key === 'bodyFont' ? '--font-family' : '--font-heading-family';
    if (appearance[key]) root.setProperty(property, fonts[appearance[key]]);
    else root.removeProperty(property);
  }
}
