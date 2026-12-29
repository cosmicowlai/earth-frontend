import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  eventCoverFor,
  eventCoverKeys,
  eventCoverSources,
} from './event-cover';

describe('event cover artwork', () => {
  it('covers every Quickies category and trip style', () => {
    for (const category of [
      'Cafe Hopping',
      'Art',
      'Music',
      'Movies',
      'Sports',
      'Party',
      'Others',
      'Nature',
      'Adventure',
      'Culture',
      'City break',
      'Relaxed',
      'Nightlife',
      'Spiritual',
      'International',
      'Road trip',
      'Group trip',
    ]) {
      expect(eventCoverKeys).toContain(eventCoverFor(category));
    }
    expect(
      new Set(
        [
          'Cafe Hopping',
          'Art',
          'Music',
          'Movies',
          'Sports',
          'Party',
          'Others',
        ].map((category) => eventCoverFor(category)),
      ).size,
    ).toBe(7);
  });
  it('honors road-trip tags and handles unspecified categories', () => {
    expect(eventCoverFor('Relaxed', ['Road trip'])).toBe('road');
    expect(eventCoverFor('', ['Nature'])).toBe('nature');
    expect(eventCoverFor('')).toBe('group');
  });
  it('ships an animated cover and a reduced-motion still for every type', () => {
    for (const key of eventCoverKeys) {
      const sources = eventCoverSources(key);
      for (const source of [sources.animated, sources.still]) {
        expect(
          existsSync(new URL(`../../public${source}`, import.meta.url)),
          source,
        ).toBe(true);
      }
    }
  });
});
