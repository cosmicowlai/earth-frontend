import { TripSearchOptions } from './TripSearchOptions';
import type { SearchOptions } from './search-options';

/** Shared compact search, with optional filters revealed in place. */
export function SearchFields({
  id,
  destination,
  onDestinationChange,
  options,
  onOptionsChange,
  required = false,
  errorId,
}: {
  id: string;
  destination: string;
  onDestinationChange: (value: string) => void;
  options: SearchOptions;
  onOptionsChange: (value: SearchOptions) => void;
  required?: boolean;
  errorId?: string;
}) {
  const filters = [
    options.from || options.to ? 'Dates selected' : 'Any dates',
    options.members
      ? `${options.members} ${options.members === '1' ? 'traveler' : 'travelers'}`
      : 'Any group size',
  ].join(' · ');
  return (
    <>
      <div className="journey-search">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="10.5" cy="10.5" r="6.5" />
          <path d="m16 16 5 5" />
        </svg>
        <label htmlFor={id}>
          <span>YOUR NEXT DESTINATION</span>
          <input
            id={id}
            name="destination"
            type="search"
            placeholder="Where are we going?"
            maxLength={100}
            required={required}
            value={destination}
            aria-invalid={Boolean(errorId)}
            aria-describedby={errorId}
            onChange={(event) => onDestinationChange(event.target.value)}
          />
        </label>
        <button
          type="submit"
          className="trip-primary"
          aria-label="Find trips for this destination"
        >
          Find trips <span aria-hidden="true">↗</span>
        </button>
      </div>
      <details className="search-refinements">
        <summary>
          <span>{filters}</span>
          <strong>
            Refine search <span aria-hidden="true">＋</span>
          </strong>
        </summary>
        <TripSearchOptions
          id={`${id}-options`}
          value={options}
          onChange={onOptionsChange}
        />
        <p className="search-options-hint">
          Choose dates that contain the whole trip. Travelers is the number of
          open places you need.
        </p>
      </details>
    </>
  );
}
