import { ReportContent } from './ReportContent';
import { avatarStyle } from '../../components/avatar-color';
import { modalDismissProps } from '../../components/modal-dismiss';
import { useTouchHighlight } from './useTouchHighlight';
import { ClampedText } from './ClampedText';
import { reviewAge, memberTenure } from './review-dates';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, errorMessage } from './http';

export type Review = {
  id: string;
  authorId: string;
  authorName: string;
  authorPhoto: string | null;
  authorJoinedAt: string | null;
  rating: number;
  text: string;
  createdAt: string;
  tripTitle: string;
};

export function Identity({ review }: { review: Review }) {
  return (
    <span className="review-person">
      {review.authorPhoto ? (
        <img src={review.authorPhoto} alt="" loading="lazy" />
      ) : (
        <span
          className="avatar"
          style={avatarStyle(review.authorName)}
          aria-hidden="true"
        >
          {review.authorName.slice(0, 1)}
        </span>
      )}
      <span>
        <strong>{review.authorName.trim().split(/\s+/)[0]}</strong>
        <small>{memberTenure(review.authorJoinedAt)}</small>
      </span>
    </span>
  );
}
export function ProfileReviews({
  profileId,
  initialReviews,
  total,
  onProfile,
}: {
  profileId: string;
  initialReviews: Review[];
  total: number;
  onProfile: (id: string) => void;
}) {
  const touchHighlight = useTouchHighlight();
  const [reviews, setReviews] = useState(initialReviews);
  const [hasMore, setHasMore] = useState(initialReviews.length < total);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [active, setActive] = useState<number | null>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const lock = useRef(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const loadMore = useCallback(async () => {
    if (lock.current || !hasMore) return;
    lock.current = true;
    setLoading(true);
    setError('');
    try {
      const page = await api<{ reviews: Review[]; nextOffset: number | null }>(
        `/profiles/${profileId}/reviews?offset=${reviews.length}`,
      );
      if (alive.current) {
        setReviews((previous) => [
          ...previous,
          ...page.reviews.filter(
            (item) => !previous.some((old) => old.id === item.id),
          ),
        ]);
        setHasMore(page.nextOffset !== null);
        return page.reviews.length > 0;
      }
    } catch (failure) {
      if (alive.current) setError(errorMessage(failure));
    } finally {
      lock.current = false;
      if (alive.current) setLoading(false);
    }
  }, [hasMore, profileId, reviews.length]);
  useEffect(() => {
    if (!hasMore || error || !sentinel.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) void loadMore();
      },
      { rootMargin: '0px' },
    );
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [hasMore, error, loadMore]);
  useEffect(() => {
    if (active !== null && !dialog.current?.open) dialog.current?.showModal();
    if (active === null && dialog.current?.open) dialog.current.close();
    text.current?.scrollTo({ top: 0 });
  }, [active]);
  const selected = active === null ? null : reviews[active];
  return (
    <>
      <div
        className="profile-reviews profile-card-window"
        {...touchHighlight}
        aria-label="Traveler reviews"
      >
        {reviews.map((review, index) => (
          <article
            data-touch-highlight
            key={review.id}
            className={active === index ? 'is-selected' : undefined}
          >
            <button
              className="review-card-open"
              onClick={() => setActive(index)}
              aria-label={`Read ${review.authorName.split(' ')[0]}'s review`}
            >
              <Identity review={review} />
              <span className="review-meta">
                <span aria-label={`${review.rating} out of 5 stars`}>
                  {'★'.repeat(review.rating)}
                  {'☆'.repeat(5 - review.rating)}
                </span>{' '}
                · {reviewAge(review.createdAt)}
              </span>
            </button>
            <ClampedText
              text={review.text}
              lines={2}
              onMore={() => setActive(index)}
            />
          </article>
        ))}
        {hasMore && (
          <div className="review-load" ref={sentinel}>
            <button onClick={() => void loadMore()} disabled={loading}>
              {loading
                ? 'Loading reviews…'
                : error
                  ? 'Retry loading reviews'
                  : 'More reviews'}
            </button>
          </div>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      <dialog
        className="review-dialog"
        aria-label="Traveler review"
        ref={dialog}
        onClose={(event) => {
          if (event.target === event.currentTarget) setActive(null);
        }}
        {...modalDismissProps()}
      >
        {selected && (
          <>
            <header>
              <h2>Traveler review</h2>
              <button
                autoFocus
                aria-label="Close review"
                onClick={() => setActive(null)}
              >
                ×
              </button>
            </header>
            <button
              className="review-profile-link"
              onClick={() => {
                setActive(null);
                onProfile(selected.authorId);
              }}
            >
              <Identity review={selected} />
            </button>
            <div className="review-meta">
              <span aria-label={`${selected.rating} out of 5 stars`}>
                {'★'.repeat(selected.rating)}
                {'☆'.repeat(5 - selected.rating)}
              </span>{' '}
              · {reviewAge(selected.createdAt)}
            </div>
            <div className="review-full-text" ref={text} tabIndex={0}>
              <p>{selected.text}</p>
            </div>
            <footer>
              <small>Shared trip: {selected.tripTitle}</small>
              <ReportContent
                key={selected.id}
                kind="reviews"
                id={selected.id}
                label="review"
              />
            </footer>
          </>
        )}
      </dialog>
    </>
  );
}
