export function matchesDate(
  date: string | null,
  filter: string,
  now = new Date(),
) {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (filter === 'any') return true;
  if (!date) return false;
  const event = new Date(`${date}T00:00:00`);
  if (filter === 'today') return event.valueOf() === start.valueOf();
  const end = new Date(start);
  end.setDate(end.getDate() + 7);
  return event >= start && event < end;
}

export function matchesDateRange(
  date: string | null,
  from: string,
  to: string,
) {
  if (!from && !to) return true;
  if (!date) return false;
  return (!from || date >= from) && (!to || date <= to);
}

export function matchesGroupSize(groupSize: number | null, people: string) {
  if (!people) return true;
  return groupSize != null && groupSize >= Number(people);
}
