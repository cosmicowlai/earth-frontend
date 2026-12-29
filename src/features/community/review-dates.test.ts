import { describe, expect, it } from 'vitest';
import { memberTenure, reviewAge } from './review-dates';
const now = Date.parse('2026-11-04T12:00:00Z');
describe('review metadata', () => {
  it('formats review ages without negative ages', () => {
    expect(reviewAge('2026-11-04T10:00:00Z', now)).toBe('Today');
    expect(reviewAge('2026-11-03T10:00:00Z', now)).toBe('1 day ago');
    expect(reviewAge('2026-10-20T12:00:00Z', now)).toBe('2 weeks ago');
    expect(reviewAge('2027-01-01T12:00:00Z', now)).toBe('Today');
  });
  it('shows recorded tenure without inventing legacy join dates', () => {
    expect(memberTenure(null, now)).toBe('Earth member');
    expect(memberTenure('2026-11-01T12:00:00Z', now)).toBe('New to Earth');
    expect(memberTenure('2024-10-01T12:00:00Z', now)).toBe('2 years on Earth');
  });
});
