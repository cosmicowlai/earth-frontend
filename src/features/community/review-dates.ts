export function reviewAge(date: string, now = Date.now()) {
  const days = Math.max(0, Math.floor((now - Date.parse(date)) / 86400000));
  if (days === 0) return 'Today';
  const [count, unit] =
    days >= 365
      ? [Math.floor(days / 365), 'year']
      : days >= 30
        ? [Math.floor(days / 30), 'month']
        : days >= 7
          ? [Math.floor(days / 7), 'week']
          : [days, 'day'];
  return `${count} ${unit}${count === 1 ? '' : 's'} ago`;
}
export function memberTenure(date: string | null, now = Date.now()) {
  if (!date) return 'Earth member';
  const months = Math.max(
    0,
    Math.floor((now - Date.parse(date)) / (86400000 * 30.4375)),
  );
  if (!months) return 'New to Earth';
  const count = months >= 12 ? Math.floor(months / 12) : months;
  return `${count} ${months >= 12 ? 'year' : 'month'}${count === 1 ? '' : 's'} on Earth`;
}
