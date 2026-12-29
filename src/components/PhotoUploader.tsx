import { uploadPhoto } from '../features/community/photo-upload';
import { useState } from 'react';
import type { ChangeEvent, Dispatch, SetStateAction } from 'react';
import { errorMessage } from '../features/community/http';

type Props = {
  id: string;
  label: string;
  description: string;
  photos: string[];
  setPhotos: Dispatch<SetStateAction<string[]>>;
  busy: boolean;
  uploading: boolean;
  setUploading: (uploading: boolean) => void;
  setError: (message: string) => void;
};

export function PhotoUploader({
  id,
  label,
  description,
  photos,
  setPhotos,
  busy,
  uploading,
  setUploading,
  setError,
}: Props) {
  const [pending, setPending] = useState<string[]>([]);

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (!files.length) return;
    if (photos.length + files.length > 6) {
      setError('Add up to six photos.');
      return;
    }
    setUploading(true);
    setError('');
    try {
      for (const file of files) {
        const result = await uploadPhoto(file);
        setPending((current) => [
          ...current.filter((url) => url !== result.url),
          ...(result.status === 'pending' ? [result.url] : []),
        ]);
        setPhotos((current) =>
          current.includes(result.url) ? current : [...current, result.url],
        );
      }
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="photo-uploader">
      <label htmlFor={id}>
        {label} <span>(optional · up to 6)</span>
      </label>
      <p>{description} JPEG, PNG, or WebP, up to 5 MB each.</p>
      <input
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        disabled={busy || uploading || photos.length >= 6}
        onChange={upload}
      />
      {uploading && <p role="status">Preparing your photos…</p>}
      {photos.some((photo) => pending.includes(photo)) && (
        <p role="status">
          Photos awaiting review can be published once approved.
        </p>
      )}
      <div className="photo-previews">
        {photos.map((photo, index) => (
          <div key={photo}>
            <img src={photo} alt={`Photo ${index + 1}`} />
            <button
              type="button"
              aria-label={`Remove photo ${index + 1}`}
              disabled={busy || uploading}
              onClick={() =>
                setPhotos((current) =>
                  current.filter((value) => value !== photo),
                )
              }
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
