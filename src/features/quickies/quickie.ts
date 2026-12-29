export type Quickie = {
  city: string;
  distanceKm?: number | null;
  id: string;
  title: string;
  description: string;
  date: string | null;
  type: string;
  tags?: string[];
  womenOnly?: boolean;
  photos?: string[];
  time: string | null;
  price: string | null;
  groupSize: number | null;
  threadId?: string | null;
  joinRequested?: boolean;
  requestStatus?:
    | 'pending'
    | 'accepted'
    | 'declined'
    | 'left'
    | 'removed'
    | 'cancelled'
    | null;
  participants: number | null;
  isFull?: boolean;
  cancelled?: boolean;
  boostedUntil?: number | null;
  joined?: boolean;
  publisherType: 'business' | 'individual';
  publisher: {
    id: string;
    name: string;
    avatarUrl?: string | null;
    averageRating: number | null;
    reviewCount: number;
  };
  views: number;
  contacts: number;
};
export const dateLabel = (date: string | null) =>
  date
    ? new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'Date flexible';
