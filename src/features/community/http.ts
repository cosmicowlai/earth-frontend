export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}
/** Sessions stay in HttpOnly cookies, never in local storage or request bodies. */
export async function api<T>(
  path: string,
  options: {
    body?: object;
    idempotencyKey?: string;
    form?: FormData;
    signal?: AbortSignal;
    notifyAuthRequired?: boolean;
  } = {},
): Promise<T> {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (options.signal?.aborted) cancel();
  else options.signal?.addEventListener('abort', cancel, { once: true });
  const timeout = setTimeout(
    () =>
      controller.abort(new DOMException('Request timed out.', 'TimeoutError')),
    20000,
  );
  try {
    const response = await fetch(`/api${path}`, {
      method: options.body || options.form ? 'POST' : 'GET',
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json',
        ...(options.idempotencyKey
          ? { 'Idempotency-Key': options.idempotencyKey }
          : {}),
        'X-Earth-Client': 'web',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(options.body
        ? { body: JSON.stringify(options.body) }
        : options.form
          ? { body: options.form }
          : {}),
      signal: controller.signal,
    });
    if (!response.ok) {
      if (
        response.status === 401 &&
        options.notifyAuthRequired !== false &&
        !options.signal?.aborted &&
        !path.startsWith('/auth/') &&
        typeof window !== 'undefined'
      )
        window.dispatchEvent(new Event('earth-auth-required'));
      const data: unknown = await response.json().catch(() => null);
      const message =
        typeof data === 'object' && data && 'message' in data && data.message
          ? data.message
          : 'Unable to complete this request.';
      throw new ApiError(
        Array.isArray(message) ? message.join(' ') : String(message),
        response.status,
      );
    }
    const value: unknown = await response.json().catch(() => {
      throw new ApiError('Unexpected server response.', 502);
    });
    if (path === '/auth/me') {
      const user = (value as { user?: Partial<User> } | null)?.user;
      if (
        user !== null &&
        (!user || typeof user.id !== 'string' || typeof user.name !== 'string')
      )
        throw new ApiError('Invalid session response.', 502);
    }
    if (
      (path.startsWith('/quickies?') ||
        path.startsWith('/messages?') ||
        path.startsWith('/trips?')) &&
      (!Array.isArray(value) ||
        value.some((item) => typeof item?.id !== 'string'))
    )
      throw new ApiError('Unexpected list response.', 502);
    if (path.startsWith('/billing/checkout/')) {
      const url = (value as { checkoutUrl?: unknown } | null)?.checkoutUrl;
      if (
        url !== null &&
        (typeof url !== 'string' ||
          !url ||
          !(
            /^https:\/\/(rzp\.io|razorpay\.com)\//.test(url) ||
            (typeof window !== 'undefined' &&
              new URL(url, window.location.href).origin ===
                window.location.origin)
          ))
      )
        throw new ApiError('Invalid checkout response.', 502);
    }
    if (path.startsWith('/billing/offers/')) {
      const offer = value as {
        paymentRequired?: unknown;
        usdAmount?: unknown;
        inrAmount?: unknown;
      } | null;
      if (
        typeof offer?.paymentRequired !== 'boolean' ||
        (offer.paymentRequired &&
          (!Number.isSafeInteger(offer.usdAmount) ||
            !Number.isSafeInteger(offer.inrAmount)))
      )
        throw new ApiError('Invalid offer response.', 502);
    }
    if (
      !options.body &&
      path.startsWith('/messages/') &&
      !Array.isArray((value as { messages?: unknown } | null)?.messages)
    )
      throw new ApiError('Invalid conversation response.', 502);
    return value as T;
  } catch (error) {
    if (
      !options.signal?.aborted &&
      (error instanceof TypeError || controller.signal.aborted)
    )
      throw new ApiError(
        options.body || options.form
          ? 'Could not confirm the change. Check its status before retrying.'
          : 'Connection interrupted. Please try again.',
        0,
      );
    throw error;
  } finally {
    clearTimeout(timeout);
    options.signal?.removeEventListener('abort', cancel);
  }
}
export function errorMessage(error: unknown) {
  const message = error instanceof Error ? error.message.trim() : '';
  if (!message) return 'Something went wrong. Please try again.';
  return /[.!?…]$/.test(message) ? message : `${message}.`;
}
export type CitySuggestion = {
  id: number;
  name: string;
  country: string;
  countryCode: string;
  admin1Code: string;
  stateName?: string | null;
};

export type ResolvedLocation = {
  countryCode: string | null;
  countryName: string | null;
  flag: string | null;
  currencies: string[];
  callingCodes: number[];
  timezone: string | null;
  city: string | null;
  cityId: number | null;
  admin1Code: string | null;
};
export type User = {
  participation?: { adult: boolean; accepted: boolean };
  id: string;
  name: string;
  city: string;
  location?: ResolvedLocation | null;
};
export type TravelRequest = {
  id: string;
  seats: number;
  status:
    'pending' | 'accepted' | 'declined' | 'left' | 'removed' | 'cancelled';
};
export type MessageRequest = {
  id: string;
  status:
    'pending' | 'accepted' | 'declined' | 'left' | 'removed' | 'cancelled';
  isRecipient: boolean;
};
export type PrivateVerificationStatus =
  'pending' | 'accepted' | 'rejected' | null;
export type ChatVerification = {
  avatarVerified?: boolean;
  privateVerified?: boolean;
};
export type VerificationRequest = ChatVerification & {
  id: string;
  userId: string;
  name: string;
  submittedAt: string;
};
export type InboxThread = {
  pull?: boolean;
  distanceKm?: number | null;
  verificationRequest?: boolean;
  reportThread?: boolean;
  teamEarth?: boolean;
  id: string;
  tripId: string | null;
  tripTitle: string;
  location: string;
  otherName: string;
  otherVerification?: ChatVerification;
  otherAvatarUrl?: string | null;
  otherPresence?: { active: boolean; lastSeen: string | null };
  last: { text: string; created_at: string } | null;
  unread: number;
  threadIds?: string[];
  approvedUnread?: number;
  requestCount?: number;
  messageCount: number;
  request?: TravelRequest;
  isPublisher: boolean;
  messageRequest?: MessageRequest;
  activityRequest?: MessageRequest;
  approved?: boolean;
};
