import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { Icon } from '../../src/components/Icon';

type Props = {
  label: string;
  variant: 'primary' | 'secondary' | 'text';
  disabled: boolean;
  busy: boolean;
  withIcon: boolean;
  onClick: () => void;
};

function ButtonExample({
  label,
  variant,
  disabled,
  busy,
  withIcon,
  onClick,
}: Props) {
  return (
    <button
      type="button"
      className={variant === 'text' ? 'text-button' : `trip-${variant}`}
      disabled={disabled || busy}
      aria-busy={busy}
      onClick={onClick}
    >
      {withIcon && <Icon name="plus" />}
      {busy ? 'Saving…' : label}
    </button>
  );
}

const meta = {
  title: 'Atomics/Buttons',
  component: ButtonExample,
  args: {
    label: 'Create a plan',
    variant: 'primary',
    disabled: false,
    busy: false,
    withIcon: false,
    onClick: fn(),
  },
  argTypes: {
    variant: { control: 'select', options: ['primary', 'secondary', 'text'] },
  },
} satisfies Meta<typeof ButtonExample>;

export default meta;
type Story = StoryObj<typeof meta>;
export const Primary: Story = {};
export const Secondary: Story = { args: { variant: 'secondary' } };
export const Text: Story = { args: { variant: 'text' } };
export const WithIcon: Story = { args: { withIcon: true } };
export const Disabled: Story = { args: { disabled: true } };
export const Busy: Story = { args: { busy: true } };
