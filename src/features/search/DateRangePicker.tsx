import { useId, useState } from 'react';
import { Icon } from '../../components/Icon';
import type { SearchOptions } from './search-options';
const iso = (date: Date) => date.toISOString().slice(0, 10);
export function DateRangePicker({
  value,
  onChange,
  onDone,
  range = true,
  min,
  fromLabel = 'Depart after',
  toLabel = 'Return by',
}: {
  value: SearchOptions;
  onChange: (value: SearchOptions) => void;
  onDone: () => void;
  range?: boolean;
  min?: string;
  fromLabel?: string;
  toLabel?: string;
}) {
  const id = useId();
  const [month, setMonth] = useState(() => {
    const candidate = new Date(`${value.from || min || ''}T00:00:00Z`);
    const date = Number.isNaN(candidate.valueOf()) ? new Date() : candidate;
    return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
  });
  const days = new Date(
    Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0),
  ).getUTCDate();
  const offset = (month.getUTCDay() + 6) % 7;
  const title = month.toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
  function choose(date: string) {
    if (!range) {
      onChange({ ...value, from: date, to: '' });
      return;
    }
    if (!value.from || value.to || date < value.from)
      onChange({ ...value, from: date, to: '' });
    else onChange({ ...value, to: date });
  }
  return (
    <div
      className={`split-date-popover date-range-picker ${range ? '' : 'is-single-date'}`}
    >
      <div className="date-picker-intro">
        <span className="date-picker-icon">
          <Icon name="calendar" />
        </span>
        <div>
          <strong>Make time for adventure</strong>
          <small>
            {!range
              ? 'Choose a date for your plan.'
              : value.from && !value.to
                ? 'Now choose your return date.'
                : 'Choose a departure and return date.'}
          </small>
        </div>
      </div>
      <div className="date-range-inputs">
        <label htmlFor={`${id}-from`}>
          {fromLabel}
          <input
            id={`${id}-from`}
            aria-label={fromLabel}
            type="text"
            inputMode="numeric"
            placeholder="YYYY-MM-DD"
            pattern="\d{4}-\d{2}-\d{2}"
            value={value.from}
            onChange={(event) =>
              onChange({
                ...value,
                from: event.target.value,
                to:
                  !range || (value.to && event.target.value > value.to)
                    ? ''
                    : value.to,
              })
            }
          />
        </label>
        {range && (
          <label htmlFor={`${id}-to`}>
            {toLabel}
            <input
              id={`${id}-to`}
              aria-label={toLabel}
              type="text"
              inputMode="numeric"
              placeholder="YYYY-MM-DD"
              pattern="\d{4}-\d{2}-\d{2}"
              value={value.to}
              onChange={(event) =>
                onChange({ ...value, to: event.target.value })
              }
            />
          </label>
        )}
      </div>
      <div className="calendar-month-nav">
        <button
          type="button"
          aria-label="Previous month"
          onClick={() =>
            setMonth(
              new Date(
                Date.UTC(month.getUTCFullYear(), month.getUTCMonth() - 1, 1),
              ),
            )
          }
        >
          <Icon name="back" />
        </button>
        <strong aria-live="polite">{title}</strong>
        <button
          type="button"
          aria-label="Next month"
          onClick={() =>
            setMonth(
              new Date(
                Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 1),
              ),
            )
          }
        >
          <Icon name="arrow" />
        </button>
      </div>
      <div className="calendar-weekdays" aria-hidden="true">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, index) => (
          <span key={index}>{day}</span>
        ))}
      </div>
      <div className="calendar-days" role="group" aria-label={title}>
        {Array.from({ length: offset }, (_, index) => (
          <span key={`blank-${index}`} />
        ))}
        {Array.from({ length: days }, (_, index) => {
          const date = new Date(
            Date.UTC(month.getUTCFullYear(), month.getUTCMonth(), index + 1),
          );
          const day = iso(date);
          const selected = day === value.from || (range && day === value.to);
          return (
            <button
              key={day}
              type="button"
              disabled={Boolean(min && day < min)}
              className={`${selected ? 'calendar-selected' : ''} ${range && value.from && value.to && day > value.from && day < value.to ? 'calendar-in-range' : ''}`}
              aria-pressed={selected}
              aria-current={day === iso(new Date()) ? 'date' : undefined}
              aria-label={date.toLocaleDateString(undefined, {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
                year: 'numeric',
                timeZone: 'UTC',
              })}
              onClick={() => choose(day)}
            >
              {index + 1}
            </button>
          );
        })}
      </div>
      <div className="date-picker-actions">
        <button
          type="button"
          onClick={() => onChange({ ...value, from: '', to: '' })}
        >
          Clear dates
        </button>
        <button type="button" className="date-picker-done" onClick={onDone}>
          Done
        </button>
      </div>
    </div>
  );
}
