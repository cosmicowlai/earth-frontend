const dayMilliseconds = 24 * 60 * 60 * 1000;
const dayNumber = (date: Date) =>
  Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) /
  dayMilliseconds;

export function chatPresence(
  user?: { active?: boolean; lastSeen?: string | null },
  now = new Date(),
): { label: string; indicator?: 'online' | 'yesterday' } | null {
  if (user?.active) return { label: 'Online', indicator: 'online' };
  if (!user?.lastSeen) return null;

  const lastSeen = new Date(user.lastSeen);
  if (Number.isNaN(lastSeen.getTime())) return null;

  const daysAgo = dayNumber(now) - dayNumber(lastSeen);
  if (daysAgo <= 1) {
    const time = lastSeen.toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    });
    return daysAgo === 1
      ? { label: `yesterday ${time}`, indicator: 'yesterday' }
      : { label: `today ${time}` };
  }

  const twoWeeksAgo = new Date(now);
  twoWeeksAgo.setDate(now.getDate() - 14);
  return { label: lastSeen < twoWeeksAgo ? 'a while ago' : 'a few days ago' };
}

export function chatDateLabel(date: Date, now = new Date()) {
  const days = dayNumber(now) - dayNumber(date);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    ...(date.getFullYear() !== now.getFullYear() && { year: 'numeric' }),
  });
}

export function statusLabel(status: string) {
  return status === 'declined'
    ? 'Rejected'
    : status.charAt(0).toUpperCase() + status.slice(1);
}
