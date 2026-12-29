import { readPixelToken } from '../../styles/read-pixel-token';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Icon } from '../../components/Icon';

export function TimeField({
  name = 'time',
  defaultValue = '',
}: {
  name?: string;
  defaultValue?: string;
}) {
  const id = useId();
  const popup = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLInputElement | HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(defaultValue);
  const [hour, setHour] = useState('12');
  const [minute, setMinute] = useState('00');
  const [period, setPeriod] = useState('PM');
  const valid =
    hour !== '' &&
    minute !== '' &&
    Number.isInteger(Number(hour)) &&
    Number(hour) >= 1 &&
    Number(hour) <= 12 &&
    Number.isInteger(Number(minute)) &&
    Number(minute) >= 0 &&
    Number(minute) <= 59;

  function position() {
    const menu = popup.current;
    const control = trigger.current;
    if (!menu || !control) return;
    const rect = control.getBoundingClientRect();
    const inset = readPixelToken(menu, '--popover-viewport-inset');
    const gap = readPixelToken(menu, '--popover-anchor-gap');
    const width = Math.min(
      readPixelToken(menu, '--time-popover-width'),
      window.innerWidth - 2 * inset,
    );
    menu.style.setProperty('--picker-width', `${width}px`);
    menu.style.setProperty(
      '--picker-left',
      `${Math.max(inset, Math.min(rect.left, window.innerWidth - width - inset))}px`,
    );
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

  function show(control: HTMLInputElement | HTMLButtonElement) {
    trigger.current = control;
    if (value) {
      const [hours, minutes] = value.split(':');
      setHour(String(Number(hours) % 12 || 12));
      setMinute(minutes!);
      setPeriod(Number(hours) >= 12 ? 'PM' : 'AM');
    }
    popup.current?.showPopover();
    setOpen(true);
  }

  useLayoutEffect(() => {
    if (open) position();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const dismiss = (event: Event) => {
      if (
        !(event.target instanceof Node) ||
        !popup.current?.contains(event.target)
      )
        popup.current?.hidePopover();
    };
    window.addEventListener('resize', dismiss);
    document.addEventListener('scroll', dismiss, true);
    return () => {
      window.removeEventListener('resize', dismiss);
      document.removeEventListener('scroll', dismiss, true);
    };
  }, [open]);

  function done() {
    if (!valid) return;
    const hours = (Number(hour) % 12) + (period === 'PM' ? 12 : 0);
    setValue(
      `${String(hours).padStart(2, '0')}:${String(Number(minute)).padStart(2, '0')}`,
    );
    popup.current?.hidePopover();
    trigger.current?.focus();
  }

  return (
    <div className="time-field">
      <label>
        Time
        <span className="date-field-control">
          <input
            type="text"
            readOnly
            value={
              value
                ? `${Number(value.slice(0, 2)) % 12 || 12}:${value.slice(3)} ${Number(value.slice(0, 2)) >= 12 ? 'PM' : 'AM'}`
                : ''
            }
            placeholder="Choose a time"
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-controls={`${id}-time`}
            onClick={(event) => show(event.currentTarget)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown' || event.key === 'Enter') {
                event.preventDefault();
                show(event.currentTarget);
                popup.current
                  ?.querySelector<HTMLInputElement>('input')
                  ?.focus();
              }
            }}
          />
          <input type="hidden" name={name} value={value} />
          <button
            type="button"
            aria-label="Open time picker"
            aria-expanded={open}
            aria-controls={`${id}-time`}
            onClick={(event) => show(event.currentTarget)}
          >
            <Icon name="clock" size={20} />
          </button>
        </span>
      </label>
      <div
        ref={popup}
        id={`${id}-time`}
        className="time-field-popover"
        popover="auto"
        role="dialog"
        aria-label="Choose a time"
        onToggle={(event) => setOpen(event.newState === 'open')}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            popup.current?.hidePopover();
            trigger.current?.focus();
          } else if (event.key === 'Enter') {
            event.preventDefault();
            done();
          }
        }}
      >
        <div className="time-picker-heading">
          <span className="date-picker-icon">
            <Icon name="clock" size={20} />
          </span>
          <strong>Choose a time</strong>
        </div>
        <div className="time-picker-inputs">
          <label>
            Hour
            <input
              aria-label="Hour"
              type="number"
              min={1}
              max={12}
              value={hour}
              onChange={(event) => setHour(event.target.value)}
            />
          </label>
          <label>
            Minute
            <input
              aria-label="Minute"
              type="number"
              min={0}
              max={59}
              value={minute}
              onChange={(event) => setMinute(event.target.value)}
            />
          </label>
        </div>
        <div
          className="time-picker-period selection-tags"
          aria-label="Time period"
        >
          {['AM', 'PM'].map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={period === item}
              onClick={() => setPeriod(item)}
            >
              {item}
            </button>
          ))}
        </div>
        <div className="date-picker-actions">
          <button
            type="button"
            onClick={() => {
              setValue('');
              setHour('12');
              setMinute('00');
              setPeriod('PM');
              popup.current?.hidePopover();
              trigger.current?.focus();
            }}
          >
            Clear time
          </button>
          <button
            type="button"
            className="date-picker-done"
            disabled={!valid}
            onClick={done}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
