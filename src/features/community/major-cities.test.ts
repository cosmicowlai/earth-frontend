import { describe, expect, it } from 'vitest';
import { detectCity, resolveCity, searchCities } from './major-cities';
describe('major city picker', () => {
  it('searches names, countries, aliases and accents', () => {
    expect(searchCities('lond').map((city) => city.name)).toContain('London');
    expect(searchCities('India').map((city) => city.name)).toContain(
      'Bengaluru',
    );
    expect(searchCities('bangalore').map((city) => city.name)).toEqual([
      'Bengaluru',
    ]);
    expect(searchCities('sao paulo').map((city) => city.name)).toEqual([
      'São Paulo',
    ]);
    expect(searchCities('Atlantis')).toEqual([]);
  });
  it('recognises stored city names without confusing partial matches', () => {
    expect(resolveCity('San Francisco, USA')?.name).toBe('San Francisco');
    expect(resolveCity('Bangalore')?.name).toBe('Bengaluru');
    expect(resolveCity('Londonshire')).toBeUndefined();
  });
  it('detects nearby supported city centres without choosing distant cities', () => {
    expect(detectCity(51.5074, -0.1278)?.name).toBe('London');
    expect(detectCity(37.8, -122.4)?.name).toBe('San Francisco');
    expect(detectCity(12.9716, 77.5946)?.name).toBe('Bengaluru');
    expect(detectCity(0, 0)).toBeNull();
    expect(detectCity(52.5, -0.1)).toBeNull();
    expect(detectCity(NaN, 0)).toBeNull();
    expect(detectCity(100, 0)).toBeNull();
  });
});
