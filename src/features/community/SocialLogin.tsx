import { useEffect, useState } from 'react';
import { api, errorMessage } from './http';
import { communityRulesVersion } from './policies';

const providers = {
  apple: {
    name: 'Apple',
    origin: 'https://appleid.apple.com',
    visible: import.meta.env.VITE_APPLE_LOGIN !== 'false',
  },
  google: {
    name: 'Google',
    origin: 'https://accounts.google.com',
    visible: import.meta.env.VITE_GOOGLE_LOGIN !== 'false',
  },
};
type Provider = keyof typeof providers;
type Availability = Record<Provider, boolean>;

export function SocialLogin({
  disabled,
  register = false,
}: {
  disabled: boolean;
  register?: boolean;
}) {
  const [available, setAvailable] = useState<Availability>();
  const [busy, setBusy] = useState<Provider>();
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    api<Availability>('/auth/social/config', { signal: controller.signal })
      .then(setAvailable)
      .catch(() => {});
    return () => controller.abort();
  }, []);

  async function connect(provider: Provider) {
    setBusy(provider);
    setError('');
    try {
      const { url } = await api<{ url: string }>('/auth/sign-in/social', {
        body: {
          provider,
          ...(register && {
            additionalData: {
              adultConfirmed: true,
              rulesVersion: communityRulesVersion,
            },
          }),
          callbackURL: window.location.origin,
          errorCallbackURL:
            window.location.origin + '/?' + provider + '_auth=failed',
        },
      });
      if (new URL(url).origin !== providers[provider].origin)
        throw new Error('Invalid sign-in destination.');
      window.location.assign(url);
    } catch (reason) {
      setError(errorMessage(reason));
      setBusy(undefined);
    }
  }

  const visible = (Object.keys(providers) as Provider[]).filter(
    (id) => providers[id].visible,
  );
  if (!available || !visible.length) return null;
  return (
    <div className="social-login">
      {error && (
        <p role="alert" className="trip-error">
          {error}
        </p>
      )}
      <div className="social-login-buttons">
        {visible.map((id) => {
          const name = providers[id].name;
          const label = !available[id]
            ? name + ' sign-in unavailable'
            : busy === id
              ? 'Connecting to ' + name + '…'
              : (register ? 'Sign up with ' : 'Continue with ') + name;
          return (
            <button
              key={id}
              type="button"
              aria-label={label}
              title={label}
              aria-busy={busy === id}
              onClick={() => void connect(id)}
              disabled={!available[id] || disabled || !!busy}
            >
              {id === 'apple' ? (
                <svg
                  viewBox="0 0 24 24"
                  width="20"
                  height="20"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M17.1 1c.1 1.3-.5 2.7-1.3 3.6-.8.9-2.1 1.6-3.4 1.5-.1-1.3.5-2.6 1.3-3.5.9-1 2.3-1.6 3.4-1.6ZM21 17.1c-.5 1.2-.8 1.8-1.5 2.9-1 1.5-2.1 3-3.7 3s-2-.9-3.8-.9c-1.7 0-2.3.9-3.8.9-1.6 0-2.7-1.5-3.7-3C1.7 15.8 1.3 10.7 4 8c1.2-1.2 2.6-1.8 4.3-1.8 1.5 0 2.8 1 3.9 1 1 0 2.7-1.1 4.5-1.1 1.6 0 3.2.8 4.2 2.2-3.8 2.2-3.3 7.1.1 8.8Z" />
                </svg>
              ) : (
                <svg
                  viewBox="0 0 24 24"
                  width="20"
                  height="20"
                  aria-hidden="true"
                >
                  <path
                    fill="#4285F4"
                    d="M23.5 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.45a5.51 5.51 0 0 1-2.39 3.61v3h3.87c2.27-2.09 3.57-5.17 3.57-8.8Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.07 7.93-2.93l-3.87-3a7.2 7.2 0 0 1-10.8-3.78h-4v3.09A12 12 0 0 0 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.26 14.29a7.3 7.3 0 0 1 0-4.58V6.62h-4a12 12 0 0 0 0 10.76Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.77c1.76 0 3.34.61 4.58 1.79l3.43-3.44A11.5 11.5 0 0 0 12 0 12 12 0 0 0 1.26 6.62l4 3.09A7.12 7.12 0 0 1 12 4.77Z"
                  />
                </svg>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
