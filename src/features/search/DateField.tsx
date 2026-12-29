import type { useInlineValidation } from '../../components/useInlineValidation';
import { readPixelToken } from '../../styles/read-pixel-token';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { DateRangePicker } from './DateRangePicker';
import { Icon } from '../../components/Icon';

type Dates = { from: string; to: string };

/** Form date fields share the Discover calendar, with an optional end date. */
export function DateField({
  name,
  endName,
  label = 'Date',
  endLabel = 'End date (optional)',
  value,
  onChange,
  required = false,
  min,
  className = '',
  validation,
}: {
  name: string;
  endName?: string;
  label?: string;
  endLabel?: string;
  value?: Dates;
  onChange?: (dates: Dates) => void;
  required?: boolean;
  min?: string;
  className?: string;
  validation?: Pick<
    ReturnType<typeof useInlineValidation>,
    'props' | 'message' | 'clear'
  >;
}) {
  const id = useId();
  const [local, setLocal] = useState<Dates>({ from: '', to: '' });
  const dates = value ?? local;
  const popup = useRef<HTMLDivElement>(null);
  const fields = useRef<HTMLDivElement>(null);
  const source = useRef<HTMLInputElement | HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    fields.current
      ?.querySelectorAll<HTMLInputElement>('.date-field-control input')
      .forEach((input) => {
        const date = new Date(`${input.value}T00:00:00Z`);
        const invalid =
          input.value &&
          (Number.isNaN(date.valueOf()) ||
            date.toISOString().slice(0, 10) !== input.value);
        const earliest = input.name === endName ? dates.from || min : min;
        input.setCustomValidity(
          invalid
            ? 'Choose a valid date in YYYY-MM-DD format.'
            : input.value && earliest && input.value < earliest
              ? `Choose a date on or after ${earliest}.`
              : '',
        );
      });
  }, [dates.from, dates.to, min, endName]);

  function change(next: Dates) {
    setLocal(next);
    onChange?.(next);
  }

  function close() {
    popup.current?.hidePopover();
  }

  function show(control: HTMLInputElement | HTMLButtonElement) {
    if (control.matches(':disabled')) return;
    source.current = control;
    const rect = control.getBoundingClientRect();
    const menu = popup.current!;
    const inset = readPixelToken(menu, '--popover-viewport-inset');
    const gap = readPixelToken(menu, '--popover-anchor-gap');
    const width = Math.min(
      readPixelToken(menu, '--date-popover-width'),
      window.innerWidth - 2 * inset,
    );
    menu.style.setProperty('--picker-width', `${width}px`);
    menu.style.setProperty(
      '--picker-left',
      `${Math.max(inset, Math.min(rect.left, window.innerWidth - width - inset))}px`,
    );
    menu.style.setProperty('--picker-top', `${rect.bottom + gap}px`);
    menu.showPopover();
    requestAnimationFrame(position);
  }

  function position() {
    const menu = popup.current;
    const control = source.current;
    if (!open || !menu || !control) return;
    const rect = control.getBoundingClientRect();
    const inset = readPixelToken(menu, '--popover-viewport-inset');
    const gap = readPixelToken(menu, '--popover-anchor-gap');
    const height = menu.getBoundingClientRect().height;
    const top =
      rect.bottom + gap + height <= window.innerHeight - inset
        ? rect.bottom + gap
        : rect.top - height - gap;
    menu.style.setProperty(
      '--picker-top',
      `${Math.max(inset, Math.min(top, window.innerHeight - height - inset))}px`,
    );
  }

  useLayoutEffect(() => {
    if (!open || !popup.current) return;
    position();
    const observer = new ResizeObserver(position);
    observer.observe(popup.current);
    return () => observer.disconnect();
  });

  useEffect(() => {
    if (!open) return;
    const dismiss = (event: Event) => {
      if (
        !(event.target instanceof Node) ||
        !popup.current?.contains(event.target)
      )
        close();
    };
    window.addEventListener('resize', dismiss);
    document.addEventListener('scroll', dismiss, true);
    return () => {
      window.removeEventListener('resize', dismiss);
      document.removeEventListener('scroll', dismiss, true);
    };
  }, [open]);

  useEffect(() => {
    const form = fields.current?.closest('form');
    const reset = () => {
      setLocal({ from: '', to: '' });
      close();
    };
    form?.addEventListener('reset', reset);
    return () => form?.removeEventListener('reset', reset);
  }, []);

  return (
    <div
      ref={fields}
      className={`date-field ${endName ? 'date-field-range' : ''} ${className}`}
    >
      {(
        [
          { name, label, key: 'from' },
          ...(endName ? [{ name: endName, label: endLabel, key: 'to' }] : []),
        ] as const
      ).map((field) => (
        <label key={field.key}>
          {field.label}
          <span className="date-field-control">
            <input
              type="text"
              inputMode="numeric"
              name={field.name}
              {...validation?.props(field.name)}
              value={dates[field.key as keyof Dates]}
              placeholder="YYYY-MM-DD"
              pattern="\d{4}-\d{2}-\d{2}"
              required={field.key === 'from' && required}
              aria-haspopup="dialog"
              aria-controls={`${id}-calendar`}
              aria-expanded={open}
              onClick={(event) => show(event.currentTarget)}
              onKeyDown={(event) => {
                if (event.key === 'ArrowDown') {
                  event.preventDefault();
                  show(event.currentTarget);
                  popup.current
                    ?.querySelector<HTMLButtonElement>(
                      '.calendar-days button:not(:disabled)',
                    )
                    ?.focus();
                }
              }}
              onChange={(event) => {
                const next = { ...dates, [field.key]: event.target.value };
                if (field.key === 'from' && next.to < next.from) next.to = '';
                change(next);
              }}
            />
            <button
              type="button"
              aria-label={`Open calendar for ${field.label.toLowerCase()}`}
              aria-expanded={open}
              aria-controls={`${id}-calendar`}
              onClick={(event) => show(event.currentTarget)}
            >
              <Icon name="calendar" size={20} />
            </button>
          </span>
          {validation?.message(field.name)}
        </label>
      ))}
      <div
        ref={popup}
        id={`${id}-calendar`}
        className="date-field-popover"
        popover="auto"
        role="dialog"
        aria-label={endName ? 'Choose dates' : 'Choose a date'}
        onToggle={(event) => setOpen(event.newState === 'open')}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            close();
            source.current?.focus();
          }
        }}
      >
        {open && (
          <DateRangePicker
            value={{ ...dates, members: '' }}
            onChange={(next) => {
              validation?.clear(name);
              if (endName) validation?.clear(endName);
              change(next);
            }}
            range={Boolean(endName)}
            min={min}
            fromLabel={label}
            toLabel={endLabel}
            onDone={() => {
              close();
              source.current?.focus();
            }}
          />
        )}
      </div>
    </div>
  );
}
