import { PaymentReturn } from './features/community/Payment';
import { mobileQuery } from './styles/breakpoints';
import { readPixelToken } from './styles/read-pixel-token';
import { modalDismissProps } from './components/modal-dismiss';
import { useCallback, useEffect, useRef, useState } from 'react';
import { DestinationSearch } from './features/search/DestinationSearch';
import {
  emptySearchOptions,
  type SearchOptions,
} from './features/search/search-options';
import { Quickies } from './features/quickies/Quickies';
import type { Quickie } from './features/quickies/quickie';
import { TravelTogether } from './features/trips/TravelTogether';
import { TripForm } from './features/trips/TripForm';
import { useAuth } from './features/community/auth-context';
import { api, type InboxThread } from './features/community/http';
import { useMagnetLocation } from './features/community/use-magnet-location';
import { useDeviceLocation } from './features/community/use-device-location';
import { NearbyTrips } from './features/community/NearbyTrips';
import { TripDetail } from './features/community/TripDetail';
import { Plans, type PlanCategory } from './features/community/Plans';
import { lazy, Suspense } from 'react';
import { Icon, type IconName } from './components/Icon';
import { AccountMenu } from './components/AccountMenu';
import { MobileBackButton } from './components/MobileBackButton';
import { MobilePageTitle } from './components/MobilePageTitle';
import { applyTheme, readThemePreference } from './features/theme/theme';
import { Profile } from './features/community/Profile';
import { Settings } from './features/community/Settings';
import { policyLinks } from './features/community/policies';
import { useAccountSettings } from './features/community/settings';

const profileFromHash = () =>
  /^#\/(?:pull-)?profile\/([0-9a-f-]{36})$/i.exec(window.location.hash)?.[1] ??
  null;

