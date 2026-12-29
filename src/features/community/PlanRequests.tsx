import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { avatarStyle } from '../../components/avatar-color';
import { Icon } from '../../components/Icon';
import { modalDismissProps } from '../../components/modal-dismiss';
import { useAuth } from './auth-context';
import { api, errorMessage } from './http';
import { PlanActionButton } from './PlanActionButton';
import { PlanBoostButton } from './PlanBoostButton';
import { RejectRequestDialog } from './RejectRequestDialog';
import { respondToRequest, type RequestKind } from './request-decisions';

type PlanRequest = {
  id: string;
  userId: string;
  name: string;
  city: string;
  avatarUrl: string | null;
  seats: number;
  status: 'accepted' | 'pending';
};

export function PlanRequests<Plan>({
  id,
  kind,
  onChanged,
  onProfile,
  onEdit,
  onCancelled,
}: {
  id: string;
  kind: RequestKind;
  onChanged: () => void;
  onProfile: (id: string) => void;
  onEdit: () => void;
  onCancelled: (plan: Plan) => void;
}) {
  const { user } = useAuth();
  const dialogId = useId();
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const rejectDialog = useRef<HTMLDialogElement>(null);
  const rejecting = useRef<PlanRequest | null>(null);
  const [requests, setRequests] = useState<PlanRequest[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [decisionError, setDecisionError] = useState('');
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const pending = requests?.filter(
    (request) => request.status === 'pending',
  ).length;
  const planPath = `/${kind === 'travel' ? 'trips' : 'quickies'}/${id}`;
  const path = `${planPath}/requests`;

  useEffect(() => {
    const controller = new AbortController();
    let loading = false;
    async function load() {
      if (loading) return;
      loading = true;
      try {
        const list = await api<PlanRequest[]>(path, {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        setRequests(list);
        setLoadError('');
      } catch (error) {
        if (!controller.signal.aborted) setLoadError(errorMessage(error));
      } finally {
        loading = false;
      }
    }
    void load();
    const timer = window.setInterval(() => {
      if (!document.hidden) void load();
    }, 15000);
    window.addEventListener('focus', load);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      window.removeEventListener('focus', load);
    };
  }, [path, reload]);

  async function decide(request: PlanRequest, reason?: string) {
    if (!user || busy) return;
    setBusy(true);
    setDecisionError('');
    try {
      await respondToRequest(kind, request.id, user.id, request.userId, reason);
      setRequests((current) => {
        if (!current) return current;
        const remaining = current.filter(({ id }) => id !== request.id);
        if (reason !== undefined) return remaining;
        const accepted: PlanRequest = { ...request, status: 'accepted' };
        return [...remaining, accepted].sort((a, b) =>
          a.status.localeCompare(b.status),
        );
      });
      onChanged();
    } catch (error) {
      if (reason !== undefined) throw error;
      setDecisionError(errorMessage(error));
    } finally {
      setBusy(false);
      setReload((value) => value + 1);
    }
  }

  return (
    <>
      <div className="trip-connect-buttons">
        <button
          type="button"
          className="trip-primary"
          aria-haspopup="dialog"
          aria-controls={dialogId}
          onClick={() => {
            setDecisionError('');
            setReload((value) => value + 1);
            dialog.current?.showModal();
          }}
        >
          <Icon name="message" />
          {pending === undefined
            ? 'View requests'
            : `View requests (${pending})`}
        </button>
        <PlanBoostButton
          key={path}
          path={`${planPath}/boost`}
          onBoosted={onChanged}
        />
        {requests && !requests.some(({ status }) => status === 'accepted') && (
          <>
            <button
              type="button"
              className="trip-secondary plan-management-button"
              aria-haspopup="dialog"
              onClick={onEdit}
            >
              Change plan
            </button>
            <PlanActionButton
              id={id}
              kind={kind}
              action="cancel"
              onUpdated={onCancelled}
            />
          </>
        )}
      </div>
      {createPortal(
        <>
          <dialog
            id={dialogId}
            ref={dialog}
            className="travelers-dialog"
            aria-labelledby={titleId}
            {...modalDismissProps(busy)}
          >
            <header className="travelers-dialog-header">
              <h2 id={titleId}>Requests</h2>
              <button
                type="button"
                className="travelers-dialog-close"
                aria-label="Close requests"
                disabled={busy}
                onClick={() => dialog.current?.close()}
              >
                ×
              </button>
            </header>
            <div className="joined-travelers">
              {loadError && (
                <p className="trip-error" role="alert">
                  {loadError}{' '}
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => setReload((value) => value + 1)}
                  >
                    Try again.
                  </button>
                </p>
              )}
              {decisionError && (
                <p className="trip-error" role="alert">
                  {decisionError}
                </p>
              )}
              {requests?.length ? (
                <div className="joined-travelers-list">
                  {requests.map((request) => (
                    <div className="plan-request-row" key={request.id}>
                      <button
                        type="button"
                        className="joined-traveler-card"
                        aria-label={`View ${request.name}'s profile${request.status === 'accepted' ? ' (accepted)' : ''}`}
                        disabled={busy}
                        onClick={() => {
                          dialog.current?.close();
                          onProfile(request.userId);
                        }}
                      >
                        <span
                          className="avatar"
                          style={avatarStyle(request.name)}
                          aria-hidden="true"
                        >
                          {request.avatarUrl ? (
                            <img src={request.avatarUrl} alt="" />
                          ) : (
                            request.name.slice(0, 1)
                          )}
                        </span>
                        <span className="joined-traveler-copy">
                          <strong>{request.name}</strong>
                          {(request.city || request.seats > 1) && (
                            <small>
                              {[
                                request.city,
                                request.seats > 1
                                  ? `${request.seats} places`
                                  : '',
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                            </small>
                          )}
                        </span>
                        {request.status === 'accepted' && (
                          <span className="request-status accepted">
                            Accepted
                          </span>
                        )}
                      </button>
                      {request.status === 'accepted' && (
                        <PlanActionButton
                          id={id}
                          kind={kind}
                          action="remove"
                          disabled={busy}
                          traveler={{ id: request.userId, name: request.name }}
                          onUpdated={() => {
                            setRequests(
                              (current) =>
                                current?.filter(
                                  ({ id }) => id !== request.id,
                                ) ?? null,
                            );
                            setReload((value) => value + 1);
                            onChanged();
                          }}
                        />
                      )}
                      {request.status === 'pending' && (
                        <div className="trip-connect-buttons plan-request-actions">
                          <button
                            type="button"
                            className="trip-primary"
                            aria-label={`Accept request from ${request.name}`}
                            disabled={busy}
                            onClick={() => void decide(request)}
                          >
                            Accept
                          </button>
                          <button
                            type="button"
                            className="trip-secondary"
                            aria-label={`Reject request from ${request.name}`}
                            disabled={busy}
                            onClick={() => {
                              rejecting.current = request;
                              rejectDialog.current?.showModal();
                            }}
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                !loadError && (
                  <p role="status">
                    {requests ? 'No requests yet.' : 'Loading requests…'}
                  </p>
                )
              )}
            </div>
          </dialog>
          <RejectRequestDialog
            dialog={rejectDialog}
            onReject={async (reason) => {
              if (rejecting.current) await decide(rejecting.current, reason);
            }}
          />
        </>,
        document.body,
      )}
    </>
  );
}
