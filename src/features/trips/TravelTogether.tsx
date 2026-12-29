import { appendUnique } from '../community/append-unique';
import { MorePlans } from '../community/MorePlans';
import { createPortal } from 'react-dom';
import { MobileBackButton } from '../../components/MobileBackButton';
import { MobilePageTitle } from '../../components/MobilePageTitle';
import { Icon } from '../../components/Icon';
import { useEffect, useState, type SubmitEvent } from 'react';
import { listTrips, errorMessage, type Trip } from './api';
import { TripCard } from './TripCard';
import { useAuth } from '../community/auth-context';
import { AroundYou } from '../community/AroundYou';
import { useFeaturedExpiry } from '../community/use-featured-expiry';
import { SplitSearch } from '../search/SplitSearch';
import { MoreFilters } from '../search/MoreFilters';
import { RadiusFilter } from '../search/RadiusFilter';
import {
  defaultAroundYouRadiusKm,
  publisherDistanceParams,
} from '../search/publisher-distance';
import type { DeviceLocation } from '../community/use-device-location';
import { ResultFilters } from '../search/ResultFilters';
import {
  emptySearchOptions,
  searchParams,
  type SearchOptions,
} from '../search/search-options';

type Props = {
  initialLocation?: string;
  initialOptions?: SearchOptions;
  section?: 'Featured' | 'Around you' | null;
  onSeeAllAround: () => void;
  onBackToDiscover: () => void;
  mobileBackSlot: HTMLElement | null;
  expandRadius?: boolean;
  refresh: number;
  mobileLayout: boolean;
  deviceLocation: DeviceLocation;
  onOpen: (id: string) => void;
  onShare: () => void;
  onProfile: (id: string) => void;
};
export function TravelTogether({
  initialLocation = '',
  initialOptions = emptySearchOptions,
  section = null,
  onSeeAllAround,
  onBackToDiscover,
  mobileBackSlot,
  expandRadius = false,
  refresh,
  mobileLayout,
  deviceLocation,
  onOpen,
  onShare,
  onProfile,
}: Props) {
  const { user } = useAuth();
  const [location, setLocation] = useState(initialLocation);
  const [options, setOptions] = useState(initialOptions);
  const [query, setQuery] = useState(
    searchParams(initialLocation, initialOptions),
  );
  const aroundYou = section === 'Around you';
  const initialRadius = aroundYou ? defaultAroundYouRadiusKm : 0;
  const [radius, setRadius] = useState(initialRadius);
  const [draftRadius, setDraftRadius] = useState(initialRadius);
  const proximityParams = publisherDistanceParams(deviceLocation, radius);
  if (aroundYou) {
    proximityParams.set('aroundYou', 'true');
    proximityParams.set('radiusKm', String(radius));
  }
  const featured = section === 'Featured';
  const proximity = proximityParams.toString();
  const scope = featured
    ? ['featured=true', query && proximity].filter(Boolean).join('&')
    : proximity;
  const submittedFilters = new URLSearchParams(query);
  const searchedCity =
    submittedFilters.get('location') ?? submittedFilters.get('destination');
  const [reload, setReload] = useState(0);
  const [trips, setTrips] = useState<Trip[]>([]);
  const expiration = useFeaturedExpiry(featured ? trips : null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    listTrips([query, scope].filter(Boolean).join('&'), controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setTrips(data);
        setError('');
      })
      .catch((error) => {
        if (!controller.signal.aborted) setError(errorMessage(error));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [query, scope, expiration, refresh, reload, user?.id]);
  function search(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (options.from && options.to && options.from > options.to) {
      setError('Return date must be on or after departure.');
      return;
    }
    if (
      options.minBudget &&
      options.maxBudget &&
      Number(options.minBudget) > Number(options.maxBudget)
    ) {
      setError('Maximum budget must be at least the minimum budget.');
      return;
    }
    if (
      !aroundYou &&
      !location.trim() &&
      !draftRadius &&
      !radius &&
      !Object.entries(options).some(
        ([key, value]) =>
          key !== 'currency' && (Array.isArray(value) ? value.length : value),
      )
    ) {
      setError('Choose at least one filter to search.');
      return;
    }
    setError('');
    setLoading(true);
    setQuery(searchParams(location, options));
    setRadius(draftRadius);
    setReload((value) => value + 1);
  }
  return (
    <section className="travel-together" aria-labelledby="together-heading">
      <h1 id="together-heading" className="sr-only">
        Find trips
      </h1>
      <form
        className="trip-filters"
        role="search"
        aria-label="Search published trips"
        onSubmit={search}
      >
        <div className="hero home-search-anchor">
          <div className="destination-search">
            <SplitSearch
              place={location}
              onPlaceChange={setLocation}
              options={options}
              onOptionsChange={setOptions}
            />
          </div>
        </div>
        <MoreFilters focusRadius={expandRadius}>
          <div className="filter-panel-intro">
            <div>
              <h2>Refine your trip</h2>
              <p>Set your budget, route and travel style.</p>
            </div>
            <span className="filter-panel-mark">
              <Icon name="compass" />
            </span>
          </div>
          <ResultFilters value={options} onChange={setOptions}>
            <RadiusFilter
              radius={draftRadius}
              onChange={setDraftRadius}
              city={deviceLocation.city}
              hasCoordinates={Boolean(deviceLocation.coordinates)}
            />
          </ResultFilters>
          <div className="filter-apply-actions">
            <button type="submit" className="trip-primary apply-filters">
              Apply filters
            </button>
          </div>
          <div className="trip-search-caption">
            <button
              type="button"
              className="text-button"
              onClick={() => {
                setError('');
                setLocation('');
                setOptions(emptySearchOptions);
                setQuery('');
                setDraftRadius(initialRadius);
                setRadius(initialRadius);
                setReload((value) => value + 1);
                setLoading(true);
              }}
            >
              Reset filters
            </button>
          </div>
        </MoreFilters>
      </form>
      {error && (
        <p id="trip-search-error" className="trip-error" role="alert">
          {error}{' '}
          <button
            className="text-button"
            onClick={() => setReload((value) => value + 1)}
          >
            Retry
          </button>
        </p>
      )}
      {mobileBackSlot && (
        <>
          {createPortal(
            <MobileBackButton
              label="Back to Discover"
              onClick={onBackToDiscover}
            />,
            mobileBackSlot,
          )}
          <MobilePageTitle
            title={section ?? 'Discover'}
            slot={mobileBackSlot}
          />
        </>
      )}
      <div
        className={`feed-heading discovery-results-heading${section ? ' discovery-section-heading' : ''}`}
      >
        <h2>
          {section ??
            (searchedCity ? `Trips for ${searchedCity}` : 'Matching trips')}
        </h2>
        {section ? (
          <button
            type="button"
            className="text-button discover-list-back"
            onClick={onBackToDiscover}
          >
            <Icon name="back" /> Back to Discover
          </button>
        ) : (
          <span
            className={`trip-results-count${searchedCity ? ' city-results-count' : ''}`}
            aria-live="polite"
          >
            {!loading &&
              !error &&
              `${trips.length} published ${trips.length === 1 ? 'trip' : 'trips'}`}
          </span>
        )}
      </div>
      <div aria-live="polite" aria-busy={loading}>
        {loading ? (
          <div className="trip-skeletons" role="status">
            <span className="sr-only">Finding published trips…</span>
            {[0, 1, 2].map((item) => (
              <div className="trip-skeleton" key={item}>
                <div />
                <span />
                <span />
              </div>
            ))}
          </div>
        ) : (
          !error &&
          (trips.length ? (
            <div className="discovery-groups">
              <div className="trip-grid">
                {trips.map((trip) => (
                  <TripCard
                    key={trip.id}
                    trip={trip}
                    onOpen={onOpen}
                    onProfile={onProfile}
                    onUpdate={(updated) =>
                      setTrips((current) =>
                        current.map((item) =>
                          item.id === updated.id ? updated : item,
                        ),
                      )
                    }
                  />
                ))}
              </div>
            </div>
          ) : (
            <div className="trip-empty">
              <h3>No plans here just yet.</h3>
              <p>Try a nearby destination or be the first to share a trip.</p>
              <button className="trip-primary" onClick={onShare}>
                Publish your trip
              </button>
            </div>
          ))
        )}
      </div>
      {!loading && !error && (
        <MorePlans
          key={JSON.stringify([
            query,
            scope,
            expiration,
            refresh,
            reload,
            user?.id,
          ])}
          kind="trips"
          query={[query, scope].filter(Boolean).join('&')}
          count={trips.length}
          append={(next) => setTrips((current) => appendUnique(current, next))}
        />
      )}
      {!loading && !error && trips.length === 0 && (
        <AroundYou<Trip>
          resource="trips"
          deviceLocation={deviceLocation}
          mobileLayout={mobileLayout}
          refresh={refresh}
          hideWhenEmpty
          onSeeAll={onSeeAllAround}
          renderCard={(trip) => (
            <TripCard
              key={trip.id}
              trip={trip}
              onOpen={onOpen}
              onProfile={onProfile}
              onUpdate={() => {}}
            />
          )}
        />
      )}
    </section>
  );
}
