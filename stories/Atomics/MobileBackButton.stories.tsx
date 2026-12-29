import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { MobileBackButton } from '../../src/components/MobileBackButton';

const meta = {
  title: 'Atomics/MobileBackButton',
  component: MobileBackButton,
  globals: { viewport: { value: 'mobile', isRotated: false } },
  args: { label: 'Go back', onClick: fn() },
} satisfies Meta<typeof MobileBackButton>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const CustomLabel: Story = { args: { label: 'Back to messages' } };
