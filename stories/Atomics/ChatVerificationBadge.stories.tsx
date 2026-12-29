import type { Meta, StoryObj } from '@storybook/react-vite';
import { ChatVerificationBadge } from '../../src/features/community/VerificationBadge';

const meta = {
  title: 'Atomics/ChatVerificationBadge',
  component: ChatVerificationBadge,
  args: { verification: { avatarVerified: true } },
} satisfies Meta<typeof ChatVerificationBadge>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const PrivateReview: Story = {
  args: { verification: { privateVerified: true } },
};
export const Unverified: Story = { args: { verification: {} } };
export const TeamEarth: Story = { args: { teamEarth: true } };
