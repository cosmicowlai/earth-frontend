import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import type { FixtureArgs } from '../story-utils';
import { publisher, trip, quickie } from '../fixtures';
import { loading, failure } from '../mock-api';
import { TripMembers } from '../../src/features/community/TripMembers';

const meta = {
  title: 'Community/TripMembers',
  component: TripMembers,
  args: { apiData: {}, tripId: trip.id, host: publisher, onProfile: fn() },
} satisfies Meta<FixtureArgs<typeof TripMembers>>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Loading: Story = {
  parameters: { scenario: { '/trips/trip-1/members': loading } },
};
export const Error: Story = {
  parameters: { scenario: { '/trips/trip-1/members': failure } },
};
export const Empty: Story = {
  args: { host: null },
  parameters: {
    scenario: {
      '/trips/trip-1/members': { body: { members: [], unlinkedTravelers: 0 } },
    },
  },
};
export const QuickieMembers: Story = {
  args: { quickieId: quickie.id, tripId: undefined },
};
