import {
  flushEncryptedContacts,
  messagingEncryptionEnabled,
  prepareMessaging,
} from './message-crypto';
import { modalDismissProps } from '../../components/modal-dismiss';
import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { api, errorMessage, type User } from './http';
import { Context } from './auth-context';
import { SocialLogin } from './SocialLogin';

const AuthForm = lazy(() => import('./AuthForm'));

export function AuthProvider({
  children,
  publicPage = false,
}: {
  children: ReactNode;
  publicPage?: boolean;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [attempt, retry] = useState(0);
  const [unavailable, setUnavailable] = useState(false);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const sessionRequest = useRef<AbortController | null>(null);
  const [ready, setReady] = useState(false);
  const [socialResult] = useState(
    () =>
      new URL(window.location.href).searchParams.get('apple_auth') ??
      new URL(window.location.href).searchParams.get('google_auth'),
  );
  const [open, setOpen] = useState(Boolean(socialResult));
  const [register, setRegister] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(
    socialResult
      ? socialResult === 'account_exists'
        ? 'An account with this email already exists. Please log in with your password.'
        : 'Sign-in could not be completed. If you’re new to Earth, choose Create an account to confirm eligibility first.'
      : '',
  );
  const pending = useRef<((user: User) => void) | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const url = new URL(window.location.href);
    const result =
      url.searchParams.get('apple_auth') ?? url.searchParams.get('google_auth');
    if (result) {
      url.searchParams.delete('apple_auth');
      url.searchParams.delete('google_auth');
      window.history.replaceState(window.history.state, '', url);
    }
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    sessionRequest.current = controller;
    const recover = () => retry((n) => n + 1);
    api<{ user: User | null }>('/auth/me', { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        setUser(data.user);
        setReady(true);
        setUnavailable(false);
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setUnavailable(true);
        window.addEventListener('online', recover);
      });
    return () => {
      controller.abort();
      window.removeEventListener('online', recover);
    };
  }, [attempt]);
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const channel = new BroadcastChannel('earth-session');
    channelRef.current = channel;
    channel.onmessage = () => window.location.reload();
    return () => channel.close();
  }, []);
  function sessionChanged() {
    sessionRequest.current?.abort();
    setReady(true);
    setUnavailable(false);
    channelRef.current?.postMessage('changed');
  }
  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    const deliver = () => {
      void messagingEncryptionEnabled()
        .then(async (enabled) => {
          if (!enabled || controller.signal.aborted) return;
          await prepareMessaging(userId);
          await flushEncryptedContacts(userId, controller.signal);
        })
        .catch(() => {});
    };
    deliver();
    const timer = window.setInterval(deliver, 15000);
    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [userId]);
  useEffect(() => {
    if (open) dialog.current?.showModal();
    else dialog.current?.close();
  }, [open]);
  useEffect(() => {
    const expired = () => {
      sessionRequest.current?.abort();
      setReady(true);
      setUnavailable(false);
      setUser(null);
      setRegister(false);
      setError('Please log in again to continue.');
      setOpen(true);
    };
    window.addEventListener('earth-auth-required', expired);
    return () => window.removeEventListener('earth-auth-required', expired);
  }, []);
  function requireLogin(action: (user: User) => void) {
    if (user) action(user);
    else {
      pending.current = action;
      setError('');
      setOpen(true);
    }
  }
  async function logout() {
    try {
      await api('/auth/logout', { body: {} });
      sessionChanged();
      setUser(null);
    } catch (error) {
      setError(errorMessage(error));
      setOpen(true);
    }
  }
  function signedIn(next: User) {
    sessionChanged();
    setUser(next);
    setOpen(false);
    setRegister(false);
    const action = pending.current;
    pending.current = null;
    action?.(next);
  }
  return (
    <Context.Provider value={{ user, ready, requireLogin, logout }}>
      {publicPage ? (
        children
      ) : unavailable ? (
        <section role="alert">
          <p>
            We couldn’t check your session. Check your connection and try again.
          </p>
          <button type="button" onClick={() => retry((n) => n + 1)}>
            Retry
          </button>
        </section>
      ) : ready ? (
        children
      ) : (
        <p role="status">Checking your session…</p>
      )}
      <dialog
        className="auth-dialog"
        ref={dialog}
        {...modalDismissProps(busy)}
        onClose={() => {
          setOpen(false);
          pending.current = null;
        }}
        aria-labelledby="auth-heading"
      >
        <button
          className="dialog-close"
          type="button"
          aria-label="Close login"
          disabled={busy}
          onClick={() => {
            setOpen(false);
            pending.current = null;
          }}
        >
          ×
        </button>
        <p className="eyebrow">GOOD COMPANY STARTS HERE</p>
        <h2 id="auth-heading">
          {register ? 'Meet your travel people.' : 'Welcome back, traveler.'}
        </h2>
        <p>
          Browse freely. Log in to publish, message, and request to travel
          together.
        </p>
        {open && (
          <SocialLogin
            key={String(register)}
            disabled={busy}
            register={register}
          />
        )}
        {open && (
          <Suspense fallback={<p role="status">Loading sign-in…</p>}>
            <AuthForm
              key={register ? 'register' : 'login'}
              register={register}
              busy={busy}
              setBusy={setBusy}
              onSignedIn={signedIn}
              onError={setError}
              onToggleRegister={() => {
                setRegister(!register);
                setError('');
              }}
              error={error}
            />
          </Suspense>
        )}
        {register && (
          <small className="signup-policy-notice">
            By signing up, you confirm you’re at least 18, agree to the{' '}
            <a href="/community-rules" target="_blank" rel="noreferrer">
              Community Rules
            </a>
            , and acknowledge the{' '}
            <a href="/privacy" target="_blank" rel="noreferrer">
              Privacy Policy
            </a>
            .
          </small>
        )}
      </dialog>
    </Context.Provider>
  );
}
