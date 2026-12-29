import type { Trip } from './api';
import type { IconName } from '../../components/Icon';
export const travelTags = [
  'Group trip',
  'Road trip',
  'Nature',
  'Adventure',
  'Culture',
  'City break',
  'Relaxed',
] as const;
export const tagIcon: Record<string, IconName> = {
  'Group trip': 'group',
  'Road trip': 'road',
  Nature: 'nature',
  Adventure: 'adventure',
  Culture: 'culture',
  'City break': 'culture',
  Relaxed: 'relaxed',
};
export function tagsForTrip(trip: Trip) {
  const selected = trip.tags?.length
    ? trip.tags
    : [
        ...(/car|road|drive|rental/i.test(trip.transport) ? ['Road trip'] : []),
        trip.style,
      ];
  return [...new Set(['Group trip', ...selected].filter(Boolean))];
}
export function tripDates(start: string, end: string | null) {
  if (!end)
    return `${new Date(`${start}T00:00:00Z`).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })} · End date flexible`;
  const from = new Date(`${start}T00:00:00Z`),
    to = new Date(`${end}T00:00:00Z`);
  const month = new Intl.DateTimeFormat('en', {
    month: 'short',
    timeZone: 'UTC',
  });
  if (start.slice(0, 7) === end.slice(0, 7))
    return `${month.format(from)} ${from.getUTCDate()}–${to.getUTCDate()}, ${to.getUTCFullYear()}`;
  return `${month.format(from)} ${from.getUTCDate()}${from.getUTCFullYear() !== to.getUTCFullYear() ? `, ${from.getUTCFullYear()}` : ''} – ${month.format(to)} ${to.getUTCDate()}, ${to.getUTCFullYear()}`;
}
export function itineraryStops(text: string) {
  if (!text.trim()) return [];
  const matches = [...text.matchAll(/(?:^|\s)Day\s*(\d+)\s*[:.·–—-]?\s*/gi)];
  if (!matches.length)
    return [{ day: null, title: 'The journey', description: text }];
  return matches.map((match, index) => {
    const content = text
      .slice(
        match.index! + match[0].length,
        matches[index + 1]?.index ?? text.length,
      )
      .trim();
    const split = content.search(/[\n:]/);
    return {
      day: Number(match[1]),
      title:
        split >= 0
          ? content.slice(0, split).trim()
          : content.replace(/\.$/, ''),
      description: split >= 0 ? content.slice(split + 1).trim() : '',
    };
  });
}
