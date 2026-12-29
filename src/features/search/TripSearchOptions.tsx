import { DateField } from './DateField';
import { Select } from '../../components/Select';
import type { SearchOptions } from './search-options';

/** Dates bound the whole trip; members is the number of open places needed. */
export function TripSearchOptions({
  id,
  value,
  onChange,
}: {
  id: string;
  value: SearchOptions;
  onChange: (value: SearchOptions) => void;
}) {
  return (
    <div className="optional-search-fields">
      <DateField
        className="optional-search-dates"
        name="from"
        endName="to"
        label="Depart after (optional)"
        endLabel="Return by (optional)"
        value={value}
        onChange={(dates) => onChange({ ...value, ...dates })}
      />
      <label htmlFor={`${id}-members`}>
        Travelers <span>Optional</span>
        <Select
          id={`${id}-members`}
          name="members"
          value={value.members}
          onChange={(event) =>
            onChange({ ...value, members: event.target.value })
          }
        >
          <option value="">Any group size</option>
          {Array.from({ length: 29 }, (_, index) => index + 1).map((count) => (
            <option key={count} value={count}>
              {count} {count === 1 ? 'traveler' : 'travelers'}
            </option>
          ))}
        </Select>
      </label>
    </div>
  );
}
