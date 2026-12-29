import { useTouchHighlight } from './useTouchHighlight';
import { useEffect, useRef, useState } from 'react';
import { api, errorMessage } from './http';
export type CompletedTrip = {
  id: string;
  title: string;
  location: string;
  endDate: string;
  photo: string | null;
};
export function CompletedTrips({
  profileId,
  initial,
  total,
  onTrip,
}: {
  profileId: string;
  initial: CompletedTrip[];
  total: number;
  onTrip: (id: string) => void;
}) {
  const touchHighlight = useTouchHighlight();
  const [trips, setTrips] = useState(initial);
  const [more, setMore] = useState(initial.length < total);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const sentinel = useRef<HTMLDivElement>(null);
  const lock = useRef(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  async function load() {
    if (lock.current || !more) return;
    lock.current = true;
    setLoading(true);
    setError('');
    try {
      const page = await api<{
        trips: CompletedTrip[];
        nextOffset: number | null;
      }>(`/profiles/${profileId}/completed-trips?offset=${trips.length}`);
      if (alive.current) {
        setTrips((previous) => [
          ...previous,
          ...page.trips.filter(
            (item) => !previous.some((old) => old.id === item.id),
          ),
        ]);
        setMore(page.nextOffset !== null);
      }
    } catch (failure) {
      if (alive.current) setError(errorMessage(failure));
    } finally {
      lock.current = false;
      if (alive.current) setLoading(false);
    }
  }
  useEffect(() => {
    if (!more || error || !sentinel.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) void load();
    });
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  });
  return (
    <>
      <div
        className="completed-trip-list profile-card-window"
        {...touchHighlight}
        aria-label="Completed adventures"
      >
        {trips.map((trip) => (
          <button
            data-touch-highlight
            key={trip.id}
            onClick={() => onTrip(trip.id)}
          >
            {trip.photo ? (
              <img src={trip.photo} alt="" loading="lazy" />
            ) : (
              <span aria-hidden="true">↗</span>
            )}
            <span>
              <strong>{trip.title}</strong>
              <small>
                {trip.location} ·{' '}
                {new Date(`${trip.endDate}T00:00:00Z`).toLocaleDateString(
                  undefined,
                  { month: 'short', year: 'numeric', timeZone: 'UTC' },
                )}
              </small>
            </span>
          </button>
        ))}
        {more && (
          <div className="review-load" ref={sentinel}>
            <button onClick={() => void load()} disabled={loading}>
              {loading
                ? 'Loading trips…'
                : error
                  ? 'Retry loading trips'
                  : 'More trips'}
            </button>
          </div>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
