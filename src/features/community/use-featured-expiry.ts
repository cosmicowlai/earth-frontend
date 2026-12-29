import { useEffect, useState } from 'react';

export function useFeaturedExpiry(
  plans: { boostedUntil?: number | null }[] | null,
) {
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const expirations = plans?.flatMap(({ boostedUntil }) =>
      boostedUntil == null ? [] : [boostedUntil],
    );
    if (!expirations?.length) return;
    const timer = window.setTimeout(
      () => setRevision((value) => value + 1),
      Math.max(1000, Math.min(...expirations) - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, [plans]);
  return revision;
}
