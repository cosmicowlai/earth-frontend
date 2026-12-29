import { trip } from '../fixtures';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import type { FixtureArgs } from '../story-utils';
import { city, search, deviceLocation } from '../fixtures';
import { loading, failure } from '../mock-api';
import { TravelTogether } from '../../src/features/trips/TravelTogether';

const meta = {
  title: 'Trips/TravelTogether',
  component: TravelTogether,
  args: {
    apiData: {},
    deviceLocation,
    mobileBackSlot: null,
    mobileLayout: false,
    refresh: 0,
    initialLocation: city,
    initialOptions: search,
    onSeeAllAround: fn(),
    onBackToDiscover: fn(),
    onOpen: fn(),
    onShare: fn(),
    onProfile: fn(),
  },
  parameters: { layout: 'fullscreen' },
} satisfies Meta<FixtureArgs<typeof TravelTogether>>;
export default meta;
type Story = StoryObj<typeof meta> & {
  args?: { apiData?: Record<string, unknown> };
};

export const Default: Story = {};
export const Loading: Story = {
  parameters: { scenario: { '/trips': loading } },
};
export const Error: Story = { parameters: { scenario: { '/trips': failure } } };
export const Empty: Story = {
  parameters: { scenario: { '/trips': { body: [] } } },
};
export const Nearby: Story = { args: { section: 'Around you' } };
export const Featured: Story = { args: { section: 'Featured' } };
export const Mobile: Story = {
  args: { mobileLayout: true },
  globals: { viewport: { value: 'mobile', isRotated: false } },
};

export const EditableContent: Story = {
  args: { apiData: { '/trips': [trip] } },
};

export const FeaturedWithActiveBoost: Story = {
  args: { section: 'Featured' },
  parameters: {
    scenario: {
      '/trips': {
        body: [
          {
            ...trip,
            id: 'boosted-trip',
            title: 'Sunrise walk',
            boostedUntil: Date.now() + 3_600_000,
          },
          trip,
        ],
      },
    },
  },
};
