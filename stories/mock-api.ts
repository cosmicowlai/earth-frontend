import { hostedCheckoutRoutes } from './billing-fixtures';
import {
  cities,
  completedTrip,
  credentials,
  now,
  peer,
  photo,
  preferences,
  profile,
  quickie,
  request,
  resolvedLocation,
  review,
  teamThread,
  thread,
  trip,
  user,
  verification,
} from './fixtures';

export type MockReply = { body?: unknown; status?: number; delay?: number };
export type MockRoutes = Record<string, MockReply>;
export const loading = { delay: 60_000 };
export const failure = {
  status: 503,
  body: { message: 'This example could not be loaded.' },
};

const message = {
  id: 1,
  senderId: peer.id,
  senderName: peer.name,
  text: thread.last?.text,
  kind: 'text',
  createdAt: now,
};
export const chat = {
  id: thread.id,
  otherUser: peer,
  otherLastReadMessageId: 0,
  trip,
  approved: true,
  canReply: true,
  sharedPlans: { trips: [trip], quickies: [quickie] },
  messages: [
    message,
    {
      ...message,
      id: 2,
      senderId: user.id,
      senderName: user.name,
      text: 'Yes, see you there!',
    },
  ],
};
export const teamChat = {
  ...chat,
  id: teamThread.id,
  teamEarth: true,
  trip: null,
  readOnly: true,
  canReply: false,
  otherUser: { id: teamThread.id, name: teamThread.otherName },
  sharedPlans: { trips: [], quickies: [] },
  messages: [
    {
      ...message,
      senderId: teamThread.id,
      senderName: teamThread.otherName,
      text: teamThread.last.text,
    },
  ],
};
export const verificationInbox = {
  isModerator: true,
  requests: [verification],
};
export const feed = {
  trips: [trip],
  city: trip.origin,
  nearby: true,
  locationAvailable: true,
};
export const plans = {
  joined: [{ ...trip, joined: true, requestStatus: 'accepted' }],
  published: [],
  joinedQuickies: [quickie],
  requested: [],
  requestedQuickies: [],
};
export const memberships = {
  members: [{ ...user, avatarUrl: null, seats: 1 }],
  unlinkedTravelers: 1,
};

const defaults: MockRoutes = {
  ...hostedCheckoutRoutes,
  '/auth/me': { body: { user } },
  '/auth/config': { body: { smsCountries: ['US', 'IN', 'GB'] } },
  '/auth/social/config': { body: { apple: false, google: false } },
  'POST /auth/sign-in/social': {
    status: 503,
    body: { message: 'Google sign-in is simulated in Storybook.' },
  },
  'POST /auth/code': { body: { challengeId: 'challenge-1' } },
  'POST /auth/signup/verify': { body: { signupToken: 'token-1' } },
  'POST /auth/login': { body: user },
  'POST /auth/login/code': { body: user },
  'POST /auth/register': { body: user },
  'POST /auth/location': { body: { location: resolvedLocation } },
  '/messaging-config': { body: { encryptionEnabled: false } },
  '/location/city-lists': {
    body: { topCities: cities.slice(0, 2), worldCities: cities.slice(2) },
  },
  '/location/cities': { body: cities },
  'POST /location/resolve': { body: resolvedLocation },
  '/trips': { body: [trip] },
  '/trips/nearby': { body: feed },
  '/trips/trip-1': { body: trip },
  '/trips/trip-1/members': { body: memberships },
  '/trips/trip-1/requests': {
    body: [
      request,
      {
        ...request,
        id: 'request-2',
        name: user.name,
        userId: user.id,
        status: 'accepted',
      },
    ],
  },
  '/trips/trip-1/boost': { body: { boostedUntil: null } },
  'POST /trips/trip-1/like': { body: { ...trip, liked: true, likes: 6 } },
  '/quickies': { body: [quickie] },
  '/quickies/quickie-1': { body: quickie },
  '/quickies/quickie-1/members': { body: memberships },
  '/quickies/quickie-1/requests': { body: [request] },
  '/quickies/quickie-1/boost': { body: { boostedUntil: null } },
  'POST /trips': { body: trip },
  'POST /trips/trip-1/change': { body: trip },
  'POST /trips/trip-1/request': { body: { threadId: thread.id } },
  'POST /trips/trip-1/message': { body: { threadId: thread.id } },
  'POST /trips/trip-1/leave': {
    body: { ...trip, joined: false, requestStatus: 'left' },
  },
  'POST /quickies': { body: quickie },
  'POST /quickies/quickie-1/change': { body: quickie },
  'POST /quickies/quickie-1/join': {
    body: { ...quickie, requestStatus: 'pending', threadId: thread.id },
  },
  'POST /quickies/quickie-1/leave': {
    body: { ...quickie, joined: false, requestStatus: 'left' },
  },
  'POST /quickies/quickie-1/message': { body: { id: thread.id } },
  '/plans': { body: plans },
  '/profiles/maya': { body: { ...profile, ...user, isSelf: true } },
  '/profiles/noor': { body: profile },
  '/profiles/noor/reviews': {
    body: { reviews: [review], nextOffset: null, total: 1 },
  },
  '/profiles/noor/completed-trips': {
    body: { trips: [completedTrip], nextOffset: null, total: 1 },
  },
  'POST /profiles/maya': { body: { ...profile, ...user, isSelf: true } },
  'POST /profiles/noor/message-request': { body: { threadId: thread.id } },
  'POST /profiles/noor/verify-photo': {
    body: { avatarUrl: photo, avatarVerified: true },
  },
  'POST /photos': { body: { url: photo } },
  '/settings': { body: preferences },
  '/billing/purchases': {
    body: {
      magnetAccessStatus: 'unlimited',
      magnetValidUntil: null,
      purchases: [],
    },
  },
  'POST /settings': { body: preferences },
  '/settings/blocks': { body: [] },
  '/settings/account': { body: credentials },
  'POST /settings/account/code': { body: { challengeId: 'challenge-1' } },
  'POST /settings/account/verify': { body: { accountToken: 'token-1' } },
  'POST /settings/account/password': {
    body: { ...credentials, hasPassword: true },
  },
  'POST /settings/account/contact': {
    body: { ...credentials, hasPhone: true, phone: '+12025550123' },
  },
  '/moderation/reports': { body: { isModerator: false, cases: [] } },
  '/verification-requests': { body: verificationInbox },
  '/messages': { body: [thread, teamThread] },
  '/messages/chat-1': { body: chat },
  '/messages/team-earth': { body: teamChat },
  'POST /messages/chat-1': {
    body: {
      ...chat,
      messages: [
        ...chat.messages,
        {
          ...message,
          id: 3,
          senderId: user.id,
          senderName: user.name,
          text: 'Thanks for the update!',
        },
      ],
    },
  },
};

