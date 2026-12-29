import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { city } from '../fixtures';
import { controlled } from '../story-utils';
import { RadiusFilter } from '../../src/features/search/RadiusFilter';

const meta = {
  title: 'Atomics/RadiusFilter',
  component: RadiusFilter,
  args: { radius: 75, city, hasCoordinates: true, onChange: fn() },
  render: controlled(RadiusFilter, { onChange: 'radius' }),
} satisfies Meta<typeof RadiusFilter>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const CityOnly: Story = { args: { hasCoordinates: false } };
export const NoLocation: Story = {
  args: { city: 'All', hasCoordinates: false },
};
export const Zero: Story = { args: { radius: 0 } };
