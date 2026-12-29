import { useId, useState, type FormEvent } from 'react';

type Field = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

function fieldMessage(field: Field) {
  const { validity } = field;
  if (validity.valueMissing) return 'This field is required.';
  if (validity.tooShort)
    return `Enter at least ${field.getAttribute('minlength')} characters.`;
  if (validity.tooLong)
    return `Enter no more than ${field.getAttribute('maxlength')} characters.`;
  if (validity.rangeUnderflow)
    return `Enter ${field.getAttribute('min')} or more.`;
  if (validity.rangeOverflow)
    return `Enter ${field.getAttribute('max')} or less.`;
  if (validity.badInput || validity.stepMismatch)
    return 'Enter a valid number.';
  if (validity.typeMismatch && field.type === 'email')
    return 'Enter a valid email address.';
  if (validity.customError) return field.validationMessage;
  if (validity.patternMismatch && field.inputMode === 'numeric')
    return 'Use the format YYYY-MM-DD.';
  return 'Enter a valid value.';
}

export function useInlineValidation() {
  const id = useId();
  const [errors, setErrors] = useState<Record<string, string>>({});

  function focus(field: Field) {
    if (field.closest('[inert]')) {
      // The optional section's invalid handler opens it and moves focus.
      field.dispatchEvent(new Event('invalid', { cancelable: true }));
    } else {
      field.focus();
    }
  }

  function validate(form: HTMLFormElement) {
    const invalid = Array.from(form.elements).filter(
      (field): field is Field =>
        (field instanceof HTMLInputElement ||
          field instanceof HTMLTextAreaElement ||
          field instanceof HTMLSelectElement) &&
        !!field.name &&
        field.willValidate &&
        !field.validity.valid,
    );
    setErrors(
      Object.fromEntries(
        invalid.map((field) => [field.name, fieldMessage(field)]),
      ),
    );
    if (invalid[0]) focus(invalid[0]);
    return invalid.length === 0;
  }

  function showError(form: HTMLFormElement, name: string, message: string) {
    setErrors((current) => ({ ...current, [name]: message }));
    const field = form.elements.namedItem(name);
    if (
      field instanceof HTMLInputElement ||
      field instanceof HTMLTextAreaElement ||
      field instanceof HTMLSelectElement
    )
      focus(field);
  }

  function clear(name: string) {
    setErrors((current) => {
      if (!current[name]) return current;
      const next = { ...current };
      delete next[name];
      return next;
    });
  }

  return {
    validate,
    showError,
    clear,
    reset: () => setErrors({}),
    onInput: (event: FormEvent<HTMLFormElement>) => {
      const field = event.target;
      if (
        field instanceof HTMLInputElement ||
        field instanceof HTMLTextAreaElement ||
        field instanceof HTMLSelectElement
      )
        clear(field.name);
    },
    props: (name: string, description?: string) => ({
      'aria-invalid': errors[name] ? true : undefined,
      'aria-describedby':
        [description, errors[name] ? `${id}-${name}` : undefined]
          .filter(Boolean)
          .join(' ') || undefined,
    }),
    message: (name: string) =>
      errors[name] ? (
        <span
          id={`${id}-${name}`}
          className="trip-error form-field-error"
          role="alert"
        >
          {errors[name]}
        </span>
      ) : null,
  };
}
