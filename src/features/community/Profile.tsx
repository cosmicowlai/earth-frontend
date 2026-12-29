import { useQueuedContact } from './useQueuedContact';
import { uploadPhoto } from './photo-upload';
import {
  ProfilePhotoDialog,
  type ProfilePhotoDraft,
  type ProfilePhotoType,
} from './ProfilePhotoDialog';
import { usePhotoSource } from './usePhotoSource';
import { profileLanguageOptions } from './profile-languages';
import { messageForTransport, sendEncryptedContact } from './message-crypto';
import { PresenceDot } from './PresenceDot';
import { Select } from '../../components/Select';
import { avatarStyle } from '../../components/avatar-color';
import { ProfileCollectionModal } from './ProfileCollectionModal';
import { ProfileVerificationModal } from './ProfileVerificationModal';
import { ChatActionDialog } from './ChatActionDialog';
import { RejectRequestDialog } from './RejectRequestDialog';
import { reportReasons } from './dialog-reasons';
import { VerificationBadge } from './VerificationBadge';
import { ClampedText } from './ClampedText';
import { CompletedTrips } from './CompletedTrips';
import { useEffect, useId, useRef, useState, type SubmitEvent } from 'react';
import { ProfileReviews, type Review } from './ProfileReviews';
import { ProfileBadgeCollection } from './ProfileBadgeCollection';
import { TravelAward, type TravelBadge } from '../../components/TravelAward';
import { Icon, type IconName } from '../../components/Icon';
import { useAuth } from './auth-context';
import {
  api,
  errorMessage,
  type PrivateVerificationStatus,
  type MessageRequest,
  type User,
} from './http';
import { ConversationActions } from './ConversationActions';

type TripSummary = {
  id: string;
  title: string;
  location: string;
  endDate: string;
  photo: string | null;
};
type ProfileData = User & {
  pullRequest?: MessageRequest | null;
  age: number | null;
  joinedAt: string | null;
  gender: 'woman' | 'man' | 'other' | null;
  languages: string[];
  identityVerified: boolean;
  demoIdentity: boolean;
  bio: string;
  interests: string[];
  avatarUrl: string | null;
  avatarVerified: boolean;
  privateVerified: boolean;
  privateVerificationStatus: PrivateVerificationStatus;
  coverUrl: string | null;
  isSelf: boolean;
  isBlocked: boolean;
  active: boolean;
  lastSeen: string | null;
  completedCount: number;
  badges: TravelBadge[];
  completedTrips: TripSummary[];
  reviews: Review[];
  reviewCount: number;
  averageRating: number | null;
  eligibleReviewTrips: TripSummary[];
  interestGroups: { category: string; interests: string[] }[];
  messageContact: {
    threadId?: string;
    privateChat?: boolean;
    activityId?: string;
    kind?: 'trip' | 'quickie';
  } | null;
};
type Props = {
  id: string;
  editing: boolean;
  preview?: boolean;
  pull?: boolean;
  onEditingChange: (editing: boolean) => void;
  onBack: () => void;
  onMessage: (id: string) => void;
  onTrip: (id: string) => void;
  onProfile: (id: string) => void;
  onChanged: () => void;
};

const membershipMonth = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  timeZone: 'UTC',
});

const genderLabels = { woman: 'Woman', man: 'Man', other: 'Other' };

const interestGroupIcons: Partial<Record<string, IconName>> = {
  Adventure: 'adventure',
  Culture: 'culture',
  'Food & drink': 'food',
  Nature: 'nature',
  'Travel style': 'compass',
};

const ignoreProfileInteraction = () => {};

export function CompactProfile({ id }: { id: string }) {
  return (
    <Profile
      id={id}
      preview
      editing={false}
      onEditingChange={ignoreProfileInteraction}
      onBack={ignoreProfileInteraction}
      onMessage={ignoreProfileInteraction}
      onTrip={ignoreProfileInteraction}
      onProfile={ignoreProfileInteraction}
      onChanged={ignoreProfileInteraction}
    />
  );
}

