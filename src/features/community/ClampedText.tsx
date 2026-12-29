import { useEffect, useRef, useState, type CSSProperties } from 'react';

export function ClampedText({
  text,
  lines,
  onMore,
}: {
  text: string;
  lines: number;
  onMore?: () => void;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [overflow, setOverflow] = useState(false);
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => {
      const lineHeight = parseFloat(getComputedStyle(element).lineHeight);
      setOverflow(element.scrollHeight > lineHeight * lines + 1);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    void document.fonts.ready.then(measure);
    return () => observer.disconnect();
  }, [text, lines]);
  return (
    <div className="clamped-copy">
      <span
        ref={ref}
        className={expanded ? 'clamped-text expanded' : 'clamped-text'}
        style={{ '--clamp-lines': lines } as CSSProperties}
      >
        {text}
      </span>
      {(overflow || expanded) && (
        <button
          className="review-more"
          aria-expanded={onMore ? undefined : expanded}
          onClick={() => (onMore ? onMore() : setExpanded(!expanded))}
        >
          {expanded ? 'Less' : 'More'}
        </button>
      )}
    </div>
  );
}
