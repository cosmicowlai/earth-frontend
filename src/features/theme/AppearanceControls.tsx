import { useEffect, useState } from 'react';
import {
  applyAppearanceColors,
  colorRoles,
  type ColorRole,
} from './appearance';

const colorFields = {
  primary: {
    label: 'Primary',
    description: 'Search and primary actions',
    token: '--accent',
  },
  secondary: {
    label: 'Secondary',
    description: 'Header and related surfaces',
    token: '--header-bg',
  },
  tertiary: {
    label: 'Tertiary',
    description: 'Navigation and card accents',
    token: '--tertiary',
  },
} as const;

function readColors() {
  const styles = getComputedStyle(document.documentElement);
  return colorRoles.map((role) =>
    styles.getPropertyValue(colorFields[role].token).trim(),
  );
}

function parseHexInput(value: string) {
  const hex = value.trim().replace(/^#/, '');
  return /^[0-9a-f]{6}$/i.test(hex) ? `#${hex}` : null;
}

export function AppearanceControls() {
  const [colors, setColors] = useState(readColors);
  const [hexDrafts, setHexDrafts] = useState<
    Partial<Record<ColorRole, string>>
  >({});

  useEffect(() => {
    const observer = new MutationObserver(() => setColors(readColors()));
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    return () => observer.disconnect();
  }, []);

  function update(role: ColorRole, color: string) {
    const styles = document.documentElement.style;
    const overrides = Object.fromEntries(
      colorRoles.map((key) => [
        key,
        key === role ? color : styles.getPropertyValue(`--color-${key}`),
      ]),
    );
    applyAppearanceColors(overrides);
    setColors(readColors());
  }

  return (
    <fieldset className="appearance-controls">
      <legend>Color customizer</legend>
      <p>
        Preview colors as you adjust them. Reloading restores the theme
        defaults.
      </p>
      {colorRoles.map((role, index) => {
        const { label, description } = colorFields[role];
        const draft = hexDrafts[role];
        const invalid = draft !== undefined && !parseHexInput(draft);
        const errorId = `appearance-${role}-hex-error`;

        return (
          <div className="settings-row appearance-color-row" key={role}>
            <span>
              <strong>{label} color</strong>
              <small>{description}</small>
            </span>
            <div className="appearance-color-inputs">
              <div className="appearance-swatch">
                <input
                  className="appearance-hex"
                  type="text"
                  aria-label={`${label} hex code`}
                  aria-invalid={invalid}
                  aria-describedby={invalid ? errorId : undefined}
                  autoComplete="off"
                  spellCheck={false}
                  value={draft ?? colors[index]?.toUpperCase() ?? ''}
                  onChange={(event) => {
                    const text = event.currentTarget.value;
                    setHexDrafts((previous) => ({ ...previous, [role]: text }));
                    const color = parseHexInput(text);
                    if (color) update(role, color);
                  }}
                  onBlur={() => {
                    if (!invalid) {
                      setHexDrafts((previous) => ({
                        ...previous,
                        [role]: undefined,
                      }));
                    }
                  }}
                />
                <input
                  type="color"
                  aria-label={`${label} color`}
                  value={colors[index]}
                  onInput={(event) => {
                    setHexDrafts((previous) => ({
                      ...previous,
                      [role]: undefined,
                    }));
                    update(role, event.currentTarget.value);
                  }}
                />
              </div>
              {invalid && (
                <small id={errorId} role="status">
                  Enter six hex digits, e.g. #E6820C.
                </small>
              )}
            </div>
          </div>
        );
      })}
      <button
        type="button"
        className="trip-secondary"
        onClick={() => {
          applyAppearanceColors({});
          setHexDrafts({});
          setColors(readColors());
        }}
      >
        Reset colors
      </button>
    </fieldset>
  );
}