let active: MockRoutes = {};
let edited: Record<string, unknown> = {};
let installed = false;

export function setStoryApi(routes: MockRoutes, data: Record<string, unknown>) {
  active = routes;
  edited = data;
  if (installed) return;
  installed = true;
  const original = window.fetch.bind(window);
  window.fetch = async (input, options) => {
    const url = new URL(
      input instanceof Request ? input.url : input,
      window.location.href,
    );
    if (
      url.origin !== window.location.origin ||
      !url.pathname.startsWith('/api/')
    )
      return original(input, options);
    const path = url.pathname.slice(4);
    const method =
      options?.method ?? (input instanceof Request ? input.method : 'GET');
    const key = method === 'GET' ? path : `${method} ${path}`;
    const mock =
      active[key] ??
      defaults[key] ??
      (method === 'POST'
        ? { body: { ok: true } }
        : {
            status: 404,
            body: { message: 'No fixture for this story request.' },
          });
    const signal =
      options?.signal ?? (input instanceof Request ? input.signal : null);
    if (mock.delay) {
      await new Promise<void>((resolve, reject) => {
        const abort = () => {
          window.clearTimeout(timer);
          reject(signal?.reason);
        };
        const timer = window.setTimeout(() => {
          signal?.removeEventListener('abort', abort);
          resolve();
        }, mock.delay);
        if (signal?.aborted) abort();
        else signal?.addEventListener('abort', abort, { once: true });
      });
    }
    signal?.throwIfAborted();
    let body = Object.hasOwn(edited, key) ? edited[key] : (mock.body ?? {});
    if (!active[key] && !Object.hasOwn(edited, key)) {
      if (key === '/location/cities') {
        const query = (url.searchParams.get('q') ?? '').toLowerCase();
        body = cities.filter(({ name, country }) =>
          `${name} ${country}`.toLowerCase().includes(query),
        );
      }
      if (method === 'POST' && path.endsWith('/boost') && defaults[path]) {
        body = { boostedUntil: Date.now() + 60 * 60 * 1000 };
        edited = { ...edited, [path]: body };
      }
      if (key === 'POST /settings' && typeof options?.body === 'string')
        body = { ...preferences, ...JSON.parse(options.body) };
    }
    return Response.json(body, { status: mock.status ?? 200 });
  };
}
