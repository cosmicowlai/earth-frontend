import type { Meta, StoryObj } from '@storybook/react-vite';
import { clickElement, FormFrame } from '../story-utils';
import { TimeField } from '../../src/features/search/TimeField';

const meta = {
  title: 'Atomics/TimeField',
  component: TimeField,
  args: { name: 'activityTime', defaultValue: '' },
  render: (args) => <TimeField key={args.defaultValue} {...args} />,
  decorators: [
    (Story) => (
      <FormFrame>
        <Story />
      </FormFrame>
    ),
  ],
} satisfies Meta<typeof TimeField>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithTime: Story = { args: { defaultValue: '10:30' } };
export const PickerOpen: Story = {
  play: clickElement('.date-field-control button'),
};
