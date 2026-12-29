import { useInlineValidation } from '../../components/useInlineValidation';
import { useId, useState, type RefObject, type SubmitEvent } from 'react';
import { modalDismissProps } from '../../components/modal-dismiss';
import { Select } from '../../components/Select';
import { planRejectionReasons } from './dialog-reasons';
import { errorMessage } from './http';

export function RejectRequestDialog({
  dialog,
  onReject,
  title = 'Reject request',
  description = 'Let the traveler know why you’re declining. Your reason will appear in the conversation.',
  busyLabel = 'Rejecting…',
  maxLength = 2000,
  reasons = planRejectionReasons,
  minDetails = 10,
  labels,
}: {
  dialog: RefObject<HTMLDialogElement | null>;
  onReject: (
    reason: string,
    fields: { category: string; details: string },
  ) => Promise<void>;
  title?: string;
  description?: string;
  busyLabel?: string;
  maxLength?: number;
  reasons?: string[];
  minDetails?: number;
  labels?: {
    category: string;
    placeholder: string;
    details: string;
    submit: string;
  };
}) {
  const validation = useInlineValidation();
  const titleId = useId();
  const reasonId = useId();
  const [category, setCategory] = useState('');
  const [details, setDetails] = useState('');
  const minimum = Math.max(minDetails, category === 'Other' ? 1 : 0);
  const detailsLimit = maxLength - (category ? category.length + 2 : 0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !validation.validate(event.currentTarget)) return;
    const text = details.trim();
    if (text.length < minimum) {
      validation.showError(
        event.currentTarget,
        'details',
        minimum === 1
          ? 'Enter details for this reason.'
          : `Enter at least ${minimum} characters.`,
      );
      return;
    }
    if (text.length > detailsLimit) {
      validation.showError(
        event.currentTarget,
        'details',
        `Enter no more than ${detailsLimit} characters.`,
      );
      return;
    }
    setBusy(true);
    setError('');
    try {
      await onReject([category, text].filter(Boolean).join(': '), {
        category,
        details: text,
      });
      dialog.current?.close();
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      className="composer-dialog rejection-dialog"
      aria-labelledby={titleId}
      onClose={() => {
        setCategory('');
        setDetails('');
        validation.reset();
        setError('');
      }}
      {...modalDismissProps(busy)}
    >
      <form
        className="trip-form"
        noValidate
        onInput={validation.onInput}
        onSubmit={submit}
      >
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
        <p>{description}</p>
        {reasons.length > 0 && (
          <label>
            {labels?.category ?? 'Reason'}
            <Select
              name="category"
              value={category}
              required
              disabled={busy}
              onChange={(event) => {
                setCategory(event.target.value);
                validation.clear('category');
                validation.clear('details');
              }}
              {...validation.props('category')}
            >
              <option value="" disabled>
                {labels?.placeholder ?? 'Select a reason'}
              </option>
              {reasons.map((reason) => (
                <option key={reason}>{reason}</option>
              ))}
            </Select>
            {validation.message('category')}
          </label>
        )}
        <label htmlFor={reasonId}>
          {labels?.details ??
            (reasons.length === 0
              ? 'Reason'
              : minimum
                ? 'Details'
                : 'Details (optional)')}
        </label>
        <textarea
          id={reasonId}
          name="details"
          {...validation.props('details')}
          required={minimum > 0}
          minLength={minimum}
          maxLength={detailsLimit}
          rows={4}
          value={details}
          disabled={busy}
          onChange={(event) => setDetails(event.target.value)}
          placeholder="Share any relevant details…"
        />
        {validation.message('details')}
        {minimum > 1 && <small>At least {minimum} characters.</small>}
        {error && (
          <p className="trip-error" role="alert">
            {error}
          </p>
        )}
        <div className="trip-connect-buttons request-actions">
          <button
            type="button"
            className="trip-secondary"
            disabled={busy}
            onClick={() => dialog.current?.close()}
          >
            Cancel
          </button>
          <button
            className="trip-primary"
            disabled={busy || (reasons.length > 0 && !category)}
          >
            {busy ? busyLabel : (labels?.submit ?? title)}
          </button>
        </div>
      </form>
    </dialog>
  );
}
