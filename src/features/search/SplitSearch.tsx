import { useEffect, useId, useRef, useState } from 'react';
import { cityName, useCitySearch } from '../community/use-city-search';
import { Icon } from '../../components/Icon';
import { DateRangePicker } from './DateRangePicker';
import { useDismissibleDetails } from './useDismissibleDetails';
import type { SearchOptions } from './search-options';
export function SplitSearch({
  place,
  onPlaceChange,
  options,
  onOptionsChange,
  searchLabel = 'Search trips',
}: {
  searchLabel?: string;
  place: string;
  onPlaceChange: (value: string) => void;
  options: SearchOptions;
  onOptionsChange: (value: SearchOptions) => void;
}) {
  const listId = useId();
  const [suggesting, setSuggesting] = useState(false);
  const [active, setActive] = useState(-1);
  const { cities } = useCitySearch(place, suggesting);
  const expanded = cities.length > 0;
  useEffect(() => {
    if (expanded && active >= 0)
      document
        .getElementById(`${listId}-${active}`)
        ?.scrollIntoView({ block: 'nearest' });
  }, [active, expanded, listId]);
  function choose(index: number) {
    const city = cities[index];
    if (!city) return;
    onPlaceChange(cityName(city));
    setSuggesting(false);
    setActive(-1);
  }
  const dates = useRef<HTMLDetailsElement>(null);
  useDismissibleDetails(dates);
  const dateLabel =
    options.from || options.to
      ? [options.from, options.to]
          .filter(Boolean)
          .map((value) =>
            new Date(`${value}T00:00:00Z`).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
              timeZone: 'UTC',
            }),
          )
          .join(' – ')
      : 'Dates';
  return (
    <div className="split-search">
      <div className="split-place">
        <Icon name="pin" />
        <input
          aria-label="Place"
          type="search"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={expanded}
          aria-controls={expanded ? listId : undefined}
          aria-activedescendant={
            expanded && cities[active] ? `${listId}-${active}` : undefined
          }
          autoComplete="off"
          name="location"
          placeholder="Place"
          maxLength={100}
          value={place}
          onFocus={() => setSuggesting(true)}
          onBlur={() => {
            setSuggesting(false);
            setActive(-1);
          }}
          onChange={(event) => {
            onPlaceChange(event.target.value);
            setSuggesting(true);
            setActive(-1);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && suggesting) {
              event.preventDefault();
              setSuggesting(false);
              setActive(-1);
            } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              setSuggesting(true);
              if (!expanded) return;
              event.preventDefault();
              setActive((index) =>
                event.key === 'ArrowDown'
                  ? (index + 1) % cities.length
                  : index <= 0
                    ? cities.length - 1
                    : index - 1,
              );
            } else if (event.key === 'Enter' && expanded && cities[active]) {
              event.preventDefault();
              choose(active);
            }
          }}
        />
        {expanded && (
          <ul
            className="split-city-suggestions"
            id={listId}
            role="listbox"
            aria-label="Cities"
          >
            {cities.map((city, index) => (
              <li
                id={`${listId}-${index}`}
                key={city.id}
                role="option"
                aria-selected={index === active}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(index)}
              >
                <strong>{cityName(city)}</strong>
                <small>{city.country}</small>
              </li>
            ))}
          </ul>
        )}
      </div>
      <details
        className="split-dates"
        ref={dates}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.stopPropagation();
            if (dates.current) {
              dates.current.open = false;
              dates.current.querySelector('summary')?.focus();
            }
          }
        }}
      >
        <summary>
          <Icon name="calendar" />
          <span
            className={options.from || options.to ? '' : 'search-placeholder'}
          >
            {dateLabel}
          </span>
        </summary>
        <DateRangePicker
          value={options}
          onChange={onOptionsChange}
          onDone={() => {
            if (dates.current) {
              dates.current.open = false;
              dates.current.querySelector('summary')?.focus();
            }
          }}
        />
      </details>
      <label className="split-travellers">
        <Icon name="group" />
        <input
          aria-label="People"
          placeholder="People"
          type="number"
          min={1}
          max={29}
          step={1}
          value={options.members}
          onChange={(event) =>
            onOptionsChange({ ...options, members: event.target.value })
          }
        />
      </label>
      <button
        className="split-search-submit"
        type="submit"
        aria-label={searchLabel}
      >
        <Icon name="search" />
      </button>
    </div>
  );
}
