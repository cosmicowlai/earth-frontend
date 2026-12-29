import { createPortal } from 'react-dom';

export function MobilePageTitle({
  title,
  slot,
}: {
  title: string;
  slot?: HTMLElement | null;
}) {
  const heading = (
    <h1 className="mobile-page-title" title={title}>
      {title}
    </h1>
  );
  if (slot === undefined) return heading;
  return slot ? createPortal(heading, slot) : null;
}
