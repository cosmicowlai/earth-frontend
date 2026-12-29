import { useEffect, useId, useState, type ReactNode } from 'react';
import { Icon } from '../../components/Icon';
import { aroundYouParams, hasSearchCenter } from '../search/publisher-distance';
import { useAuth } from './auth-context';
import { api, errorMessage } from './http';
import type { DeviceLocation } from './use-device-location';

export function AroundYou<T>({
  resource,
  deviceLocation,
  mobileLayout,
  refresh,
  renderCard,
  onSeeAll,
  onExpandSearch,
  hideWhenEmpty = false,
  emptyContent,
}: {
  resource: 'trips' | 'quickies';
  deviceLocation: DeviceLocation;
  mobileLayout: boolean;
  refresh: number;
  renderCard: (plan: T) => ReactNode;
  onSeeAll: () => void;
  onExpandSearch?: () => void;
  hideWhenEmpty?: boolean;
  emptyContent?: ReactNode;
}) {
  const { user } = useAuth();
  const heading = useId();
  const url = `/${resource}?${aroundYouParams(deviceLocation)}`;
  const [response, setResponse] = useState<{
    url: string;
    plans?: T[];
    error?: string;
  }>();
  const current = response?.url === url ? response : undefined;
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void api<T[]>(url, { signal: controller.signal })
      .then((plans) => {
        if (!controller.signal.aborted) setResponse({ url, plans });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted)
          setResponse({ url, error: errorMessage(error) });
      });
    return () => controller.abort();
  }, [url, user?.id, refresh, retry]);

  const plans = current?.plans;
  if (hideWhenEmpty && !plans?.length) return null;
  const visible = plans?.slice(0, mobileLayout ? 5 : 14);
  return (
    <section className="around-you" aria-labelledby={heading}>
      <div className="feed-heading">
        <h2 id={heading}>Around you</h2>
        {Boolean(plans?.length) && (
          <button type="button" className="text-button" onClick={onSeeAll}>
            See all <Icon name="arrow" />
          </button>
        )}
        {plans?.length === 0 && onExpandSearch && (
          <button
            type="button"
            className="text-button"
            onClick={onExpandSearch}
          >
            Expand search <Icon name="arrow" />
          </button>
        )}
      </div>
      <div>
        {!current ? (
          <p role="status">Finding plans around you…</p>
        ) : current.error ? (
          <p className="trip-error" role="alert">
            {current.error}{' '}
            <button
              type="button"
              className="text-button"
              onClick={() => setRetry((value) => value + 1)}
            >
              Try again
            </button>
          </p>
        ) : !plans?.length ? (
          <div className="trip-empty">
            {emptyContent ?? (
              <>
                <h3>No plans around you yet.</h3>
                <p>
                  {hasSearchCenter(deviceLocation)
                    ? 'Check back for new plans from nearby publishers.'
                    : 'Use your current location or choose a city to find plans around you.'}
                </p>
              </>
            )}
          </div>
        ) : (
          <div className="discovery-groups">
            <div className="trip-grid">{visible?.map(renderCard)}</div>
          </div>
        )}
      </div>
    </section>
  );
}
