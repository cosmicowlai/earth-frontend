import { useInlineValidation } from '../../components/useInlineValidation';
import { sendEncryptedContact } from './message-crypto';
import { useQueuedContact } from './useQueuedContact';
import { PlanActionButton } from './PlanActionButton';
import { Icon } from '../../components/Icon';
import { useState, type SubmitEvent } from 'react';
import { useAuth } from './auth-context';
import { errorMessage } from './http';
import type { Trip } from '../trips/api';

type Props = {
  trip: Trip;
  onUpdate: (trip: Trip) => void;
  onMessage: (id: string) => void;
};
export function TripActions({ trip, onUpdate, onMessage }: Props) {
  const { user, requireLogin } = useAuth();
  const [action, setAction] = useState<'request' | 'message' | null>(null);
  const validation = useInlineValidation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const messagePath = `/trips/${trip.id}/message`;
  const requestPath = `/trips/${trip.id}/request`;
  const { queued, delivered } = useQueuedContact(
    user?.id,
    messagePath,
    requestPath,
  );
  const threadId = delivered?.threadId ?? trip.threadId;
  const isFull = trip.spotsLeft < 1;
  const closed =
    trip.cancelled ||
    trip.requestStatus === 'declined' ||
    trip.requestStatus === 'removed' ||
    trip.requestStatus === 'cancelled';
  const requested =
    trip.requestStatus ||
    delivered?.path === requestPath ||
    (trip.groupSize === 2 && !!threadId);
  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validation.validate(event.currentTarget)) return;
    const data = new FormData(event.currentTarget);
    const text = String(data.get('text') || '').trim();
    if (!user || !trip.publisher || busy || isFull || closed) return;
    if (!text) {
      validation.showError(event.currentTarget, 'text', 'Enter a message.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const result = await sendEncryptedContact(
        user.id,
        trip.publisher.id,
        action === 'request' ? requestPath : messagePath,
        text,
        action === 'request' ? Number(data.get('seats')) : undefined,
      );
      setAction(null);
      if (!result?.threadId) return;
      onUpdate({
        ...trip,
        requestStatus:
          action === 'request' || (trip.groupSize === 2 && !trip.requestStatus)
            ? 'pending'
            : trip.requestStatus,
        threadId: result.threadId,
      });
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  if (!trip.publisher)
    return (
      <p className="community-note">
        This older plan has no registered publisher.
      </p>
    );
  return (
    <div className="trip-connect">
      {trip.requestStatus && trip.requestStatus !== 'cancelled' && (
        <p
          className={
            trip.requestStatus === 'left'
              ? 'request-status left'
              : `trip-request-notice ${trip.requestStatus}`
          }
        >
          Request{' '}
          {trip.requestStatus === 'left'
            ? 'closed · you left this plan'
            : trip.requestStatus}
        </p>
      )}
      {queued && !isFull && !closed ? (
        <p role="status" className="trip-request-notice pending">
          Message queued for encrypted delivery.
        </p>
      ) : !action || isFull || closed || (action === 'message' && threadId) ? (
        <div className="trip-connect-buttons">
          <button
            className="trip-primary"
            disabled={!threadId && (isFull || closed)}
            onClick={() =>
              requireLogin(() => {
                if (threadId) {
                  onMessage(threadId);
                  return;
                }
                validation.reset();
                setAction('message');
                setError('');
              })
            }
          >
            <Icon name="message" />
            {threadId ? 'View conversation ↗' : 'Message host'}
          </button>
          {trip.joined && trip.requestStatus === 'accepted' && (
            <PlanActionButton
              id={trip.id}
              kind="travel"
              action="leave"
              onUpdated={onUpdate}
            />
          )}
          {!requested && (
            <button
              className="trip-primary"
              disabled={isFull || closed}
              onClick={() =>
                requireLogin(() => {
                  validation.reset();
                  setAction('request');
                  setError('');
                })
              }
            >
              <Icon name="add-person" />
              Request to join
            </button>
          )}
        </div>
      ) : (
        <form
          noValidate
          onInput={validation.onInput}
          onSubmit={submit}
          className="connect-form"
        >
          <h4>
            {action === 'request'
              ? 'Say hello to your future travel crew.'
              : `Ask ${trip.publisher.name} about this trip.`}
          </h4>
          {action === 'request' && (
            <label>
              Places for you and your friends
              <input
                type="number"
                name="seats"
                {...validation.props('seats')}
                min={1}
                max={trip.spotsLeft}
                defaultValue={1}
                required
              />
              {validation.message('seats')}
            </label>
          )}
          <label>
            {action === 'request'
              ? 'Introduce yourself and your travel plans'
              : 'Your message'}
            <textarea
              name="text"
              {...validation.props('text')}
              minLength={1}
              maxLength={2000}
              rows={3}
              required
              placeholder={
                action === 'request'
                  ? `Hi, I’m ${user?.name ?? ''}. I’d love to join because…`
                  : 'What would you like to know?'
              }
              autoFocus
            />
            {validation.message('text')}
          </label>
          <div className="trip-connect-buttons">
            <button className="trip-primary" type="submit" disabled={busy}>
              {busy
                ? 'Sending…'
                : action === 'request'
                  ? 'Send travel request'
                  : 'Send message'}
            </button>
            <button
              className="text-button"
              type="button"
              disabled={busy}
              onClick={() => setAction(null)}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
      {error && (
        <p role="alert" className="trip-error">
          {error}
        </p>
      )}
    </div>
  );
}
