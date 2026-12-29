import type { DeviceLocation } from './use-device-location';
import { createPortal } from 'react-dom';
import { useEffect, useState } from 'react';
import { listTrips, errorMessage, type Trip } from '../trips/api';
import { useFeaturedExpiry } from './use-featured-expiry';
import { useAuth } from './auth-context';
import { CityPicker } from './CityPicker';
import { Icon } from '../../components/Icon';
import { AroundYou } from './AroundYou';
import { DiscoveryRow } from '../../components/DiscoveryRow';
import { TripCard } from '../trips/TripCard';

export function NearbyTrips({
  deviceLocation,
  locationSlot,
  mobileLayout,
  refresh,
  onOpen,
  onShare,
  onProfile,
  onSeeAll,
  onSeeAllAround,
  onExpandSearch,
}: {
  deviceLocation: DeviceLocation;
  locationSlot: HTMLElement | null;
  mobileLayout: boolean;
  refresh: number;
  onOpen: (id: string) => void;
  onShare: () => void;
  onProfile: (id: string) => void;
  onSeeAll: () => void;
  onSeeAllAround: () => void;
  onExpandSearch: () => void;
}) {
  const { user } = useAuth();
  const {
    city,
    locating,
    error: locationError,
    selectCity,
    locate,
  } = deviceLocation;
  const [trips, setTrips] = useState<Trip[] | null>(null);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const featuredCount = mobileLayout ? 5 : 7;
  const expiration = useFeaturedExpiry(trips);
  useEffect(() => {
    const controller = new AbortController();
    listTrips('featured=true', controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setTrips(data);
        setError('');
      })
      .catch((error) => {
        if (!controller.signal.aborted) setError(errorMessage(error));
      });
    return () => controller.abort();
  }, [expiration, user?.id, refresh, reload]);

  function renderMoreTrip(trip: Trip) {
    return (
      <TripCard
        key={trip.id}
        trip={trip}
        onOpen={onOpen}
        onProfile={onProfile}
        onUpdate={() => {}}
      />
    );
  }

  return (
    <section className="nearby-section" aria-labelledby="nearby-heading">
      {locationSlot &&
        createPortal(
          <CityPicker
            city={city}
            location={deviceLocation.location}
            countryCode={deviceLocation.countryCode}
            selectedCountryCode={deviceLocation.selectedCountryCode}
            locating={locating}
            error={locationError}
            onSelect={selectCity}
            onLocate={locate}
          />,
          locationSlot,
        )}
      <p className="nearby-caption sr-only" id="nearby-heading">
        Featured trips from the community.
      </p>
      <div className="feed-heading discovery-results-heading">
        <h2>Find your next adventure</h2>
      </div>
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
      {!trips ? (
        error ? null : (
          <div className="trip-skeletons" role="status">
            <span className="sr-only">Loading community plans…</span>
            {[0, 1, 2].map((item) => (
              <div key={item} className="trip-skeleton">
                <div />
                <span />
                <span />
              </div>
            ))}
          </div>
        )
      ) : trips.length ? (
        <div className="discovery-groups">
          <section className="featured-trips">
            <div className="feed-heading">
              <h2>Featured</h2>
              <button className="text-button" onClick={onSeeAll}>
                See all <Icon name="arrow" />
              </button>
            </div>
            <DiscoveryRow label="Featured plans" carousel={mobileLayout}>
              {trips.slice(0, featuredCount).map((trip) => (
                <TripCard
                  key={trip.id}
                  trip={trip}
                  featured
                  onOpen={onOpen}
                  onProfile={onProfile}
                  onUpdate={() => {}}
                />
              ))}
            </DiscoveryRow>
          </section>
        </div>
      ) : (
        <div className="trip-empty">
          <h3>The next connection could start with you.</h3>
          <p>Share where you’re heading and invite a little good company.</p>
          <button className="trip-primary" onClick={onShare}>
            Publish a trip
          </button>
        </div>
      )}
      <AroundYou<Trip>
        resource="trips"
        deviceLocation={deviceLocation}
        mobileLayout={mobileLayout}
        refresh={refresh}
        renderCard={renderMoreTrip}
        onSeeAll={onSeeAllAround}
        onExpandSearch={onExpandSearch}
        emptyContent={
          <>
            <h3>
              {city && city !== 'All' && city !== 'Other'
                ? `Be the first in ${city}.`
                : 'Be the first to share a trip.'}
            </h3>
            <p>Publish a day trip, weekend getaway, or longer adventure.</p>
            <button type="button" className="trip-primary" onClick={onShare}>
              Publish your trip
            </button>
          </>
        }
      />
    </section>
  );
}
