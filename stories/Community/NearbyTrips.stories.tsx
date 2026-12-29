import { feed } from '../mock-api';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import type { FixtureArgs } from '../story-utils';
import { deviceLocation } from '../fixtures';
import { loading, failure } from '../mock-api';
import { NearbyTrips } from '../../src/features/community/NearbyTrips';

const meta = {
  title: 'Community/NearbyTrips',
  component: NearbyTrips,
  args: {
    apiData: {},
    deviceLocation,
    locationSlot: null,
    mobileLayout: false,
    refresh: 0,
    onOpen: fn(),
    onShare: fn(),
    onProfile: fn(),
    onSeeAll: fn(),
    onSeeAllAround: fn(),
    onExpandSearch: fn(),
  },
} satisfies Meta<FixtureArgs<typeof NearbyTrips>>;
export default meta;
type Story = StoryObj<typeof meta> & {
  args?: { apiData?: Record<string, unknown> };
};

export const Default: Story = {};
export const Loading: Story = {
  parameters: { scenario: { '/trips/nearby': loading } },
};
export const Error: Story = {
  parameters: { scenario: { '/trips/nearby': failure } },
};
export const Empty: Story = {
  parameters: {
    scenario: { '/trips/nearby': { body: { ...feed, trips: [] } } },
  },
};
export const LocationUnavailable: Story = {
  parameters: {
    scenario: {
      '/trips/nearby': { body: { ...feed, locationAvailable: false } },
    },
  },
};
export const Mobile: Story = {
  args: { mobileLayout: true },
  globals: { viewport: { value: 'mobile', isRotated: false } },
};

export const EditableContent: Story = {
  args: { apiData: { '/trips/nearby': feed } },
};
