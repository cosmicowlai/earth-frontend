import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import type { FixtureArgs } from '../story-utils';
import { date, trip } from '../fixtures';
import { controlled } from '../story-utils';
import { TripActions } from '../../src/features/community/TripActions';

const meta = {
  title: 'Community/TripActions',
  component: TripActions,
  args: { apiData: {}, trip, onUpdate: fn(), onMessage: fn() },
  render: controlled(TripActions, { onUpdate: 'trip' }),
} satisfies Meta<FixtureArgs<typeof TripActions>>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Guest: Story = { parameters: { guest: true } };
export const Pending: Story = {
  args: { trip: { ...trip, requestStatus: 'pending', threadId: 'chat-1' } },
};
export const Joined: Story = {
  args: {
    trip: {
      ...trip,
      joined: true,
      requestStatus: 'accepted',
      threadId: 'chat-1',
    },
  },
};
export const Declined: Story = {
  args: { trip: { ...trip, requestStatus: 'declined', threadId: 'chat-1' } },
};
export const Organizer: Story = {
  args: { trip: { ...trip, isOrganizer: true } },
};
export const Full: Story = { args: { trip: { ...trip, spotsLeft: 0 } } };
export const Cancelled: Story = {
  args: { trip: { ...trip, cancelled: true } },
};
export const Past: Story = {
  args: { trip: { ...trip, startDate: date(-5), endDate: date(-3) } },
};

export const Left: Story = {
  args: { trip: { ...trip, requestStatus: 'left' } },
};
export const Removed: Story = {
  args: { trip: { ...trip, requestStatus: 'removed' } },
};
export const CancelledRequest: Story = {
  args: { trip: { ...trip, requestStatus: 'cancelled' } },
};
