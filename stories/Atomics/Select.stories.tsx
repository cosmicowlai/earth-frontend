import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { useArgs } from 'storybook/preview-api';
import { clickElement } from '../story-utils';
import { Select } from '../../src/components/Select';

type Args = React.ComponentProps<typeof Select> & {
  label: string;
  choices: { value: string; label: string; disabled?: boolean }[];
};

function SelectStory({ label, choices, ...args }: Args) {
  const [, update] = useArgs<Args>();
  return (
    <label>
      {label}
      <Select
        {...args}
        onChange={(event) => {
          args.onChange?.(event);
          update({ value: event.target.value });
        }}
      >
        {choices.map((choice) => (
          <option
            key={choice.value}
            value={choice.value}
            disabled={choice.disabled}
          >
            {choice.label}
          </option>
        ))}
      </Select>
    </label>
  );
}

const meta = {
  title: 'Atomics/Select',
  component: Select,
  args: {
    name: 'city',
    label: 'City',
    choices: [
      { value: '', label: 'Choose a city' },
      { value: 'sf', label: 'San Francisco' },
      { value: 'oak', label: 'Oakland' },
      { value: 'lon', label: 'London (unavailable)', disabled: true },
    ],
    value: 'sf',
    required: true,
    onChange: fn(),
  },
  argTypes: {
    label: { control: 'text' },
    choices: { control: 'object' },
  },
  render: SelectStory,
} satisfies Meta<Args>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Disabled: Story = { args: { disabled: true } };
export const OpenMenu: Story = { play: clickElement('[role="combobox"]') };
export const NoSelection: Story = { args: { value: '' } };
