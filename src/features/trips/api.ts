import { api } from '../community/http';
export { errorMessage } from '../community/http';
export const currencies = ['USD', 'EUR', 'GBP', 'INR', 'AUD', 'JPY'] as const;
export const styles = [
  'Adventure',
  'Relaxed',
  'Culture',
  'Nature',
  'City break',
  'Nightlife',
  'Spiritual',
  'International',
] as const;
export const accommodations = [
  'Hostel',
  'Hotel',
  'Apartment',
  'Camping',
  'Mixed',
] as const;
type TripFields = {
  womenOnly?: boolean;
  title: string;
  location: string;
  origin: string;
  meetingPoint: string;
  organizer: string;
  description: string;
  itinerary: string;
  included: string;
  excluded: string;
  transport: string;
  languages: string;
  requirements: string;
  startDate: string;
  endDate: string | null;
  budget: number | null;
  currency: string;
  costAccommodation?: number | null;
  costTransport?: number | null;
  costFood?: number | null;
  tags?: string[];
  groupSize: number;
  style: string;
  accommodation: string;
  photos: string[];
  initialMembers: number;
};
type OptionalTripFields =
  | 'meetingPoint'
  | 'transport'
  | 'languages'
  | 'endDate'
  | 'budget'
  | 'currency'
  | 'groupSize'
  | 'initialMembers'
  | 'style'
  | 'accommodation'
  | 'description'
  | 'itinerary'
  | 'included'
  | 'excluded'
  | 'requirements';
export type TripInput = Omit<TripFields, OptionalTripFields> &
  Partial<Pick<TripFields, OptionalTripFields>>;
export type Trip = TripFields & {
  id: string;
  createdAt: string;
  durationDays: number | null;
  participants: number;
  spotsLeft: number;
  joined: boolean;
  isOrganizer: boolean;
  cancelled?: boolean;
  boostedUntil?: number | null;
  publisher: {
    id: string;
    name: string;
    city: string;
    avatarUrl?: string | null;
    averageRating?: number | null;
    reviewCount?: number;
  } | null;
  liked: boolean;
  likes: number;
  views: number;
  requestStatus:
    | 'pending'
    | 'accepted'
    | 'declined'
    | 'left'
    | 'removed'
    | 'cancelled'
    | null;
  threadId: string | null;
  distanceKm?: number | null;
};
export async function listTrips(
  filters = '',
  signal?: AbortSignal,
): Promise<Trip[]> {
  const data = await api<unknown>(`/trips${filters ? `?${filters}` : ''}`, {
    signal,
  });
  if (
    !Array.isArray(data) ||
    data.some(
      (trip) =>
        !trip ||
        typeof trip.id !== 'string' ||
        (trip.budget !== null &&
          (typeof trip.budget !== 'number' || !Number.isFinite(trip.budget))) ||
        !Array.isArray(trip.photos),
    )
  )
    throw new Error('Unexpected trip response.');
  return data as Trip[];
}
export const createTrip = (input: TripInput, idempotencyKey?: string) =>
  api<Trip>('/trips', { body: input, idempotencyKey });
export const changeTrip = (id: string, input: TripInput) =>
  api<Trip>(`/trips/${id}/change`, { body: input });
