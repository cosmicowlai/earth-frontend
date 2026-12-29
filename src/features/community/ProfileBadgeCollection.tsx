import { useEffect, useRef } from 'react';
import { modalDismissProps } from '../../components/modal-dismiss';
import { TravelAward, type TravelBadge } from '../../components/TravelAward';

export function ProfileBadgeCollection({
  badges,
  onClose,
}: {
  badges: TravelBadge[];
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="profile-collection-dialog profile-badges-dialog"
      aria-label="Collected travel badges"
      onClose={onClose}
      {...modalDismissProps()}
    >
      <header>
        <div>
          <h2>Collected badges</h2>
          <small>{badges.length} earned</small>
        </div>
        <button
          type="button"
          autoFocus
          className="collection-close"
          aria-label="Close collected badges"
          onClick={() => dialog.current?.close()}
        >
          ×
        </button>
      </header>
      <ul className="travel-badge-grid">
        {badges.map((badge) => (
          <li key={badge.id}>
            <TravelAward badge={badge} />
            <strong>{badge.name}</strong>
            <small>
              {badge.completedTripsRequired} completed{' '}
              {badge.completedTripsRequired === 1 ? 'trip' : 'trips'}
            </small>
          </li>
        ))}
      </ul>
    </dialog>
  );
}
