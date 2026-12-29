import { useEffect, useRef, useState } from 'react';

type Saved = {
  fields: Record<string, string>;
  tags: string[];
  photos: string[];
  womenOnly: boolean;
  attempt?: { key: string; body: string };
  saved: number;
};

function restore(key: string): Saved | undefined {
  try {
    const data = JSON.parse(sessionStorage.getItem(key) ?? 'null');
    if (
      data &&
      Date.now() - data.saved < 86400000 &&
      Array.isArray(data.tags) &&
      Array.isArray(data.photos) &&
      data.fields
    )
      return data;
  } catch {
    /* Browser storage may be unavailable. */
  }
}

// Only a page exit saves drafts. Explicitly closing a composer discards it.
export function usePublication(user: string | undefined, kind: string) {
  const storage = 'earth-publication:' + user + ':' + kind;
  const [draft, setDraft] = useState(() =>
    user ? restore(storage) : undefined,
  );
  const attempt = useRef(draft?.attempt);
  const form = useRef<HTMLFormElement>(null);
  function clear() {
    attempt.current = undefined;
    setDraft(undefined);
    try {
      sessionStorage.removeItem(storage);
    } catch {
      /* Storage is optional. */
    }
  }
  function key(input: object) {
    const body = JSON.stringify(input);
    if (attempt.current?.body !== body)
      attempt.current = { key: crypto.randomUUID(), body };
    return attempt.current.key;
  }
  return { draft, clear, key, form, storage, attempt };
}

export function useSavePublication(
  publication: ReturnType<typeof usePublication>,
  tags: string[],
  photos: string[],
  womenOnly: boolean,
) {
  const { form, storage, attempt } = publication;
  useEffect(() => {
    function save() {
      if (!form.current) return;
      try {
        const fields: Record<string, string> = {};
        for (const field of form.current.elements) {
          if (
            (field instanceof HTMLInputElement ||
              field instanceof HTMLSelectElement ||
              field instanceof HTMLTextAreaElement) &&
            field.name &&
            field.type !== 'file'
          )
            fields[field.name] = field.value;
        }
        sessionStorage.setItem(
          storage,
          JSON.stringify({
            fields,
            tags,
            photos,
            womenOnly,
            attempt: attempt.current,
            saved: Date.now(),
          }),
        );
      } catch {
        /* Keep editing available even if storage is full. */
      }
    }
    window.addEventListener('pagehide', save);
    return () => window.removeEventListener('pagehide', save);
  }, [form, storage, attempt, tags, photos, womenOnly]);
}
