import cityCatalog from './city-catalog.json';

export type MajorCity = {
  name: string;
  country: string;
  latitude: number;
  longitude: number;
  aliases?: string[];
};
/** Approximate city centers shared with the recommendation service. */
export const majorCities: MajorCity[] = cityCatalog;
const normalize = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
export function searchCities(query: string) {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  return majorCities.filter((city) => {
    const text = normalize(
      [city.name, city.country, ...(city.aliases || [])].join(' '),
    );
    return words.every((word) => text.includes(word));
  });
}
export function resolveCity(value: string) {
  const name = normalize(value.split(',')[0] || '');
  return majorCities.find((city) =>
    [city.name, ...(city.aliases || [])].some(
      (alias) => normalize(alias) === name,
    ),
  );
}
export function detectCity(
  latitude: number,
  longitude: number,
): MajorCity | null {
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180
  )
    return null;
  const radians = (value: number) => (value * Math.PI) / 180;
  let nearest: MajorCity | null = null;
  let distance = 50;
  for (const city of majorCities) {
    const a =
      Math.sin(radians(city.latitude - latitude) / 2) ** 2 +
      Math.cos(radians(latitude)) *
        Math.cos(radians(city.latitude)) *
        Math.sin(radians(city.longitude - longitude) / 2) ** 2;
    const km =
      6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
    if (km < distance) {
      nearest = city;
      distance = km;
    }
  }
  return nearest;
}
