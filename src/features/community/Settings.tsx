import type { DeviceLocation } from './use-device-location';
import { clearAccountMessagingData } from './message-crypto';
import { supportEmail, clearSavedLocation } from './policies';
import { maxRadiusKm } from '../search/publisher-distance';
import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { Select } from '../../components/Select';
import { AppearanceControls } from '../theme/AppearanceControls';
import { ThemePicker } from '../theme/ThemePicker';
import { useAuth } from './auth-context';
import { api, errorMessage } from './http';
import { PaymentChoices } from './Payment';
import { Purchases, ValidUntil, type PurchaseHistory } from './Purchases';
import { usePayment } from './use-payment';
import type { Settings as Preferences } from './settings';
import { modalDismissProps } from '../../components/modal-dismiss';

const AccountCredentials = lazy(() => import('./AccountCredentials'));

const guestSettingsKey = 'earth.guestSettings';
const defaultGuestSettings = { language: 'system', notifications: true };

function readGuestSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(guestSettingsKey) ?? 'null');
    return {
      language: saved?.language === 'en' ? 'en' : defaultGuestSettings.language,
      notifications:
        typeof saved?.notifications === 'boolean'
          ? saved.notifications
          : defaultGuestSettings.notifications,
    };
  } catch {
    return defaultGuestSettings;
  }
}

const frequentlyAskedQuestions = [
  {
    question: 'What’s the difference between Discover and Quickies?',
    answer:
      'Discover is for trips, such as a weekend hike or a multi-day itinerary. Quickies are short local plans, such as coffee, a movie, or a meetup.',
  },
  {
    question: 'How do I find plans near me?',
    answer:
      'Use the location selector to choose a city or share your location. Open Around you for nearby plans, or search by place, dates, and people. Use More filters to refine the results, including the search radius.',
  },
  {
    question: 'How do I publish a Trip or Quickie?',
    answer:
      'Open Discover or Quickies and choose the publish action. On mobile, you can find it in the account menu. Add the location, a description, and tags, then fill in any dates, group details, or costs you want to share.',
  },
  {
    question: 'How do I join a plan or contact the publisher?',
    answer:
      'Open a plan to send an introduction or request to join. Trip requests can include the number of places you need. The publisher can accept or decline in Messages. Your spot is confirmed when the request is accepted.',
  },
  {
    question: 'Where can I manage my plans and requests?',
    answer:
      'Plans shows the activities you published and the ones you’ve been accepted to join. Check Messages for pending requests and responses. To leave a plan you joined, open its details and choose Leave.',
  },
  {
    question: 'When can I review another traveler?',
    answer:
      'After a shared trip with an end date is complete, open the traveler’s profile and look for How was traveling together? to leave a rating and review.',
  },
  {
    question: 'How do I verify my profile?',
    answer:
      'Open your profile and choose Verify profile. Verify privately sends a selfie to a moderator and can earn a half-colored badge. Verify from profile photo compares a selfie with your current profile picture and can earn a fully colored badge.',
  },
  {
    question: 'What happens to a private verification selfie?',
    answer:
      'Moderators can see it while the request is pending. Earth removes it from the review system when a moderator accepts or rejects the request. A private review badge reflects that a moderator approved the selfie.',
  },
  {
    question: 'How does Vixen mode work?',
    answer:
      'Women with partial or full profile verification can enable Vixen mode in Settings. It shows only Trips and Quickies published by women and marked Women only. Turn it off to remove that filter.',
  },
  {
    question: 'How do I publish a women-only activity?',
    answer:
      'If your account gender is Woman, choose Women only when publishing a Trip or Quickie.',
  },
  {
    question: 'What does Peers mode do?',
    answer:
      'Peers mode filters Discover and Quickies to activities published by individuals. You can use it alongside Vixen mode.',
  },
  {
    question: 'How do I change my profile or control what others see?',
    answer:
      'Choose Edit profile to change your bio, interests, profile photo, or cover photo. In Settings, use Privacy to control your location, profile photo, activity status, last seen, and read receipts.',
  },
  {
    question: 'How do I block or report someone?',
    answer:
      'Open the menu on their profile or in your conversation and choose Block or Report. You can manage blocked accounts in Settings.',
  },
];

