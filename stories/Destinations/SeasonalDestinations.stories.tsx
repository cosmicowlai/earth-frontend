import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { SeasonalDestinations } from '../../src/features/destinations/SeasonalDestinations';

const meta = {
  title: 'Destinations/SeasonalDestinations',
  component: SeasonalDestinations,
  args: { onChoose: fn() },
} satisfies Meta<typeof SeasonalDestinations>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile', isRotated: false } },
};
