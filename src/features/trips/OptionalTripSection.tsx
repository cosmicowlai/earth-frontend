import { useId, useState, type ReactNode } from 'react';
import { Icon } from '../../components/Icon';

export function OptionalTripSection({
  title,
  disabled,
  children,
}: {
  title: string;
  disabled: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <fieldset
      className={`trip-optional-section ${open ? 'is-open' : ''}`}
      disabled={disabled}
      onInvalidCapture={(event) => {
        if (open) return;
        event.preventDefault();
        const input = event.target as HTMLElement;
        setOpen(true);
        requestAnimationFrame(() => input.focus());
      }}
    >
      <legend>
        <button
          type="button"
          className="trip-section-toggle"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((value) => !value)}
        >
          {title} <span>(optional)</span>
          <Icon name="chevron" />
        </button>
      </legend>
      <div className="trip-section-content" id={id} inert={!open}>
        <div>
          <div className="trip-section-fields">{children}</div>
        </div>
      </div>
    </fieldset>
  );
}
