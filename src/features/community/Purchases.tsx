import { PaymentDialog } from './Payment';

type Purchase = {
  id: string;
  product: 'boost' | 'magnet';
  currency: 'USD' | 'INR';
  amount: number;
  purchasedAt: number | null;
  validUntil: number | null;
  usedAt: number | null;
};

export type PurchaseHistory = {
  magnetAccessStatus: 'disabled' | 'unlimited' | 'active' | 'expired';
  magnetValidUntil: number | null;
  purchases: Purchase[];
};

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
const expiryFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export function ValidUntil({ timestamp }: { timestamp: number }) {
  return (
    <time dateTime={new Date(timestamp).toISOString()}>
      {expiryFormat.format(timestamp)}
    </time>
  );
}

export function Purchases({
  history,
  error,
  onRetry,
  onDismiss,
}: {
  history: PurchaseHistory | null;
  error: string;
  onRetry: () => void;
  onDismiss: () => void;
}) {
  return (
    <PaymentDialog title="Purchases" onDismiss={onDismiss}>
      {error && (
        <p role="alert" className="trip-error">
          {error}{' '}
          <button type="button" className="text-button" onClick={onRetry}>
            Try again
          </button>
        </p>
      )}
      {history ? (
        history.purchases.length ? (
          <ul className="settings-purchase-list">
            {history.purchases.map((purchase) => (
              <li key={purchase.id} className="settings-row">
                <span>
                  <strong>
                    {purchase.product === 'boost' ? 'Boost' : 'Magnet mode'}
                  </strong>
                  <small>
                    {purchase.purchasedAt !== null && (
                      <>
                        <time
                          dateTime={new Date(
                            purchase.purchasedAt,
                          ).toISOString()}
                        >
                          {dateFormat.format(purchase.purchasedAt)}
                        </time>
                        {' · '}
                      </>
                    )}
                    {purchase.product === 'boost'
                      ? purchase.usedAt === null
                        ? 'Available'
                        : 'Used'
                      : purchase.validUntil !== null && (
                          <>
                            Valid till{' '}
                            <ValidUntil timestamp={purchase.validUntil} />
                          </>
                        )}
                  </small>
                </span>
                <span>
                  {new Intl.NumberFormat(undefined, {
                    style: 'currency',
                    currency: purchase.currency,
                  }).format(purchase.amount / 100)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p>No purchases yet.</p>
        )
      ) : (
        !error && <p role="status">Loading purchases…</p>
      )}
    </PaymentDialog>
  );
}
