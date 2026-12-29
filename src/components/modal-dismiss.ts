import type { MouseEvent, PointerEvent, SyntheticEvent } from 'react';

/** A backdrop click targets the dialog but falls outside its actual rectangle. */
export function modalDismissProps(disabled = false) {
  let startedOutside = false;
  const outside = (
    event: MouseEvent<HTMLDialogElement> | PointerEvent<HTMLDialogElement>,
  ) => {
    if (event.target !== event.currentTarget) return false;
    const rect = event.currentTarget.getBoundingClientRect();
    return (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    );
  };
  return {
    onPointerDown(event: PointerEvent<HTMLDialogElement>) {
      startedOutside = event.button === 0 && outside(event);
    },
    onClick(event: MouseEvent<HTMLDialogElement>) {
      if (!disabled && startedOutside && outside(event))
        event.currentTarget.close();
      startedOutside = false;
    },
    onCancel(event: SyntheticEvent<HTMLDialogElement>) {
      if (event.target !== event.currentTarget) return;
      event.preventDefault();
      if (!disabled) event.currentTarget.close();
    },
  };
}
