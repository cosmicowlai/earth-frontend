import { useEffect, useRef, useState } from 'react';
import { api, errorMessage } from './http';
import { listTrips } from '../trips/api';
import type { Quickie } from '../quickies/quickie';
import type { Trip } from '../trips/api';

type Props = { count: number; query: string } & (
  | { kind: 'trips'; append: (items: Trip[]) => void }
  | { kind: 'quickies'; append: (items: Quickie[]) => void }
);
export function MorePlans(props: Props) {
  const [offset, setOffset] = useState(100);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  if (props.count < 100 || done) return null;
  async function more() {
    if (busy) return;
    setBusy(true);
    setError('');
    const controller = new AbortController();
    request.current = controller;
    const query = new URLSearchParams(props.query);
    query.set('offset', String(offset));
    try {
      if (props.kind === 'trips') {
        const items = await listTrips(query.toString(), controller.signal);
        if (controller.signal.aborted) return;
        props.append(items);
        setDone(items.length < 100);
      } else {
        const items = await api<Quickie[]>('/quickies?' + query, {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        props.append(items);
        setDone(items.length < 100);
      }
      setOffset(offset + 100);
    } catch (e) {
      if (!controller.signal.aborted) setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {error && <p role="alert">{error}</p>}
      <button
        type="button"
        className="trip-secondary"
        onClick={() => void more()}
        disabled={busy}
      >
        {busy ? 'Loading…' : 'Load more plans'}
      </button>
    </>
  );
}
