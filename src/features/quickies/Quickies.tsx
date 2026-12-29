import { appendUnique } from '../community/append-unique';
import { MorePlans } from '../community/MorePlans';
import { ReportContent } from '../community/ReportContent';
import { WomenOnlyChoice } from '../../components/WomenOnlyChoice';
import { useInlineValidation } from '../../components/useInlineValidation';
import { useQueuedContact } from '../community/useQueuedContact';
import { sendEncryptedContact } from '../community/message-crypto';
import { PlanActionButton } from '../community/PlanActionButton';
import { PlanRequests } from '../community/PlanRequests';
import { useFeaturedExpiry } from '../community/use-featured-expiry';
import { TripMembers } from '../community/TripMembers';
import { avatarStyle } from '../../components/avatar-color';
import { MoreFilters } from '../search/MoreFilters';
import { RadiusFilter } from '../search/RadiusFilter';
import {
  aroundYouParams,
  defaultAroundYouRadiusKm,
  publisherDistanceParams,
} from '../search/publisher-distance';
import { TimeField } from '../search/TimeField';
import { CityInput } from '../../components/CityInput';
import { DateField } from '../search/DateField';
import { PhotoUploader } from '../../components/PhotoUploader';
import { QuickieCard } from './QuickieCard';
import { dateLabel, type Quickie } from './quickie';
import { AroundYou } from '../community/AroundYou';
import { DiscoveryRow } from '../../components/DiscoveryRow';
import type { DeviceLocation } from '../community/use-device-location';
import { modalDismissProps } from '../../components/modal-dismiss';
import { createPortal } from 'react-dom';
import {
  usePublication,
  useSavePublication,
} from '../community/use-publication';
import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import { CityPicker } from '../community/CityPicker';
import { matchesDateRange, matchesGroupSize } from './filters';
import type { SearchOptions } from '../search/search-options';
import { OptionalTripSection } from '../trips/OptionalTripSection';
import { Icon } from '../../components/Icon';
import { MobileBackButton } from '../../components/MobileBackButton';
import { MobilePageTitle } from '../../components/MobilePageTitle';
import { useAccountSettings } from '../community/settings';
import { useAuth } from '../community/auth-context';
import { api, errorMessage } from '../community/http';
const types = [
  'Cafe Hopping',
  'Art',
  'Music',
  'Movies',
  'Sports',
  'Party',
  'Others',
];
const categoryIcons = {
  'Cafe Hopping': 'food',
  Art: 'culture',
  Music: 'sparkles',
  Movies: 'discover',
  Sports: 'bike',
  Party: 'star',
  Others: 'globe',
} as const;
export function Quickies({
  onMessage,
  onChanged,
  onProfile,
  search,
  onClearSearch,
  deviceLocation,
  locationSlot,
  mobileLayout,
  mobileBackSlot,
  initialQuickie,
  onBackToPlans,
  onExpandSearch,
  publishing,
  onPublishingChange: setPublishing,
}: {
  onMessage: (id: string) => void;
  onChanged: () => void;
  onProfile: (id: string) => void;
  search: {
    place: string;
    options: SearchOptions;
    submitted?: true;
    expandRadius?: true;
  };
  onClearSearch: () => void;
  onExpandSearch: () => void;
  deviceLocation: DeviceLocation;
  locationSlot: HTMLElement | null;
  mobileLayout: boolean;
  mobileBackSlot: HTMLElement | null;
  initialQuickie: Quickie | null;
  onBackToPlans?: () => void;
  publishing: boolean;
  onPublishingChange: (publishing: boolean) => void;
}) {
  const { user, requireLogin } = useAuth();
  const publication = usePublication(user?.id, 'quickie');
  const saved = publication.draft;
  const fields = saved?.fields;
  const validation = useInlineValidation();
  const preferences = useAccountSettings();
  const [womenOnly, setWomenOnly] = useState(saved?.womenOnly ?? false);
  const [items, setItems] = useState<Quickie[]>([]);
  const {
    city,
    coordinates,
    locating,
    error: locationError,
    locate,
  } = deviceLocation;
  const [draftTags, setDraftTags] = useState<string[]>([]);
  const initialRadius = search.expandRadius ? defaultAroundYouRadiusKm : 0;
  const [draftRadius, setDraftRadius] = useState(initialRadius);
  const [radiusOverride, setRadiusOverride] = useState<number>();
  const appliedRadius =
    radiusOverride ?? (search.submitted ? initialRadius : undefined);
  const [filterTags, setFilterTags] = useState<string[]>([]);
  const [allView, setAllView] = useState<
    'Featured' | 'Around you' | 'search' | null
  >(null);
  const showAll = allView !== null;
  const [previousSearch, setPreviousSearch] = useState(search);
  if (previousSearch !== search) {
    setPreviousSearch(search);
    setDraftTags([]);
    setFilterTags([]);
    setDraftRadius(initialRadius);
    setRadiusOverride(undefined);
    if (search.submitted) setAllView(null);
  }
  const [tags, setTags] = useState<string[]>(saved?.tags ?? []);
  const [tagError, setTagError] = useState(false);
  const [selected, setSelected] = useState<Quickie | null>(initialQuickie);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [photos, setPhotos] = useState<string[]>(saved?.photos ?? []);
  useSavePublication(publication, tags, photos, womenOnly);
  const [uploading, setUploading] = useState(false);
  const formBusy = busy || uploading;
  const [revision, setRevision] = useState(0);
  const [message, setMessage] = useState('');
  const [contacting, setContacting] = useState(false);
  const membersDialog = useRef<HTMLDialogElement>(null);
  const [membersOpen, setMembersOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const editDialog = useRef<HTMLDialogElement>(null);
  const [editing, setEditing] = useState(false);
  const [newDate, setNewDate] = useState({ from: fields?.date ?? '', to: '' });
  const [editDate, setEditDate] = useState({ from: '', to: '' });
  const request = useRef(0);
  const searching = appliedRadius !== undefined;
  const mobileSearchResults = mobileLayout && searching && !showAll;
  const aroundScope = search.expandRadius || allView === 'Around you';
  const localQuery = aroundYouParams(deviceLocation);
  if (aroundScope && appliedRadius !== undefined)
    localQuery.set('radiusKm', String(appliedRadius));
  const feedQuery = aroundScope
    ? localQuery.toString()
    : searching
      ? publisherDistanceParams(deviceLocation, appliedRadius).toString()
      : 'featured=true';
  const expiration = useFeaturedExpiry(
    feedQuery === 'featured=true' ? items : null,
  );
  useEffect(() => {
    const controller = new AbortController();
    void api<Quickie[]>(`/quickies?${feedQuery}`, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) {
          setItems(data);
          setError('');
        }
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(errorMessage(e));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [revision, feedQuery, expiration, user?.id]);
  useEffect(() => {
    if (publishing) dialog.current?.showModal();
    else dialog.current?.close();
  }, [publishing]);
  const selectedId = selected?.id;
  useEffect(() => {
    if (selectedId) window.scrollTo({ top: 0, behavior: 'instant' });
  }, [selectedId]);
  function resetFilters() {
    setDraftTags([]);
    setFilterTags([]);
    setDraftRadius(initialRadius);
    setRadiusOverride(undefined);
  }
  function clearSearch() {
    resetFilters();
    onClearSearch();
  }
  function openAll(section: 'Featured' | 'Around you' | 'search') {
    if (section !== 'search') clearSearch();
    if (
      section === 'Around you' &&
      feedQuery !== aroundYouParams(deviceLocation).toString()
    )
      setLoading(true);
    setAllView(section);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  function closeAll() {
    setAllView(null);
    if (allView === 'Around you') resetFilters();
  }
  function selectCity(value: string, countryCode?: string) {
    clearSearch();
    deviceLocation.selectCity(value, countryCode);
    if (value !== city || coordinates) {
      setItems([]);
      setLoading(true);
      setError('');
    }
  }
  async function open(item: Quickie) {
    const current = ++request.current;
    setError('');
    setMessage('');
    setContacting(false);
    setSelected(item);
    try {
      const detail = await api<Quickie>(`/quickies/${item.id}`);
      if (request.current === current) {
        setSelected(detail);
        setItems((items) =>
          items.map((i) => (i.id === detail.id ? detail : i)),
        );
      }
    } catch (e) {
      if (request.current === current) setError(errorMessage(e));
    }
  }
  function close() {
    if (publishing) {
      publication.clear();
      setNewDate({ from: '', to: '' });
    }
    request.current++;
    setSelected(null);
    setContacting(false);
    setPublishing(false);
    setPhotos([]);
    setTags([]);
    setTagError(false);
    validation.reset();
    setError('');
  }
  function validateTags(form: HTMLFormElement | null) {
    if (tags.length) return true;
    setTagError(true);
    form
      ?.querySelector<HTMLButtonElement>('.travel-tag-picker button')
      ?.focus();
    return false;
  }

  async function publish(event: SubmitEvent<HTMLFormElement>, draft?: Quickie) {
    event.preventDefault();
    if (
      formBusy ||
      !validateTags(event.currentTarget) ||
      !validation.validate(event.currentTarget)
    )
      return;
    setBusy(true);
    setError('');
    const data = new FormData(event.currentTarget);
    const body = {
      ...Object.fromEntries(
        [...data.entries()].filter(([, value]) => value !== ''),
      ),
      tags,
      photos,
      womenOnly: preferences?.gender === 'woman' && womenOnly,
    };
    try {
      if (draft) {
        const updated = await api<Quickie>(`/quickies/${draft.id}/change`, {
          body,
        });
        editDialog.current?.close();
        updatePlan(updated);
      } else {
        await api('/quickies', { body, idempotencyKey: publication.key(body) });
        close();
        setRevision((r) => r + 1);
      }
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  const { queued, delivered } = useQueuedContact(
    user?.id,
    selected ? `/quickies/${selected.id}/message` : undefined,
  );
  const conversationId = delivered?.threadId ?? selected?.threadId;
  const isFull =
    selected?.isFull ??
    (selected?.participants != null &&
      selected.groupSize != null &&
      selected.participants >= selected.groupSize);
  const requestStatus =
    selected?.requestStatus ??
    (selected?.joined && selected.publisher.id !== user?.id
      ? 'accepted'
      : delivered
        ? 'pending'
        : null);
  const isPublisher = user?.id === selected?.publisher.id;
  const isCancelled = selected?.cancelled || requestStatus === 'cancelled';
  const closed =
    isCancelled || requestStatus === 'removed' || requestStatus === 'declined';

  function updatePlan(updated: Quickie) {
    request.current++;
    setSelected(updated);
    setRevision((value) => value + 1);
    onChanged();
  }

  function editPlan(plan: Quickie) {
    const savedTags = plan.tags?.filter((tag) => types.includes(tag));
    setTags(
      savedTags?.length ? savedTags : types.filter((tag) => tag === plan.type),
    );
    setTagError(false);
    validation.reset();
    setPhotos(plan.photos ?? []);
    setWomenOnly(!!plan.womenOnly);
    setEditDate({ from: plan.date ?? '', to: '' });
    setError('');
    setEditing(true);
    editDialog.current?.showModal();
  }

  async function contact(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || busy || conversationId || isFull || closed) return;
    if (!validation.validate(event.currentTarget)) return;
    if (!message.trim()) {
      validation.showError(event.currentTarget, 'message', 'Enter a message.');
      return;
    }
    requireLogin((sender) => {
      void (async () => {
        setBusy(true);
        setError('');
        try {
          const thread = await sendEncryptedContact(
            sender.id,
            selected.publisher.id,
            `/quickies/${selected.id}/message`,
            message.trim(),
          );
          setMessage('');
          setContacting(false);
          if (thread?.id) {
            onChanged();
            const threadId = thread.id;
            setSelected((current) =>
              current?.id === selected.id
                ? {
                    ...current,
                    threadId,
                    requestStatus: current.requestStatus ?? 'pending',
                  }
                : current,
            );
          }
        } catch (e) {
          setError(errorMessage(e));
        } finally {
          setBusy(false);
        }
      })();
    });
  }
  const visible = items.filter(
    (item) =>
      matchesDateRange(item.date, search.options.from, search.options.to) &&
      matchesGroupSize(item.groupSize, search.options.members) &&
      (!filterTags.length ||
        filterTags.some((tag) => (item.tags ?? [item.type]).includes(tag))) &&
      `${item.city} ${item.title} ${item.description} ${item.publisher.name}`
        .toLowerCase()
        .includes(search.place.toLowerCase()),
  );
  const resultsTitle = search.place
    ? `Quickies for ${search.place}`
    : 'Matching Quickies';
  const featuredCount = mobileLayout ? 5 : 7;
  const emptySearch = searching && !loading && !error && visible.length === 0;

  function requestMembership() {
    if (!selected) return;
    const activity = selected;
    const current = request.current;
    requireLogin(() => {
      void (async () => {
        setBusy(true);
        setError('');
        try {
          const updated = await api<Quickie>(`/quickies/${activity.id}/join`, {
            body: {},
          });
          if (request.current === current) setSelected(updated);
          setRevision((value) => value + 1);
          onChanged();
        } catch (error) {
          setError(errorMessage(error));
        } finally {
          setBusy(false);
        }
      })();
    });
  }
  function renderCard(item: Quickie, featured = false) {
    return (
      <QuickieCard
        key={item.id}
        item={item}
        featured={featured}
        onOpen={() => void open(item)}
        onProfile={onProfile}
      />
    );
  }
  function renderPublishForm(draft?: Quickie) {
    return (
      <form
        className="trip-form"
        noValidate
        onInput={validation.onInput}
        ref={draft ? undefined : publication.form}
        onSubmit={(event) => void publish(event, draft)}
      >
        <div className="trip-form-heading">
          <h3>{draft ? 'Change plan' : 'Publish a Quickie'}</h3>
          <button
            type="button"
            className="dialog-close"
            aria-label={draft ? 'Close change plan' : 'Close publish Quickie'}
            disabled={formBusy}
            onClick={(event) => event.currentTarget.closest('dialog')?.close()}
          >
            ×
          </button>
        </div>
        {!draft && <p>Bring people together for something small.</p>}
        <fieldset disabled={formBusy}>
          <legend>Tags</legend>
          {tagError && (
            <p id="quickie-tags-error" className="trip-error" role="alert">
              Choose at least one activity tag.
            </p>
          )}
          {tags.length === 3 && (
            <p id="quickie-tags-hint">Choose up to 3 tags. 3/3 selected.</p>
          )}
          <div
            className="travel-tag-picker selection-tags"
            aria-describedby={
              tagError
                ? 'quickie-tags-error'
                : tags.length === 3
                  ? 'quickie-tags-hint'
                  : undefined
            }
          >
            {types.map((tag) => (
              <button
                key={tag}
                type="button"
                aria-pressed={tags.includes(tag)}
                disabled={!tags.includes(tag) && tags.length >= 3}
                onClick={() => {
                  setTagError(false);
                  setTags((current) =>
                    current.includes(tag)
                      ? current.filter((value) => value !== tag)
                      : [...current, tag],
                  );
                }}
              >
                <Icon name={categoryIcons[tag as keyof typeof categoryIcons]} />
                {tag}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset disabled={formBusy}>
          <legend>Activity details</legend>
          <div className="trip-form-grid">
            <label>
              Title
              <input
                name="title"
                {...validation.props('title')}
                defaultValue={draft?.title ?? fields?.title}
                required
                minLength={3}
                maxLength={100}
                placeholder="Sunday coffee and a catch-up"
              />
              {validation.message('title')}
            </label>
            <label className="trip-wide">
              Description
              <textarea
                name="description"
                {...validation.props('description')}
                defaultValue={draft?.description ?? fields?.description}
                required
                minLength={10}
                maxLength={3000}
                rows={4}
                placeholder="What’s the plan? Include the venue and anything people should know."
              />
              {validation.message('description')}
            </label>
          </div>
        </fieldset>
        <fieldset disabled={formBusy}>
          <legend>Location</legend>
          <div className="trip-form-grid">
            <label className="trip-wide">
              City
              <CityInput
                name="city"
                {...validation.props('city')}
                required
                maxLength={100}
                defaultValue={
                  draft?.city ??
                  fields?.city ??
                  (city === 'Other' || city === 'All' ? '' : city)
                }
                placeholder="Where is the activity?"
              />
              {validation.message('city')}
            </label>
          </div>
        </fieldset>
        {preferences?.gender === 'woman' && (
          <WomenOnlyChoice
            selected={womenOnly}
            disabled={formBusy}
            onToggle={() => setWomenOnly((value) => !value)}
          />
        )}
        <OptionalTripSection title="More" disabled={formBusy}>
          <div className="trip-form-grid">
            <DateField
              name="date"
              validation={validation}
              value={draft ? editDate : newDate}
              onChange={draft ? setEditDate : setNewDate}
            />
            <TimeField defaultValue={draft?.time ?? fields?.time} />
            <label>
              People
              <input
                name="groupSize"
                {...validation.props('groupSize')}
                defaultValue={
                  draft?.groupSize ?? fields?.groupSize ?? undefined
                }
                type="number"
                min={1}
                max={29}
                step={1}
                placeholder="Planned group size"
              />
              {validation.message('groupSize')}
            </label>
            <label>
              Price
              <input
                name="price"
                {...validation.props('price')}
                defaultValue={draft?.price ?? fields?.price ?? undefined}
                maxLength={80}
                placeholder="e.g. USD 15 or Free"
              />
              {validation.message('price')}
            </label>
          </div>
        </OptionalTripSection>
        <PhotoUploader
          id="quickie-photos"
          label="Quickie photos"
          description="Share a photo of the venue or activity."
          photos={photos}
          setPhotos={setPhotos}
          busy={busy}
          uploading={uploading}
          setUploading={setUploading}
          setError={setError}
        />
        {error && (
          <p role="alert" className="trip-error">
            {error}
          </p>
        )}
        <button className="trip-primary" disabled={formBusy}>
          {draft
            ? busy
              ? 'Saving…'
              : 'Save changes'
            : busy
              ? 'Publishing…'
              : 'Publish Quickie →'}
        </button>
      </form>
    );
  }
  if (selected && !publishing) {
    return (
      <section className="trip-detail quickie-detail">
        <MobilePageTitle title="Quickies" slot={mobileBackSlot} />
        {mobileBackSlot &&
          createPortal(
            <MobileBackButton
              label={onBackToPlans ? 'Back to Plans' : 'Back to Quickies'}
              onClick={onBackToPlans ?? close}
            />,
            mobileBackSlot,
          )}
        <div className="trip-breadcrumb page-back-navigation">
          <button className="text-button" onClick={onBackToPlans ?? close}>
            <Icon name="back" /> {onBackToPlans ? 'Plans' : 'Quickies'}
          </button>
          <span>/</span>
          <span>{selected.city}</span>
        </div>
        <div className="detail-experience">
          <header className="detail-heading">
            <h1>{selected.title}</h1>
            <p>
              {selected.city} · {dateLabel(selected.date)}
              {selected.time ? ` · ${selected.time}` : ''}
            </p>
            <div className="detail-tags">
              {selected.womenOnly && (
                <span className="women-only-tag">Women only</span>
              )}
              {(selected.tags ?? [selected.type]).map((tag) => (
                <span key={tag}>
                  <Icon
                    name={
                      categoryIcons[tag as keyof typeof categoryIcons] ||
                      'globe'
                    }
                  />
                  {tag}
                </span>
              ))}
            </div>
          </header>
          {Boolean(selected.photos?.length) && (
            <div className="quickie-photos" aria-label="Quickie photos">
              {selected.photos?.map((photo, index) => (
                <a key={photo} href={photo} target="_blank" rel="noreferrer">
                  <img
                    src={photo}
                    alt={`${selected.title} photo ${index + 1}`}
                    loading="lazy"
                  />
                </a>
              ))}
            </div>
          )}
          <div className="detail-body">
            <div className="overview-layout">
              <div className="overview-copy">
                <h2>The plan</h2>
                <p className="preserve-lines">{selected.description}</p>
              </div>
              <aside className="detail-host">
                <div className="host-identity">
                  <span
                    className="avatar"
                    style={avatarStyle(selected.publisher.name)}
                  >
                    {selected.publisher.avatarUrl ? (
                      <img src={selected.publisher.avatarUrl} alt="" />
                    ) : (
                      selected.publisher.name.slice(0, 1)
                    )}
                  </span>
                  <div>
                    <small>Hosted by</small>
                    <button
                      className="publisher-name"
                      onClick={() => onProfile(selected.publisher.id)}
                    >
                      {selected.publisher.name}
                    </button>
                    {selected.publisher.reviewCount > 0 &&
                    selected.publisher.averageRating != null ? (
                      <button
                        className="publisher-rating"
                        aria-label={`Publisher rated ${selected.publisher.averageRating.toFixed(1)} out of 5 from ${selected.publisher.reviewCount} reviews. View profile`}
                        onClick={() => onProfile(selected.publisher.id)}
                      >
                        <Icon name="star" />
                        <strong>
                          {selected.publisher.averageRating.toFixed(1)}
                        </strong>
                        <span>
                          ({selected.publisher.reviewCount}{' '}
                          {selected.publisher.reviewCount === 1
                            ? 'review'
                            : 'reviews'}
                          )
                        </span>
                      </button>
                    ) : (
                      <small className="publisher-no-rating">
                        <Icon name="star" />
                        No reviews yet
                      </small>
                    )}
                    <small>
                      <Icon name="pin" />
                      {selected.city}
                    </small>
                  </div>
                </div>
                {selected.groupSize != null && (
                  <div className="detail-group">
                    <Icon name="group" />
                    <div>
                      <small>Group</small>
                      {selected.publisherType === 'individual' ? (
                        <button
                          className="traveler-count"
                          aria-haspopup="dialog"
                          aria-controls="quickie-members-dialog"
                          onClick={() => {
                            setMembersOpen(true);
                            membersDialog.current?.showModal();
                          }}
                        >
                          {selected.participants ?? 1} / {selected.groupSize}{' '}
                          travelers
                        </button>
                      ) : (
                        <strong>
                          {selected.groupSize}{' '}
                          {selected.groupSize === 1 ? 'person' : 'people'}
                        </strong>
                      )}
                    </div>
                  </div>
                )}
              </aside>
            </div>
          </div>
          <div className="detail-connect-column">
            <aside className="detail-connect-panel">
              <h2>Your plan</h2>
              {selected.price && (
                <>
                  <div className="detail-price">{selected.price}</div>
                  <p className="price-caption">
                    Activity price <Icon name="info" />
                  </p>
                </>
              )}
              {error && (
                <p role="alert" className="trip-error">
                  {error}
                </p>
              )}
              {requestStatus && requestStatus !== 'cancelled' && (
                <p
                  className={
                    requestStatus === 'left'
                      ? 'request-status left'
                      : `trip-request-notice ${requestStatus}`
                  }
                >
                  Request{' '}
                  {requestStatus === 'left'
                    ? 'closed · you left this activity'
                    : requestStatus === 'declined'
                      ? 'rejected'
                      : requestStatus}
                </p>
              )}
              {isPublisher ? (
                !selected.cancelled && (
                  <PlanRequests
                    key={selected.id}
                    id={selected.id}
                    kind="activity"
                    onProfile={onProfile}
                    onEdit={() => editPlan(selected)}
                    onCancelled={updatePlan}
                    onChanged={() => {
                      setRevision((value) => value + 1);
                      onChanged();
                      const current = ++request.current;
                      void api<Quickie>(`/quickies/${selected.id}`)
                        .then((updated) => {
                          if (request.current === current) setSelected(updated);
                        })
                        .catch((error) => {
                          if (request.current === current)
                            setError(errorMessage(error));
                        });
                    }}
                  />
                )
              ) : queued && !isFull && !closed ? (
                <p role="status" className="trip-request-notice pending">
                  Message queued for encrypted delivery.
                </p>
              ) : !contacting || conversationId || isFull || closed ? (
                <div className="trip-connect-buttons">
                  <button
                    className="trip-primary"
                    disabled={!conversationId && (isFull || closed)}
                    onClick={() =>
                      requireLogin(() => {
                        if (conversationId) {
                          close();
                          onMessage(conversationId);
                          return;
                        }
                        setMessage('');
                        setError('');
                        validation.reset();
                        setContacting(true);
                      })
                    }
                  >
                    <Icon name="message" />
                    {conversationId ? 'View conversation ↗' : 'Message host'}
                  </button>
                  {requestStatus === 'accepted' && (
                    <PlanActionButton
                      id={selected.id}
                      kind="activity"
                      action="leave"
                      onUpdated={updatePlan}
                    />
                  )}
                  {selected.publisherType === 'individual' &&
                    selected.groupSize != null &&
                    (!requestStatus ||
                      (requestStatus === 'pending' &&
                        !selected.joinRequested)) && (
                      <button
                        className="trip-primary"
                        disabled={busy || isFull || closed}
                        onClick={requestMembership}
                      >
                        <Icon name="add-person" />
                        Request to join
                      </button>
                    )}
                </div>
              ) : (
                <form
                  className="connect-form"
                  noValidate
                  onInput={validation.onInput}
                  onSubmit={contact}
                >
                  <h4>Ask {selected.publisher.name} about this Quickie.</h4>
                  <label>
                    Your message
                    <textarea
                      name="message"
                      {...validation.props('message')}
                      rows={3}
                      required
                      minLength={1}
                      maxLength={2000}
                      autoFocus
                      value={message}
                      onChange={(event) => setMessage(event.target.value)}
                      placeholder="What would you like to know?"
                    />
                    {validation.message('message')}
                  </label>
                  <div className="trip-connect-buttons">
                    <button
                      className="trip-primary"
                      type="submit"
                      disabled={busy}
                    >
                      {busy ? 'Sending…' : 'Send message'}
                    </button>
                    <button
                      className="text-button"
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setContacting(false);
                        setError('');
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
              {(isCancelled ||
                (isFull ? selected.groupSize !== 2 : !isPublisher)) && (
                <p className="approval-note">
                  <Icon name="info" />
                  {isCancelled
                    ? 'Plan cancelled'
                    : isFull
                      ? 'Housefull'
                      : 'Host approval required.'}
                </p>
              )}
              {!isPublisher && (
                <ReportContent
                  key={`report:${selected.id}`}
                  kind="quickies"
                  id={selected.id}
                  label="Quickie"
                />
              )}
            </aside>
          </div>
        </div>
        <dialog
          ref={editDialog}
          className="composer-dialog publish-dialog"
          aria-label="Change plan"
          {...modalDismissProps(formBusy)}
          onClose={() => {
            setEditing(false);
            setPhotos([]);
            setTags([]);
            setTagError(false);
            setWomenOnly(false);
            setError('');
          }}
        >
          {editing && renderPublishForm(selected)}
        </dialog>
        {selected.publisherType === 'individual' &&
          selected.groupSize != null && (
            <dialog
              ref={membersDialog}
              id="quickie-members-dialog"
              className="travelers-dialog"
              aria-labelledby="quickie-members-title"
              {...modalDismissProps()}
              onClose={() => setMembersOpen(false)}
            >
              <header className="travelers-dialog-header">
                <div>
                  <h2 id="quickie-members-title">Travelers</h2>
                  <p>
                    <Icon name="group" />
                    {selected.participants ?? 1} / {selected.groupSize}{' '}
                    travelers
                  </p>
                </div>
                <button
                  className="travelers-dialog-close"
                  aria-label="Close travelers"
                  onClick={() => membersDialog.current?.close()}
                >
                  ×
                </button>
              </header>
              {membersOpen && (
                <TripMembers
                  key={`${selected.id}-${selected.participants}`}
                  quickieId={selected.id}
                  host={{ ...selected.publisher, city: selected.city }}
                  onProfile={(id) => {
                    membersDialog.current?.close();
                    onProfile(id);
                  }}
                />
              )}
            </dialog>
          )}
      </section>
    );
  }
  return (
    <section
      className={`nearby-section quickies-section${showAll ? ' quickies-list-view' : ''}`}
    >
      {locationSlot &&
        (!mobileLayout || (!showAll && !searching)) &&
        createPortal(
          <CityPicker
            activities
            city={city}
            location={deviceLocation.location}
            countryCode={deviceLocation.countryCode}
            selectedCountryCode={deviceLocation.selectedCountryCode}
            locating={locating}
            error={locationError}
            onSelect={selectCity}
            onLocate={() => {
              clearSearch();
              locate();
            }}
          />,
          locationSlot,
        )}
      {!searching && !showAll && (
        <div className="feed-heading discovery-results-heading">
          <h2>Find your next little plan</h2>
        </div>
      )}
      {(searching || showAll) && (
        <MoreFilters focusRadius={Boolean(search.expandRadius)}>
          <div className="result-filters filter-groups">
            <section className="filter-group quickie-tag-filter">
              <h3>
                <Icon name="compass" /> Activity tags
              </h3>
              <div
                className="filter-choice-chips selection-tags"
                role="group"
                aria-label="Activity tags"
              >
                {types.map((type) => (
                  <button
                    key={type}
                    type="button"
                    aria-pressed={draftTags.includes(type)}
                    onClick={() =>
                      setDraftTags((current) =>
                        current.includes(type)
                          ? current.filter((tag) => tag !== type)
                          : [...current, type],
                      )
                    }
                  >
                    <Icon
                      name={categoryIcons[type as keyof typeof categoryIcons]}
                    />
                    {type}
                  </button>
                ))}
              </div>
            </section>
            <RadiusFilter
              radius={draftRadius}
              onChange={setDraftRadius}
              city={city}
              hasCoordinates={Boolean(coordinates)}
            />
          </div>
          <div className="filter-apply-actions">
            <button
              type="button"
              className="trip-primary apply-filters"
              onClick={() => {
                setFilterTags(draftTags);
                const fallbackRadius = aroundScope
                  ? defaultAroundYouRadiusKm
                  : 0;
                if (
                  (appliedRadius ?? fallbackRadius) !== draftRadius ||
                  (!searching && !aroundScope)
                )
                  setLoading(true);
                if (aroundScope) setAllView('Around you');
                setRadiusOverride(draftRadius);
              }}
            >
              Apply filters
            </button>
          </div>
          <div className="trip-search-caption">
            <button
              type="button"
              className="text-button"
              onClick={resetFilters}
            >
              Reset filters
            </button>
          </div>
        </MoreFilters>
      )}
      {error && !selected && !publishing && (
        <p role="alert" className="trip-error">
          {error}{' '}
          <button onClick={() => setRevision((r) => r + 1)}>Try again.</button>
        </p>
      )}
      {mobileBackSlot && (showAll || mobileSearchResults) && (
        <>
          {createPortal(
            <MobileBackButton
              label="Back to Quickies"
              onClick={showAll ? closeAll : clearSearch}
            />,
            mobileBackSlot,
          )}
          <MobilePageTitle
            title={
              allView === 'search' ? resultsTitle : (allView ?? 'Quickies')
            }
            slot={mobileBackSlot}
          />
        </>
      )}
      {showAll && (
        <div className="feed-heading quickies-list-heading">
          <h2>{allView === 'search' ? resultsTitle : allView}</h2>
          <button
            type="button"
            className="text-button quickies-list-back"
            onClick={closeAll}
          >
            <Icon name="back" /> Back to Quickies
          </button>
        </div>
      )}
      {mobileSearchResults && (
        <div className="feed-heading discovery-results-heading">
          <h2>{resultsTitle}</h2>
        </div>
      )}
      {loading ? (
        <div className="trip-skeletons" role="status">
          <span className="sr-only">Loading Quickies…</span>
          {[0, 1, 2].map((item) => (
            <div key={item} className="trip-skeleton">
              <div />
              <span />
              <span />
            </div>
          ))}
        </div>
      ) : visible.length ? (
        <div className="discovery-groups">
          {showAll || mobileSearchResults ? (
            <div className="trip-grid">
              {visible.map((item) => renderCard(item))}
            </div>
          ) : (
            <>
              <section className="featured-trips">
                <div className="feed-heading">
                  <h2>{searching ? resultsTitle : 'Featured'}</h2>
                  <button
                    className="text-button"
                    onClick={() => openAll(searching ? 'search' : 'Featured')}
                  >
                    See all <Icon name="arrow" />
                  </button>
                </div>
                <DiscoveryRow
                  label={searching ? resultsTitle : 'Featured activities'}
                  carousel={mobileLayout}
                >
                  {visible
                    .slice(0, featuredCount)
                    .map((item) => renderCard(item, true))}
                </DiscoveryRow>
              </section>
            </>
          )}
        </div>
      ) : emptySearch || showAll ? (
        <div className="trip-empty">
          <h3>No plans here just yet.</h3>
          <p>Try another search or be the first to share a Quickie.</p>
          <button
            className="trip-primary"
            onClick={() => requireLogin(() => setPublishing(true))}
          >
            Publish your Quickie
          </button>
        </div>
      ) : null}
      {!loading && (showAll || searching) && (
        <MorePlans
          key={JSON.stringify([feedQuery, revision, expiration, user?.id])}
          kind="quickies"
          query={feedQuery}
          count={items.length}
          append={(next) => setItems((current) => appendUnique(current, next))}
        />
      )}
      {(!searching || emptySearch) && !showAll && !search.expandRadius && (
        <AroundYou<Quickie>
          resource="quickies"
          deviceLocation={deviceLocation}
          mobileLayout={mobileLayout}
          refresh={revision}
          renderCard={(item) => renderCard(item)}
          onSeeAll={() => openAll('Around you')}
          onExpandSearch={onExpandSearch}
          hideWhenEmpty={emptySearch}
          emptyContent={
            <>
              <h3>
                {city && city !== 'All' && city !== 'Other'
                  ? `Be the first in ${city}.`
                  : 'Be the first to make a plan.'}
              </h3>
              <p>Publish a coffee catch-up, movie plan, or local event.</p>
              <button
                className="trip-primary"
                onClick={() => requireLogin(() => setPublishing(true))}
              >
                Publish your Quickie
              </button>
            </>
          }
        />
      )}
      <dialog
        ref={dialog}
        className="composer-dialog publish-dialog"
        aria-label={
          publishing ? 'Publish a Quickie' : selected?.title || 'Quickie'
        }
        {...modalDismissProps(formBusy)}
        onClose={close}
      >
        {publishing && renderPublishForm()}
      </dialog>
    </section>
  );
}
