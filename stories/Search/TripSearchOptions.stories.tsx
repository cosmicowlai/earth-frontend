import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { search } from '../fixtures';
import { controlled } from '../story-utils';
import { emptySearchOptions } from '../../src/features/search/search-options';
import { TripSearchOptions } from '../../src/features/search/TripSearchOptions';

const meta = {
  title: 'Search/TripSearchOptions',
  component: TripSearchOptions,
  args: { id: 'trip-options', value: search, onChange: fn() },
  render: controlled(TripSearchOptions, { onChange: 'value' }),
} satisfies Meta<typeof TripSearchOptions>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Empty: Story = { args: { value: emptySearchOptions } };
export const TravelersOnly: Story = {
  args: { value: { ...emptySearchOptions, members: '4' } },
};
