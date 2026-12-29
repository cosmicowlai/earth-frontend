import { DiscoveryCard } from '../../components/DiscoveryCard';
import { eventCoverFor } from '../../components/event-cover';
import { dateLabel, type Quickie } from './quickie';

export function QuickieCard({
  item,
  featured = false,
  onOpen,
  onProfile,
}: {
  item: Quickie;
  featured?: boolean;
  onOpen: () => void;
  onProfile: (id: string) => void;
}) {
  return (
    <DiscoveryCard
      womenOnly={item.womenOnly}
      title={item.title}
      location={item.city}
      distanceKm={item.distanceKm}
      dateLabel={`${dateLabel(item.date)}${item.time ? ` · ${item.time}` : ''}`}
      publisherName={item.publisher.name}
      publisherNote={
        item.publisherType === 'business' ? 'Business' : 'Individual'
      }
      photo={item.photos?.[0]}
      photoAlt={item.title}
      avatarUrl={item.publisher.avatarUrl}
      fallbackCover={eventCoverFor(item.type)}
      badge={
        item.groupSize != null
          ? `Up to ${item.groupSize} ${item.groupSize === 1 ? 'person' : 'people'}`
          : item.type
      }
      featured={featured}
      onOpen={onOpen}
      onProfile={() => onProfile(item.publisher.id)}
    />
  );
}
