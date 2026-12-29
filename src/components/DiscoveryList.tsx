import { useEffect, useRef, useState, type ReactNode } from 'react';

const batchSize = 6;

export function DiscoveryList({ cards }: { cards: ReactNode[] }) {
  const [limit, setLimit] = useState(batchSize);
  const sentinel = useRef<HTMLDivElement>(null);
  const hasMore = cards.length > limit;

  useEffect(() => {
    const element = sentinel.current;
    if (!element || !hasMore) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        setLimit(limit + batchSize);
      },
      { rootMargin: '200px 0px' },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [hasMore, limit]);

  return (
    <>
      <div className="trip-grid">{cards.slice(0, limit)}</div>
      {hasMore && <div ref={sentinel} aria-hidden="true" />}
    </>
  );
}
