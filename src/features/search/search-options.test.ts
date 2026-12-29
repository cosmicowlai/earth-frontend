import { describe, expect, it } from 'vitest';
import {
  emptySearchOptions,
  searchParams,
  primarySearchError,
} from './search-options';

describe('optional trip search', () => {
  it('does not constrain dates or group size when left blank', () => {
    expect(searchParams('  Bali  ', emptySearchOptions)).toBe('location=Bali');
  });
  it('includes only selected optional fields', () => {
    const query = new URLSearchParams(
      searchParams('Tokyo', { from: '2099-11-10', to: '', members: '2' }),
    );
    expect(Object.fromEntries(query)).toEqual({
      location: 'Tokyo',
      from: '2099-11-10',
      members: '2',
    });
  });
});

it('serializes category selections and preserves a zero budget', () => {
  const query = new URLSearchParams(
    searchParams('', {
      ...emptySearchOptions,
      minBudget: '0',
      maxBudget: '500',
      currency: 'GBP',
      categories: ['Nature', 'Adventure'],
      mode: 'Train',
      minRating: '4.5',
      origin: ' London ',
      maxPeople: '8',
      maxDays: '7',
    }),
  );
  expect(query.get('minBudget')).toBe('0');
  expect(query.get('categories')).toBe('Nature,Adventure');
  expect(query.get('origin')).toBe('London');
  expect(query.get('minRating')).toBe('4.5');
  expect(query.has('members')).toBe(false);
});

it('accepts any one primary filter and rejects empty or reversed dates', () => {
  expect(primarySearchError('', emptySearchOptions)).toContain('Choose');
  expect(primarySearchError('London', emptySearchOptions)).toBe('');
  expect(primarySearchError('', { ...emptySearchOptions, members: '2' })).toBe(
    '',
  );
  expect(
    primarySearchError('', { ...emptySearchOptions, from: '2099-01-01' }),
  ).toBe('');
  expect(
    primarySearchError('', {
      ...emptySearchOptions,
      from: '2099-02-01',
      to: '2099-01-01',
    }),
  ).toContain('Return date');
});
