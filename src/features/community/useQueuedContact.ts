import { useEffect, useState } from 'react';
import {
  encryptedContactChanged,
  hasQueuedContact,
  type ContactReceipt,
} from './message-crypto';

export function useQueuedContact(
  userId: string | undefined,
  firstPath?: string,
  secondPath?: string,
) {
  const [queued, setQueued] = useState(false);
  const [receipt, setReceipt] = useState<ContactReceipt>();
  useEffect(() => {
    let current = true;
    const check = (event?: Event) => {
      const detail = (event as CustomEvent<ContactReceipt> | undefined)?.detail;
      if (
        detail &&
        detail.userId === userId &&
        (detail.path === firstPath || detail.path === secondPath)
      )
        setReceipt(detail);
      const paths = [firstPath, secondPath].filter(
        (path) => path !== undefined,
      );
      void Promise.all(
        userId ? paths.map((path) => hasQueuedContact(userId, path)) : [],
      )
        .then((values) => {
          if (current) setQueued(values.some(Boolean));
        })
        .catch(() => {
          if (current) setQueued(false);
        });
    };
    check();
    window.addEventListener(encryptedContactChanged, check);
    return () => {
      current = false;
      window.removeEventListener(encryptedContactChanged, check);
    };
  }, [userId, firstPath, secondPath]);
  const delivered =
    receipt &&
    receipt.userId === userId &&
    (receipt.path === firstPath || receipt.path === secondPath)
      ? receipt
      : undefined;
  return { queued, delivered };
}
