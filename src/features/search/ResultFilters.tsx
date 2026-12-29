import type { ReactNode } from 'react';
import { CityInput } from '../../components/CityInput';
import { Select } from '../../components/Select';
import { Icon, type IconName } from '../../components/Icon';
import { currencies } from '../trips/api';
import {
  searchCategories,
  travelModes,
  type SearchOptions,
} from './search-options';
const categoryIcons: Record<string, IconName> = {
  Nature: 'nature',
  Adventure: 'adventure',
  Nightlife: 'sparkles',
  Spiritual: 'culture',
  International: 'globe',
};
const modeIcons: Record<string, IconName> = {
  Car: 'road',
  Flight: 'plane',
  Bike: 'bike',
  Bus: 'bus',
  Train: 'train',
};
export function ResultFilters({
  value,
  onChange,
  children,
}: {
  value: SearchOptions;
  onChange: (value: SearchOptions) => void;
  children: ReactNode;
}) {
  const update = (key: keyof SearchOptions, next: string) =>
    onChange({ ...value, [key]: next });
  return (
    <div
      className="result-filters filter-groups"
      aria-label="More trip filters"
    >
      <section className="filter-group">
        <h3>
          <Icon name="wallet" />
          Budget<span>per person</span>
        </h3>
        <div className="filter-field-row budget-fields">
          <label>
            Currency
            <Select
              aria-label="Budget currency"
              value={value.currency || 'USD'}
              onChange={(event) => update('currency', event.target.value)}
            >
              {currencies.map((currency) => (
                <option key={currency}>{currency}</option>
              ))}
            </Select>
          </label>
          <label>
            From
            <input
              aria-label="Minimum budget"
              type="number"
              min={0}
              max={10000000}
              step="0.01"
              placeholder="0"
              value={value.minBudget || ''}
              onChange={(event) =>
                onChange({
                  ...value,
                  currency: value.currency || 'USD',
                  minBudget: event.target.value,
                })
              }
            />
          </label>
          <label>
            To
            <input
              aria-label="Maximum budget"
              type="number"
              min={0}
              max={10000000}
              step="0.01"
              placeholder="No limit"
              value={value.maxBudget || ''}
              onChange={(event) =>
                onChange({
                  ...value,
                  currency: value.currency || 'USD',
                  maxBudget: event.target.value,
                })
              }
            />
          </label>
        </div>
      </section>
      <section className="filter-group">
        <h3>
          <Icon name="pin" />
          Your route
        </h3>
        <div className="filter-field-row">
          <label>
            Origin
            <CityInput
              aria-label="Origin"
              placeholder="Where from?"
              maxLength={100}
              value={value.origin || ''}
              onValueChange={(city) => update('origin', city)}
            />
          </label>
          <label>
            Destination
            <CityInput
              aria-label="Destination"
              placeholder="Where to?"
              maxLength={100}
              value={value.destination || ''}
              onValueChange={(city) => update('destination', city)}
            />
          </label>
        </div>
      </section>
      <section className="filter-group">
        <h3>
          <Icon name="group" />
          Group & duration
        </h3>
        <div className="filter-field-row">
          <label>
            Max people
            <input
              aria-label="Max people"
              placeholder="Any group size"
              type="number"
              min={2}
              max={30}
              value={value.maxPeople || ''}
              onChange={(event) => update('maxPeople', event.target.value)}
            />
          </label>
          <label>
            Duration <span>in days</span>
            <input
              aria-label="Duration in days"
              placeholder="Any length"
              type="number"
              min={1}
              max={366}
              value={value.maxDays || ''}
              onChange={(event) => update('maxDays', event.target.value)}
            />
          </label>
        </div>
      </section>
      <section className="filter-group">
        <h3>
          <Icon name="star" />
          Publisher rating
        </h3>
        <label className="filter-rating-field">
          Minimum publisher rating
          <Select
            aria-label="Minimum publisher rating"
            value={value.minRating || ''}
            onChange={(event) => update('minRating', event.target.value)}
          >
            <option value="">Any rating</option>
            {[3, 3.5, 4, 4.5, 5].map((rating) => (
              <option key={rating} value={rating}>
                {rating}+ stars
              </option>
            ))}
          </Select>
        </label>
      </section>
      <section className="filter-group filter-group-wide">
        <h3>
          <Icon name="compass" />
          Trip categories
        </h3>
        <div
          className="filter-choice-chips selection-tags"
          role="group"
          aria-label="Trip categories"
        >
          {searchCategories.map((category) => (
            <button
              type="button"
              key={category}
              aria-pressed={value.categories?.includes(category) ?? false}
              onClick={() =>
                onChange({
                  ...value,
                  categories: value.categories?.includes(category)
                    ? value.categories.filter((item) => item !== category)
                    : [...(value.categories || []), category],
                })
              }
            >
              <Icon name={categoryIcons[category]!} />
              {category}
            </button>
          ))}
        </div>
      </section>
      <section className="filter-group filter-group-wide">
        <h3>
          <Icon name="road" />
          Travel mode
        </h3>
        <div
          className="filter-choice-chips selection-tags"
          role="group"
          aria-label="Travel mode"
        >
          {travelModes.map((mode) => (
            <button
              type="button"
              key={mode}
              aria-pressed={value.mode === mode}
              onClick={() => update('mode', value.mode === mode ? '' : mode)}
            >
              <Icon name={modeIcons[mode]!} />
              {mode}
            </button>
          ))}
        </div>
      </section>
      {children}
    </div>
  );
}
