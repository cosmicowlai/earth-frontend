import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import { Select } from '../../components/Select';
import { api, errorMessage, type User } from './http';
import { communityRulesVersion } from './policies';
import { AuthPhoneField } from './AuthPhoneField';
import { readPhone } from './auth-phone';

type Purpose = 'signup' | 'login' | 'recovery';
type Contact = { email: string } | { phone: string };
type Challenge = { contact: Contact; id: string; nextSendAt: number };
export default function AuthForm({
  register,
  busy,
  setBusy,
  onSignedIn,
  onError,
  onToggleRegister,
  error,
}: {
  register: boolean;
  busy: boolean;
  setBusy: (busy: boolean) => void;
  onSignedIn: (user: User) => void;
  onError: (message: string) => void;
  onToggleRegister: () => void;
  error: string;
}) {
  const [mode, setMode] = useState<'password' | 'code' | 'recovery'>(
    'password',
  );
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [signupToken, setSignupToken] = useState<string>();
  const [challenge, setChallenge] = useState<Challenge>();
  const [canResend, setCanResend] = useState(false);
  const [notice, setNotice] = useState('');
  const codeInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!challenge) return;
    codeInput.current?.focus();
    const timer = window.setTimeout(
      () => setCanResend(true),
      Math.max(0, challenge.nextSendAt - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, [challenge]);

  const purpose: Purpose = register
    ? 'signup'
    : mode === 'recovery'
      ? 'recovery'
      : 'login';
  const codeFlow = register || mode !== 'password';

  function changeMode(next: typeof mode) {
    setMode(next);
    setChallenge(undefined);
    setSignupToken(undefined);
    setNotice('');
    onError('');
  }

  function readContact(fields: FormData): Contact {
    const address = String(fields.get('email') ?? '').trim();
    const national = String(fields.get('mobile') ?? '').trim();
    if (Boolean(address) === Boolean(national))
      throw new Error('Enter either a mobile number or an email address.');
    if (address) return { email: address };
    return { phone: readPhone(fields) };
  }

  async function sendCode(contact: Contact) {
    const { challengeId } = await api<{ challengeId: string }>('/auth/code', {
      body: { ...contact, purpose },
    });
    setChallenge({ contact, id: challengeId, nextSendAt: Date.now() + 60_000 });
    setCanResend(false);
    setNotice(
      purpose === 'signup'
        ? 'Check for a six-digit code. If you already have an account, sign in instead.'
        : 'If an account matches, a six-digit code will arrive shortly.',
    );
  }

  async function resend() {
    if (!challenge || !canResend || busy) return;
    setBusy(true);
    onError('');
    try {
      await sendCode(challenge.contact);
    } catch (error) {
      onError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    onError('');
    try {
      if (!codeFlow) {
        onSignedIn(
          await api<User>('/auth/login', {
            body: { ...readContact(fields), password: fields.get('password') },
          }),
        );
      } else if (!challenge) {
        await sendCode(readContact(fields));
      } else if (signupToken) {
        if (!fields.get('gender'))
          throw new Error('Choose a gender to continue.');
        const password = String(fields.get('password') ?? '');
        onSignedIn(
          await api<User>('/auth/register', {
            body: {
              signupToken,
              name: fields.get('name'),
              age: Number(fields.get('age')),
              gender: fields.get('gender'),
              ...(password && { password }),
              rulesVersion: communityRulesVersion,
            },
          }),
        );
      } else {
        const proof = {
          ...challenge.contact,
          challengeId: challenge.id,
          code: fields.get('code'),
        };
        if (purpose === 'signup') {
          const { signupToken } = await api<{ signupToken: string }>(
            '/auth/signup/verify',
            { body: proof },
          );
          setSignupToken(signupToken);
          setNotice('');
        } else if (purpose === 'recovery') {
          await api('/auth/recover', {
            body: { ...proof, password: fields.get('password') },
          });
          changeMode('password');
          setNotice('Password updated. Sign in with your new password.');
        } else {
          onSignedIn(await api<User>('/auth/login/code', { body: proof }));
        }
      }
    } catch (error) {
      onError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  const actions: { label: string; run: () => void; disabled?: boolean }[] = [];
  if (signupToken)
    actions.push({ label: 'Start over', run: () => changeMode(mode) });
  if (challenge && !signupToken) {
    actions.push(
      { label: 'Resend code', run: resend, disabled: !canResend },
      {
        label: 'email' in challenge.contact ? 'Change email' : 'Change number',
        run: () => changeMode(mode),
      },
    );
  }
  if (!register) {
    if (mode !== 'password')
      actions.push({
        label: 'Use password',
        run: () => changeMode('password'),
      });
    if (mode !== 'code')
      actions.push({
        label: 'Use a verification code',
        run: () => changeMode('code'),
      });
    if (mode !== 'recovery')
      actions.push({
        label: 'Forgot password?',
        run: () => changeMode('recovery'),
      });
  }
  actions.push({
    label: register
      ? 'Already a member? Log in'
      : 'New here? Create an account',
    run: onToggleRegister,
  });

  return (
    <>
      <form
        onSubmit={submit}
        key={mode}
        aria-label={register ? 'Create account' : 'Sign in or recover account'}
      >
        <div hidden={Boolean(challenge)}>
          <AuthPhoneField busy={busy} mobile={mobile} onChange={setMobile} />
          <div className="auth-contact-divider">or</div>
          <label>
            Email
            <input
              name="email"
              type="email"
              autoComplete="email"
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
        </div>
        {challenge && !signupToken && (
          <label>
            Verification code
            <input
              ref={codeInput}
              key={challenge.id}
              name="code"
              autoComplete="one-time-code"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              required
            />
          </label>
        )}
        {signupToken && (
          <>
            <label>
              Your name
              <input
                autoFocus
                name="name"
                autoComplete="name"
                minLength={2}
                maxLength={50}
                required
              />
            </label>
            <label>
              Age
              <input
                name="age"
                type="number"
                min={18}
                max={130}
                step={1}
                required
              />
            </label>
            <label>
              Gender
              <Select name="gender" defaultValue="" aria-label="Gender">
                <option value="" disabled>
                  Choose gender
                </option>
                <option value="undisclosed">Prefer not to say</option>
                <option value="woman">Woman</option>
                <option value="man">Man</option>
                <option value="other">Other</option>
              </Select>
            </label>
          </>
        )}
        {(signupToken ||
          !codeFlow ||
          (challenge && purpose === 'recovery')) && (
          <label>
            {signupToken
              ? 'Password (optional)'
              : purpose === 'recovery'
                ? 'New password'
                : 'Password'}
            <input
              name="password"
              type="password"
              autoComplete={codeFlow ? 'new-password' : 'current-password'}
              minLength={codeFlow ? 15 : 10}
              maxLength={128}
              required={!signupToken}
            />
            {codeFlow && <small>Use at least 15 characters.</small>}
          </label>
        )}

        {notice && <p role="status">{notice}</p>}
        {error && (
          <p role="alert" className="trip-error">
            {error}
          </p>
        )}
        <button type="submit" className="trip-primary" disabled={busy}>
          {busy
            ? 'One moment…'
            : codeFlow && !challenge
              ? 'Send code'
              : register
                ? signupToken
                  ? 'Create account'
                  : 'Verify code'
                : purpose === 'recovery'
                  ? 'Reset password'
                  : 'Log in'}
        </button>
      </form>
      <div className="auth-form-actions">
        {actions.map(({ label, run, disabled }, index) => (
          <span key={label}>
            {index > 0 && <span aria-hidden="true">·</span>}
            <button
              type="button"
              className="text-button"
              disabled={busy || disabled}
              onClick={run}
            >
              {label}
            </button>
          </span>
        ))}
      </div>
    </>
  );
}
