import { Icon } from './Icon';

export function MobileBackButton({
  label = 'Back',
  onClick,
}: {
  label?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="text-button mobile-back-button"
      aria-label={label}
      onClick={onClick}
    >
      <Icon name="back" />
    </button>
  );
}
