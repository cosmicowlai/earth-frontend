import { eventCoverSources, type EventCoverKey } from './event-cover';
import { avatarStyle } from './avatar-color';
import { Icon } from './Icon';

type Props = {
  womenOnly?: boolean;
  title: string;
  location: string;
  distanceKm?: number | null;
  dateLabel: string;
  publisherName: string;
  publisherNote?: string;
  avatarUrl?: string | null;
  photo?: string;
  photoAlt?: string;
  fallbackCover?: EventCoverKey;
  badge: string;
  featured?: boolean;
  averageRating?: number | null;
  reviewCount?: number;
  onOpen: () => void;
  onProfile?: () => void;
};

/** One visual card contract for trip and activity discovery feeds. */
export function DiscoveryCard({
  womenOnly,
  title,
  location,
  distanceKm,
  dateLabel,
  publisherName,
  publisherNote,
  avatarUrl,
  photo,
  photoAlt,
  fallbackCover = 'group',
  badge,
  featured = false,
  averageRating,
  reviewCount = 0,
  onOpen,
  onProfile,
}: Props) {
  return (
    <article
      className={`trip-card ${featured ? 'featured-card' : 'compact-card'}`}
    >
      <button
        className="trip-cover"
        onClick={onOpen}
        aria-label={`View ${title}`}
      >
        {photo ? (
          <img src={photo} alt={photoAlt || location} loading="lazy" />
        ) : (
          <picture className="event-cover-art">
            <img
              src={eventCoverSources(fallbackCover).still}
              alt={`${title} — illustrated cover`}
              loading="lazy"
              decoding="async"
            />
          </picture>
        )}
        <span className="trip-location-badge">
          <Icon name="pin" />
          {location.replace(/\s+ring road$/i, '')}
          {distanceKm != null &&
            ` · ${distanceKm === 0 ? '<5' : distanceKm} km`}
        </span>
      </button>
      <div className="trip-card-summary">
        <button
          className="card-host-avatar avatar"
          style={avatarStyle(publisherName)}
          onClick={onProfile}
          aria-label={`View ${publisherName}'s profile`}
          disabled={!onProfile}
        >
          {avatarUrl ? (
            <img src={avatarUrl} alt="" />
          ) : (
            publisherName.slice(0, 1)
          )}
        </button>
        <div className="trip-card-copy">
          <button className="trip-title-button" title={title} onClick={onOpen}>
            <h3>{title}</h3>
            {womenOnly && <span className="women-only-tag">Women only</span>}
          </button>
          <div className="card-publisher-line">
            <button
              className="publisher-name"
              title={publisherName}
              disabled={!onProfile}
              onClick={onProfile}
            >
              With {publisherName}
            </button>
            {publisherNote && (
              <span className="card-publisher-note"> · {publisherNote}</span>
            )}
            {averageRating != null && reviewCount > 0 && (
              <span
                className="card-publisher-rating"
                aria-label={`Host rated ${averageRating.toFixed(1)} out of 5`}
              >
                <Icon name="star" />
                {averageRating.toFixed(1)}
              </span>
            )}
          </div>
        </div>
        <div className="card-dates" title={`${dateLabel} · ${badge}`}>
          <span className="card-date-text">{dateLabel}</span>
          <span className="card-date-availability">· {badge}</span>
        </div>
      </div>
    </article>
  );
}
