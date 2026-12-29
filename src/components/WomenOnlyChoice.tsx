import { useId } from 'react';
import { Icon } from './Icon';

export function WomenOnlyChoice({
  selected,
  disabled,
  onToggle,
}: {
  selected: boolean;
  disabled: boolean;
  onToggle: () => void;
}) {
  const descriptionId = useId();
  return (
    <div className="travel-tag-picker selection-tags women-only-choice">
      <button
        type="button"
        aria-pressed={selected}
        aria-describedby={descriptionId}
        disabled={disabled}
        onClick={onToggle}
      >
        <Icon name="female" />
        Women only
      </button>
      <small id={descriptionId}>For women, by women.</small>
    </div>
  );
}
