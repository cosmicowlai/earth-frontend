import { ReportContent } from './ReportContent';
import { avatarStyle } from '../../components/avatar-color';
import { modalDismissProps } from '../../components/modal-dismiss';
import { useEffect, useRef, useState } from 'react';
import { Icon } from '../../components/Icon';
import {
  tagsForTrip,
  tagIcon,
  tripDates,
  itineraryStops,
} from '../trips/presentation';
import { api, errorMessage } from './http';
import { useAuth } from './auth-context';
import { TripMembers } from './TripMembers';
import { PlanRequests } from './PlanRequests';
import { TripActions } from './TripActions';
import { TripForm } from '../trips/TripForm';
import type { Trip } from '../trips/api';

export function TripDetail({
  id,
  onBack,
  onMessage,
  onUpdate,
  onProfile,
}: {
  id: string;
  onBack: () => void;
  onMessage: (id: string) => void;
  onUpdate: () => void;
  onProfile: (id: string) => void;
}) {
  const { user } = useAuth();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [editBusy, setEditBusy] = useState(false);
  const editDialog = useRef<HTMLDialogElement>(null);
  const [reload, setReload] = useState(0);
  const [tab, setTab] = useState<'overview' | 'itinerary' | 'group'>(
    'overview',
  );
  const [selectedPhoto, setSelectedPhoto] = useState(0);
  const photoDialog = useRef<HTMLDialogElement>(null);
  const travelersDialog = useRef<HTMLDialogElement>(null);
  const [travelersOpen, setTravelersOpen] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    api<Trip>(`/trips/${id}`, { signal: controller.signal })
      .then(setTrip)
      .catch((error) => {
        if (!controller.signal.aborted) setError(errorMessage(error));
      });
    return () => controller.abort();
  }, [id, user?.id, reload]);
  const money = (value: number) =>
    new Intl.NumberFormat('en', {
      style: 'currency',
      currency: trip?.currency || 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(value);
  const costs = [
    {
      label: 'Accommodation',
      icon: 'bed' as const,
      value: trip?.costAccommodation,
    },
    { label: 'Transport', icon: 'road' as const, value: trip?.costTransport },
    { label: 'Food', icon: 'food' as const, value: trip?.costFood },
  ].flatMap(({ label, icon, value }) =>
    value == null ? [] : [{ label, icon, value }],
  );
  const stops = trip ? itineraryStops(trip.itinerary) : [];
  function openPhoto(index: number) {
    setSelectedPhoto(index);
    photoDialog.current?.showModal();
  }
  function timeline(all = false) {
    if (!stops.length) return <p>The itinerary is still being planned.</p>;
    return (
      <div className="itinerary-timeline">
        {(all ? stops : stops.slice(0, 2)).map((stop, index) => {
          const date = new Date(`${trip!.startDate}T00:00:00Z`);
          if (stop.day !== null)
            date.setUTCDate(date.getUTCDate() + stop.day - 1);
          return (
            <article className="itinerary-stop" key={index}>
              {trip!.photos.length > 0 && (
                <img
                  src={trip!.photos[Math.min(index, trip!.photos.length - 1)]}
                  alt=""
                />
              )}
              <div>
                {stop.day !== null && (
                  <small>
                    Day {stop.day} ·{' '}
                    {new Intl.DateTimeFormat('en', {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                      timeZone: 'UTC',
                    }).format(date)}
                  </small>
                )}
                <h3>{stop.title}</h3>
                {stop.description && <p>{stop.description}</p>}
              </div>
            </article>
          );
        })}
      </div>
    );
  }
  const host = trip && (
    <aside className="detail-host">
      <div className="host-identity">
        <span
          className="avatar"
          style={avatarStyle(trip.publisher?.name || trip.organizer)}
        >
          {trip.publisher?.avatarUrl ? (
            <img src={trip.publisher.avatarUrl} alt="" />
          ) : (
            trip.organizer.slice(0, 1)
          )}
        </span>
        <div>
          <small>Hosted by</small>
          {trip.publisher ? (
            <button
              className="publisher-name"
              onClick={() => onProfile(trip.publisher!.id)}
            >
              {trip.publisher.name}
            </button>
          ) : (
            <strong>{trip.organizer}</strong>
          )}
          {trip.publisher &&
            ((trip.publisher.reviewCount ?? 0) > 0 &&
            trip.publisher.averageRating != null ? (
              <button
                className="publisher-rating"
                aria-label={`Publisher rated ${trip.publisher.averageRating.toFixed(1)} out of 5 from ${trip.publisher.reviewCount} reviews. View profile`}
                onClick={() => onProfile(trip.publisher!.id)}
              >
                <Icon name="star" />
                <strong>{trip.publisher.averageRating.toFixed(1)}</strong>
                <span>
                  ({trip.publisher.reviewCount}{' '}
                  {trip.publisher.reviewCount === 1 ? 'review' : 'reviews'})
                </span>
              </button>
            ) : (
              <small className="publisher-no-rating">
                <Icon name="star" />
                No reviews yet
              </small>
            ))}
          <small>
            <Icon name="pin" />
            From {trip.publisher?.city || trip.origin}
          </small>
        </div>
      </div>
      <div className="detail-group">
        <Icon name="group" />
        <div>
          <small>Group</small>
          <button
            className="traveler-count"
            aria-haspopup="dialog"
            aria-controls="trip-travelers-dialog"
            aria-label={`View profiles of the ${trip.participants} travelers`}
            onClick={() => {
              setTravelersOpen(true);
              travelersDialog.current?.showModal();
            }}
          >
            {trip.participants} / {trip.groupSize} travelers
          </button>
          <span className="trip-availability">
            {trip.spotsLeft} {trip.spotsLeft === 1 ? 'place' : 'places'} open
          </span>
        </div>
      </div>
    </aside>
  );
  return (
    <section className="trip-detail">
      <div className="trip-breadcrumb page-back-navigation">
        <button className="text-button" onClick={onBack}>
          <Icon name="back" />
          Discover
        </button>
        <span>/</span>
        <span>{trip?.location || 'Travel plan'}</span>
      </div>
      {error && (
        <p role="alert" className="trip-error">
          {error}{' '}
          <button
            className="text-button"
            onClick={() => {
              setError('');
              setReload((value) => value + 1);
            }}
          >
            Try again.
          </button>
        </p>
      )}
      {!trip ? (
        error ? null : (
          <p role="status">Loading travel plan…</p>
        )
      ) : (
        <div className="detail-experience">
          <header className="detail-heading">
            <h1>{trip.title}</h1>
            <p>
              {trip.location} · {tripDates(trip.startDate, trip.endDate)}
            </p>
            <div className="detail-tags">
              {trip.womenOnly && (
                <span className="women-only-tag">Women only</span>
              )}
              {tagsForTrip(trip).map((tag) => (
                <span key={tag}>
                  <Icon name={tagIcon[tag] || 'nature'} />
                  {tag}
                </span>
              ))}
            </div>
          </header>
          {trip.photos.length > 0 && (
            <div
              className={`trip-gallery ${trip.photos.length === 1 ? 'single-photo' : ''}`}
            >
              {trip.photos.slice(0, 3).map((photo, index) => (
                <button
                  key={photo + index}
                  onClick={() => openPhoto(index)}
                  aria-label={`View ${trip.location} photo ${index + 1}`}
                >
                  <img
                    src={photo}
                    alt={`${trip.location} trip photo ${index + 1}`}
                  />
                  {index === 2 && trip.photos.length > 3 && (
                    <span className="gallery-more">
                      +{trip.photos.length - 3} photos
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
          <div
            className="detail-tabs"
            role="tablist"
            aria-label="Trip sections"
          >
            {(['overview', 'itinerary', 'group'] as const).map((item) => (
              <button
                key={item}
                role="tab"
                id={`detail-tab-${item}`}
                aria-controls={`detail-panel-${item}`}
                aria-selected={tab === item}
                tabIndex={tab === item ? 0 : -1}
                onClick={() => setTab(item)}
                onKeyDown={(event) => {
                  const list = ['overview', 'itinerary', 'group'] as const;
                  const index = list.indexOf(tab);
                  const next =
                    event.key === 'ArrowRight'
                      ? (index + 1) % 3
                      : event.key === 'ArrowLeft'
                        ? (index + 2) % 3
                        : event.key === 'Home'
                          ? 0
                          : event.key === 'End'
                            ? 2
                            : null;
                  if (next !== null) {
                    event.preventDefault();
                    setTab(list[next]!);
                    document
                      .getElementById(`detail-tab-${list[next]}`)
                      ?.focus();
                  }
                }}
              >
                {item.charAt(0).toUpperCase() + item.slice(1)}
              </button>
            ))}
          </div>
          <div
            className="detail-body"
            role="tabpanel"
            id={`detail-panel-${tab}`}
            aria-labelledby={`detail-tab-${tab}`}
          >
            {tab === 'overview' && (
              <div className="overview-layout">
                <div className="overview-copy">
                  <p className="preserve-lines">
                    {trip.description ||
                      'More trip details will be shared by the publisher.'}
                  </p>
                  <h2>Itinerary highlights</h2>
                  {timeline()}
                  {stops.length > 2 && (
                    <button
                      className="text-button"
                      onClick={() => setTab('itinerary')}
                    >
                      Full itinerary <Icon name="arrow" />
                    </button>
                  )}
                </div>
                {host}
              </div>
            )}
            {tab === 'itinerary' && (
              <>
                <h2>Your itinerary</h2>
                {timeline(true)}
                <details className="practical-details">
                  <summary>
                    <Icon name="info" className="practical-details-icon" />
                    <span>Good to know</span>
                    <Icon name="plus" className="practical-details-expand" />
                    <Icon name="minus" className="practical-details-collapse" />
                  </summary>
                  <dl className="trip-facts">
                    {[
                      ['From', trip.origin],
                      ['Meeting point', trip.meetingPoint],
                      ['Stay', trip.accommodation],
                      ['Transport', trip.transport],
                      ['Languages', trip.languages],
                      ['Budget includes', trip.included],
                      ['Budget excludes', trip.excluded],
                      ['Other details', trip.requirements],
                    ]
                      .filter(([, value]) => value)
                      .map(([label, value]) => (
                        <div key={label}>
                          <dt>{label}</dt>
                          <dd>{value}</dd>
                        </div>
                      ))}
                  </dl>
                </details>
              </>
            )}
            {tab === 'group' && (
              <div className="group-tab">
                {host}
                <div>
                  <h2>Good company, going places.</h2>
                  <p>
                    {trip.participants} travelers are already going. There{' '}
                    {trip.spotsLeft === 1 ? 'is' : 'are'} {trip.spotsLeft} open{' '}
                    {trip.spotsLeft === 1 ? 'place' : 'places'} in this group.
                  </p>
                  <p>
                    Say hello to the host and get to know the plan before
                    requesting to join.
                  </p>
                </div>
              </div>
            )}
          </div>
          <div className="detail-connect-column">
            <aside className="detail-connect-panel">
              <h2>Your plan</h2>
              <div className="detail-price">
                {trip.budget === null ? 'Flexible budget' : money(trip.budget)}
              </div>
              <p className="price-caption">
                {trip.budget === null
                  ? 'Costs to be agreed with the group'
                  : 'Estimated per person'}{' '}
                <Icon name="info" />
              </p>
              {costs.length > 0 && (
                <div className="cost-breakdown">
                  <h3>
                    Estimated costs <span>(per person)</span>
                  </h3>
                  {costs.map(({ label, icon, value }) => (
                    <div className="cost-row" key={label}>
                      <Icon name={icon} />
                      <span>{label}</span>
                      <strong>{money(value)}</strong>
                    </div>
                  ))}
                </div>
              )}
              {trip.isOrganizer && !trip.cancelled ? (
                <PlanRequests
                  id={trip.id}
                  kind="travel"
                  onChanged={() => {
                    setReload((value) => value + 1);
                    onUpdate();
                  }}
                  onProfile={onProfile}
                  onEdit={() => {
                    setEditing(true);
                    editDialog.current?.showModal();
                  }}
                  onCancelled={(updated: Trip) => {
                    setTrip(updated);
                    onUpdate();
                  }}
                />
              ) : (
                !trip.isOrganizer && (
                  <TripActions
                    key={trip.id}
                    trip={trip}
                    onUpdate={(updated) => {
                      setTrip(updated);
                      onUpdate();
                    }}
                    onMessage={onMessage}
                  />
                )
              )}
              {(trip.cancelled ||
                trip.requestStatus === 'cancelled' ||
                (trip.spotsLeft < 1
                  ? trip.groupSize !== 2
                  : !trip.isOrganizer)) && (
                <p className="approval-note">
                  <Icon name="info" />
                  {trip.cancelled || trip.requestStatus === 'cancelled'
                    ? 'Plan cancelled'
                    : trip.spotsLeft < 1
                      ? 'Housefull'
                      : 'Host approval required.'}
                </p>
              )}
              <span className="sr-only">
                Travel requests do not make bookings or collect payments.
              </span>
              {!trip.isOrganizer && (
                <ReportContent
                  key={`report:${trip.id}`}
                  kind="trips"
                  id={trip.id}
                  label="trip"
                />
              )}
            </aside>
          </div>
          <dialog
            className="composer-dialog publish-dialog"
            ref={editDialog}
            aria-label="Change plan"
            {...modalDismissProps(editBusy)}
            onClose={() => setEditing(false)}
          >
            {editing && (
              <TripForm
                trip={trip}
                onCancel={() => editDialog.current?.close()}
                onBusyChange={setEditBusy}
                onCreated={(updated) => {
                  editDialog.current?.close();
                  setTrip(updated);
                  onUpdate();
                }}
              />
            )}
          </dialog>
          <dialog
            id="trip-travelers-dialog"
            className="travelers-dialog"
            ref={travelersDialog}
            aria-labelledby="travelers-dialog-heading"
            onClose={() => setTravelersOpen(false)}
            {...modalDismissProps()}
            onKeyDown={(event) => {
              if (
                event.key !== 'Tab' ||
                event.ctrlKey ||
                event.altKey ||
                event.metaKey
              )
                return;
              const controls = Array.from(
                event.currentTarget.querySelectorAll<HTMLElement>(
                  'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
                ),
              ).filter((element) => element.getClientRects().length > 0);
              const first = controls[0],
                last = controls.at(-1);
              if (!first || !last) return;
              if (
                event.shiftKey &&
                (document.activeElement === first ||
                  document.activeElement === event.currentTarget)
              ) {
                event.preventDefault();
                last.focus();
              } else if (
                !event.shiftKey &&
                (document.activeElement === last ||
                  document.activeElement === event.currentTarget)
              ) {
                event.preventDefault();
                first.focus();
              }
            }}
            onClick={(event) => {
              if (event.target !== event.currentTarget) return;
              const box = event.currentTarget.getBoundingClientRect();
              if (
                event.clientX < box.left ||
                event.clientX > box.right ||
                event.clientY < box.top ||
                event.clientY > box.bottom
              )
                event.currentTarget.close();
            }}
          >
            <header className="travelers-dialog-header">
              <div>
                <h2 id="travelers-dialog-heading">Travelers</h2>
                <p>
                  <Icon name="group" />
                  {trip.participants} / {trip.groupSize} travelers
                </p>
              </div>
              <button
                className="travelers-dialog-close"
                aria-label="Close travelers"
                onClick={() => travelersDialog.current?.close()}
              >
                ×
              </button>
            </header>
            {travelersOpen && (
              <TripMembers
                key={`${trip.id}-${trip.participants}`}
                tripId={trip.id}
                host={trip.publisher}
                onProfile={(profileId) => {
                  travelersDialog.current?.close();
                  onProfile(profileId);
                }}
              />
            )}
          </dialog>
          <dialog
            className="photo-dialog"
            ref={photoDialog}
            {...modalDismissProps()}
          >
            <button
              className="dialog-close"
              aria-label="Close photos"
              onClick={() => photoDialog.current?.close()}
            >
              ×
            </button>
            <img
              src={trip.photos[selectedPhoto]}
              alt={`${trip.location} trip photo ${selectedPhoto + 1}`}
            />
            <div className="photo-thumbnails">
              {trip.photos.map((photo, index) => (
                <button
                  key={photo + index}
                  aria-label={`Show photo ${index + 1}`}
                  aria-pressed={selectedPhoto === index}
                  onClick={() => setSelectedPhoto(index)}
                >
                  <img src={photo} alt="" />
                </button>
              ))}
            </div>
          </dialog>
        </div>
      )}
    </section>
  );
}
