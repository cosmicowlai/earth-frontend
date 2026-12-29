import { readPixelToken } from '../styles/read-pixel-token';
import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type SelectHTMLAttributes,
} from 'react';
import { Icon } from './Icon';

/** Keep native form values and change events while sharing one selection menu. */
export function Select({
  children,
  id,
  className = '',
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  const generatedId = useId();
  const controlId = id || generatedId;
  const native = useRef<HTMLSelectElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const [options, setOptions] = useState<
    {
      value: string;
      label: string;
      selectedLabel: string;
      ariaLabel?: string;
      disabled: boolean;
    }[]
  >([]);
  const [selected, setSelected] = useState('');
  const [label, setLabel] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const typeahead = useRef({ text: '', time: 0 });

  useLayoutEffect(() => {
    const select = native.current!;
    const next = Array.from(select.options, (option) => ({
      value: option.value,
      label: option.text,
      selectedLabel: option.dataset.selectedLabel ?? option.text,
      ariaLabel: option.getAttribute('aria-label') ?? undefined,
      disabled: option.disabled,
    }));
    setOptions((previous) =>
      JSON.stringify(previous) === JSON.stringify(next) ? previous : next,
    );
    setSelected(select.value);
    const enclosingLabel = select.closest('label')?.cloneNode(true) as
      HTMLElement | undefined;
    enclosingLabel?.querySelector('.uniform-select')?.remove();
    setLabel(enclosingLabel?.textContent?.trim() || 'Choose an option');
  }, [children, props.value, props.defaultValue]);

  useLayoutEffect(() => {
    const form = native.current?.form;
    const reset = () =>
      requestAnimationFrame(() => setSelected(native.current?.value || ''));
    form?.addEventListener('reset', reset);
    return () => form?.removeEventListener('reset', reset);
  }, []);

  function close() {
    popup.current?.hidePopover();
    setOpen(false);
  }

  function show() {
    if (props.disabled) return;
    const button = trigger.current!;
    const menu = popup.current!;
    const rect = button.getBoundingClientRect();
    const inset = readPixelToken(menu, '--popover-viewport-inset');
    const gap = readPixelToken(menu, '--popover-anchor-gap');
    const minHeight = readPixelToken(menu, '--popover-min-height');
    const maxHeight = readPixelToken(menu, '--select-menu-max-height');
    const preferredHeight = readPixelToken(
      menu,
      '--select-menu-preferred-height',
    );
    const below = window.innerHeight - rect.bottom - inset;
    const above = rect.top - inset;
    const placeAbove = below < preferredHeight && above > below;
    const width = Math.min(
      Math.max(rect.width, readPixelToken(menu, '--select-menu-min-width')),
      window.innerWidth - 2 * inset,
    );
    menu.style.width = `${width}px`;
    menu.style.left = `${Math.max(inset, Math.min(rect.left, window.innerWidth - width - inset))}px`;
    menu.style.maxHeight = `${Math.max(minHeight, Math.min(maxHeight, placeAbove ? above : below))}px`;
    menu.style.top = placeAbove ? 'auto' : `${rect.bottom + gap}px`;
    menu.style.bottom = placeAbove
      ? `${window.innerHeight - rect.top + gap}px`
      : 'auto';
    setActive(
      Math.max(
        0,
        options.findIndex((option) => option.value === selected),
      ),
    );
    menu.showPopover();
    setOpen(true);
  }

  function choose(index: number) {
    const option = options[index];
    if (!option || option.disabled) return;
    native.current!.value = option.value;
    setSelected(option.value);
    native.current!.dispatchEvent(new Event('change', { bubbles: true }));
    close();
    trigger.current?.focus();
  }

  useLayoutEffect(() => {
    if (open)
      popup.current
        ?.querySelector(`[data-index="${active}"]`)
        ?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  useLayoutEffect(() => {
    if (!open) return;
    const reposition = () => close();
    const scroll = (event: Event) => {
      if (!popup.current?.contains(event.target as Node)) close();
    };
    window.addEventListener('resize', reposition);
    document.addEventListener('scroll', scroll, true);
    return () => {
      window.removeEventListener('resize', reposition);
      document.removeEventListener('scroll', scroll, true);
    };
  }, [open]);

  return (
    <span className={`uniform-select ${className}`}>
      <select {...props} ref={native} hidden tabIndex={-1} aria-hidden="true">
        {children}
      </select>
      <button
        ref={trigger}
        id={controlId}
        type="button"
        className="uniform-select-control"
        role="combobox"
        aria-label={
          props['aria-label'] ||
          (props['aria-labelledby'] || id ? undefined : label)
        }
        aria-required={props.required || undefined}
        aria-labelledby={props['aria-labelledby']}
        aria-describedby={props['aria-describedby']}
        aria-expanded={open}
        aria-controls={`${controlId}-options`}
        aria-haspopup="listbox"
        aria-activedescendant={
          open ? `${controlId}-option-${active}` : undefined
        }
        disabled={props.disabled}
        onClick={() => (open ? close() : show())}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && open) {
            event.preventDefault();
            event.stopPropagation();
            close();
          } else if (event.key === 'Tab') {
            close();
          } else if (
            ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)
          ) {
            event.preventDefault();
            if (!open) {
              show();
              return;
            }
            const enabled = options
              .map((option, index) => (option.disabled ? -1 : index))
              .filter((index) => index >= 0);
            const position = enabled.indexOf(active);
            setActive(
              event.key === 'Home'
                ? enabled[0]!
                : event.key === 'End'
                  ? enabled.at(-1)!
                  : enabled[
                      (position +
                        (event.key === 'ArrowDown' ? 1 : -1) +
                        enabled.length) %
                        enabled.length
                    ]!,
            );
          } else if ((event.key === 'Enter' || event.key === ' ') && open) {
            event.preventDefault();
            choose(active);
          } else if (
            event.key.length === 1 &&
            !event.ctrlKey &&
            !event.metaKey &&
            event.key !== ' '
          ) {
            const now = Date.now();
            typeahead.current = {
              text:
                (now - typeahead.current.time < 700
                  ? typeahead.current.text
                  : '') + event.key.toLowerCase(),
              time: now,
            };
            const index = options.findIndex(
              (option) =>
                !option.disabled &&
                option.label.toLowerCase().startsWith(typeahead.current.text),
            );
            if (index >= 0) {
              if (!open) show();
              setActive(index);
            }
          }
        }}
      >
        <span>
          {options.find((option) => option.value === selected)?.selectedLabel ||
            '\u00a0'}
        </span>
        <Icon name="chevron" size={16} />
      </button>
      <div
        ref={popup}
        id={`${controlId}-options`}
        className="uniform-select-menu"
        popover="auto"
        role="listbox"
        aria-label={props['aria-label'] || label}
        onToggle={(event) => setOpen(event.newState === 'open')}
        onPointerDown={(event) => event.preventDefault()}
      >
        {options.map((option, index) => (
          <div
            key={`${option.value}-${index}`}
            id={`${controlId}-option-${index}`}
            role="option"
            aria-label={option.ariaLabel}
            aria-selected={selected === option.value}
            aria-disabled={option.disabled || undefined}
            data-index={index}
            data-active={active === index}
            onPointerMove={() => !option.disabled && setActive(index)}
            onClick={() => choose(index)}
          >
            <span>{option.label}</span>
            {selected === option.value && <span aria-hidden="true">✓</span>}
          </div>
        ))}
      </div>
    </span>
  );
}
