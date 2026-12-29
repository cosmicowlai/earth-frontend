/** Generated artwork for every publishing category; photos always take priority. */
export const eventCoverKeys = [
  'cafe',
  'art',
  'music',
  'movies',
  'sports',
  'party',
  'others',
  'nature',
  'adventure',
  'culture',
  'city',
  'relaxed',
  'nightlife',
  'spiritual',
  'international',
  'road',
  'group',
] as const;
export type EventCoverKey = (typeof eventCoverKeys)[number];

const categoryCovers: Record<string, EventCoverKey> = {
  'Cafe Hopping': 'cafe',
  Art: 'art',
  Music: 'music',
  Movies: 'movies',
  Sports: 'sports',
  Party: 'party',
  Others: 'others',
  Nature: 'nature',
  Adventure: 'adventure',
  Culture: 'culture',
  'City break': 'city',
  Relaxed: 'relaxed',
  Nightlife: 'nightlife',
  Spiritual: 'spiritual',
  International: 'international',
  'Road trip': 'road',
  'Group trip': 'group',
};
export function eventCoverFor(
  category: string,
  tags: string[] = [],
): EventCoverKey {
  if (tags.includes('Road trip')) return 'road';
  return (
    categoryCovers[category] ||
    tags.map((tag) => categoryCovers[tag]).find(Boolean) ||
    'group'
  );
}
export function eventCoverSources(key: EventCoverKey) {
  const base = `/images/event-covers/${key}`;
  return {
    animated: `${base}-animated.webp?v=oil-v2`,
    still: `${base}.webp?v=oil-v2`,
  };
}
