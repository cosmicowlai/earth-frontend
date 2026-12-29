import type { Meta, StoryObj } from '@storybook/react-vite';
import { VerificationBadge } from '../../src/features/community/VerificationBadge';

const meta = {
  title: 'Atomics/VerificationBadge',
  component: VerificationBadge,
  args: { full: true },
} satisfies Meta<typeof VerificationBadge>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Partial: Story = { args: { full: false } };
export const CustomLabel: Story = {
  args: { label: 'Verified Team Earth account' },
};
