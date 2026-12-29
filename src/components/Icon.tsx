export type IconName =
  | 'warning'
  | 'clock'
  | 'check'
  | 'close'
  | 'edit'
  | 'ban'
  | 'female'
  | 'flag'
  | 'trash'
  | 'smile'
  | 'reply'
  | 'unsend'
  | 'eye'
  | 'menu'
  | 'more'
  | 'settings'
  | 'filters'
  | 'wallet'
  | 'plane'
  | 'bike'
  | 'bus'
  | 'train'
  | 'verified'
  | 'search'
  | 'pin'
  | 'group'
  | 'road'
  | 'nature'
  | 'adventure'
  | 'calendar'
  | 'message'
  | 'add-person'
  | 'plus'
  | 'minus'
  | 'arrow'
  | 'back'
  | 'chevron'
  | 'bed'
  | 'food'
  | 'info'
  | 'discover'
  | 'user'
  | 'heart'
  | 'culture'
  | 'relaxed'
  | 'star'
  | 'stamp'
  | 'compass'
  | 'sparkles'
  | 'luggage'
  | 'globe';
const paths: Record<IconName, string> = {
  warning:
    'M10.3 4.9 2.8 18a1.5 1.5 0 0 0 1.3 2.2h15.8a1.5 1.5 0 0 0 1.3-2.2L13.7 4.9a2 2 0 0 0-3.4 0ZM12 9v4m0 3h.01',
  close: 'm6 6 12 12M18 6 6 18',
  edit: 'm13 6 5 5M4 20l5-1 11-11a2.8 2.8 0 0 0-4-4L5 15l-1 5Z',
  ban: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM5 5l14 14',
  female: 'M18 8a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM12 14v8m-4-4h8',
  flag: 'M5 21V4c5-4 9 4 14 0v11c-5 4-9-4-14 0',
  trash: 'M3 6h18M8 6V3h8v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
  smile:
    'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM8 10h.01M16 10h.01M8 14a4.5 4.5 0 0 0 8 0',
  reply: 'm9 5-6 6 6 6M3 11h11a6 6 0 0 1 6 6v2',
  unsend: 'm8 7 14-5-5 14M14 20l-1 2-4-9-7-3 3-1M3 3l18 18',
  check: 'm5 12 4 4L19 6',
  eye: 'M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v6l4 2',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  menu: 'M4 6h16M4 12h16M4 18h16',
  settings:
    'M9.5 3h5l.5 2.5 2 1.2 2.4-.8 2.5 4.2-1.9 1.7v2.4l1.9 1.7-2.5 4.2-2.4-.8-2 1.2-.5 2.5h-5L9 20.5l-2-1.2-2.4.8-2.5-4.2L4 14.2v-2.4L2.1 10.1l2.5-4.2 2.4.8 2-1.2.5-2.5ZM15.5 13a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Z',
  filters: 'M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6M10 15v6',
  wallet:
    'M20 8V5a2 2 0 0 0-2-2H6a3 3 0 0 0 0 6h15v11H6a3 3 0 0 1-3-3V6m18 6h-5v5h5m-3-2.5h.01',
  plane: 'm22 2-7 20-4-9-9-4L22 2ZM11 13l5-5',
  bike: 'M8 5h3m4 0h3l3 12M10 5l5 12H6l5-9h8M10 17a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm12 0a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  bus: 'M5 3h14a2 2 0 0 1 2 2v13H3V5a2 2 0 0 1 2-2Zm-2 8h18M7 3v8m10-8v8M6 15h.01M18 15h.01M6 18v3m12-3v3',
  train:
    'M6 3h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm-2 8h16M12 3v8M7 15h.01M17 15h.01M8 19l-3 3m11-3 3 3',

  verified: 'M12 2 4 5v6c0 5 8 11 8 11s8-6 8-11V5l-8-3ZM8 12l3 3 5-6',
  star: 'm12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.2-6.2 3.2L7 14.2 2 9.3l6.9-1L12 2Z',
  stamp:
    'M4 2h16v3l-2 1 2 1v3l-2 2 2 2v3l-2 1 2 1v3H4v-3l2-1-2-1v-3l2-2-2-2V7l2-1-2-1V2Zm5 6h6v8H9V8Z',
  compass:
    'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM16 8l-2.5 5.5L8 16l2.5-5.5L16 8Z',
  sparkles:
    'm12 2 2.8 7.2L22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8L12 2ZM20 2v4m-2-2h4',
  luggage: 'M8 5V2h8v3M5 5h14v15H5V5Zm3 0v15m8-15v15M8 20v2m8-2v2',
  globe:
    'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20Z',

  search: 'M16 16l5 5M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0Z',
  pin: 'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0ZM14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
  group:
    'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  road: 'm5 7 2-4h10l2 4M3 17V9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v8H3Zm2 0v3m14-3v3M7 11h.01M17 11h.01M3 14h18',
  nature: 'm2 20 7-13 5 8 3-5 5 10H2ZM7 11l2 2 2-2M15 4v3M13.5 5.5h3',
  adventure: 'm12 2-5 6h3l-5 6h5v7m2-19 5 6h-3l5 6h-5v7M7 21h10',
  calendar:
    'M8 2v4m8-4v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z',
  message:
    'M21 11.5a8.4 8.4 0 0 1-8.5 8.5H6l-4 2V11.5A9.5 9.5 0 0 1 12.5 3 8.4 8.4 0 0 1 21 11.5Z',
  'add-person':
    'M15 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M12 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM19 8v6m-3-3h6',
  plus: 'M12 4v16M4 12h16',
  minus: 'M4 12h16',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  back: 'M20 12H4m6-6-6 6 6 6',
  chevron: 'm6 9 6 6 6-6',
  bed: 'M2 5v16m20-12v12M2 17h20M2 9h5a3 3 0 0 1 3 3v5M10 9h9a3 3 0 0 1 3 3v5M6 12h.01',
  food: 'M4 2v6a3 3 0 0 0 6 0V2M7 2v20M17 2c-3 5-3 10 1 10h2V2h-3Zm3 10v10',
  info: 'M12 11v6m0-10h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z',
  discover: 'm3 10 9-8 9 8v11h-7v-7h-4v7H3V10Z',
  user: 'M20 21v-2a7 7 0 0 0-14 0v2M17 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  heart:
    'M20.8 4.6a5.4 5.4 0 0 0-7.6 0L12 5.8l-1.2-1.2a5.4 5.4 0 0 0-7.6 7.6L12 21l8.8-8.8a5.4 5.4 0 0 0 0-7.6Z',
  culture: 'm2 9 10-6 10 6H2Zm2 3v7m5-7v7m6-7v7m5-7v7M2 22h20',
  relaxed:
    'M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4M5.6 18.4 7 17m10-10 1.4-1.4M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z',
};
export function Icon({
  name,
  className = '',
  size = 24,
}: {
  name: IconName;
  className?: string;
  size?: number;
}) {
  return (
    <svg
      className={`icon ${className}`}
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
