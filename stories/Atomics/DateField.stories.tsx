import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { date, search } from '../fixtures';
import { controlled, clickElement, FormFrame } from '../story-utils';
import { DateField } from '../../src/features/search/DateField';

const meta = {
  title: 'Atomics/DateField',
  component: DateField,
  args: {
    name: 'departure',
    label: 'Departure',
    value: { from: '', to: '' },
    onChange: fn(),
  },
  render: controlled(DateField, { onChange: 'value' }),
  decorators: [
    (Story) => (
      <FormFrame>
        <Story />
      </FormFrame>
    ),
  ],
} satisfies Meta<typeof DateField>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Required: Story = { args: { required: true } };
export const Range: Story = {
  args: {
    endName: 'return',
    endLabel: 'Return',
    value: { from: search.from, to: search.to },
  },
};
export const CalendarOpen: Story = {
  play: clickElement('.date-field-control button'),
};
export const WithMinimum: Story = { args: { min: date(3) } };
