import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import type { FixtureArgs } from '../story-utils';
import { trip } from '../fixtures';
import { loading, failure } from '../mock-api';
import { TripDetail } from '../../src/features/community/TripDetail';

const meta = {
  title: 'Community/TripDetail',
  component: TripDetail,
  args: {
    apiData: {},
    id: trip.id,
    onBack: fn(),
    onMessage: fn(),
    onUpdate: fn(),
    onProfile: fn(),
  },
} satisfies Meta<FixtureArgs<typeof TripDetail>>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Loading: Story = {
  parameters: { scenario: { '/trips/trip-1': loading } },
};
export const Error: Story = {
  parameters: { scenario: { '/trips/trip-1': failure } },
};
export const Organizer: Story = {
  parameters: {
    scenario: { '/trips/trip-1': { body: { ...trip, isOrganizer: true } } },
  },
};
export const Cancelled: Story = {
  parameters: {
    scenario: { '/trips/trip-1': { body: { ...trip, cancelled: true } } },
  },
};
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile', isRotated: false } },
};