const Messages = lazy(async () => ({
  default: (await import('./features/community/Messages')).Messages,
}));
type Tab = 'discover' | 'together' | 'quickies' | 'plans' | 'messages';
const tabs: { id: Tab; name: string; icon: IconName }[] = [
  { id: 'discover', name: 'Discover', icon: 'search' },
  { id: 'quickies', name: 'Quickies', icon: 'sparkles' },
  { id: 'plans', name: 'Plans', icon: 'calendar' },
  { id: 'messages', name: 'Messages', icon: 'message' },
];
function routeTab(): Tab {
  const hash = window.location.hash;
  return hash.startsWith('#/pull-profile/')
    ? 'messages'
    : (tabs.find((t) => hash === '#/' + t.id)?.id ?? 'discover');
}
export function App() {
  const { user, requireLogin, logout } = useAuth();
  const preferences = useAccountSettings();
  const deviceLocation = useDeviceLocation(
    user,
    preferences?.location ?? false,
  );
  const locationError = useMagnetLocation(
    user?.id,
    !!(
      user?.participation?.adult &&
      user.participation.accepted &&
      preferences?.magnetMode &&
      preferences.location &&
      deviceLocation.permission === 'granted' &&
      !deviceLocation.sharingPaused
    ),
  );
  useEffect(() => {
    const sync = () => applyTheme(readThemePreference());
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    sync();
    media.addEventListener('change', sync);
    window.addEventListener('storage', sync);
    return () => {
      media.removeEventListener('change', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  const [settingsOpen, setSettingsOpen] = useState(
    () => window.location.hash === '#/settings',
  );
  const [profileId, setProfileId] = useState<string | null>(profileFromHash);
  const [pullProfile, setPullProfile] = useState(() =>
    window.location.hash.startsWith('#/pull-profile/'),
  );
  const [returnToPulls, setReturnToPulls] = useState(pullProfile);
  const [editingProfile, setEditingProfile] = useState(false);
  const [tab, setTab] = useState<Tab>(routeTab);
  const [destination, setDestination] = useState('');
  const [quickiePlace, setQuickiePlace] = useState('');
  const [quickieFeedRevision, setQuickieFeedRevision] = useState(0);
  const [quickieOptions, setQuickieOptions] =
    useState<SearchOptions>(emptySearchOptions);
  const [quickieSearch, setQuickieSearch] = useState<{
    place: string;
    options: SearchOptions;
    submitted?: true;
    expandRadius?: true;
  }>({
    place: '',
    options: emptySearchOptions,
  });
  const [homeOptions, setHomeOptions] =
    useState<SearchOptions>(emptySearchOptions);
  const [searchDocked, setSearchDocked] = useState(false);
  const [mobileLayout, setMobileLayout] = useState(
    () => window.matchMedia(mobileQuery).matches,
  );
  useEffect(() => {
    const media = window.matchMedia(mobileQuery);
    const update = () => setMobileLayout(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  const [locationSlot, setLocationSlot] = useState<HTMLDivElement | null>(null);
  const [mobileBackSlot, setMobileBackSlot] = useState<HTMLDivElement | null>(
    null,
  );
  const searchAnchor = useRef<HTMLElement>(null);
  const [search, setSearch] = useState({
    location: '',
    options: emptySearchOptions,
    revision: 0,
    section: null as 'Featured' | 'Around you' | null,
    expandRadius: false,
  });
  const [refresh, setRefresh] = useState(0);
  const [detail, setDetail] = useState<string | null>(null);
  const messagesOrigin = useRef<{
    tab: Tab;
    detail: string | null;
    profileId: string | null;
  }>({ tab: 'discover', detail: null, profileId: null });
  const [threadId, setThreadId] = useState<string | null>(null);
  const [composer, setComposer] = useState(false);
  const [composerBusy, setComposerBusy] = useState(false);
  const [planCategory, setPlanCategory] = useState<PlanCategory>('published');
  const [quickieFromPlans, setQuickieFromPlans] = useState(false);
  const [initialQuickie, setInitialQuickie] = useState<Quickie | null>(null);
  const [quickieComposer, setQuickieComposer] = useState(false);
  const [badge, setBadge] = useState<{ id?: string; count: number }>({
    count: 0,
  });
  const unread = badge.id === user?.id ? badge.count : 0;
  const setUnread = useCallback(
    (count: number) => setBadge({ id: user?.id, count }),
    [user?.id],
  );
  const messagesActive =
    tab === 'messages' && !detail && !profileId && !settingsOpen;
  const composerDialog = useRef<HTMLDialogElement>(null);
  const content = useRef<HTMLElement>(null);
  const homeActive =
    tab === 'discover' && !detail && !profileId && !settingsOpen;
  const quickiesActive =
    tab === 'quickies' && !detail && !profileId && !settingsOpen;
  const publishLabel = quickiesActive ? 'Publish Quickie' : 'Publish trip';
  useEffect(() => {
    if ((!homeActive && !quickiesActive) || !searchAnchor.current) return;
    let frame = 0;
    const sync = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const anchor = searchAnchor.current;
        if (!anchor) return;
        const desktopOffset = window.matchMedia(mobileQuery).matches
          ? 0
          : readPixelToken(anchor, '--search-docking-offset');
        const threshold = anchor.offsetHeight + desktopOffset;
        setSearchDocked(window.scrollY > threshold);
      });
    };
    sync();
    window.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', sync);
      window.removeEventListener('resize', sync);
    };
  }, [homeActive, quickiesActive]);
  function changed() {
    setRefresh((value) => value + 1);
  }
  function clearProfile() {
    setEditingProfile(false);
    setSettingsOpen(false);
    if (['#/settings'].includes(window.location.hash))
      window.history.replaceState(
        null,
        '',
        window.location.pathname + window.location.search,
      );
    setProfileId(null);
    setPullProfile(false);
    if (profileFromHash())
      window.history.replaceState(
        null,
        '',
        window.location.pathname + window.location.search,
      );
  }
  function openProfile(id: string, pull = false) {
    setEditingProfile(false);
    setSettingsOpen(false);
    setProfileId(id);
    setPullProfile(pull);
    setReturnToPulls(pull);
    window.history.pushState(
      null,
      '',
      `#/${pull ? 'pull-profile' : 'profile'}/${id}`,
    );
    window.scrollTo({ top: 0 });
    requestAnimationFrame(() => content.current?.focus());
  }
  useEffect(() => {
    const pop = () => {
      if (!profileFromHash() && window.location.hash !== '#/settings') {
        setTab(routeTab());
        setDetail(null);
        setThreadId(null);
        setReturnToPulls(false);
      }
      setEditingProfile(false);
      setProfileId(profileFromHash());
      const pull = window.location.hash.startsWith('#/pull-profile/');
      setPullProfile(pull);
      if (pull) {
        setTab('messages');
        setReturnToPulls(true);
      }
      setSettingsOpen(window.location.hash === '#/settings');
    };
    window.addEventListener('popstate', pop);
    return () => window.removeEventListener('popstate', pop);
  }, []);
  function focusPageTop() {
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: 'instant' });
      content.current?.focus({ preventScroll: true });
    });
  }
  function navigate(next: Tab, focusTop = true) {
    setReturnToPulls(false);
    if (next === 'messages' && (tab !== next || detail || profileId)) {
      messagesOrigin.current = { tab, detail, profileId };
    }
    setQuickieComposer(false);
    setInitialQuickie(null);
    setQuickieFromPlans(false);
    clearProfile();
    setDetail(null);
    setSearchDocked(false);
    setTab(next);
    if (focusTop) focusPageTop();
  }
  function clearQuickieSearch() {
    setQuickiePlace('');
    setQuickieOptions(emptySearchOptions);
    setQuickieSearch({ place: '', options: emptySearchOptions });
  }
  function navigateFromTab(next: Tab) {
    if (next === 'quickies') {
      clearQuickieSearch();
      setQuickieFeedRevision((revision) => revision + 1);
    }
    if (next === 'plans' && tab === 'plans') changed();
    if (next !== tab || profileId || settingsOpen || detail)
      window.history.pushState(null, '', '#/' + next);
    navigate(next);
  }
  function clearTripSearchDraft() {
    setDestination('');
    setHomeOptions(emptySearchOptions);
  }
  function findQuickies(place: string, options: SearchOptions) {
    setQuickieSearch({ place, options, submitted: true });
  }
  function findTrips(
    location: string,
    options: SearchOptions = emptySearchOptions,
    section: 'Featured' | 'Around you' | null = null,
    expandRadius = false,
  ) {
    setSearch((current) => ({
      location,
      options,
      revision: current.revision + 1,
      section,
      expandRadius,
    }));
    navigate('together', !expandRadius);
  }
  function leaveMessages() {
    const origin = messagesOrigin.current;
    setThreadId(null);
    navigate(origin.tab);
    if (origin.detail) openTrip(origin.detail);
    if (origin.profileId) openProfile(origin.profileId);
  }
  function openTrip(id: string) {
    clearProfile();
    setDetail(id);
    window.scrollTo({ top: 0 });
    requestAnimationFrame(() => content.current?.focus());
  }
  function openMessages(id: string) {
    setComposer(false);
    setThreadId(id);
    navigate('messages');
    changed();
  }
  function share() {
    requireLogin(() => {
      if (quickiesActive) setQuickieComposer(true);
      else setComposer(true);
    });
  }
  useEffect(() => {
    if (composer) composerDialog.current?.showModal();
    else composerDialog.current?.close();
  }, [composer]);
  useEffect(() => {
    if (!user || messagesActive) return;
    const controller = new AbortController();
    let loading = false;
    async function load() {
      if (loading) return;
      loading = true;
      try {
        const options = { signal: controller.signal };
        const [data, pulls] = await Promise.all([
          api<InboxThread[]>('/messages?grouped=true', options),
          preferences?.magnetMode
            ? api<{ threads: InboxThread[] }>('/magnet/pulls', options).catch(
                () => null,
              )
            : null,
        ]);
        if (!controller.signal.aborted) {
          setUnread(
            [...data, ...(pulls?.threads ?? [])].reduce(
              (sum, thread) => sum + thread.unread,
              0,
            ),
          );
        }
      } catch {
        /* Inbox displays actionable errors when opened. */
      } finally {
        loading = false;
      }
    }
    void load();
    const timer = window.setInterval(() => {
      if (!document.hidden) void load();
    }, 15000);
    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [user, refresh, messagesActive, preferences?.magnetMode, setUnread]);
  return (
    <>
      {locationError && (
        <p role="status" className="trip-error">
          {locationError}
        </p>
      )}
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <div
        className={`app-shell ${detail ? 'is-trip-page' : ''} ${profileId ? 'is-profile-page' : ''} ${(homeActive || quickiesActive) && searchDocked ? 'search-is-docked' : ''} ${tab === 'plans' && !detail && !profileId && !settingsOpen ? 'is-plans-page' : ''} ${messagesActive ? 'is-messages-page' : ''} ${homeActive ? 'is-discover-page' : ''} ${quickiesActive ? 'is-quickies-page' : ''}`}
      >
        <div className="site-header-frame">
          <header className="site-header">
            <a className="wordmark" href="/" aria-label="Earth home">
              earth<span>.</span>
            </a>
            {mobileLayout && (
              <div className="mobile-back-slot" ref={setMobileBackSlot}>
                {settingsOpen ? (
                  <>
                    <MobileBackButton onClick={() => navigate('discover')} />
                    <MobilePageTitle title="Settings" />
                  </>
                ) : profileId ? (
                  <>
                    <MobileBackButton
                      onClick={
                        editingProfile
                          ? () => {
                              setEditingProfile(false);
                              focusPageTop();
                            }
                          : clearProfile
                      }
                    />
                    <MobilePageTitle
                      title={editingProfile ? 'Edit profile' : 'Profile'}
                    />
                  </>
                ) : detail ? (
                  <>
                    <MobileBackButton onClick={() => setDetail(null)} />
                    <MobilePageTitle
                      title={tab === 'plans' ? 'Plans' : 'Trips'}
                    />
                  </>
                ) : null}
              </div>
            )}
            <nav className="desktop-nav" aria-label="Main navigation">
              {tabs.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  aria-current={
                    (tab === item.id ||
                      (item.id === 'discover' && tab === 'together')) &&
                    !profileId &&
                    !settingsOpen
                      ? 'page'
                      : undefined
                  }
                  onClick={() => navigateFromTab(item.id)}
                >
                  <Icon name={item.icon} />
                  {item.name}
                  {item.id === 'messages' &&
                    user &&
                    preferences?.notifications !== false &&
                    unread > 0 && <b className="unread-badge">{unread}</b>}
                </button>
              ))}
            </nav>
            {(homeActive || quickiesActive) && (
              <div className="header-search">
                <DestinationSearch
                  destination={quickiesActive ? quickiePlace : destination}
                  onDestinationChange={
                    quickiesActive ? setQuickiePlace : setDestination
                  }
                  options={quickiesActive ? quickieOptions : homeOptions}
                  onOptionsChange={
                    quickiesActive ? setQuickieOptions : setHomeOptions
                  }
                  searchLabel={
                    quickiesActive ? 'Search Quickies' : 'Search trips'
                  }
                  onSearch={quickiesActive ? findQuickies : findTrips}
                />
              </div>
            )}
            {(homeActive || quickiesActive) && mobileLayout && (
              <div
                className="home-location-slot mobile-header-location"
                ref={setLocationSlot}
              />
            )}
            <div className="account-actions">
              {tab !== 'plans' && tab !== 'messages' && (
                <button className="trip-primary desktop-share" onClick={share}>
                  <Icon name="plus" />
                  {publishLabel}
                </button>
              )}
              <AccountMenu
                key={user?.id ?? 'guest'}
                revision={refresh}
                onProfile={openProfile}
                publishLabel={
                  mobileLayout && (homeActive || quickiesActive)
                    ? publishLabel
                    : undefined
                }
                onPublish={share}
                onSettings={() => {
                  setEditingProfile(false);
                  setProfileId(null);
                  setDetail(null);
                  setSettingsOpen(true);
                  window.history.pushState(null, '', '#/settings');
                  focusPageTop();
                }}
                onLogout={() => {
                  void logout().then(() => {
                    setThreadId(null);
                    navigate('discover');
                  });
                }}
              />
            </div>
          </header>
        </div>
        <main id="main-content" ref={content} tabIndex={-1}>
          <PaymentReturn signedIn={!!user} />
          {settingsOpen ? (
            <Settings
              key={user?.id ?? 'guest'}
              onBack={() => navigate('discover')}
              onProfile={openProfile}
              onChanged={changed}
              onDeleted={() => navigate('discover')}
              deviceLocation={deviceLocation}
            />
          ) : profileId ? (
            <Profile
              key={`${pullProfile}:${profileId}`}
              id={profileId}
              pull={pullProfile}
              editing={editingProfile}
              onEditingChange={(editing) => {
                setEditingProfile(editing);
                focusPageTop();
              }}
              onBack={clearProfile}
              onMessage={openMessages}
              onTrip={openTrip}
              onProfile={openProfile}
              onChanged={changed}
            />
          ) : detail ? (
            <TripDetail
              key={detail}
              id={detail}
              onBack={() => setDetail(null)}
              onMessage={openMessages}
              onUpdate={changed}
              onProfile={openProfile}
            />
          ) : (
            <>
              {tab === 'discover' && (
                <>
                  <section
                    className="hero home-search-anchor"
                    aria-label="Search trips"
                    ref={searchAnchor}
                  >
                    <DestinationSearch
                      destination={destination}
                      onDestinationChange={setDestination}
                      options={homeOptions}
                      onOptionsChange={setHomeOptions}
                      onSearch={findTrips}
                    />
                    {!mobileLayout && (
                      <div
                        className="home-location-slot"
                        ref={setLocationSlot}
                      />
                    )}
                  </section>
                  <NearbyTrips
                    deviceLocation={deviceLocation}
                    locationSlot={locationSlot}
                    mobileLayout={mobileLayout}
                    key={user?.id ?? 'guest'}
                    refresh={refresh}
                    onOpen={openTrip}
                    onProfile={openProfile}
                    onShare={share}
                    onExpandSearch={() => {
                      clearTripSearchDraft();
                      findTrips('', emptySearchOptions, 'Around you', true);
                    }}
                    onSeeAllAround={() => {
                      clearTripSearchDraft();
                      findTrips('', emptySearchOptions, 'Around you');
                    }}
                    onSeeAll={() => {
                      clearTripSearchDraft();
                      findTrips('', emptySearchOptions, 'Featured');
                    }}
                  />
                </>
              )}
              {tab === 'quickies' && (
                <>
                  <section
                    className="hero home-search-anchor"
                    aria-label="Search Quickies"
                    ref={searchAnchor}
                  >
                    <DestinationSearch
                      destination={quickiePlace}
                      onDestinationChange={setQuickiePlace}
                      options={quickieOptions}
                      onOptionsChange={setQuickieOptions}
                      searchLabel="Search Quickies"
                      onSearch={findQuickies}
                    />
                    {!mobileLayout && (
                      <div
                        className="home-location-slot"
                        ref={setLocationSlot}
                      />
                    )}
                  </section>
                  <Quickies
                    deviceLocation={deviceLocation}
                    key={`${quickieFeedRevision}-${user?.id ?? 'guest'}`}
                    onMessage={openMessages}
                    onChanged={changed}
                    onProfile={openProfile}
                    locationSlot={locationSlot}
                    mobileLayout={mobileLayout}
                    mobileBackSlot={mobileLayout ? mobileBackSlot : null}
                    initialQuickie={initialQuickie}
                    onBackToPlans={
                      quickieFromPlans ? () => navigate('plans') : undefined
                    }
                    search={quickieSearch}
                    onExpandSearch={() => {
                      setQuickiePlace('');
                      setQuickieOptions(emptySearchOptions);
                      setQuickieSearch({
                        place: '',
                        options: emptySearchOptions,
                        submitted: true,
                        expandRadius: true,
                      });
                    }}
                    onClearSearch={clearQuickieSearch}
                    publishing={quickieComposer}
                    onPublishingChange={setQuickieComposer}
                  />
                </>
              )}
              {tab === 'together' && (
                <TravelTogether
                  key={`${search.revision}-${user?.id ?? 'guest'}`}
                  deviceLocation={deviceLocation}
                  initialLocation={search.location}
                  initialOptions={search.options}
                  section={search.section}
                  mobileBackSlot={mobileLayout ? mobileBackSlot : null}
                  onBackToDiscover={() => navigate('discover')}
                  onSeeAllAround={() =>
                    findTrips('', emptySearchOptions, 'Around you')
                  }
                  expandRadius={search.expandRadius}
                  mobileLayout={mobileLayout}
                  refresh={refresh}
                  onOpen={openTrip}
                  onProfile={openProfile}
                  onShare={share}
                />
              )}
              {tab === 'plans' && (
                <Plans
                  key={user?.id ?? 'guest'}
                  refresh={refresh}
                  tab={planCategory}
                  onTabChange={setPlanCategory}
                  onOpen={openTrip}
                  onOpenQuickie={(quickie) => {
                    navigate('quickies');
                    setInitialQuickie(quickie);
                    setQuickieFromPlans(true);
                  }}
                  onProfile={openProfile}
                />
              )}
              {tab === 'messages' && (
                <Suspense fallback={<p role="status">Loading messages…</p>}>
                  <Messages
                    key={user?.id ?? 'guest'}
                    selectedId={threadId}
                    refresh={refresh}
                    mobileBackSlot={mobileLayout ? mobileBackSlot : null}
                    onSelect={setThreadId}
                    onBack={leaveMessages}
                    onChanged={changed}
                    onUnreadChange={setUnread}
                    onOpenTrip={openTrip}
                    returnToPulls={returnToPulls}
                    onPullProfile={(id) => openProfile(id, true)}
                    onOpenQuickie={(quickie) => {
                      navigate('quickies');
                      setInitialQuickie(quickie);
                    }}
                    onProfile={openProfile}
                  />
                </Suspense>
              )}
            </>
          )}
        </main>
        <footer className="site-footer">
          <span>© 2026 Earth, Inc.</span>
          {policyLinks.map(({ title, path }) => (
            <span className="site-footer-option" key={path}>
              <span aria-hidden="true">·</span>
              <a href={path}>{title}</a>
            </span>
          ))}
        </footer>
      </div>
      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        {tabs.map((item) => (
          <button
            key={item.id}
            aria-current={
              (tab === item.id ||
                (item.id === 'discover' && tab === 'together')) &&
              !profileId &&
              !settingsOpen
                ? 'page'
                : undefined
            }
            onClick={() => navigateFromTab(item.id)}
          >
            <span aria-hidden="true">
              <Icon
                name={
                  item.id === 'discover'
                    ? 'search'
                    : item.id === 'quickies'
                      ? 'sparkles'
                      : item.id === 'plans'
                        ? 'calendar'
                        : 'message'
                }
              />
            </span>
            {item.name}
            {item.id === 'messages' &&
              user &&
              preferences?.notifications !== false &&
              unread > 0 && <b className="unread-badge">{unread}</b>}
          </button>
        ))}
      </nav>
      <dialog
        className="composer-dialog publish-dialog"
        ref={composerDialog}
        {...modalDismissProps(composerBusy)}
        onClose={() => setComposer(false)}
        aria-label="Publish a travel plan"
      >
        {composer && (
          <TripForm
            onCancel={() => setComposer(false)}
            onBusyChange={setComposerBusy}
            onCreated={() => {
              setComposer(false);
              changed();
              navigate('plans');
            }}
          />
        )}
      </dialog>
    </>
  );
}