export function Settings({
  onBack,
  onProfile,
  onChanged,
  onDeleted,
  deviceLocation,
}: {
  onBack: () => void;
  onProfile: (id: string) => void;
  onChanged: () => void;
  onDeleted: () => void;
  deviceLocation?: DeviceLocation;
}) {
  const { user, ready, logout, requireLogin } = useAuth();
  const payment = usePayment('magnet');
  const [guestSettings, setGuestSettings] = useState(readGuestSettings);
  const [prefs, setPrefs] = useState<Preferences | null>(null);
  const [blocks, setBlocks] = useState<{ id: string; name: string }[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState(0);
  const [history, setHistory] = useState<PurchaseHistory | null>(null);
  const [historyError, setHistoryError] = useState('');
  const [historyRetry, setHistoryRetry] = useState(0);
  const [purchasesOpen, setPurchasesOpen] = useState(false);
  const deletion = useRef<HTMLDialogElement>(null);
  const blockList = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    void Promise.all([
      api<Preferences>('/settings', { signal: controller.signal }),
      api<typeof blocks>('/settings/blocks', { signal: controller.signal }),
    ])
      .then(([p, b]) => {
        setPrefs(p);
        setBlocks(b);
        setError('');
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(errorMessage(e));
      });
    return () => controller.abort();
  }, [retry, user]);
  useEffect(() => {
    if (!user) return;
    let controller: AbortController;
    let refreshAtExpiry: ReturnType<typeof setTimeout> | undefined;
    function loadHistory() {
      clearTimeout(refreshAtExpiry);
      controller?.abort();
      controller = new AbortController();
      const { signal } = controller;
      void api<PurchaseHistory>('/billing/purchases', { signal })
        .then((history) => {
          if (signal.aborted) return;
          setHistory(history);
          setHistoryError('');
          if (history.magnetValidUntil != null)
            refreshAtExpiry = setTimeout(
              loadHistory,
              Math.min(
                2_147_483_647,
                Math.max(1_000, history.magnetValidUntil - Date.now()),
              ),
            );
        })
        .catch((error) => {
          if (!signal.aborted) setHistoryError(errorMessage(error));
        });
    }
    loadHistory();
    window.addEventListener('focus', loadHistory);
    window.addEventListener('earth-settings-changed', loadHistory);
    return () => {
      controller.abort();
      clearTimeout(refreshAtExpiry);
      window.removeEventListener('focus', loadHistory);
      window.removeEventListener('earth-settings-changed', loadHistory);
    };
  }, [user, historyRetry]);
  function saveGuestSettings(patch: Partial<typeof defaultGuestSettings>) {
    const next = { ...guestSettings, ...patch };
    setGuestSettings(next);
    try {
      localStorage.setItem(guestSettingsKey, JSON.stringify(next));
    } catch {
      // Keep the current selections when browser storage is unavailable.
    }
  }
  async function save(patch: Partial<Preferences>) {
    setBusy(true);
    setError('');
    try {
      const update = async () => {
        setPrefs(await api<Preferences>('/settings', { body: patch }));
        window.dispatchEvent(new Event('earth-settings-changed'));
        onChanged();
      };
      if (patch.magnetMode === true) await payment.run(update);
      else await update();
      return true;
    } catch (e) {
      setError(errorMessage(e));
      return false;
    } finally {
      setBusy(false);
    }
  }
  const [magnetRadius, setMagnetRadius] = useState<number | null>(null);
  const pullRadius = magnetRadius ?? prefs?.magnetRadiusKm ?? 1;
  async function savePullRadius() {
    if (magnetRadius === null || busy) return;
    if (magnetRadius !== prefs?.magnetRadiusKm)
      await save({ magnetRadiusKm: magnetRadius });
    setMagnetRadius(null);
  }
  const locationSharing =
    !!prefs?.location &&
    (!deviceLocation ||
      (deviceLocation.permission === 'granted' &&
        !deviceLocation.sharingPaused));
  const magnetActive = locationSharing && !!prefs?.magnetMode;
  const magnetWarning =
    prefs && !locationSharing
      ? prefs.location && !deviceLocation?.sharingPaused
        ? 'browser'
        : 'privacy'
      : null;

  async function changeLocation(checked: boolean) {
    if (!deviceLocation) {
      await save({ location: checked });
      return;
    }
    if (checked) {
      if ((await deviceLocation.locate()) && (await save({ location: true })))
        deviceLocation.setSharingPaused(false);
    } else {
      deviceLocation.setSharingPaused(true);
      deviceLocation.stopLocation();
      if (!(await save({ location: false })))
        deviceLocation.setSharingPaused(false);
    }
  }

  function toggle(
    key:
      | 'peersMode'
      | 'magnetMode'
      | 'location'
      | 'vixenMode'
      | 'profilePicture'
      | 'lastSeen'
      | 'active'
      | 'readReceipts'
      | 'notifications',
    label: string,
    description: string,
  ) {
    const guestNotification = !user && key === 'notifications';
    const disabled = guestNotification
      ? !ready
      : !prefs ||
        busy ||
        (key === 'location' && deviceLocation?.locating) ||
        (key === 'magnetMode' && !locationSharing) ||
        (key === 'vixenMode' && !prefs.canUseVixen);
    return (
      <label className="settings-row">
        <span>
          {key === 'magnetMode' ? (
            <span className="magnet-setting-heading">
              <strong>{label}</strong>
              <span className="magnet-warning-slot">
                {(
                  [
                    [
                      'privacy',
                      'Turn on Location under Privacy to find Pulls.',
                    ],
                    [
                      'browser',
                      'Allow location in your browser to find Pulls.',
                    ],
                  ] as const
                ).map(([source, message]) => (
                  <span
                    key={source}
                    role={magnetWarning === source ? 'alert' : undefined}
                    aria-hidden={magnetWarning !== source}
                    className="trip-error magnet-warning"
                  >
                    {message}
                  </span>
                ))}
              </span>
            </span>
          ) : (
            <strong>{label}</strong>
          )}
          <small>{description}</small>
        </span>
        <input
          type="checkbox"
          role="switch"
          checked={
            guestNotification
              ? guestSettings.notifications
              : key === 'location'
                ? !!prefs?.location && !deviceLocation?.sharingPaused
                : key === 'magnetMode'
                  ? magnetActive
                  : (prefs?.[key] ?? false)
          }
          disabled={disabled}
          onChange={(e) => {
            const checked = e.target.checked;
            if (guestNotification)
              saveGuestSettings({ notifications: checked });
            else if (key === 'location') void changeLocation(checked);
            else void save({ [key]: checked });
          }}
        />
      </label>
    );
  }
  const privacyActions = (
    <>
      <a className="settings-action" href="/privacy">
        Privacy policy
      </a>
      <button
        className="settings-action"
        type="button"
        disabled={busy}
        onClick={() => {
          setBusy(true);
          void (
            user
              ? api('/settings/forget-location', { body: {} })
              : Promise.resolve()
          )
            .then(() => {
              clearSavedLocation();
              window.location.reload();
            })
            .catch((err) => setError(errorMessage(err)))
            .finally(() => setBusy(false));
        }}
      >
        Clear saved location
      </button>
    </>
  );

  return (
    <section className="settings-page">
      <button className="text-button settings-back" onClick={onBack}>
        ← Back
      </button>
      <header>
        <h1>Settings</h1>
      </header>
      {error && (
        <p role="alert" className="settings-alert trip-error">
          {error}{' '}
          {!prefs && (
            <button onClick={() => setRetry((r) => r + 1)}>Try again.</button>
          )}
        </p>
      )}
      {user && !prefs && !error && <p>Loading account settings…</p>}
      <section className="settings-card">
        <h2>Preferences</h2>
        {toggle(
          'vixenMode',
          'Vixen mode',
          prefs?.canUseVixen
            ? 'See only Trips and Quickies published by women and marked “Women only”.'
            : 'Available to women after partial or full profile verification. To get started, open your profile and choose Verify profile.',
        )}
        {toggle(
          'peersMode',
          'Peers mode',
          'See only Trips and Quickies published by individuals.',
        )}
        {prefs?.magnetAvailable !== false && (
          <div
            className="magnet-settings"
            role="group"
            aria-label="Magnet mode"
          >
            {toggle(
              'magnetMode',
              'Magnet mode',
              'Connect with nearby adults for travel or social plans. While Earth is open, Magnet uses your device location to find other people who opt in. Turn it off any time.',
            )}
            {locationSharing && payment.offer && (
              <PaymentChoices
                product="magnet"
                offer={payment.offer}
                onAvailable={payment.resume}
                onDismiss={payment.dismiss}
              />
            )}
            {user && prefs && (
              <div className="magnet-submenus" aria-disabled={!magnetActive}>
                <label className="settings-row radius-filter magnet-radius">
                  <span>
                    <strong>Pull radius</strong>
                    <small>{pullRadius} km</small>
                  </span>
                  <input
                    type="range"
                    min={1}
                    max={maxRadiusKm}
                    value={pullRadius}
                    aria-valuetext={`${pullRadius} km`}
                    disabled={busy || !magnetActive}
                    style={
                      {
                        '--radius-fill': `${((pullRadius - 1) / (maxRadiusKm - 1)) * 100}%`,
                      } as CSSProperties
                    }
                    onChange={(event) =>
                      setMagnetRadius(event.currentTarget.valueAsNumber)
                    }
                    onPointerUp={() => void savePullRadius()}
                    onPointerCancel={() => void savePullRadius()}
                    onKeyUp={() => void savePullRadius()}
                    onBlur={() => void savePullRadius()}
                  />
                </label>
                <label className="settings-row">
                  <span>
                    <strong>Release</strong>
                    <small>
                      When a pending pull disappears for both travelers.
                    </small>
                  </span>
                  <Select
                    value={prefs.magnetRelease}
                    disabled={busy || !magnetActive}
                    onChange={(event) =>
                      void save({
                        magnetRelease: event.currentTarget
                          .value as Preferences['magnetRelease'],
                      })
                    }
                  >
                    <option value="out-of-range">When out of range</option>
                    <option value="day">After a day</option>
                    <option value="week">After a week</option>
                    <option value="never">Never</option>
                  </Select>
                </label>
              </div>
            )}
          </div>
        )}
      </section>
      {user && (
        <section
          className="settings-card"
          aria-labelledby="settings-payments-title"
        >
          <h2 id="settings-payments-title">Payments</h2>
          <button
            type="button"
            className="settings-action"
            aria-haspopup="dialog"
            onClick={() => setPurchasesOpen(true)}
          >
            Purchases <span aria-hidden="true">→</span>
          </button>
          <div className="settings-row">
            <strong>Magnet valid till</strong>
            <span className="settings-payment-validity">
              {history?.magnetValidUntil != null ? (
                <ValidUntil timestamp={history.magnetValidUntil} />
              ) : history?.magnetAccessStatus === 'unlimited' ? (
                'No expiration'
              ) : history?.magnetAccessStatus === 'disabled' ? (
                'Magnet unavailable'
              ) : history ? (
                'No active access'
              ) : historyError ? (
                'Unavailable'
              ) : (
                'Loading…'
              )}
            </span>
          </div>
          {purchasesOpen && (
            <Purchases
              history={history}
              error={historyError}
              onRetry={() => setHistoryRetry((value) => value + 1)}
              onDismiss={() => setPurchasesOpen(false)}
            />
          )}
        </section>
      )}
      {user && prefs && (
        <section className="settings-card">
          <h2>Privacy</h2>
          {toggle(
            'location',
            'Location',
            'Show your city and allow Magnet to use your location. Manage browser permission in your site settings.',
          )}
          {deviceLocation?.error && <p role="alert">{deviceLocation.error}</p>}
          {toggle(
            'profilePicture',
            'Profile picture',
            'Show your picture to other travelers.',
          )}
          {toggle(
            'lastSeen',
            'Last seen',
            'Show other travelers when you last used Earth.',
          )}
          {toggle(
            'active',
            'Active status',
            'Show other travelers when you have recently been active.',
          )}
          {toggle(
            'readReceipts',
            'Read receipts',
            'Let others know when you have read their messages.',
          )}
          <div className="settings-row">
            <span>
              <strong>Block list</strong>
              <small>Blocked travelers cannot message you.</small>
            </span>
            <button
              type="button"
              className="settings-view"
              onClick={() => blockList.current?.showModal()}
              aria-haspopup="dialog"
            >
              View{blocks.length > 0 ? ` (${blocks.length})` : ''}
            </button>
          </div>
        </section>
      )}
      <section className="settings-card">
        <h2>Appearance</h2>
        <div className="settings-row">
          <strong>Theme</strong>
          <ThemePicker />
        </div>
        <AppearanceControls />
        <label className="settings-row">
          <span>
            <strong>Language</strong>
            <small>More languages are on the way.</small>
          </span>
          <Select
            aria-label="Language"
            value={user ? (prefs?.language ?? 'en') : guestSettings.language}
            disabled={!ready || Boolean(user && (!prefs || busy))}
            onChange={(e) => {
              const language = e.target.value;
              if (user) void save({ language });
              else saveGuestSettings({ language });
            }}
          >
            {!user && <option value="system">Browser default</option>}
            <option value="en">English</option>
          </Select>
        </label>
      </section>
      <section className="settings-card">
        <h2>Notifications</h2>
        {toggle(
          'notifications',
          'Enable notifications',
          'Show unread message badges in Earth. You can still find messages in your inbox.',
        )}
      </section>
      <section className="settings-card">
        <h2>Help & feedback</h2>
        <a
          className="settings-action"
          href={`mailto:${supportEmail}?subject=Earth%20feedback`}
        >
          Contact by email <span>↗</span>
        </a>
        <h3>Frequently asked questions</h3>
        {frequentlyAskedQuestions.map(({ question, answer }) => (
          <details key={question}>
            <summary>{question}</summary>
            <p>{answer}</p>
          </details>
        ))}
      </section>
      <section className="settings-card">
        <h2>Manage account</h2>
        {ready && !user && (
          <button
            type="button"
            className="settings-action"
            onClick={() => requireLogin(() => {})}
          >
            Log in to manage account settings <span aria-hidden="true">→</span>
          </button>
        )}
        {!user && privacyActions}
        {user && (
          <>
            <Suspense fallback={<p role="status">Loading sign-in methods…</p>}>
              <AccountCredentials key={user.id} />
            </Suspense>
            {privacyActions}
            <button
              className="settings-action"
              disabled={busy}
              onClick={() =>
                void logout()
                  .then(onDeleted)
                  .catch((e) => setError(errorMessage(e)))
              }
            >
              Log out <span>↗</span>
            </button>
            <button
              className="settings-action settings-danger"
              disabled={busy}
              onClick={() => deletion.current?.showModal()}
            >
              Delete account <span aria-hidden="true">→</span>
            </button>
          </>
        )}
      </section>
      <dialog
        ref={blockList}
        className="travelers-dialog settings-block-dialog"
        {...modalDismissProps()}
        aria-labelledby="settings-block-list-title"
      >
        <header className="travelers-dialog-header">
          <div>
            <h2 id="settings-block-list-title">Block list</h2>
            <p>Open a traveler's profile to unblock them.</p>
          </div>
          <button
            type="button"
            className="travelers-dialog-close"
            aria-label="Close block list"
            onClick={() => blockList.current?.close()}
          >
            ×
          </button>
        </header>
        {blocks.length === 0 ? (
          <p className="settings-block-empty">No blocked travelers.</p>
        ) : (
          <ul className="settings-block-list">
            {blocks.map((person) => (
              <li key={person.id}>
                <button
                  type="button"
                  className="settings-action"
                  onClick={() => {
                    blockList.current?.close();
                    onProfile(person.id);
                  }}
                >
                  <span>{person.name}</span>
                  <span aria-hidden="true">→</span>
                  <span className="sr-only">Open profile to unblock</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </dialog>
      <dialog
        ref={deletion}
        className="auth-dialog delete-account-dialog"
        {...modalDismissProps(busy)}
        aria-labelledby="delete-account-title"
      >
        <button
          type="button"
          className="dialog-close"
          aria-label="Close delete account dialog"
          disabled={busy}
          onClick={() => deletion.current?.close()}
        >
          ×
        </button>
        <h2 id="delete-account-title">Delete your account?</h2>
        <p>
          Deleting your account removes your sign-in details, profile, photos,
          posts, reviews, and messages from Earth’s live service. Other
          travelers may still see a cancelled plan or an anonymous activity
          record. Earth may retain limited safety and accounting records. Read
          our <a href="/privacy">Privacy Policy</a> for details.
        </p>
        <div className="trip-connect-buttons">
          <button
            type="button"
            className="trip-secondary"
            autoFocus
            disabled={busy}
            onClick={() => deletion.current?.close()}
          >
            Keep my account
          </button>
          <button
            type="button"
            className="trip-primary"
            disabled={busy}
            onClick={() => {
              setBusy(true);
              void api('/settings/delete-account', { body: {} })
                .then(async () => {
                  if (user)
                    await clearAccountMessagingData(user.id).catch(() => {});
                  clearSavedLocation();
                  window.location.assign('/');
                })
                .catch((e) => {
                  setError(errorMessage(e));
                  deletion.current?.close();
                })
                .finally(() => setBusy(false));
            }}
          >
            {busy ? 'Deleting…' : 'Delete account permanently'}
          </button>
        </div>
      </dialog>
    </section>
  );
}
