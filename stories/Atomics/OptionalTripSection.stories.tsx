import type { Meta, StoryObj } from '@storybook/react-vite';
import { clickElement } from '../story-utils';
import { OptionalTripSection } from '../../src/features/trips/OptionalTripSection';

const meta = {
  title: 'Atomics/OptionalTripSection',
  component: OptionalTripSection,
  args: {
    title: 'Optional details',
    disabled: false,
    children: 'Add information about your trip.',
  },
} satisfies Meta<typeof OptionalTripSection>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Expanded: Story = { play: clickElement('summary') };
export const Disabled: Story = { args: { disabled: true } };
