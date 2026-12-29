import { describe, expect, it } from 'vitest';
import { matchesDate, matchesDateRange, matchesGroupSize } from './filters';
describe('Quickie date filters', () => {
  const today = new Date(2026, 10, 5, 23, 30);
  it('shows undated activities only when no date filter is applied', () => {
    expect(matchesDate(null, 'any', today)).toBe(true);
    expect(matchesDate(null, 'today', today)).toBe(false);
    expect(matchesDate(null, 'week', today)).toBe(false);
  });
  it('uses the local calendar day for Today', () => {
    expect(matchesDate('2026-11-05', 'today', today)).toBe(true);
    expect(matchesDate('2026-11-06', 'today', today)).toBe(false);
  });
  it('includes today through day six in the next seven days', () => {
    expect(matchesDate('2026-11-05', 'week', today)).toBe(true);
    expect(matchesDate('2026-11-11', 'week', today)).toBe(true);
    expect(matchesDate('2026-11-12', 'week', today)).toBe(false);
    expect(matchesDate('2026-11-04', 'week', today)).toBe(false);
  });
});

describe('Quickies search', () => {
  it('includes both date range boundaries and excludes undated plans when filtering', () => {
    expect(matchesDateRange('2026-11-05', '2026-11-05', '2026-11-12')).toBe(
      true,
    );
    expect(matchesDateRange('2026-11-12', '2026-11-05', '2026-11-12')).toBe(
      true,
    );
    expect(matchesDateRange('2026-11-13', '2026-11-05', '2026-11-12')).toBe(
      false,
    );
    expect(matchesDateRange(null, '2026-11-05', '')).toBe(false);
    expect(matchesDateRange(null, '', '')).toBe(true);
    expect(matchesDateRange('2026-11-05', '', '2026-11-12')).toBe(true);
    expect(matchesDateRange('2026-11-05', '2026-11-12', '')).toBe(false);
  });
  it('matches planned groups large enough for the requested people', () => {
    expect(matchesGroupSize(6, '4')).toBe(true);
    expect(matchesGroupSize(4, '4')).toBe(true);
    expect(matchesGroupSize(3, '4')).toBe(false);
    expect(matchesGroupSize(null, '4')).toBe(false);
    expect(matchesGroupSize(null, '')).toBe(true);
  });
});
