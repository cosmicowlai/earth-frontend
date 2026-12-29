export function appendUnique<T extends { id: string }>(items: T[], next: T[]) {
  return [
    ...new Map([...items, ...next].map((item) => [item.id, item])).values(),
  ];
}
