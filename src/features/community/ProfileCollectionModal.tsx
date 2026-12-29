import { ReportContent } from './ReportContent';
import { avatarStyle } from '../../components/avatar-color';
import { modalDismissProps } from '../../components/modal-dismiss';
import { useEffect, useRef, useState } from 'react';
import { Icon } from '../../components/Icon';
import { ClampedText } from './ClampedText';
import type { CompletedTrip } from './CompletedTrips';
import type { Review } from './ProfileReviews';
import { memberTenure, reviewAge } from './review-dates';
import { api, errorMessage } from './http';

type Props = {
  profileId: string;
  kind: 'reviews' | 'completed-trips';
  total: number;
  onClose: () => void;
  onTrip: (id: string) => void;
  onProfile: (id: string) => void;
};
export function ProfileCollectionModal({
  profileId,
  kind,
  total,
  onClose,
  onTrip,
  onProfile,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const window = useRef<HTMLDivElement>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState(0);
  const [items, setItems] = useState<(Review | CompletedTrip)[]>([]);
  const [nextOffset, setNextOffset] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    api<{
      reviews?: Review[];
      trips?: CompletedTrip[];
      nextOffset: number | null;
    }>(`/profiles/${profileId}/${kind}?offset=${offset}&limit=10`, {
      signal: controller.signal,
    })
      .then((page) => {
        setItems(page.reviews ?? page.trips ?? []);
        setNextOffset(page.nextOffset);
        setLoading(false);
        window.current?.scrollTo({ top: 0 });
      })
      .catch((failure) => {
        if (!controller.signal.aborted) {
          setError(errorMessage(failure));
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [profileId, kind, offset, attempt]);
  function goTo(next: number) {
    setLoading(true);
    setError('');
    setItems([]);
    setNextOffset(null);
    setOffset(next);
  }
  useEffect(() => {
    if (loading || error || nextOffset === null || !sentinel.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && (window.current?.scrollTop ?? 0) > 0)
          goTo(nextOffset);
      },
      { root: window.current },
    );
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [loading, error, nextOffset]);
  return (
    <dialog
      ref={dialog}
      className="profile-collection-dialog"
      aria-label={
        kind === 'reviews' ? 'All traveler reviews' : 'All completed adventures'
      }
      onClose={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      {...modalDismissProps()}
    >
      <header>
        <div>
          <h2>
            {kind === 'reviews'
              ? 'Words from travel companions'
              : 'Completed adventures'}
          </h2>
          <small>
            {total} {kind === 'reviews' ? 'reviews' : 'trips'}
          </small>
        </div>
        <button
          autoFocus
          className="collection-close"
          aria-label="Close list"
          onClick={onClose}
        >
          ×
        </button>
      </header>
      <div
        className="profile-collection-window"
        ref={window}
        aria-busy={loading}
        tabIndex={0}
      >
        {loading && (
          <p role="status">
            Loading {kind === 'reviews' ? 'reviews' : 'trips'}…
          </p>
        )}
        {error && (
          <div role="alert">
            <p>{error}</p>
            <button
              onClick={() => {
                setLoading(true);
                setError('');
                setAttempt((value) => value + 1);
              }}
            >
              Try again.
            </button>
          </div>
        )}
        <div className="profile-collection-list">
          {items.map((item) =>
            'rating' in item ? (
              <article key={item.id}>
                <button
                  className="review-profile-link"
                  onClick={() => {
                    onClose();
                    onProfile(item.authorId);
                  }}
                >
                  <span className="review-person">
                    {item.authorPhoto ? (
                      <img src={item.authorPhoto} alt="" loading="lazy" />
                    ) : (
                      <span
                        className="avatar"
                        style={avatarStyle(item.authorName)}
                      >
                        {item.authorName[0]}
                      </span>
                    )}
                    <span>
                      <strong>{item.authorName.split(' ')[0]}</strong>
                      <small>{memberTenure(item.authorJoinedAt)}</small>
                    </span>
                  </span>
                </button>
                <div className="review-meta">
                  <span aria-label={`${item.rating} out of 5 stars`}>
                    {'★'.repeat(item.rating)}
                    {'☆'.repeat(5 - item.rating)}
                  </span>{' '}
                  · {reviewAge(item.createdAt)}
                </div>
                <ClampedText text={item.text} lines={2} />
                <div className="collection-review-footer">
                  <small className="collection-trip-caption">
                    Shared trip: {item.tripTitle}
                  </small>
                  <ReportContent kind="reviews" id={item.id} label="review" />
                </div>
              </article>
            ) : (
              <button
                className="collection-trip"
                key={item.id}
                onClick={() => {
                  onClose();
                  onTrip(item.id);
                }}
              >
                {item.photo ? (
                  <img src={item.photo} alt="" loading="lazy" />
                ) : (
                  <Icon name="globe" />
                )}
                <span>
                  <strong>{item.title}</strong>
                  <small>
                    {item.location} ·{' '}
                    {new Date(`${item.endDate}T00:00:00Z`).toLocaleDateString(
                      undefined,
                      { month: 'short', year: 'numeric', timeZone: 'UTC' },
                    )}
                  </small>
                </span>
                <Icon name="arrow" />
              </button>
            ),
          )}
        </div>
        {!loading && !error && items.length === 0 && (
          <p>No {kind === 'reviews' ? 'reviews' : 'completed trips'} yet.</p>
        )}
        {!loading && !error && nextOffset !== null && (
          <div className="collection-sentinel" ref={sentinel}>
            <button onClick={() => goTo(nextOffset)}>Load next 10</button>
          </div>
        )}
      </div>
      <footer>
        <span aria-live="polite">
          {loading
            ? 'Loading…'
            : items.length
              ? `${offset + 1}–${offset + items.length} of ${total}`
              : 'No items'}
        </span>
        <div>
          <button
            disabled={loading || offset === 0}
            onClick={() => goTo(Math.max(0, offset - 10))}
          >
            Previous
          </button>
          <button
            disabled={loading || nextOffset === null}
            onClick={() => nextOffset !== null && goTo(nextOffset)}
          >
            Next
          </button>
        </div>
      </footer>
    </dialog>
  );
}
