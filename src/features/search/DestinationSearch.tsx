import { useId, useState, type SubmitEvent } from 'react';
import { primarySearchError, type SearchOptions } from './search-options';
import { SplitSearch } from './SplitSearch';
type Props = {
  searchLabel?: string;
  destination: string;
  onDestinationChange: (value: string) => void;
  options: SearchOptions;
  onOptionsChange: (options: SearchOptions) => void;
  onSearch: (destination: string, options: SearchOptions) => void;
};
export function DestinationSearch({
  destination,
  onDestinationChange,
  options,
  onOptionsChange,
  onSearch,
  searchLabel = 'Find destination trips',
}: Props) {
  const [error, setError] = useState('');
  const id = useId();
  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = primarySearchError(destination, options);
    setError(message);
    if (!message) onSearch(destination.trim(), options);
  }
  return (
    <form
      className="destination-search"
      role="search"
      aria-label={searchLabel}
      aria-describedby={error ? id : undefined}
      onSubmit={submit}
    >
      <SplitSearch
        searchLabel={searchLabel}
        place={destination}
        onPlaceChange={(value) => {
          onDestinationChange(value);
          setError('');
        }}
        options={options}
        onOptionsChange={(value) => {
          onOptionsChange(value);
          setError('');
        }}
      />
      {error && (
        <p id={id} className="search-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
