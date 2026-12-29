import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type PointerEvent,
} from 'react';
import { Icon } from '../../components/Icon';
import { modalDismissProps } from '../../components/modal-dismiss';
import { errorMessage } from './http';
import { photoFileLimit } from './photo-upload';
import { usePhotoSource } from './usePhotoSource';

export type ProfilePhotoType = 'avatar' | 'cover';

type Crop = { x: number; y: number; zoom: number };
type CroppedPhoto = {
  source: File | string;
  crop: Crop;
  aspect: number;
  file: File;
};
export type ProfilePhotoDraft = string | CroppedPhoto | null;

const centered: Crop = { x: 0, y: 0, zoom: 1 };
const photoTypes = ['image/jpeg', 'image/png', 'image/webp'];

function cropBounds(image: HTMLImageElement, aspect: number, zoom: number) {
  const width =
    Math.min(image.naturalWidth, image.naturalHeight * aspect) / zoom;
  const height = width / aspect;
  return {
    width,
    height,
    overflowX: Math.max(0, image.naturalWidth - width),
    overflowY: Math.max(0, image.naturalHeight - height),
  };
}

function drawCrop(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  aspect: number,
  crop: Crop,
) {
  const context = canvas.getContext('2d');
  if (!context)
    throw new Error('Photo editing is unavailable in this browser.');
  const { width, height, overflowX, overflowY } = cropBounds(
    image,
    aspect,
    crop.zoom,
  );
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.drawImage(
    image,
    ((1 - crop.x) * overflowX) / 2,
    ((1 - crop.y) * overflowY) / 2,
    width,
    height,
    0,
    0,
    canvas.width,
    canvas.height,
  );
}

type Point = { x: number; y: number };

function gesture(points: Point[]) {
  const [first, second] = points;
  if (!first) return null;
  if (!second) return { point: first, distance: 0 };
  return {
    point: { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 },
    distance: Math.hypot(first.x - second.x, first.y - second.y),
  };
}

function cropPosition(offset: number, overflow: number) {
  return overflow ? Math.min(1, Math.max(-1, 1 - (2 * offset) / overflow)) : 0;
}

function reframe(
  crop: Crop,
  image: HTMLImageElement,
  aspect: number,
  frame: HTMLCanvasElement,
  from: Point,
  to: Point,
  scale: number,
): Crop {
  const zoom = Math.min(4, Math.max(1, crop.zoom * scale));
  if (zoom === crop.zoom && from.x === to.x && from.y === to.y) return crop;
  const current = cropBounds(image, aspect, crop.zoom);
  const next = cropBounds(image, aspect, zoom);
  const rect = frame.getBoundingClientRect();
  const left = ((1 - crop.x) * current.overflowX) / 2;
  const top = ((1 - crop.y) * current.overflowY) / 2;
  return {
    zoom,
    x: cropPosition(
      left +
        ((from.x - rect.left) * current.width -
          (to.x - rect.left) * next.width) /
          rect.width,
      next.overflowX,
    ),
    y: cropPosition(
      top +
        ((from.y - rect.top) * current.height -
          (to.y - rect.top) * next.height) /
          rect.height,
      next.overflowY,
    ),
  };
}

