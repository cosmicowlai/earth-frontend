import { useEffect, useState } from 'react';

export function usePhotoSource(source: File | string | null | undefined) {
  const [local, setLocal] = useState<{ file: File; url: string } | null>(null);
  useEffect(() => {
    if (!source || typeof source === 'string') return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLocal({ file: source, url: reader.result });
      }
    };
    reader.readAsDataURL(source);
    return () => reader.abort();
  }, [source]);
  if (typeof source === 'string') return source;
  return local?.file === source ? local?.url : undefined;
}
