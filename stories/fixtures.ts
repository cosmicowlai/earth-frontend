import type {
  InboxThread,
  User,
  VerificationRequest,
} from '../src/features/community/http';
import type { Review } from '../src/features/community/ProfileReviews';
import type { Quickie } from '../src/features/quickies/quickie';
import { emptySearchOptions } from '../src/features/search/search-options';
import type { Trip } from '../src/features/trips/api';
import type { DeviceLocation } from '../src/features/community/use-device-location';

const asset = (file: string) => `${import.meta.env.BASE_URL}images/${file}`;
export const photo = asset('demo/portrait-2.webp');
export const cover = asset('alpine-lake.jpg');
export const city = 'San Francisco';
export const now = new Date().toISOString();
export const date = (days: number) =>
  new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
export const user = { id: 'maya', name: 'Maya Chen', city } satisfies User;
export const peer = {
  id: 'noor',
  name: 'Noor Hassan',
  city,
  avatarUrl: photo,
  privateVerified: true,
};
export const publisher = { ...peer, averageRating: 4.9, reviewCount: 8 };
export const badge = {
  id: 'planet-collector',
  name: 'Planet Collector',
  completedTripsRequired: 10,
  description: 'Completed ten trips with Earth travelers.',
};
export const trip: Trip = {
  id: 'trip-1',
  title: 'A weekend by the alpine lake',
  location: 'Lake Tahoe',
  origin: city,
  organizer: peer.name,
  meetingPoint: 'Main trailhead',
  description:
    'A relaxed weekend outdoors with lakeside walks and a shared picnic.',
  itinerary:
    'Meet on Saturday morning. Hike around the lake and head back on Sunday.',
  included: 'Guided walk',
  excluded: 'Meals',
  transport: 'Car',
  languages: 'English',
  requirements: 'Bring comfortable walking shoes.',
  startDate: date(12),
  endDate: date(13),
  budget: 120,
  currency: 'USD',
  tags: ['Nature', 'Relaxed'],
  groupSize: 8,
  style: 'Nature',
  accommodation: 'Camping',
  photos: [cover],
  initialMembers: 1,
  createdAt: now,
  durationDays: 2,
  participants: 3,
  spotsLeft: 5,
  joined: false,
  isOrganizer: false,
  publisher,
  liked: false,
  likes: 5,
  views: 21,
  requestStatus: null,
  threadId: null,
  distanceKm: 250,
};
export const quickie: Quickie = {
  id: 'quickie-1',
  city,
  title: 'Coffee and sketching in the park',
  description: 'Bring a sketchbook and meet other travelers over coffee.',
  date: date(4),
  time: '10:30',
  type: 'Cafe Hopping',
  tags: ['Cafe Hopping', 'Art'],
  photos: [asset('demo/coffee.webp')],
  price: 'Pay your own way',
  groupSize: 6,
  participants: 2,
  publisherType: 'individual',
  publisher,
  views: 23,
  contacts: 4,
};
export const review: Review = {
  id: 'review-1',
  authorId: peer.id,
  authorName: peer.name,
  authorPhoto: photo,
  authorJoinedAt: '2023-03-01',
  rating: 5,
  text: 'We had a wonderful weekend. The meeting point was easy to find and everyone felt included.',
  createdAt: now,
  tripTitle: trip.title,
};
export const completedTrip = {
  id: trip.id,
  title: trip.title,
  location: trip.location,
  endDate: date(-6),
  photo: cover,
};
export const profile = {
  ...peer,
  age: 30,
  gender: 'woman' as const,
  joinedAt: '2023-03-01',
  active: true,
  lastSeen: now,
  languages: ['English', 'Arabic'],
  identityVerified: true,
  demoIdentity: true,
  bio: 'I love long walks, good coffee, and meeting new people on the road.',
  interests: ['Hiking', 'Photography'],
  avatarVerified: true,
  privateVerificationStatus: 'accepted' as const,
  coverUrl: cover,
  isSelf: false,
  isBlocked: false,
  completedCount: 10,
  badges: [badge],
  completedTrips: [completedTrip],
  reviews: [review],
  averageRating: 4.9,
  reviewCount: 1,
  eligibleReviewTrips: [],
  interestGroups: [
    { category: 'Outdoors', interests: ['Hiking', 'Photography'] },
  ],
  messageContact: { threadId: 'chat-1' },
};
export const credentials = {
  primaryContact: 'email' as const,
  hasPassword: true,
  hasEmail: true,
  hasPhone: false,
  email: 'maya@example.com',
  phone: null,
};
export const preferences = {
  gender: 'woman',
  vixenMode: false,
  peersMode: false,
  magnetMode: false,
  magnetRadiusKm: 1,
  magnetRelease: 'day' as const,
  location: true,
  profilePicture: true,
  lastSeen: true,
  active: true,
  readReceipts: true,
  notifications: true,
  language: 'en',
  country: 'US',
  canUseVixen: true,
};
export const thread: InboxThread = {
  id: 'chat-1',
  tripId: trip.id,
  tripTitle: trip.title,
  location: trip.location,
  otherName: peer.name,
  otherAvatarUrl: photo,
  otherVerification: { privateVerified: true },
  otherPresence: { active: true, lastSeen: now },
  last: { text: 'Would you like to join the walk?', created_at: now },
  approved: true,
  unread: 2,
  messageCount: 2,
  requestCount: 0,
  isPublisher: false,
};
export const verification: VerificationRequest = {
  id: 'review-1',
  userId: peer.id,
  name: peer.name,
  submittedAt: now,
};
export const request = {
  id: 'request-1',
  status: 'pending' as const,
  seats: 1,
  userId: peer.id,
  name: peer.name,
  city,
  avatarUrl: photo,
};
export const teamThread = {
  ...thread,
  id: 'team-earth',
  teamEarth: true,
  otherName: 'Team Earth',
  tripId: null,
  tripTitle: '',
  last: { text: 'Your verification was approved.', created_at: now },
};
export const search = {
  ...emptySearchOptions,
  from: date(2),
  to: date(8),
  members: '2',
};
export const cities = [
  {
    id: 'sf',
    name: city,
    country: 'United States',
    countryCode: 'US',
    admin1Code: 'CA',
    stateName: 'California',
  },
  {
    id: 'oak',
    name: 'Oakland',
    country: 'United States',
    countryCode: 'US',
    admin1Code: 'CA',
    stateName: 'California',
  },
  {
    id: 'lon',
    name: 'London',
    country: 'United Kingdom',
    countryCode: 'GB',
    admin1Code: null,
  },
];
export const resolvedLocation = {
  city,
  countryName: 'United States',
  countryCode: 'US',
  flag: '🇺🇸',
  currencies: ['USD'],
  callingCodes: [1],
  timezone: 'America/Los_Angeles',
  cityId: 5391959,
  admin1Code: 'CA',
};
export const deviceLocation: DeviceLocation = {
  city,
  coordinates: { latitude: 37.8, longitude: -122.4 },
  location: resolvedLocation,
  countryCode: 'US',
  selectedCountryCode: null,
  locating: false,
  error: '',
  selectCity: () => {},
  locate: async () => true,
  permission: 'granted',
  sharingPaused: false,
  setSharingPaused: () => {},
  stopLocation: () => {},
};