export function Profile({
  id,
  editing,
  preview = false,
  pull = false,
  onEditingChange,
  onBack,
  onMessage,
  onTrip,
  onProfile,
  onChanged,
}: Props) {
  const profileNameId = useId();
  const { user, requireLogin } = useAuth();
  const [data, setData] = useState<ProfileData | null>(null);
  const personId = data?.id ?? id;
  const profilePath = pull ? `/magnet/pulls/${id}/profile` : `/profiles/${id}`;
  const [collection, setCollection] = useState<
    'reviews' | 'completed-trips' | 'badges' | null
  >(null);
  const [verifyingProfileId, setVerifyingProfileId] = useState<string | null>(
    null,
  );
  const [contacting, setContacting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const blockDialog = useRef<HTMLDialogElement>(null);
  const reportDialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    api<ProfileData>(profilePath, { signal: controller.signal })
      .then(setData)
      .catch((error) => {
        if (!controller.signal.aborted) setError(errorMessage(error));
      });
    return () => controller.abort();
  }, [profilePath, user?.id]);
  const privatePending =
    data?.id === id && data.privateVerificationStatus === 'pending';
  useEffect(() => {
    if (!privatePending) return;
    const controller = new AbortController();
    let checking = false;
    async function check() {
      if (document.hidden || checking) return;
      checking = true;
      try {
        const result = await api<ProfileData>(`/profiles/${id}`, {
          signal: controller.signal,
        });
        if (!controller.signal.aborted)
          setData((current) =>
            current?.id === id &&
            current.privateVerificationStatus === 'pending'
              ? {
                  ...current,
                  privateVerificationStatus: result.privateVerificationStatus,
                  privateVerified: result.privateVerified,
                }
              : current,
          );
      } catch {
        // The next refresh can retry a transient failure.
      } finally {
        checking = false;
      }
    }
    const timer = window.setInterval(() => void check(), 15_000);
    window.addEventListener('focus', check);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      window.removeEventListener('focus', check);
    };
  }, [id, privatePending]);
  const contactPath = `/profiles/${personId}/message-request`;
  const activityId = data?.messageContact?.activityId;
  const activityKind = data?.messageContact?.kind;
  const activityPath =
    activityId && activityKind
      ? `/${activityKind === 'trip' ? 'trips' : 'quickies'}/${activityId}/message`
      : undefined;
  const { queued, delivered } = useQueuedContact(user?.id, activityPath);
  async function message(event?: SubmitEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (!user) return;
    setBusy(true);
    setError('');
    const text = event
      ? String(new FormData(event.currentTarget).get('text') ?? '').trim()
      : '';
    try {
      if (pull) {
        if (!text || !data || data.pullRequest) return;
        await api(`/magnet/pulls/${id}/request`, {
          body: { text: await messageForTransport(user.id, personId, text) },
        });
        setData({
          ...data,
          pullRequest: { id, isRecipient: false, status: 'pending' },
        });
        setContacting(false);
        onChanged();
        return;
      }
      const result =
        text && activityPath
          ? await sendEncryptedContact(user.id, id, activityPath, text)
          : await api<{ threadId: string }>(contactPath, { body: {} });
      setContacting(false);
      const threadId =
        result?.threadId ?? (result && 'id' in result ? result.id : undefined);
      if (threadId) onMessage(threadId);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  async function setProfileBlocked(blocked: boolean) {
    await api(`/settings/blocks/${personId}/${blocked ? 'block' : 'unblock'}`, {
      body: {},
    });
    if (pull) {
      onChanged();
      onBack();
      return;
    }
    setData((current) => current && { ...current, isBlocked: blocked });
    setContacting(false);
  }
  async function unblockProfile() {
    setBusy(true);
    setError('');
    try {
      await setProfileBlocked(false);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  function openReport() {
    setNotice('');
    reportDialog.current?.showModal();
  }
  async function report(text: string) {
    await api(`/profiles/${personId}/report`, { body: { text } });
    if (pull) {
      onChanged();
      onBack();
      return;
    }
    setNotice('Report submitted.');
  }
  async function review(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      const updated = await api<ProfileData>(`/profiles/${personId}/reviews`, {
        body: {
          tripId: form.get('tripId'),
          rating: Number(form.get('rating')),
          text: String(form.get('text') ?? '').trim(),
        },
      });
      setData(pull ? await api<ProfileData>(profilePath) : updated);
      onChanged();
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  const latestBadge = data?.badges?.length
    ? data.badges.reduce((latest, badge) =>
        badge.completedTripsRequired > latest.completedTripsRequired
          ? badge
          : latest,
      )
    : null;
  if (!data)
    return (
      <section className="profile-page">
        {!preview && (
          <div className="page-back-navigation">
            <button className="text-button" onClick={onBack}>
              <Icon name="back" />
              Back
            </button>
          </div>
        )}
        <p role={error ? 'alert' : 'status'}>
          {error || 'Loading traveler profile…'}
        </p>
      </section>
    );
  if (editing && data.isSelf)
    return (
      <ProfileEditor
        profile={data}
        onCancel={() => onEditingChange(false)}
        onSaved={(updated) => {
          setData(updated);
          onEditingChange(false);
          onChanged();
        }}
      />
    );
  const joinedDate = data.joinedAt ? new Date(data.joinedAt) : null;
  const memberSince =
    joinedDate && Number.isFinite(joinedDate.getTime())
      ? `${membershipMonth.format(joinedDate)}, ${joinedDate.getUTCFullYear()}`
      : null;
  const online = !data.isSelf && data.active;
  const profileDetails = [
    data.age == null ? null : `${data.age}y`,
    data.gender && genderLabels[data.gender],
    data.city,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <section
      className={`profile-page ${preview ? 'profile-preview' : ''}`}
      aria-labelledby={profileNameId}
    >
      {!preview && (
        <div className="page-back-navigation">
          <button className="text-button back-button" onClick={onBack}>
            <Icon name="back" />
            Back
          </button>
        </div>
      )}
      <div className="profile-hero">
        <div className={`profile-cover ${data.coverUrl ? 'has-photo' : ''}`}>
          {data.coverUrl ? (
            <img src={data.coverUrl} alt={`${data.name}’s cover photo`} />
          ) : (
            <span aria-hidden="true">A WORLD OF GOOD COMPANY.</span>
          )}
        </div>
        <div className="profile-identity">
          <div className="presence-avatar profile-presence-avatar">
            <div className="profile-avatar" style={avatarStyle(data.name)}>
              {data.avatarUrl ? (
                <img
                  src={data.avatarUrl}
                  alt={`${data.name}’s profile photo`}
                />
              ) : (
                <span aria-hidden="true">
                  {pull ? data.name : data.name.slice(0, 1)}
                </span>
              )}
            </div>
            <PresenceDot indicator={online ? 'online' : undefined} />
          </div>
          <div>
            <p className="eyebrow">THE TRAVELER BEHIND THE PLAN</p>
            <h1 id={profileNameId}>
              {data.name}
              {(data.avatarVerified || data.privateVerified) && (
                <VerificationBadge full={data.avatarVerified} />
              )}
            </h1>
            {profileDetails && <p>{profileDetails}</p>}
            {online && <p className="profile-presence">Online</p>}
            <div className="profile-rating">
              {data.reviewCount ? (
                <>
                  <Icon name="star" />
                  <strong>{data.averageRating!.toFixed(1)}</strong>
                  <span>
                    · {data.reviewCount}{' '}
                    {data.reviewCount === 1 ? 'review' : 'reviews'}
                  </span>
                </>
              ) : (
                <span>No reviews yet</span>
              )}
            </div>
          </div>
          {!preview && (
            <div className="profile-identity-actions">
              {data.isSelf ? (
                <>
                  <button
                    className="trip-secondary profile-verify-button"
                    onClick={() => setVerifyingProfileId(id)}
                  >
                    {data.avatarVerified
                      ? 'Photo verified'
                      : data.privateVerificationStatus === 'pending'
                        ? 'Verification pending'
                        : 'Verify profile'}
                  </button>
                  <button
                    className="trip-primary"
                    onClick={() => {
                      onEditingChange(true);
                      setError('');
                    }}
                  >
                    Edit profile
                  </button>
                </>
              ) : (
                <>
                  <button
                    className="trip-primary"
                    disabled={
                      busy ||
                      queued ||
                      !user ||
                      (pull ? !!data.pullRequest : !data.messageContact) ||
                      data.isBlocked
                    }
                    onClick={() => {
                      const contact = data.messageContact;
                      if (pull) setContacting(true);
                      else if (delivered) onMessage(delivered.threadId);
                      else if (contact?.threadId) onMessage(contact.threadId);
                      else if (contact?.privateChat) void message();
                      else if (contact?.activityId) setContacting(true);
                    }}
                  >
                    {pull
                      ? data.pullRequest?.isRecipient
                        ? 'Request received'
                        : data.pullRequest
                          ? 'Request sent'
                          : 'Send message request'
                      : queued
                        ? 'Message queued'
                        : delivered
                          ? 'View conversation ↗'
                          : data.messageContact?.activityId
                            ? 'Message publisher ↗'
                            : 'Message traveler ↗'}
                  </button>
                  <ConversationActions
                    label="Profile actions"
                    actions={[
                      {
                        label: data.isBlocked ? 'Unblock' : 'Block',
                        icon: 'ban',
                        disabled: busy,
                        dialog: !data.isBlocked,
                        onSelect: () =>
                          requireLogin(() => {
                            if (data.isBlocked) void unblockProfile();
                            else blockDialog.current?.showModal();
                          }),
                      },
                      {
                        label: 'Report',
                        icon: 'flag',
                        disabled: busy,
                        onSelect: () => requireLogin(openReport),
                      },
                    ]}
                  />
                </>
              )}
            </div>
          )}
        </div>
      </div>
      {error && (
        <p className="trip-error" role="alert">
          {error}
        </p>
      )}
      {notice && <p role="status">{notice}</p>}
      {!preview && !data.isSelf && (
        <>
          <ChatActionDialog
            dialog={blockDialog}
            action="block"
            name={data.name}
            onConfirm={() => setProfileBlocked(true)}
          />
          <RejectRequestDialog
            dialog={reportDialog}
            title="Report profile"
            description="Tell Team Earth why you’re reporting this profile."
            busyLabel="Submitting…"
            reasons={reportReasons}
            minDetails={0}
            onReject={report}
          />
        </>
      )}
      {contacting &&
        (pull ? !data.pullRequest : data.messageContact?.activityId) &&
        !data.isBlocked && (
          <form className="profile-contact-form" onSubmit={message}>
            <h3>A little introduction goes a long way.</h3>
            <p>{data.name} can accept or decline your message request.</p>
            <label htmlFor="profile-introduction">
              Your introduction
              <textarea
                id="profile-introduction"
                name="text"
                rows={3}
                minLength={1}
                maxLength={2000}
                placeholder="Hi! I noticed we enjoy similar kinds of travel…"
                required
                autoFocus
              />
            </label>
            <div className="trip-connect-buttons">
              <button className="trip-primary" disabled={busy}>
                {busy ? 'Sending…' : 'Send message request'}
              </button>
              <button
                className="text-button"
                type="button"
                disabled={busy}
                onClick={() => setContacting(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      <div className="profile-layout">
        <div className="profile-main">
          <div className="profile-overview-row">
            <div className="profile-introduction">
              <section className="profile-section">
                <h2>
                  A little about {data.isSelf ? 'you' : data.name.split(' ')[0]}
                </h2>
                <ClampedText
                  lines={3}
                  text={
                    data.bio ||
                    (data.isSelf
                      ? 'Add a short bio so your future travel crew can get to know you.'
                      : 'This traveler hasn’t added a bio yet.')
                  }
                />
              </section>
              <section className="profile-section">
                <div className="profile-section-heading">
                  <h2>What brings us together</h2>
                </div>
                {data.interests.length ? (
                  <div className="profile-interest-tags">
                    {data.interests.map((interest) => {
                      const group = data.interestGroups.find((group) =>
                        group.interests.includes(interest),
                      );
                      return (
                        <span key={interest}>
                          <Icon
                            name={
                              interestGroupIcons[group?.category ?? ''] ??
                              'compass'
                            }
                            size={17}
                          />
                          {interest}
                        </span>
                      );
                    })}
                  </div>
                ) : (
                  <p>
                    {data.isSelf
                      ? 'Choose up to five interests from different corners of travel.'
                      : 'No interests shared yet.'}
                  </p>
                )}
                <div className="profile-facts">
                  <div>
                    <span className="profile-fact-icon">
                      <Icon name="globe" />
                    </span>
                    <span>
                      <strong>Languages</strong>
                      <small>
                        {data.languages.length
                          ? data.languages.join(', ')
                          : 'Not shared yet'}
                      </small>
                    </span>
                  </div>
                  <div>
                    <span className="profile-fact-icon">
                      <Icon name="verified" />
                    </span>
                    <span>
                      <strong>
                        {data.identityVerified
                          ? 'Identity verified'
                          : 'Identity not verified'}
                      </strong>
                      {data.demoIdentity && (
                        <small>Sample verification · demo profile</small>
                      )}
                    </span>
                  </div>
                  {data.avatarVerified && (
                    <div>
                      <span className="profile-fact-icon">
                        <Icon name="verified" />
                      </span>
                      <span>
                        <strong>Profile photo verified</strong>
                      </span>
                    </div>
                  )}
                </div>
              </section>
            </div>
            <aside className="profile-summary">
              {memberSince && (
                <p className="eyebrow profile-member-since">
                  Member since{' '}
                  <time dateTime={data.joinedAt ?? undefined}>
                    {memberSince}
                  </time>
                </p>
              )}
              <div className="completed-trips-overview">
                <div className="completed-trips-metric">
                  <strong>{data.completedCount}</strong>
                  <span>
                    completed {data.completedCount === 1 ? 'trip' : 'trips'}
                  </span>
                </div>
                {latestBadge &&
                  (preview ? (
                    <TravelAward badge={latestBadge} />
                  ) : (
                    <button
                      type="button"
                      className="travel-award-trigger"
                      aria-label={`${latestBadge.name}. View collected badges`}
                      aria-haspopup="dialog"
                      onClick={() => setCollection('badges')}
                    >
                      <TravelAward badge={latestBadge} />
                    </button>
                  ))}
              </div>
              <div>
                <strong>
                  {data.reviewCount ? data.averageRating!.toFixed(1) : '—'}
                </strong>
                <span>
                  {data.reviewCount
                    ? `${data.reviewCount} companion reviews`
                    : 'No companion reviews yet'}
                </span>
              </div>
              <p>
                Good company starts with getting to know the person, not just
                the plan.
              </p>
            </aside>
          </div>
          {!preview && (
            <>
              <section className="profile-section">
                <div className="profile-section-heading">
                  <h2>Completed adventures</h2>
                  <span>
                    {data.completedCount}{' '}
                    {data.completedCount === 1 ? 'trip' : 'trips'}
                    {data.completedCount > 0 && (
                      <button
                        className="profile-view-all"
                        onClick={() => setCollection('completed-trips')}
                      >
                        View all
                        <span className="sr-only"> completed trips</span>
                      </button>
                    )}
                  </span>
                </div>
                {data.completedTrips.length ? (
                  <CompletedTrips
                    key={`${id}:${data.completedTrips.map((trip) => trip.id).join(',')}`}
                    profileId={personId}
                    initial={data.completedTrips}
                    total={data.completedCount}
                    onTrip={onTrip}
                  />
                ) : (
                  <p>The next shared adventure is still ahead.</p>
                )}
              </section>
              <section className="profile-section">
                <div className="profile-section-heading">
                  <h2>Words from travel companions</h2>
                  <span>
                    {data.reviewCount
                      ? `${data.averageRating!.toFixed(1)} / 5 · ${data.reviewCount} reviews`
                      : 'No reviews yet'}
                    {data.reviewCount > 0 && (
                      <button
                        className="profile-view-all"
                        onClick={() => setCollection('reviews')}
                      >
                        View all<span className="sr-only"> reviews</span>
                      </button>
                    )}
                  </span>
                </div>
                {data.reviews.length ? (
                  <ProfileReviews
                    key={`${id}:${data.reviews.map((review) => review.id).join(',')}`}
                    profileId={personId}
                    initialReviews={data.reviews}
                    total={data.reviewCount}
                    onProfile={onProfile}
                  />
                ) : (
                  <p>
                    Reviews come from travelers who completed a trip together.
                  </p>
                )}
                {data.eligibleReviewTrips.length > 0 && (
                  <form className="profile-review-form" onSubmit={review}>
                    <h3>How was traveling together?</h3>
                    <label>
                      Shared trip
                      <Select name="tripId">
                        {data.eligibleReviewTrips.map((trip) => (
                          <option key={trip.id} value={trip.id}>
                            {trip.title}
                          </option>
                        ))}
                      </Select>
                    </label>
                    <label>
                      Rating
                      <Select name="rating" defaultValue="5">
                        {[5, 4, 3, 2, 1].map((rating) => (
                          <option key={rating} value={rating}>
                            {rating} {rating === 1 ? 'star' : 'stars'}
                          </option>
                        ))}
                      </Select>
                    </label>
                    <label>
                      Your review
                      <textarea
                        name="text"
                        rows={3}
                        minLength={20}
                        maxLength={1000}
                        required
                        placeholder="Share what it was like to travel together."
                      />
                    </label>
                    <button className="trip-primary" disabled={busy}>
                      {busy ? 'Saving…' : 'Publish review'}
                    </button>
                  </form>
                )}
              </section>
            </>
          )}
        </div>
      </div>
      {data.isSelf && data.id === id && verifyingProfileId === id && (
        <ProfileVerificationModal
          profileId={personId}
          avatarUrl={data.avatarUrl}
          verified={data.avatarVerified}
          privateStatus={data.privateVerificationStatus}
          onSubmitted={() => {
            setData((current) =>
              current?.id === id
                ? { ...current, privateVerificationStatus: 'pending' }
                : current,
            );
          }}
          onClose={() => setVerifyingProfileId(null)}
          onEdit={() => {
            setVerifyingProfileId(null);
            onEditingChange(true);
            setError('');
          }}
          onVerified={(result) => {
            setData((current) =>
              current?.id === id && current.avatarUrl === result.avatarUrl
                ? { ...current, avatarVerified: result.avatarVerified }
                : current,
            );
          }}
        />
      )}
      {collection === 'badges' && latestBadge && (
        <ProfileBadgeCollection
          badges={data.badges}
          onClose={() => setCollection(null)}
        />
      )}
      {collection && collection !== 'badges' && (
        <ProfileCollectionModal
          profileId={personId}
          kind={collection}
          total={
            collection === 'reviews' ? data.reviewCount : data.completedCount
          }
          onClose={() => setCollection(null)}
          onTrip={onTrip}
          onProfile={onProfile}
        />
      )}
    </section>
  );
}

export function ProfileEditor({
  profile,
  onSaved,
  onCancel,
}: {
  profile: ProfileData;
  onSaved: (data: ProfileData) => void;
  onCancel: () => void;
}) {
  const [bio, setBio] = useState(profile.bio);
  const [languages, setLanguages] = useState(profile.languages);
  const [interests, setInterests] = useState(profile.interests);
  const [photos, setPhotos] = useState<
    Record<ProfilePhotoType, ProfilePhotoDraft>
  >({
    avatar: profile.avatarUrl,
    cover: profile.coverUrl,
  });
  const [photoDialog, setPhotoDialog] = useState<{
    type: ProfilePhotoType;
    aspect: number;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const uploaded = useRef(new WeakMap<File, string>());
  const avatarTrigger = useRef<HTMLButtonElement>(null);
  const coverTrigger = useRef<HTMLButtonElement>(null);
  const avatar = usePhotoSource(
    typeof photos.avatar === 'object' ? photos.avatar?.file : photos.avatar,
  );
  const cover = usePhotoSource(
    typeof photos.cover === 'object' ? photos.cover?.file : photos.cover,
  );

  function closePhotoDialog() {
    const trigger =
      photoDialog?.type === 'avatar' ? avatarTrigger : coverTrigger;
    setPhotoDialog(null);
    requestAnimationFrame(() =>
      trigger.current?.focus({ preventScroll: true }),
    );
  }

  async function savePhoto(photo: ProfilePhotoDraft) {
    if (!photo || typeof photo === 'string') return photo;
    const existing = uploaded.current.get(photo.file);
    if (existing) return existing;
    const { url } = await uploadPhoto(photo.file);
    uploaded.current.set(photo.file, url);
    return url;
  }

  async function save(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || photoDialog) return;
    const form = event.currentTarget;
    setBusy(true);
    setError('');
    try {
      const avatarUrl = await savePhoto(photos.avatar);
      if (!form.isConnected) return;
      const coverUrl = await savePhoto(photos.cover);
      if (!form.isConnected) return;
      const updated = await api<ProfileData>(`/profiles/${profile.id}`, {
        body: { bio: bio.trim(), interests, languages, avatarUrl, coverUrl },
      });
      if (form.isConnected) onSaved(updated);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="profile-page" aria-labelledby="edit-profile-heading">
      <div className="page-back-navigation">
        <button
          className="text-button back-button"
          onClick={onCancel}
          disabled={busy}
        >
          <Icon name="back" />
          Back
        </button>
      </div>
      <form className="profile-editor" onSubmit={save}>
        <div className="profile-hero">
          <button
            ref={coverTrigger}
            aria-label="Edit cover photo"
            className={`profile-cover profile-photo-trigger ${cover ? 'has-photo' : ''}`}
            type="button"
            disabled={busy}
            onClick={({ currentTarget }) =>
              setPhotoDialog({
                type: 'cover',
                aspect: currentTarget.clientWidth / currentTarget.clientHeight,
              })
            }
          >
            {cover && <img src={cover} alt="" />}
            <Icon name="edit" />
          </button>
          <div className="profile-identity">
            <div className="presence-avatar profile-presence-avatar">
              <button
                ref={avatarTrigger}
                aria-label="Edit profile photo"
                className="profile-avatar profile-photo-trigger"
                style={avatarStyle(profile.name)}
                type="button"
                disabled={busy}
                onClick={() => setPhotoDialog({ type: 'avatar', aspect: 1 })}
              >
                {avatar ? (
                  <img src={avatar} alt="" />
                ) : (
                  <span aria-hidden="true">{profile.name.slice(0, 1)}</span>
                )}
                <Icon name="edit" />
              </button>
            </div>
            <div>
              <h1 id="edit-profile-heading">Edit profile</h1>
            </div>
            <div className="profile-identity-actions">
              <button
                className="trip-secondary profile-verify-button"
                type="button"
                disabled={busy}
                onClick={onCancel}
              >
                Cancel
              </button>
              <button className="trip-primary" type="submit" disabled={busy}>
                {busy ? 'Saving…' : 'Save changes'}
              </button>
            </div>
          </div>
        </div>
        <div className="profile-layout">
          <div className="profile-main profile-edit-fields">
            <section className="profile-section">
              <h2>
                <label htmlFor="profile-bio">A little about you</label>
              </h2>
              <textarea
                id="profile-bio"
                rows={4}
                maxLength={1200}
                placeholder="Your travel pace, favorite discoveries, and what good company means to you…"
                value={bio}
                onChange={(event) => setBio(event.target.value)}
                disabled={busy}
              />
            </section>
            <section className="profile-section">
              <h2>
                <label htmlFor="profile-languages">Languages</label>
              </h2>
              <Select
                id="profile-languages"
                value=""
                disabled={busy || languages.length >= 20}
                onChange={(event) => {
                  const language = event.currentTarget.value;
                  setLanguages((current) =>
                    !language ||
                    current.length >= 20 ||
                    current.includes(language)
                      ? current
                      : [...current, language],
                  );
                }}
              >
                <option value="" disabled>
                  {languages.length >= 20
                    ? '20 languages selected'
                    : 'Add a language'}
                </option>
                {profileLanguageOptions
                  .filter(
                    (language) =>
                      !languages.some(
                        (saved) =>
                          saved.toLowerCase() === language.toLowerCase(),
                      ),
                  )
                  .map((language) => (
                    <option key={language}>{language}</option>
                  ))}
              </Select>
              {languages.length > 0 && (
                <div className="profile-interest-tags profile-language-tags">
                  {languages.map((language) => (
                    <span key={language}>
                      {language}
                      <button
                        type="button"
                        aria-label={`Remove ${language}`}
                        disabled={busy}
                        onClick={() =>
                          setLanguages((current) =>
                            current.filter((value) => value !== language),
                          )
                        }
                      >
                        <Icon name="close" size={7.2} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </section>
            <section className="profile-section">
              <div className="interest-picker-heading">
                <h2>What brings us together</h2>
                <span role="status">{interests.length} / 5 selected</span>
              </div>
              <p>
                Choose up to five interests across adventure, culture, food,
                nature, and travel style.
              </p>
              <div className="interest-categories">
                {profile.interestGroups.map((group) => (
                  <fieldset key={group.category} disabled={busy}>
                    <legend>{group.category}</legend>
                    <div className="selection-tags">
                      {group.interests.map((interest) => {
                        const selected = interests.includes(interest);
                        return (
                          <button
                            type="button"
                            key={interest}
                            aria-pressed={selected}
                            disabled={!selected && interests.length >= 5}
                            onClick={() =>
                              setInterests((current) =>
                                selected
                                  ? current.filter(
                                      (value) => value !== interest,
                                    )
                                  : current.length < 5
                                    ? [...current, interest]
                                    : current,
                              )
                            }
                          >
                            <Icon
                              name={
                                interestGroupIcons[group.category] ?? 'compass'
                              }
                              size={17}
                            />
                            {interest}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                ))}
              </div>
            </section>
          </div>
        </div>
        {error && (
          <p className="trip-error" role="alert">
            {error}
          </p>
        )}
      </form>
      {photoDialog && (
        <ProfilePhotoDialog
          {...photoDialog}
          photo={photos[photoDialog.type]}
          onClose={closePhotoDialog}
          onApply={(photo) => {
            setPhotos((current) => ({ ...current, [photoDialog.type]: photo }));
            closePhotoDialog();
          }}
        />
      )}
    </section>
  );
}
