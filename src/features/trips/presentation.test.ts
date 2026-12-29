import { describe, expect, it } from 'vitest';
import { itineraryStops, tripDates, tagsForTrip } from './presentation';
import type { Trip } from './api';

describe('reference trip presentation', () => {
  it('formats compact date ranges without repeating the month', () => {
    expect(tripDates('2027-06-14', null)).toBe(
      'Jun 14, 2027 · End date flexible',
    );
    expect(tripDates('2027-06-14', '2027-06-21')).toBe('Jun 14–21, 2027');
    expect(tripDates('2027-06-30', '2027-07-02')).toBe('Jun 30 – Jul 2, 2027');
    expect(tripDates('2027-12-30', '2028-01-02')).toBe(
      'Dec 30, 2027 – Jan 2, 2028',
    );
  });
  it('preserves existing daily plans and unstructured itinerary text', () => {
    expect(itineraryStops('')).toEqual([]);
    expect(
      itineraryStops(
        'Day 1: Reykjavík\nArrive and settle in.\nDay 2: South coast\nWaterfalls and black sand.',
      ),
    ).toEqual([
      { day: 1, title: 'Reykjavík', description: 'Arrive and settle in.' },
      {
        day: 2,
        title: 'South coast',
        description: 'Waterfalls and black sand.',
      },
    ]);
    expect(itineraryStops('Explore together at your own pace.')).toEqual([
      {
        day: null,
        title: 'The journey',
        description: 'Explore together at your own pace.',
      },
    ]);
    expect(
      itineraryStops(
        'Day 1: Meet at the station. Day 2: Explore the old town.',
      ),
    ).toHaveLength(2);
  });
  it('uses explicit travel tags and derives honest defaults for old plans', () => {
    expect(
      tagsForTrip({
        tags: ['Group trip', 'Nature'],
        transport: 'Train',
        style: 'Nature',
      } as Trip),
    ).toEqual(['Group trip', 'Nature']);
    expect(
      tagsForTrip({ transport: 'A rental car', style: 'Adventure' } as Trip),
    ).toEqual(['Group trip', 'Road trip', 'Adventure']);
  });
});
