import {
  Children,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Icon } from './Icon';

function currentCard(track: HTMLDivElement) {
  return Array.from(track.children).findIndex(
    (card) =>
      card instanceof HTMLElement &&
      card.offsetLeft + card.offsetWidth / 2 >= track.scrollLeft,
  );
}

function scrollToCard(
  track: HTMLDivElement,
  index: number,
  behavior: ScrollBehavior,
) {
  const card = track.children[index];
  if (card instanceof HTMLElement)
    track.scrollTo({ left: card.offsetLeft, behavior });
}

export function DiscoveryRow({
  label,
  children,
  carousel = false,
}: {
  label: string;
  children: ReactNode;
  carousel?: boolean;
}) {
  const id = useId();
  const row = useRef<HTMLDivElement>(null);
  const lastScroll = useRef(0);
  const [activeCard, setActiveCard] = useState(0);
  const [edges, setEdges] = useState({ start: true, end: true });

  useEffect(() => {
    const element = row.current;
    if (!element) return;
    function updateEdges() {
      if (!element) return;
      const { scrollLeft, scrollWidth, clientWidth } = element;
      if (carousel) setActiveCard(Math.max(0, currentCard(element)));
      const start = scrollLeft <= 1;
      const end = scrollWidth - clientWidth - scrollLeft <= 1;
      setEdges((previous) =>
        previous.start === start && previous.end === end
          ? previous
          : { start, end },
      );
    }
    updateEdges();
    function onScroll() {
      lastScroll.current = performance.now();
      updateEdges();
    }
    element.addEventListener('scroll', onScroll, { passive: true });
    const observer = new ResizeObserver(updateEdges);
    observer.observe(element);
    return () => {
      observer.disconnect();
      element.removeEventListener('scroll', onScroll);
    };
  }, [carousel, children]);

  useEffect(() => {
    const track = row.current;
    if (!carousel || !track) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const interval = window.setInterval(() => {
      if (
        motion.matches ||
        document.hidden ||
        track.parentElement?.matches(':focus-within, :active') ||
        performance.now() - lastScroll.current < 5000
      ) {
        return;
      }
      const count = track.children.length;
      if (count < 2) return;
      const next = (currentCard(track) + 1) % count;
      scrollToCard(track, next, next === 0 ? 'instant' : 'smooth');
    }, 6000);
    return () => window.clearInterval(interval);
  }, [carousel]);

  function scroll(direction: number) {
    const element = row.current;
    if (!element) return;
    element.scrollBy({
      left: element.clientWidth * direction,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    });
  }

  const hasOverflow = !edges.start || !edges.end;

  return (
    <div className="discovery-row">
      <div id={id} ref={row} className="discovery-row-track">
        {children}
      </div>
      {carousel && hasOverflow && (
        <div
          className="discovery-carousel-dots"
          role="group"
          aria-label={label}
        >
          {Children.map(children, (_, index) => (
            <button
              type="button"
              className="discovery-carousel-dot"
              aria-label={`Show card ${index + 1} of ${Children.count(children)}`}
              aria-controls={id}
              aria-current={index === activeCard ? 'true' : undefined}
              onClick={() => {
                if (!row.current) return;
                scrollToCard(
                  row.current,
                  index,
                  window.matchMedia('(prefers-reduced-motion: reduce)').matches
                    ? 'instant'
                    : 'smooth',
                );
              }}
            />
          ))}
        </div>
      )}
      {!carousel && hasOverflow && (
        <>
          <button
            type="button"
            className="discovery-row-arrow discovery-row-arrow-previous"
            aria-label={`Scroll ${label} left`}
            aria-controls={id}
            aria-disabled={edges.start}
            onClick={() => !edges.start && scroll(-1)}
          >
            <Icon name="chevron" size={18} />
          </button>
          <button
            type="button"
            className="discovery-row-arrow discovery-row-arrow-next"
            aria-label={`Scroll ${label} right`}
            aria-controls={id}
            aria-disabled={edges.end}
            onClick={() => !edges.end && scroll(1)}
          >
            <Icon name="chevron" size={18} />
          </button>
        </>
      )}
    </div>
  );
}