export function ProfilePhotoDialog({
  type,
  aspect,
  photo,
  onApply,
  onClose,
}: {
  type: ProfilePhotoType;
  aspect: number;
  photo: ProfilePhotoDraft;
  onApply: (photo: ProfilePhotoDraft) => void;
  onClose: () => void;
}) {
  const previous = typeof photo === 'string' ? null : photo;
  const [source, setSource] = useState(
    typeof photo === 'string' ? photo : (previous?.source ?? null),
  );
  const [crop, setCrop] = useState(previous?.crop ?? centered);
  const [load, setLoad] = useState<{
    url: string;
    image: HTMLImageElement | null;
  } | null>(null);
  const [error, setError] = useState('');
  const [preparing, setPreparing] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const preview = useRef<HTMLCanvasElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const pointers = useRef(new Map<number, Point>());
  const url = usePhotoSource(source);
  const image = load?.url === url ? load?.image : null;
  const label = type === 'avatar' ? 'profile photo' : 'cover photo';
  const width = type === 'avatar' ? 512 : 1600;
  const height = Math.max(1, Math.round(width / aspect));

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  useEffect(() => {
    if (!url) return;
    let active = true;
    const image = new Image();
    image.src = url;
    void image.decode().then(
      () => {
        if (active) setLoad({ url, image });
      },
      () => {
        if (active) setLoad({ url, image: null });
      },
    );
    return () => {
      active = false;
    };
  }, [url]);

  useEffect(() => {
    if (!image || !preview.current) return;
    drawCrop(preview.current, image, aspect, crop);
  }, [aspect, crop, image]);

  useEffect(() => {
    const frame = preview.current;
    if (!image || !frame || preparing) return;
    const zoomWithWheel = (event: WheelEvent) => {
      event.preventDefault();
      const unit =
        event.deltaMode === 1
          ? 16
          : event.deltaMode === 2
            ? frame.clientHeight
            : 1;
      const point = { x: event.clientX, y: event.clientY };
      const scale = Math.exp(
        -event.deltaY * unit * (event.ctrlKey ? 0.012 : 0.002),
      );
      setCrop((current) =>
        reframe(current, image, aspect, frame, point, point, scale),
      );
    };
    frame.addEventListener('wheel', zoomWithWheel, { passive: false });
    return () => frame.removeEventListener('wheel', zoomWithWheel);
  }, [aspect, image, preparing]);

  function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    if (!photoTypes.includes(file.type)) {
      setError('Choose a JPEG, PNG, or WebP photo.');
      return;
    }
    if (file.size > photoFileLimit) {
      setError('Each photo must be 5 MB or smaller.');
      return;
    }
    setError('');
    setSource(file);
    setCrop(centered);
  }

  function startGesture(event: PointerEvent<HTMLCanvasElement>) {
    if (event.button !== 0 || preparing || pointers.current.size >= 2) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });
  }

  function moveGesture(event: PointerEvent<HTMLCanvasElement>) {
    if (!image || preparing || !pointers.current.has(event.pointerId)) return;
    const frame = event.currentTarget;
    const before = gesture([...pointers.current.values()]);
    pointers.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });
    const after = gesture([...pointers.current.values()]);
    if (!before || !after) return;
    const scale =
      before.distance && after.distance ? after.distance / before.distance : 1;
    setCrop((current) =>
      reframe(current, image, aspect, frame, before.point, after.point, scale),
    );
  }

  async function applyPhoto() {
    if (!source || !image || preparing) return;
    if (
      (source === photo && crop === centered) ||
      (previous &&
        source === previous.source &&
        crop === previous.crop &&
        aspect === previous.aspect)
    ) {
      onApply(photo);
      return;
    }
    setPreparing(true);
    setError('');
    try {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      drawCrop(canvas, image, aspect, crop);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/webp', 0.92),
      );
      if (!blob) throw new Error('Could not prepare this photo. Try again.');
      onApply({
        source,
        crop,
        aspect,
        file: new File(
          [blob],
          `${type}.${blob.type === 'image/webp' ? 'webp' : 'png'}`,
          { type: blob.type },
        ),
      });
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setPreparing(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      className="profile-photo-dialog"
      aria-labelledby="profile-photo-heading"
      {...modalDismissProps(preparing)}
      onClose={onClose}
    >
      <header className="profile-photo-dialog-heading">
        <h2 id="profile-photo-heading">Edit {label}</h2>
        <button
          type="button"
          className="dialog-close"
          aria-label="Close photo editor"
          disabled={preparing}
          onClick={() => dialog.current?.close()}
        >
          ×
        </button>
      </header>
      <input
        ref={input}
        type="file"
        aria-label={`Upload ${label}`}
        accept={photoTypes.join(',')}
        hidden
        onChange={choosePhoto}
      />
      <p id="profile-photo-instructions">
        Drag to position. Pinch or scroll over the photo to zoom. Use the arrow
        keys to move and + or − to zoom with a keyboard.
      </p>
      {image ? (
        <canvas
          ref={preview}
          width={width}
          height={height}
          className={`profile-photo-crop ${type}`}
          aria-label={`${label} crop preview`}
          aria-describedby="profile-photo-instructions"
          tabIndex={0}
          onPointerDown={startGesture}
          onPointerMove={moveGesture}
          onLostPointerCapture={(event) => {
            pointers.current.delete(event.pointerId);
          }}
          onKeyDown={(event) => {
            if (preparing) return;
            const step = 8;
            const directions: Partial<Record<string, [number, number]>> = {
              ArrowLeft: [-step, 0],
              ArrowRight: [step, 0],
              ArrowUp: [0, -step],
              ArrowDown: [0, step],
            };
            const direction = directions[event.key];
            const scale =
              event.key === '+' || event.key === '='
                ? 1.15
                : event.key === '-' || event.key === '−'
                  ? 1 / 1.15
                  : 1;
            if (!direction && scale === 1) return;
            event.preventDefault();
            const frame = event.currentTarget;
            const rect = frame.getBoundingClientRect();
            const from = {
              x: rect.left + rect.width / 2,
              y: rect.top + rect.height / 2,
            };
            const to = {
              x: from.x + (direction?.[0] ?? 0),
              y: from.y + (direction?.[1] ?? 0),
            };
            setCrop((current) =>
              reframe(current, image, aspect, frame, from, to, scale),
            );
          }}
        />
      ) : (
        <button
          type="button"
          className={`profile-photo-crop profile-photo-crop-empty ${type}`}
          style={{ aspectRatio: width / height }}
          aria-label={`Upload ${label}`}
          onClick={() => input.current?.click()}
        >
          <Icon name="plus" size={28} />
        </button>
      )}
      {source && (!url || load?.url !== url) && (
        <p role="status">Loading photo…</p>
      )}
      {url && load?.url === url && !image && (
        <p role="alert">Could not open this photo. Choose another file.</p>
      )}
      {error && (
        <p className="trip-error" role="alert">
          {error}
        </p>
      )}
      {(image || photo) && (
        <div className="profile-photo-dialog-actions">
          {image && (
            <button
              type="button"
              className="trip-secondary"
              disabled={preparing}
              onClick={() => input.current?.click()}
            >
              Upload photo
            </button>
          )}
          {photo && (
            <button
              type="button"
              className="trip-secondary"
              disabled={preparing}
              onClick={() => onApply(null)}
            >
              Remove photo
            </button>
          )}
          {image && (
            <button
              type="button"
              className="trip-primary"
              disabled={preparing}
              onClick={() => void applyPhoto()}
            >
              {preparing ? 'Preparing…' : 'Apply changes'}
            </button>
          )}
        </div>
      )}
    </dialog>
  );
}
