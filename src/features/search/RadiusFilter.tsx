import { useId, type CSSProperties } from 'react';
import { Icon } from '../../components/Icon';
import { maxRadiusKm } from './publisher-distance';

export function RadiusFilter({
  radius,
  onChange,
  city,
  hasCoordinates,
}: {
  radius: number;
  onChange: (radius: number) => void;
  city: string;
  hasCoordinates: boolean;
}) {
  const id = useId();
  const anyDistance = maxRadiusKm + 1;
  const sliderValue = radius || anyDistance;
  const center = hasCoordinates
    ? 'your current location'
    : city && city !== 'All' && city !== 'Other'
      ? city
      : null;
  return (
    <section className="filter-group filter-group-wide radius-filter">
      <h3 id={`${id}-label`}>
        <Icon name="pin" />
        Publisher distance
      </h3>
      <input
        aria-labelledby={`${id}-label`}
        type="range"
        style={
          {
            '--radius-fill': `${((sliderValue - 1) / maxRadiusKm) * 100}%`,
          } as CSSProperties
        }
        min={1}
        max={anyDistance}
        step={1}
        value={sliderValue}
        aria-valuetext={radius ? `${radius} km` : 'Any distance'}
        aria-describedby={`${id}-hint`}
        onChange={(event) => {
          const value = event.target.valueAsNumber;
          onChange(value === anyDistance ? 0 : value);
        }}
      />
      <span id={`${id}-hint`}>
        {radius
          ? `Within ${radius} km${center ? ` of ${center}` : ''}`
          : 'Any distance'}
        {!center &&
          ' · Use current location or choose a city to set your search center.'}
      </span>
    </section>
  );
}
