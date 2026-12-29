import { resolveCity } from './major-cities';

export function readSelectedCity(fallback = 'All'): string {
  try {
    const stored = localStorage.getItem('earth.nearbyCity')?.trim();
    return stored ? resolveCity(stored)?.name || stored : fallback;
  } catch {
    return fallback;
  }
}
