import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { date, search } from '../fixtures';
import { controlled } from '../story-utils';
import { emptySearchOptions } from '../../src/features/search/search-options';
import { DateRangePicker } from '../../src/features/search/DateRangePicker';

const meta = {
  title: 'Search/DateRangePicker',
  component: DateRangePicker,
  args: {
    value: search,
    range: true,
    fromLabel: 'Departure',
    toLabel: 'Return',
    onChange: fn(),
    onDone: fn(),
  },
  render: controlled(DateRangePicker, { onChange: 'value' }),
} satisfies Meta<typeof DateRangePicker>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const SingleDate: Story = { args: { range: false } };
export const Empty: Story = { args: { value: emptySearchOptions } };
export const MinimumDate: Story = { args: { min: date(5) } };
