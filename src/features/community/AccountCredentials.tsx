import { useEffect, useId, useRef, useState, type SubmitEvent } from 'react';
import { modalDismissProps } from '../../components/modal-dismiss';
import { Select } from '../../components/Select';
import { AuthPhoneField } from './AuthPhoneField';
import { readPhone } from './auth-phone';
import { api, errorMessage } from './http';

type Channel = 'email' | 'phone';
type Action = 'password' | Contact;
type Credentials = {
  hasPassword: boolean;
  hasEmail: boolean;
  hasPhone: boolean;
  primaryContact: Channel;
  email: string | null;
  phone: string | null;
};
type Contact = { email: string } | { phone: string };
type Challenge = Contact & { challengeId: string };

async function requestAccountCode(
  contact: Contact,
  options?: { accountToken: string } | { target: Contact },
): Promise<Challenge> {
  const destination =
    'email' in contact ? { email: contact.email } : { phone: contact.phone };
  const { challengeId } = await api<{ challengeId: string }>(
    '/settings/account/code',
    {
      body: {
        ...destination,
        purpose: options && 'accountToken' in options ? 'link' : 'account',
        ...options,
      },
    },
  );
  return { ...destination, challengeId };
}

export function CredentialDialog({
  action,
  credentials,
  initialChallenge,
  close,
  onSave,
}: {
  action: Action;
  credentials: Credentials;
  initialChallenge?: Challenge;
  close: () => void;
  onSave: (credentials: Credentials) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [channel, setChannel] = useState(credentials.primaryContact);
  const target = action === 'password' ? undefined : action;
  const [mobile, setMobile] = useState('');
  const [challenge, setChallenge] = useState(initialChallenge);
  const [accountToken, setAccountToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const title =
    action === 'password'
      ? credentials.hasPassword
        ? 'Reset password'
        : 'Set password'
      : 'email' in action
        ? 'Verify email'
        : 'Verify mobile number';

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  const contactToVerify = accountToken ? target : initialChallenge;

  function readContact(fields: FormData): Contact {
    return channel === 'email'
      ? { email: String(fields.get('email') ?? '').trim() }
      : { phone: readPhone(fields) };
  }

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      if (accountToken && action === 'password') {
        onSave(
          await api<Credentials>('/settings/account/password', {
            body: { accountToken, password: fields.get('password') },
          }),
        );
      } else if (challenge) {
        const proof = { ...challenge, code: fields.get('code') };
        if (accountToken) {
          onSave(
            await api<Credentials>('/settings/account/contact', {
              body: { ...proof, accountToken },
            }),
          );
        } else {
          const { accountToken: verifiedToken } = await api<{
            accountToken: string;
          }>('/settings/account/verify', { body: proof });
          setAccountToken(verifiedToken);
          setChallenge(undefined);
          setMobile('');
          if (target)
            setChallenge(
              await requestAccountCode(target, { accountToken: verifiedToken }),
            );
        }
      } else {
        const contact = contactToVerify ?? readContact(fields);
        setChallenge(
          await requestAccountCode(
            contact,
            accountToken ? { accountToken } : target ? { target } : undefined,
          ),
        );
      }
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      className="auth-dialog"
      aria-labelledby={titleId}
      {...modalDismissProps(busy)}
      onClose={close}
    >
      <button
        type="button"
        className="dialog-close"
        aria-label="Close"
        disabled={busy}
        onClick={close}
      >
        ×
      </button>
      <h2 id={titleId}>{title}</h2>
      {target && contactToVerify ? (
        <p>
          {challenge ? 'Enter the code sent to' : 'Send a code to'}{' '}
          <strong>
            {'email' in contactToVerify
              ? contactToVerify.email
              : contactToVerify.phone}
          </strong>
          {accountToken ? '.' : ' to confirm it’s your account.'}
        </p>
      ) : (
        !accountToken && (
          <p>Confirm a contact already on your account to continue.</p>
        )
      )}
      <form key={challenge?.challengeId ?? accountToken} onSubmit={submit}>
        {!target &&
          !challenge &&
          !accountToken &&
          credentials.hasEmail &&
          credentials.hasPhone && (
            <label>
              Verify with
              <Select
                value={channel}
                onChange={(event) =>
                  setChannel(event.target.value === 'phone' ? 'phone' : 'email')
                }
              >
                <option value="email">Email</option>
                <option value="phone">Mobile number</option>
              </Select>
            </label>
          )}
        {!target && !challenge && !accountToken && channel === 'email' && (
          <label>
            Current email address
            <input
              name="email"
              type="email"
              defaultValue={credentials.email ?? undefined}
              autoComplete="email"
              maxLength={254}
              required
            />
          </label>
        )}
        {!target && !challenge && !accountToken && channel === 'phone' && (
          <AuthPhoneField
            busy={busy}
            label="Current mobile number"
            mobile={mobile}
            onChange={setMobile}
          />
        )}
        {challenge && (
          <label>
            Verification code
            <input
              name="code"
              autoFocus
              autoComplete="one-time-code"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              required
            />
          </label>
        )}
        {accountToken && action === 'password' && (
          <label>
            New password
            <input
              name="password"
              type="password"
              autoFocus
              autoComplete="new-password"
              minLength={15}
              maxLength={128}
              required
            />
            <small>Use at least 15 characters.</small>
          </label>
        )}
        {error && (
          <p role="alert" className="trip-error">
            {error}
          </p>
        )}
        <button type="submit" className="trip-primary" disabled={busy}>
          {busy
            ? 'One moment…'
            : accountToken && action === 'password'
              ? title
              : challenge
                ? 'Verify code'
                : 'Send code'}
        </button>
        {challenge && (
          <button
            type="button"
            className="text-button"
            disabled={busy}
            onClick={() => {
              setChallenge(undefined);
              setError('');
            }}
          >
            Request another code
          </button>
        )}
      </form>
    </dialog>
  );
}

export default function AccountCredentials() {
  const [credentials, setCredentials] = useState<Credentials>();
  const [action, setAction] = useState<Action>();
  const [initialChallenge, setInitialChallenge] = useState<Challenge>();
  const [contactBusy, setContactBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [emailDraft, setEmailDraft] = useState('');
  const [mobile, setMobile] = useState('');
  const [contactError, setContactError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    api<Credentials>('/settings/account', { signal: controller.signal })
      .then(setCredentials)
      .catch((reason) => {
        if (!controller.signal.aborted) setError(errorMessage(reason));
      });
    return () => controller.abort();
  }, [attempt]);

  function open(next: Action, challenge?: Challenge) {
    setInitialChallenge(challenge);
    setAction(next);
    setNotice('');
  }

  async function verifyContact(
    event: SubmitEvent<HTMLFormElement>,
    channel: Channel,
  ) {
    event.preventDefault();
    if (!credentials || contactBusy) return;
    setContactError('');
    const fields = new FormData(event.currentTarget);
    setContactBusy(true);
    try {
      const target =
        channel === 'email'
          ? { email: String(fields.get('email') ?? '').trim() }
          : { phone: readPhone(fields) };
      const existing = credentials.email
        ? { email: credentials.email }
        : credentials.phone
          ? { phone: credentials.phone }
          : null;
      if (!existing)
        throw new Error(
          'Sign in with your registered mobile number once, then try adding your email again.',
        );
      open(target, await requestAccountCode(existing, { target }));
    } catch (reason) {
      setContactError(errorMessage(reason));
    } finally {
      setContactBusy(false);
    }
  }

  if (!credentials)
    return error ? (
      <p className="trip-error" role="alert">
        {error}{' '}
        <button
          className="text-button"
          onClick={() => {
            setError('');
            setAttempt(attempt + 1);
          }}
        >
          Retry
        </button>
      </p>
    ) : (
      <p role="status">Loading sign-in methods…</p>
    );

  return (
    <>
      {notice && <p role="status">{notice}</p>}
      <form
        className="settings-contact"
        onSubmit={(event) => verifyContact(event, 'email')}
      >
        <label>
          Email address
          <input
            name="email"
            type="email"
            autoComplete="email"
            maxLength={254}
            value={
              credentials.hasEmail ? (credentials.email ?? '') : emailDraft
            }
            onChange={(event) => setEmailDraft(event.target.value)}
            disabled={credentials.hasEmail}
            required={!credentials.hasEmail}
          />
        </label>
        {!credentials.hasEmail && (
          <button
            className="text-button"
            type="submit"
            aria-haspopup="dialog"
            disabled={contactBusy}
          >
            {contactBusy ? 'Sending code…' : 'Verify email'}
          </button>
        )}
      </form>
      <form
        className="settings-contact"
        onSubmit={(event) => verifyContact(event, 'phone')}
      >
        <AuthPhoneField
          busy={false}
          mobile={mobile}
          onChange={setMobile}
          registered={
            credentials.hasPhone ? { value: credentials.phone } : undefined
          }

          validAction={
            <button
              className="text-button"
              type="submit"
              aria-haspopup="dialog"
              disabled={contactBusy}
            >
              {contactBusy ? 'Sending code…' : 'Verify mobile number'}
            </button>
          }
        />
        {credentials.hasPhone && !credentials.phone && (
          <small>Sign in with your mobile number to show it here.</small>
        )}
      </form>
      {contactError && (
        <p role="alert" className="trip-error">
          {contactError}
        </p>
      )}
      <button
        type="button"
        className="settings-action"
        aria-haspopup="dialog"
        disabled={contactBusy}
        onClick={() => open('password')}
      >
        {credentials.hasPassword ? 'Reset password' : 'Set password'}{' '}
        <span aria-hidden="true">→</span>
      </button>
      {action && (
        <CredentialDialog
          action={action}
          credentials={credentials}
          initialChallenge={initialChallenge}
          close={() => setAction(undefined)}
          onSave={(updated) => {
            setCredentials(updated);
            setNotice(
              action === 'password'
                ? 'Password saved.'
                : 'email' in action
                  ? 'Email added.'
                  : 'Mobile number added.',
            );
            setAction(undefined);
          }}
        />
      )}
    </>
  );
}
