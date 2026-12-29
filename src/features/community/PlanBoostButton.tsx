import { useEffect, useState } from 'react';
import { Icon } from '../../components/Icon';
import { api, errorMessage } from './http';
import { PaymentChoices } from './Payment';
import { usePayment } from './use-payment';

type BoostStatus = { boostedUntil: number | null };

export function PlanBoostButton({
  path,
  onBoosted,
}: {
  path: string;
  onBoosted: () => void;
}) {
  const payment = usePayment('boost');
  const [status, setStatus] = useState<BoostStatus>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [reload, setReload] = useState(0);
  const boostedUntil = status?.boostedUntil;
  const active = boostedUntil != null;

  useEffect(() => {
    let controller: AbortController;
    function load() {
      controller?.abort();
      controller = new AbortController();
      const { signal } = controller;
      void api<BoostStatus>(path, { signal })
        .then((data) => {
          if (signal.aborted) return;
          setStatus(data);
          setLoadError('');
        })
        .catch((error) => {
          if (!signal.aborted) setLoadError(errorMessage(error));
        });
    }
    load();
    window.addEventListener('focus', load);
    return () => {
      controller.abort();
      window.removeEventListener('focus', load);
    };
  }, [path, reload]);

  useEffect(() => {
    if (boostedUntil == null) return;
    const timer = window.setTimeout(
      () => {
        setStatus({ boostedUntil: null });
        setReload((value) => value + 1);
      },
      Math.max(0, boostedUntil - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, [boostedUntil]);

  async function boost() {
    setBusy(true);
    setError('');
    try {
      await payment.run(async () => {
        setStatus(await api<BoostStatus>(path, { body: {} }));
        setReload((value) => value + 1);
        onBoosted();
      });
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className="trip-primary"
        disabled={!status || busy || active}
        onClick={() => void boost()}
      >
        <Icon name="sparkles" />
        {active ? 'Boost active' : busy ? 'Boosting…' : 'Boost'}
      </button>
      {payment.offer && (
        <PaymentChoices
          product="boost"
          offer={payment.offer}
          onAvailable={payment.resume}
          onDismiss={payment.dismiss}
        />
      )}
      {(error || loadError) && (
        <p className="trip-error" role="alert">
          {error || loadError}{' '}
          {!status && (
            <button
              type="button"
              className="text-button"
              onClick={() => setReload((value) => value + 1)}
            >
              Try again.
            </button>
          )}
        </p>
      )}
    </>
  );
}
