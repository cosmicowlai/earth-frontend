import { useId, useState, type RefObject, type SubmitEvent } from 'react';
import { modalDismissProps } from '../../components/modal-dismiss';
import { errorMessage } from './http';

export type ChatAction = 'block' | 'delete' | 'safety';

export function ChatActionDialog({
  dialog,
  action,
  name,
  safetyCode,
  safetyError,
  onConfirm,
}: {
  dialog: RefObject<HTMLDialogElement | null>;
  action: ChatAction | null;
  name?: string;
  safetyCode?: string;
  safetyError?: string;
  onConfirm: (action: 'block' | 'delete') => Promise<void>;
}) {
  const titleId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const title =
    action === 'safety'
      ? 'Encryption safety code'
      : action === 'block'
        ? 'Block traveler'
        : 'Delete chat';

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !action) return;
    if (action === 'safety') {
      dialog.current?.close();
      return;
    }
    setBusy(true);
    setError('');
    try {
      await onConfirm(action);
      dialog.current?.close();
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      className="composer-dialog rejection-dialog"
      aria-labelledby={titleId}
      onClose={() => setError('')}
      {...modalDismissProps(busy)}
    >
      <form className="trip-form" onSubmit={submit}>
        <div className="trip-form-heading">
          <h2 id={titleId}>{title}</h2>
          <button
            type="button"
            className="dialog-close"
            aria-label="Close"
            disabled={busy}
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
        </div>
        {action === 'safety' ? (
          <>
            <p>
              Compare this code with your contact through a trusted channel.
            </p>
            {safetyError ? (
              <p className="trip-error" role="alert">
                {safetyError}
              </p>
            ) : safetyCode ? (
              <p>
                <code>{safetyCode}</code>
              </p>
            ) : (
              <p role="status">Loading safety code…</p>
            )}
          </>
        ) : (
          <p>
            {action === 'block'
              ? `Block ${name} from messaging you?`
              : 'Remove this chat from your inbox? It will reappear if a new message arrives.'}
          </p>
        )}
        {error && (
          <p className="trip-error" role="alert">
            {error}
          </p>
        )}
        <div className="trip-connect-buttons request-actions">
          {action !== 'safety' && (
            <button
              type="button"
              className="trip-secondary"
              disabled={busy}
              onClick={() => dialog.current?.close()}
            >
              Cancel
            </button>
          )}
          <button className="trip-primary" disabled={busy}>
            {action === 'safety' ? 'Close' : busy ? 'Working…' : title}
          </button>
        </div>
      </form>
    </dialog>
  );
}
