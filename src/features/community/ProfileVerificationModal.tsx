import { useEffect, useRef, useState } from 'react';
import { modalDismissProps } from '../../components/modal-dismiss';
import { api, errorMessage, type PrivateVerificationStatus } from './http';

type Verification = { avatarUrl: string; avatarVerified: boolean };

type Props = {
  profileId: string;
  avatarUrl: string | null;
  verified: boolean;
  privateStatus: PrivateVerificationStatus;
  onClose: () => void;
  onEdit: () => void;
  onVerified: (result: Verification) => void;
  onSubmitted: () => void;
};

function cameraError(error: unknown) {
  if (error instanceof DOMException) {
    if (error.name === 'NotAllowedError')
      return 'Allow camera access in your browser, then try again.';
    if (error.name === 'NotFoundError')
      return 'No camera was found. Connect a camera and try again.';
    if (error.name === 'NotReadableError')
      return 'The camera is unavailable. Close other apps using it and try again.';
  }
  return 'Could not open your camera. Try again.';
}

export function ProfileVerificationModal({
  profileId,
  avatarUrl,
  verified,
  privateStatus,
  onClose,
  onEdit,
  onVerified,
  onSubmitted,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const previewUrl = useRef<string | null>(null);
  const request = useRef<AbortController | null>(null);
  const [opening, setOpening] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [capture, setCapture] = useState<{ blob: Blob; url: string } | null>(
    null,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [mode, setMode] = useState<'private' | 'profile' | null>(null);
  const isPrivate = mode === 'private';
  const needsAvatar = mode === 'profile' && !avatarUrl;
  const complete = isPrivate
    ? privateStatus === 'pending' || privateStatus === 'accepted'
    : mode === 'profile' && verified;

  function choose(next: typeof mode) {
    stopCamera();
    clearCapture();
    setError('');
    setMode(next);
  }

  useEffect(() => {
    dialog.current?.showModal();
    return () => {
      stream.current?.getTracks().forEach((track) => track.stop());
      if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
      request.current?.abort();
    };
  }, []);

  function stopCamera() {
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
    if (video.current) video.current.srcObject = null;
    setCameraOpen(false);
    setReady(false);
  }

  function clearCapture() {
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
    previewUrl.current = null;
    setCapture(null);
  }

  async function openCamera() {
    setError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setError(
        'Camera access requires a supported browser on HTTPS or localhost.',
      );
      return;
    }
    clearCapture();
    setOpening(true);
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: 'user',
          width: { ideal: 960 },
          height: { ideal: 960 },
        },
      });
      if (!dialog.current?.open || !video.current) {
        media.getTracks().forEach((track) => track.stop());
        return;
      }
      stream.current = media;
      for (const track of media.getVideoTracks()) {
        track.addEventListener('ended', () => {
          if (stream.current !== media || !dialog.current?.open) return;
          stopCamera();
          setError('The camera disconnected. Open it again to continue.');
        });
      }
      video.current.srcObject = media;
      setCameraOpen(true);
      await video.current.play();
    } catch (failure) {
      if (dialog.current?.open) {
        stopCamera();
        setError(cameraError(failure));
      }
    } finally {
      if (dialog.current?.open) setOpening(false);
    }
  }

  async function takePhoto() {
    const frame = video.current;
    if (!frame?.videoWidth || !frame.videoHeight) return;
    setCapturing(true);
    setError('');
    try {
      const canvas = document.createElement('canvas');
      const scale = Math.min(
        1,
        960 / Math.max(frame.videoWidth, frame.videoHeight),
      );
      canvas.width = Math.round(frame.videoWidth * scale);
      canvas.height = Math.round(frame.videoHeight * scale);
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Could not capture the photo. Try again.');
      context.drawImage(frame, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', 0.9),
      );
      if (!blob) throw new Error('Could not capture the photo. Try again.');
      if (!dialog.current?.open) return;
      const url = URL.createObjectURL(blob);
      previewUrl.current = url;
      setCapture({ blob, url });
      stopCamera();
    } catch (failure) {
      if (dialog.current?.open) setError(errorMessage(failure));
    } finally {
      if (dialog.current?.open) setCapturing(false);
    }
  }

  async function submit() {
    if (!capture || busy) return;
    setBusy(true);
    setError('');
    const controller = new AbortController();
    request.current = controller;
    const form = new FormData();
    form.append('photo', capture.blob, 'selfie.jpg');
    try {
      if (isPrivate) {
        await api('/verification-requests', {
          form,
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        clearCapture();
        onSubmitted();
      } else {
        const result = await api<Verification>(
          `/profiles/${profileId}/verify-photo`,
          {
            form,
            signal: controller.signal,
          },
        );
        if (controller.signal.aborted) return;
        clearCapture();
        onVerified(result);
      }
    } catch (failure) {
      if (!controller.signal.aborted) setError(errorMessage(failure));
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      className="composer-dialog profile-verification-dialog"
      aria-labelledby="profile-verification-title"
      onClose={() => {
        stopCamera();
        onClose();
      }}
      {...modalDismissProps(busy)}
    >
      <div className="trip-form">
        <div className="trip-form-heading">
          <h2 id="profile-verification-title">
            {isPrivate ? 'Verify privately' : 'Verify profile'}
          </h2>
          <button
            type="button"
            className="dialog-close"
            aria-label="Close"
            disabled={busy}
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
        </div>
        {mode === null ? (
          <p>Choose how to verify your profile.</p>
        ) : complete ? (
          <p role="status">
            {isPrivate
              ? privateStatus === 'pending'
                ? 'Your selfie was sent for private review.'
                : 'Your private selfie review was approved.'
              : 'Your profile photo is verified.'}
          </p>
        ) : needsAvatar ? (
          <p>
            Add a profile photo that clearly shows your face to start
            verification.
          </p>
        ) : (
          <>
            {isPrivate && privateStatus === 'rejected' && (
              <p role="status">
                Your previous request was declined. You can submit a new selfie.
              </p>
            )}
            <p>
              {isPrivate
                ? 'Take a selfie for a moderator to review. Only moderators can view it, and Earth deletes it after a decision.'
                : 'Take a selfie in good lighting with only your face in the frame. The app compares it with your profile photo on the server and discards it after the check.'}
            </p>
            <div
              className={`profile-verification-photos${isPrivate ? ' private' : ''}`}
              hidden={isPrivate && !cameraOpen && !capture}
            >
              {!isPrivate && avatarUrl && (
                <figure>
                  <img src={avatarUrl} alt="Current profile photo" />
                  <figcaption>Profile photo</figcaption>
                </figure>
              )}
              <figure
                className="verification-camera-frame"
                hidden={!cameraOpen && !capture}
              >
                <video
                  ref={video}
                  hidden={!cameraOpen}
                  autoPlay
                  playsInline
                  muted
                  aria-label="Live camera preview"
                  onCanPlay={() => setReady(true)}
                />
                {capture && <img src={capture.url} alt="Captured selfie" />}
                <figcaption>
                  {capture ? 'Your selfie' : 'Camera preview'}
                </figcaption>
              </figure>
            </div>
          </>
        )}
        {error && (
          <p className="trip-error" role="alert">
            {error}
          </p>
        )}
        <div className="trip-connect-buttons">
          {mode === null ? (
            <>
              <button
                className="trip-secondary"
                onClick={() => choose('private')}
              >
                Verify privately
              </button>
              <button
                className="trip-primary"
                onClick={() => choose('profile')}
              >
                Verify from profile photo
              </button>
            </>
          ) : complete ? (
            <button
              autoFocus
              className="trip-primary"
              onClick={() => dialog.current?.close()}
            >
              Done
            </button>
          ) : needsAvatar ? (
            <button
              className="trip-primary"
              onClick={() => {
                dialog.current?.close();
                onEdit();
              }}
            >
              Add profile photo
            </button>
          ) : capture ? (
            <>
              <button
                className="trip-secondary"
                disabled={busy || opening}
                onClick={() => void openCamera()}
              >
                Retake
              </button>
              <button
                className="trip-primary"
                disabled={busy || opening}
                onClick={() => void submit()}
              >
                {busy
                  ? isPrivate
                    ? 'Sending…'
                    : 'Verifying…'
                  : isPrivate
                    ? 'Send for review'
                    : 'Verify photo'}
              </button>
            </>
          ) : cameraOpen ? (
            <button
              className="trip-primary"
              disabled={!ready || capturing}
              onClick={() => void takePhoto()}
            >
              {capturing ? 'Capturing…' : 'Take photo'}
            </button>
          ) : (
            <button
              className="trip-primary"
              disabled={opening}
              onClick={() => void openCamera()}
            >
              {opening ? 'Opening camera…' : 'Open camera'}
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}
