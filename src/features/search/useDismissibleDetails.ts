import { useEffect, type RefObject } from 'react';
export function useDismissibleDetails(
  ref: RefObject<HTMLDetailsElement | null>,
) {
  useEffect(() => {
    const dismiss = (event: Event) => {
      const element = ref.current;
      if (
        element?.open &&
        event.target instanceof Node &&
        !element.contains(event.target)
      )
        element.open = false;
    };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
    };
  }, [ref]);
}
