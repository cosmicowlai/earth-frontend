import { useRef, useState, type ReactNode } from 'react';
import { RejectRequestDialog } from './RejectRequestDialog';
import { verificationRejectionReasons } from './dialog-reasons';
import { ChatVerificationBadge } from './VerificationBadge';
import { ChatAvatar } from './ChatAvatar';
import { api, ApiError, errorMessage, type VerificationRequest } from './http';

export function VerificationConversation({
  request,
  backButton,
  onProfile,
  resolution,
  onResolved,
}: {
  request: VerificationRequest;
  backButton: ReactNode;
  onProfile: (id: string) => void;
  resolution?: { message: string; closing: boolean };
  onResolved: (request: VerificationRequest, notice: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  const rejectionDialog = useRef<HTMLDialogElement>(null);
  async function decide(decision: 'accepted' | 'rejected', reason?: string) {
    if (busy || !loaded || resolution) return;
    setBusy(true);
    setError('');
    try {
      await api(`/verification-requests/${request.id}/${decision}`, {
        body: reason === undefined ? {} : { reason },
      });
      onResolved(
        request,
        decision === 'accepted'
          ? 'Private verification approved.'
          : 'Private verification rejected.',
      );
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 404) {
        onResolved(request, 'This verification request is already closed.');
      } else {
        if (reason !== undefined) throw failure;
        setError(errorMessage(failure));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className={`verification-conversation ${resolution?.closing ? 'verification-conversation-exit' : ''}`}
    >
      <header className="conversation-header">
        {backButton}
        <button
          type="button"
          className="presence-avatar conversation-avatar"
          aria-label={`View ${request.name}'s profile`}
          onClick={() => onProfile(request.userId)}
        >
          <ChatAvatar name={request.name} />
        </button>
        <div className="conversation-identity">
          <strong className="chat-verified-name">
            {request.name}
            <ChatVerificationBadge verification={request} />
          </strong>
          <span className="conversation-context">Private verification</span>
        </div>
      </header>
      <div className="message-history" aria-label="Verification request">
        <div className="message-row">
          <div className="message-bubble verification-request-bubble">
            <p>Selfie submitted for private review.</p>
            {!resolution && (
              <>
                <img
                  src={`/api/verification-requests/${request.id}/photo`}
                  alt={`Private selfie submitted by ${request.name}`}
                  onLoad={() => setLoaded(true)}
                  onError={() => {
                    setLoaded(false);
                    setError(
                      'The selfie could not be loaded. Reopen the request to try again.',
                    );
                  }}
                />
                <div className="trip-connect-buttons request-actions">
                  <button
                    className="trip-primary"
                    disabled={busy || !loaded}
                    onClick={() => void decide('accepted')}
                  >
                    Approve
                  </button>
                  <button
                    className="trip-secondary"
                    disabled={busy || !loaded}
                    onClick={() => rejectionDialog.current?.showModal()}
                  >
                    Reject
                  </button>
                </div>
              </>
            )}
            {error && (
              <p className="trip-error" role="alert">
                {error}
              </p>
            )}
          </div>
        </div>
        {resolution && (
          <div className="verification-toast" role="status">
            {resolution.message}
          </div>
        )}
      </div>
      <RejectRequestDialog
        dialog={rejectionDialog}
        title="Reject verification"
        reasons={verificationRejectionReasons}
        description="Explain why you’re rejecting this request. Team Earth will send your reason to the applicant."
        onReject={(reason) => decide('rejected', reason.trim())}
      />
    </div>
  );
}
