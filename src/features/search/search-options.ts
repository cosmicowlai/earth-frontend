export type SearchOptions = {
  from: string;
  to: string;
  members: string;
  minBudget?: string;
  maxBudget?: string;
  currency?: string;
  origin?: string;
  destination?: string;
  maxPeople?: string;
  maxDays?: string;
  categories?: string[];
  minRating?: string;
  mode?: string;
};
export const searchCategories = [
  'Nature',
  'Adventure',
  'Nightlife',
  'Spiritual',
  'International',
] as const;
export const travelModes = ['Car', 'Flight', 'Bike', 'Bus', 'Train'] as const;
export const emptySearchOptions: SearchOptions = {
  from: '',
  to: '',
  members: '',
};
export function primarySearchError(
  place: string,
  options: SearchOptions,
): string {
  if (!place.trim() && !options.from && !options.to && !options.members)
    return 'Choose a place, dates, or people to search.';
  if (options.from && options.to && options.from > options.to)
    return 'Return date must be on or after departure.';
  return '';
}
export function searchParams(location: string, options: SearchOptions): string {
  const params = new URLSearchParams();
  if (location.trim()) params.set('location', location.trim());
  for (const [key, value] of Object.entries(options)) {
    if (Array.isArray(value)) {
      if (value.length) params.set(key, value.join(','));
    } else if (value?.trim()) params.set(key, value.trim());
  }
  return params.toString();
}
