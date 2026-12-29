import { useEffect, useState } from 'react';
import { useAuth } from './auth-context';
import { api, errorMessage } from './http';
import { TripCard } from '../trips/TripCard';
import type { Trip } from '../trips/api';
import { QuickieCard } from '../quickies/QuickieCard';
import type { Quickie } from '../quickies/quickie';

const categories = {
  published: {
    label: 'Published',
    emptyTitle: 'Your next trip starts with a plan.',
    emptyDetails: 'Publish your first trip to meet travelers heading your way.',
  },
  joined: {
    label: 'Joined',
    emptyTitle: 'Good company is worth finding.',
    emptyDetails: 'Accepted travel requests will appear here.',
  },
  requested: {
    label: 'Requested',
    emptyTitle: 'No pending requests.',
    emptyDetails:
      'When you request to join a plan, it will appear here until the host responds.',
  },
};

export type PlanCategory = keyof typeof categories;
type PlanLists = Record<PlanCategory, Trip[]> & {
  requestedQuickies: Quickie[];
};

export function Plans({
  refresh,
  tab,
  onTabChange,
  onOpen,
  onOpenQuickie,
  onProfile,
}: {
  refresh: number;
  tab: PlanCategory;
  onTabChange: (tab: PlanCategory) => void;
  onOpenQuickie: (quickie: Quickie) => void;
  onOpen: (id: string) => void;
  onProfile: (id: string) => void;
}) {
  const { user, requireLogin } = useAuth();
  const [data, setData] = useState<PlanLists | null>(null);
  const quickies = tab === 'requested' ? (data?.requestedQuickies ?? []) : [];
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    api<PlanLists>('/plans', {
      signal: controller.signal,
    })
      .then((plans) => {
        setData(plans);
        setError('');
      })
      .catch((error) => {
        if (!controller.signal.aborted) setError(errorMessage(error));
      });
    return () => controller.abort();
  }, [user, refresh, reload]);
  return (
    <section className="plans-section discovery-groups">
      <header className="together-header">
        <h2>Good things ahead.</h2>
        <p>The plans you’ve made. The people you’re going with.</p>
        {user && (
          <div
            className="plan-switch selection-tags"
            aria-label="Plan categories"
          >
            {(Object.keys(categories) as PlanCategory[]).map((category) => (
              <button
                key={category}
                aria-pressed={tab === category}
                onClick={() => onTabChange(category)}
              >
                {categories[category].label}{' '}
                {data
                  ? `(${data[category].length + (category === 'requested' ? data.requestedQuickies.length : 0)})`
                  : ''}
              </button>
            ))}
          </div>
        )}
      </header>
      {!user ? (
        <div className="trip-empty">
          <h3>A place for all your adventures.</h3>
          <p>Log in to see your published, joined, and requested plans.</p>
          <button
            className="trip-primary"
            onClick={() => requireLogin(() => {})}
          >
            Log in
          </button>
        </div>
      ) : (
        <>
          {error && (
            <p role="alert" className="trip-error">
              {error}{' '}
              <button
                className="text-button"
                onClick={() => setReload((value) => value + 1)}
              >
                Try again.
              </button>
            </p>
          )}
          {!data ? (
            error ? null : (
              <p role="status">Loading your plans…</p>
            )
          ) : data[tab].length || quickies.length ? (
            <div className="trip-grid">
              {data[tab].map((trip) => (
                <TripCard
                  key={trip.id}
                  trip={trip}
                  onOpen={onOpen}
                  onProfile={onProfile}
                  onUpdate={(updated) =>
                    setData((current) =>
                      current
                        ? {
                            ...current,
                            requested: current.requested.map((item) =>
                              item.id === updated.id ? updated : item,
                            ),
                            published: current.published.map((item) =>
                              item.id === updated.id ? updated : item,
                            ),
                            joined: current.joined.map((item) =>
                              item.id === updated.id ? updated : item,
                            ),
                          }
                        : current,
                    )
                  }
                />
              ))}
              {quickies.map((quickie) => (
                <QuickieCard
                  key={quickie.id}
                  item={quickie}
                  onOpen={() => onOpenQuickie(quickie)}
                  onProfile={onProfile}
                />
              ))}
            </div>
          ) : (
            <div className="trip-empty">
              <h3>{categories[tab].emptyTitle}</h3>
              <p>{categories[tab].emptyDetails}</p>
            </div>
          )}
        </>
      )}
    </section>
  );
}
