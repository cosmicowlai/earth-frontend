import { eventCoverFor } from '../../components/event-cover';
import type { Trip } from './api';
import { DiscoveryCard } from '../../components/DiscoveryCard';
import { tripDates } from './presentation';
type Props = {
  trip: Trip;
  onUpdate: (trip: Trip) => void;
  onOpen: (id: string) => void;
  onProfile: (id: string) => void;
  featured?: boolean;
};
export function TripCard({ trip, onOpen, onProfile, featured = false }: Props) {
  return (
    <DiscoveryCard
      womenOnly={trip.womenOnly}
      title={trip.title}
      location={trip.location}
      distanceKm={trip.distanceKm}
      dateLabel={tripDates(trip.startDate, trip.endDate)}
      publisherName={trip.publisher?.name || trip.organizer}
      avatarUrl={trip.publisher?.avatarUrl}
      photo={trip.photos[0]}
      photoAlt={`Trip to ${trip.location}`}
      fallbackCover={eventCoverFor(trip.style, trip.tags)}
      featured={featured}
      averageRating={trip.publisher?.averageRating}
      reviewCount={trip.publisher?.reviewCount}
      badge={
        trip.cancelled
          ? 'Plan cancelled'
          : trip.requestStatus === 'accepted'
            ? 'Joined'
            : trip.spotsLeft
              ? `${trip.spotsLeft} ${trip.spotsLeft === 1 ? 'place' : 'places'} open`
              : 'Group full'
      }
      onOpen={() => onOpen(trip.id)}
      onProfile={
        trip.publisher ? () => onProfile(trip.publisher!.id) : undefined
      }
    />
  );
}
