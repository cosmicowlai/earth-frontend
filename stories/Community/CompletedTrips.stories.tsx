import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import type { FixtureArgs } from '../story-utils';
import { peer, completedTrip } from '../fixtures';
import { failure } from '../mock-api';
import { CompletedTrips } from '../../src/features/community/CompletedTrips';

const meta = {
  title: 'Community/CompletedTrips',
  component: CompletedTrips,
  args: {
    apiData: {},
    profileId: peer.id,
    initial: [completedTrip],
    total: 1,
    onTrip: fn(),
  },
} satisfies Meta<FixtureArgs<typeof CompletedTrips>>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Empty: Story = { args: { initial: [], total: 0 } };
export const NextPage: Story = {
  args: { total: 2 },
  parameters: {
    scenario: {
      '/profiles/noor/completed-trips': {
        body: {
          trips: [
            { ...completedTrip, id: 'trip-2', title: 'Monterey day trip' },
          ],
          nextOffset: null,
        },
      },
    },
  },
};
export const PaginationError: Story = {
  args: { total: 2 },
  parameters: { scenario: { '/profiles/noor/completed-trips': failure } },
};
