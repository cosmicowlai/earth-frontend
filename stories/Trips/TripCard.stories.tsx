import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { trip } from '../fixtures';
import { controlled } from '../story-utils';
import { TripCard } from '../../src/features/trips/TripCard';

const meta = {
  title: 'Trips/TripCard',
  component: TripCard,
  args: {
    trip,
    featured: false,
    onUpdate: fn(),
    onOpen: fn(),
    onProfile: fn(),
  },
  render: controlled(TripCard, { onUpdate: 'trip' }),
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 360 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TripCard>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Featured: Story = { args: { featured: true } };
export const Full: Story = { args: { trip: { ...trip, spotsLeft: 0 } } };
export const Cancelled: Story = {
  args: { trip: { ...trip, cancelled: true } },
};
export const WomenOnly: Story = {
  args: { trip: { ...trip, womenOnly: true } },
};
export const NoPhotoOrBudget: Story = {
  args: { trip: { ...trip, photos: [], budget: null } },
};
