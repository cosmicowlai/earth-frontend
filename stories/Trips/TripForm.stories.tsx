import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import type { FixtureArgs } from '../story-utils';
import { trip } from '../fixtures';
import { failure } from '../mock-api';
import { TripForm } from '../../src/features/trips/TripForm';

const meta = {
  title: 'Trips/TripForm',
  component: TripForm,
  args: { apiData: {}, onCreated: fn(), onCancel: fn(), onBusyChange: fn() },
} satisfies Meta<FixtureArgs<typeof TripForm>>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Editing: Story = { args: { trip } };
export const SubmitError: Story = {
  parameters: { scenario: { 'POST /trips': failure } },
};
