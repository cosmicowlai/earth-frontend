import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { modalDismissProps } from '../../components/modal-dismiss';
import { api, errorMessage } from './http';

import type { Currency, Offer, Product } from './use-payment';

export function PaymentDialog({
  title,
  onDismiss,
  children,
  busy = false,
  preview = false,
}: {
  title: string;
  onDismiss: () => void;
  children: ReactNode;
  busy?: boolean;
  preview?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, [preview]);

  const content = (
    <>
      <div className="trip-form-heading">
        <h2 id={titleId}>{title}</h2>
        <button
          type="button"
          className="dialog-close"
          aria-label="Close"
          disabled={busy}
          onClick={() => (preview ? onDismiss() : dialog.current?.close())}
        >
          ×
        </button>
      </div>
      {children}
    </>
  );

  if (preview) {
    return (
      <section className="settings-card" aria-labelledby={titleId}>
        {content}
      </section>
    );
  }

  return createPortal(
    <dialog
      ref={dialog}
      className="composer-dialog rejection-dialog"
      aria-labelledby={titleId}
      aria-busy={busy}
      onClose={onDismiss}
      {...modalDismissProps(busy)}
    >
      <div className="trip-form">{content}</div>
    </dialog>,
    document.body,
  );
}

export function PaymentChoices({
  product,
  offer,
  onAvailable,
  onDismiss,
  preview = false,
}: {
  product: Product;
  offer: Offer;
  onAvailable?: () => Promise<void>;
  onDismiss: () => void;
  preview?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function checkout(currency: Currency) {
    setBusy(true);
    setError('');
    try {
      const { checkoutUrl } = await api<{ checkoutUrl: string | null }>(
        `/billing/checkout/${product}/${currency}`,
        { body: {} },
      );
      if (checkoutUrl === null) {
        await onAvailable?.();
        onDismiss();
        return;
      }
      if (!checkoutUrl) throw new Error('Invalid checkout response.');
      window.location.assign(checkoutUrl);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  const title = product === 'boost' ? 'Buy a Boost' : 'Buy Magnet mode';
  return (
    <PaymentDialog
      title={title}
      busy={busy}
      onDismiss={onDismiss}
      preview={preview}
    >
      <p>
        {product === 'boost'
          ? 'One Boost for one plan.'
          : '30 days of Magnet mode with manual renewal.'}
      </p>
      {error && (
        <p className="trip-error" role="alert">
          {error}
        </p>
      )}
      <div className="trip-connect-buttons request-actions">
        {(!offer.pendingCurrency || offer.pendingCurrency === 'USD') && (
          <button
            type="button"
            className="trip-primary"
            disabled={busy}
            onClick={() => void checkout('USD')}
          >
            {offer.pendingCurrency
              ? 'Resume card checkout'
              : `Pay $${(offer.usdAmount / 100).toFixed(2)} by card`}
          </button>
        )}
        {(!offer.pendingCurrency || offer.pendingCurrency === 'INR') && (
          <button
            type="button"
            className="trip-primary"
            disabled={busy}
            onClick={() => void checkout('INR')}
          >
            {offer.pendingCurrency
              ? 'Resume INR checkout'
              : `Pay ₹${(offer.inrAmount / 100).toFixed(2)} by UPI or card`}
          </button>
        )}
      </div>
    </PaymentDialog>
  );
}

type Confirmation = { status: 'pending' | 'paid' | 'closed'; product: Product };

export function PaymentReturn({ signedIn }: { signedIn: boolean }) {
  const [id] = useState(() => {
    const query = new URLSearchParams(window.location.search);
    const reference =
      query.get('checkout') ?? query.get('razorpay_payment_link_reference_id');
    return reference && /^[\da-f-]{36}$/i.test(reference) ? reference : null;
  });
  const [result, setResult] = useState<Confirmation>();
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (!id || !signedIn) return;
    const controller = new AbortController();
    void api<Confirmation | { disabled: true }>(`/billing/confirm/${id}`, {
      body: {},
      signal: controller.signal,
    })
      .then((next) => {
        if (controller.signal.aborted) return;
        setResult('disabled' in next ? undefined : next);
        setError('');
      })
      .catch((error) => {
        if (!controller.signal.aborted) setError(errorMessage(error));
      })
      .finally(() => {
        if (!controller.signal.aborted) setChecking(false);
      });
    return () => controller.abort();
  }, [id, signedIn, retry]);

  if (!id || !signedIn || (!result && !error)) return null;

  function continueToEarth() {
    window.location.replace(
      result?.product === 'magnet' ? '/#/settings' : '/#/plans',
    );
  }

  const status = {
    pending: 'Payment is still pending.',
    closed: 'This checkout expired or was cancelled.',
    paid:
      result?.product === 'magnet'
        ? 'Payment confirmed. You can turn on Magnet mode in Settings.'
        : 'Payment confirmed. Select Boost on a plan to use your purchase.',
  };

  return (
    <PaymentDialog
      title="Payment status"
      onDismiss={continueToEarth}
      busy={checking}
    >
      <p
        className={error && !checking ? 'trip-error' : undefined}
        role="status"
      >
        {checking
          ? 'Checking payment…'
          : error || (result && status[result.status])}
      </p>
      <div className="trip-connect-buttons request-actions">
        {(error || result?.status === 'pending') && (
          <button
            type="button"
            className="trip-secondary"
            disabled={checking}
            onClick={() => {
              setChecking(true);
              setRetry((value) => value + 1);
            }}
          >
            Check again
          </button>
        )}
        <button
          type="button"
          className="trip-primary"
          disabled={checking}
          onClick={continueToEarth}
        >
          Continue to Earth
        </button>
      </div>
    </PaymentDialog>
  );
}
