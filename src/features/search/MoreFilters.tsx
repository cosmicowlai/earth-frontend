import { useEffect, useRef, type ReactNode } from 'react';
import { Icon } from '../../components/Icon';

export function MoreFilters({
  children,
  focusRadius = false,
}: {
  children: ReactNode;
  focusRadius?: boolean;
}) {
  const details = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const panel = details.current;
    if (!focusRadius || !panel) return;
    panel.open = true;
    let cancelled = false;
    const frame = requestAnimationFrame(async () => {
      const reveal = panel.querySelector('.more-filters-reveal');
      await Promise.allSettled(
        (reveal?.getAnimations() ?? []).map((animation) => animation.finished),
      );
      if (cancelled || !panel.open) return;

      const radius = panel.querySelector<HTMLInputElement>(
        '.radius-filter input',
      );
      radius?.focus({ preventScroll: true });
      radius?.scrollIntoView({ block: 'center', inline: 'nearest' });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [focusRadius]);
  return (
    <details ref={details} className="more-filters">
      <summary>
        <Icon name="filters" />
        More Filters
        <span aria-hidden="true" className="more-filters-chevron" />
      </summary>
      <div className="more-filters-reveal">
        <div>
          <div className="more-filters-content">{children}</div>
        </div>
      </div>
    </details>
  );
}
