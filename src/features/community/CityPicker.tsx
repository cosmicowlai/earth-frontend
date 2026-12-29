import { useEffect, useId, useRef, useState } from 'react';
import { Icon } from '../../components/Icon';
import { api, type CitySuggestion, type ResolvedLocation } from './http';
import { resolveCity, searchCities } from './major-cities';
import { cityName, useCitySearch } from './use-city-search';
export function CityPickerRow({
  item,
  selected = false,
  subtitle = item.country,
  onSelect,
}: {
  item: {
    name: string;
    country?: string | null;
    countryCode?: string;
  };
  selected?: boolean;
  subtitle?: string | null;
  onSelect: (name: string, countryCode?: string) => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => onSelect(item.name, item.countryCode)}
    >
      <span className="city-row-icon">
        <Icon name="pin" />
      </span>
      <span>
        <strong>{item.name}</strong>
        {subtitle && <small>{subtitle}</small>}
      </span>
      {selected && (
        <span className="city-check" aria-hidden="true">
          ✓
        </span>
      )}
    </button>
  );
}

export function CityPicker({
  city,
  location,
  countryCode,
  selectedCountryCode,
  locating,
  error,
  onSelect,
  onLocate,
  activities = false,
}: {
  activities?: boolean;
  city: string;
  location?: ResolvedLocation | null;
  countryCode?: string | null;
  selectedCountryCode?: string | null;
  locating: boolean;
  error: string;
  onSelect: (value: string, countryCode?: string) => void;
  onLocate: () => void;
}) {
  const [search, setSearch] = useState('');
  const picker = useRef<HTMLDetailsElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const { cities, failed, loading } = useCitySearch(search);
  const activeCity = city && city !== 'All' && city !== 'Other' ? city : null;
  const searching = Boolean(search.trim());
  const cityKey = (name: string) =>
    name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const { cities: matches } = useCitySearch(activeCity ?? '', !countryCode);
  const matchingCountries = new Set(
    matches
      .filter((item) => cityKey(cityName(item)) === cityKey(activeCity ?? ''))
      .map((item) => item.countryCode),
  );
  const country =
    countryCode ??
    (matchingCountries.size === 1 ? [...matchingCountries][0] : undefined);
  const params = new URLSearchParams({
    mode: activities ? 'quickies' : 'discover',
  });
  if (country) params.set('country', country);
  if (activeCity) {
    params.set('selected', activeCity);
    if (selectedCountryCode) params.set('selectedCountry', selectedCountryCode);
  }
  const query = params.toString();
  const [lists, setLists] = useState<{
    query: string;
    topCities: CitySuggestion[];
    worldCities: CitySuggestion[];
  }>();
  useEffect(() => {
    const controller = new AbortController();
    api<{ topCities: CitySuggestion[]; worldCities: CitySuggestion[] }>(
      `/location/city-lists?${query}`,
      { signal: controller.signal },
    )
      .then((result) => {
        if (!controller.signal.aborted) setLists({ ...result, query });
      })
      .catch(() => {});
    return () => controller.abort();
  }, [query]);

  const toOption = (item: CitySuggestion) => ({
    key: item.id,
    name: cityName(item),
    country: item.country,
    countryCode: item.countryCode,
    stateName: item.stateName,
  });
  const topCities = lists?.query === query ? lists.topCities.map(toOption) : [];
  const worldCities =
    lists?.query === query ? lists.worldCities.map(toOption) : [];
  const visibleResults = cities.map(toOption);
  const fallbackResults = failed ? searchCities(search) : [];
  useEffect(() => {
    const close = (event: PointerEvent) => {
      if (
        picker.current?.open &&
        !picker.current.contains(event.target as Node)
      )
        picker.current.open = false;
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, []);
  function select(value: string, code?: string) {
    if (
      value !== city ||
      (code && selectedCountryCode && code !== selectedCountryCode)
    )
      onSelect(value, code);
    setSearch('');
    if (picker.current) {
      picker.current.open = false;
      picker.current.querySelector('summary')?.focus();
    }
  }
  return (
    <details
      className="location-picker city-picker"
      ref={picker}
      onToggle={(event) => {
        if (event.currentTarget.open) {
          input.current?.focus({ preventScroll: true });
        }
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && picker.current) {
          event.stopPropagation();
          picker.current.open = false;
          picker.current.querySelector('summary')?.focus();
        }
      }}
    >
      <summary
        aria-label={
          city
            ? `Choose your location, ${city} selected`
            : 'Choose your location'
        }
      >
        <Icon name="pin" />
        <span>{city || 'Choose your location'}</span>
        <Icon name="chevron" />
      </summary>
      <div className="location-picker-content city-picker-menu">
        <div className="city-picker-heading">
          <span className="city-picker-heading-icon">
            <Icon name="globe" />
          </span>
          <div>
            <strong>
              {activities ? 'Where’s the plan?' : 'Where’s your home base?'}
            </strong>
            <small>
              {activities
                ? 'Find little plans around your city.'
                : 'Find a travel crew near you.'}
            </small>
          </div>
        </div>
        <label className="city-picker-search" htmlFor={id}>
          <Icon name="search" />
          <input
            ref={input}
            id={id}
            type="search"
            placeholder="Search cities or countries"
            aria-label="Search cities"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault();
                picker.current
                  ?.querySelector<HTMLButtonElement>('.city-picker-list button')
                  ?.focus();
              }
              if (event.key === 'Enter' && visibleResults.length === 1) {
                event.preventDefault();
                select(visibleResults[0]!.name, visibleResults[0]!.countryCode);
              }
            }}
          />
        </label>
        <button
          type="button"
          className="location-use-button city-detect-button"
          disabled={locating}
          onClick={onLocate}
        >
          <Icon name="pin" />
          <span>{locating ? 'Finding your city…' : 'Use my location'}</span>
          <span aria-hidden="true">↗</span>
        </button>
        <p className="city-location-help">
          Use approximate device location to find nearby plans, or choose a city
          above.
        </p>
        {error && (
          <p className="city-picker-error" role="alert">
            {error}
          </p>
        )}
        {location?.countryName && (
          <p
            className="city-picker-note"
            aria-label="Detected location details"
          >
            {[
              [location.flag, location.countryName].filter(Boolean).join(' '),
              location.timezone,
              ...location.currencies,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        )}
        {searching && (
          <div className="city-list-heading">
            <span>Matching cities</span>
            <small aria-live="polite">
              {loading ? 'Searching…' : cities.length}
            </small>
          </div>
        )}
        <div
          className="city-picker-list"
          role="group"
          aria-label="Choose a city"
          onKeyDown={(event) => {
            if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key))
              return;
            const buttons = [
              ...event.currentTarget.querySelectorAll<HTMLButtonElement>(
                'button',
              ),
            ];
            const current = buttons.indexOf(
              document.activeElement as HTMLButtonElement,
            );
            const next =
              event.key === 'Home'
                ? 0
                : event.key === 'End'
                  ? buttons.length - 1
                  : (current +
                      (event.key === 'ArrowDown' ? 1 : -1) +
                      buttons.length) %
                    buttons.length;
            event.preventDefault();
            buttons[next]?.focus();
          }}
        >
          {searching ? (
            <>
              {visibleResults.map((item) => (
                <CityPickerRow
                  key={item.key}
                  item={item}
                  onSelect={select}
                  selected={
                    item.name === city &&
                    (!selectedCountryCode ||
                      selectedCountryCode === item.countryCode)
                  }
                />
              ))}
              {fallbackResults.map((item) => (
                <CityPickerRow key={item.name} item={item} onSelect={select} />
              ))}
              {search.trim().length === 1 && (
                <p className="city-no-results">
                  Enter at least two characters.
                </p>
              )}
              {failed && (
                <p className="city-no-results">
                  City search is unavailable. Try again shortly.
                </p>
              )}
              {!failed &&
                !loading &&
                search.trim().length >= 2 &&
                !cities.length && (
                  <p className="city-no-results">No matching cities.</p>
                )}
            </>
          ) : (
            <>
              <div className="city-list-heading">Your City</div>
              {activeCity && (
                <CityPickerRow
                  item={{
                    name: activeCity,
                    country:
                      resolveCity(activeCity)?.country ??
                      (location?.city &&
                      cityKey(location.city) === cityKey(activeCity)
                        ? location.countryName
                        : undefined),
                    countryCode: selectedCountryCode ?? undefined,
                  }}
                  onSelect={select}
                  selected
                />
              )}
              <button
                type="button"
                aria-pressed={!activeCity}
                onClick={() => select('All')}
              >
                <span className="city-row-icon">
                  <Icon name="globe" />
                </span>
                <span>
                  <strong>All</strong>
                  <small>
                    {activities
                      ? 'Activities from any city'
                      : 'Trips from any city'}
                  </small>
                </span>
                {!activeCity && (
                  <span className="city-check" aria-hidden="true">
                    ✓
                  </span>
                )}
              </button>
              <div className="city-list-heading">Top Cities</div>
              {topCities.map((item) => (
                <CityPickerRow
                  key={item.key}
                  item={item}
                  subtitle={item.stateName ?? null}
                  onSelect={select}
                />
              ))}
              {!country && (
                <p className="city-no-results">
                  Choose a city or share your location to see top cities in your
                  country.
                </p>
              )}
              <div className="city-list-heading">Around the world</div>
              {worldCities.map((item) => (
                <CityPickerRow key={item.key} item={item} onSelect={select} />
              ))}
            </>
          )}
        </div>
        <p className="city-picker-note" role="status">
          {locating
            ? 'Looking for a supported city near your location.'
            : city === 'All'
              ? `Showing ${activities ? 'activities' : 'trips'} from all cities.`
              : city === 'Other'
                ? activities
                  ? 'Other selected. Choose a listed city for local activities.'
                  : 'Other selected. Explore plans from the wider community.'
                : city
                  ? `${city} selected · change it anytime.`
                  : 'Choose a city to personalise your nearby plans.'}
        </p>
      </div>
    </details>
  );
}
