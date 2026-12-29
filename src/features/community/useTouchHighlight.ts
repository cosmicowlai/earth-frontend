import { useEffect, useRef, type PointerEvent } from 'react';

/** Press feedback ends when a touch turns into scrolling or is cancelled. */
export function useTouchHighlight() {
  const press = useRef<{
    element: HTMLElement;
    x: number;
    y: number;
    id: number;
  } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  function clear() {
    clearTimeout(timer.current);
    press.current?.element.classList.remove('is-touch-pressed');
    press.current = null;
  }
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      press.current?.element.classList.remove('is-touch-pressed');
    },
    [],
  );
  return {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (event.pointerType === 'mouse') return;
      clear();
      const element = (event.target as HTMLElement).closest<HTMLElement>(
        '[data-touch-highlight]',
      );
      if (!element || !event.currentTarget.contains(element)) return;
      press.current = {
        element,
        x: event.clientX,
        y: event.clientY,
        id: event.pointerId,
      };
      element.classList.add('is-touch-pressed');
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const current = press.current;
      if (
        current?.id === event.pointerId &&
        Math.hypot(event.clientX - current.x, event.clientY - current.y) > 8
      )
        clear();
    },
    onPointerUp() {
      timer.current = setTimeout(clear, 120);
    },
    onPointerCancel: clear,
    onPointerLeave: clear,
    onScrollCapture: clear,
  };
}
