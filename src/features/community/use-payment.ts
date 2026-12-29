import { useRef, useState } from 'react';
import { ApiError, api } from './http';

export type Product = 'boost' | 'magnet';
export type Currency = 'USD' | 'INR';
export type Offer = {
  paymentRequired: boolean;
  usdAmount: number;
  inrAmount: number;
  pendingCurrency: Currency | null;
};

export function usePayment(product: Product) {
  const pending = useRef<(() => Promise<void>) | null>(null);
  const [offer, setOffer] = useState<Offer | null>(null);

  async function run(action: () => Promise<void>) {
    setOffer(null);
    try {
      await action();
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 402) throw error;
      const next = await api<Offer | { paymentRequired: false }>(
        `/billing/offers/${product}`,
        { body: {} },
      );
      if (next.paymentRequired) {
        pending.current = action;
        setOffer(next);
      } else await action();
    }
  }

  return {
    offer,
    run,
    resume: async () => {
      await pending.current?.();
    },
    dismiss: () => {
      pending.current = null;
      setOffer(null);
    },
  };
}
