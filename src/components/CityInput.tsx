import { cityName, useCitySearch } from '../features/community/use-city-search';
import { readPixelToken } from '../styles/read-pixel-token';
import { useId, useRef, useState, type InputHTMLAttributes } from 'react';

/** A free-text city field with the same suggestion surface as other menus. */
export function CityInput({
  includeCountry,
  onValueChange,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  includeCountry?: boolean;
  onValueChange?: (value: string) => void;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState(String(props.defaultValue ?? ''));
  const value = String(props.value ?? draft);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const { cities: matches, loading, failed } = useCitySearch(value, open);

  function show() {
    const rect = input.current!.getBoundingClientRect();
    const menu = popup.current!;
    const inset = readPixelToken(menu, '--popover-viewport-inset');
    const gap = readPixelToken(menu, '--popover-anchor-gap');
    const minHeight = readPixelToken(menu, '--popover-min-height');
    const maxHeight = readPixelToken(menu, '--city-menu-max-height');
    const preferredHeight = readPixelToken(
      menu,
      '--city-menu-preferred-height',
    );
    const below = window.innerHeight - rect.bottom - inset;
    const above = rect.top - inset;
    const placeAbove = below < preferredHeight && above > below;
    menu.style.width = `${Math.min(rect.width, window.innerWidth - 2 * inset)}px`;
    menu.style.left = `${Math.max(inset, Math.min(rect.left, window.innerWidth - rect.width - inset))}px`;
    menu.style.top = placeAbove ? 'auto' : `${rect.bottom + gap}px`;
    menu.style.bottom = placeAbove
      ? `${window.innerHeight - rect.top + gap}px`
      : 'auto';
    menu.style.maxHeight = `${Math.max(minHeight, Math.min(maxHeight, placeAbove ? above : below))}px`;
    menu.showPopover();
  }

  function updateValue(next: string) {
    if (props.value === undefined) setDraft(next);
    onValueChange?.(next);
  }

  function choose(city: (typeof matches)[number]) {
    const name = cityName(city);
    updateValue(includeCountry ? `${name}, ${city.country}` : name);
    setActive(-1);
    popup.current?.hidePopover();
    input.current?.focus();
  }

  return (
    <span className="uniform-city-input">
      <input
        {...props}
        ref={input}
        defaultValue={undefined}
        value={value}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={`${id}-cities`}
        aria-activedescendant={
          open && active >= 0 ? `${id}-city-${active}` : undefined
        }
        autoComplete="off"
        onFocus={show}
        onClick={show}
        onBlur={() => popup.current?.hidePopover()}
        onChange={(event) => {
          updateValue(event.target.value);
          setActive(-1);
          show();
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && open) {
            event.preventDefault();
            event.stopPropagation();
            popup.current?.hidePopover();
          } else if (
            ['ArrowDown', 'ArrowUp'].includes(event.key) &&
            matches.length
          ) {
            event.preventDefault();
            show();
            const next =
              event.key === 'ArrowDown'
                ? (active + 1) % matches.length
                : active <= 0
                  ? matches.length - 1
                  : active - 1;
            setActive(next);
            popup.current
              ?.querySelector(`[data-index="${next}"]`)
              ?.scrollIntoView({ block: 'nearest' });
          } else if (
            event.key === 'Enter' &&
            open &&
            active >= 0 &&
            matches[active]
          ) {
            event.preventDefault();
            choose(matches[active]);
          }
        }}
      />
      <div
        ref={popup}
        id={`${id}-cities`}
        className="uniform-select-menu"
        popover="auto"
        role="listbox"
        aria-label="Suggested cities"
        onToggle={(event) => setOpen(event.newState === 'open')}
        onPointerDown={(event) => event.preventDefault()}
      >
        {matches.map((city, index) => (
          <div
            key={city.id}
            id={`${id}-city-${index}`}
            role="option"
            data-index={index}
            data-active={active === index}
            aria-selected={active === index}
            onPointerMove={() => setActive(index)}
            onClick={() => choose(city)}
          >
            <strong>{cityName(city)}</strong> · {city.country}
          </div>
        ))}
        {!matches.length && (
          <p className="city-input-empty">
            {loading
              ? 'Finding places…'
              : failed
                ? 'Place search is unavailable. You can enter a place.'
                : value.trim().length < 2
                  ? 'Type at least two characters to find a place.'
                  : 'No suggestions. You can enter a place.'}
          </p>
        )}
      </div>
    </span>
  );
}
