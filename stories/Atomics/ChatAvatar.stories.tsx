import type { Meta, StoryObj } from '@storybook/react-vite';
import { photo, peer } from '../fixtures';
import { ChatAvatar } from '../../src/features/community/ChatAvatar';

const meta = {
  title: 'Atomics/ChatAvatar',
  component: ChatAvatar,
  args: { name: peer.name, imageUrl: photo },
} satisfies Meta<typeof ChatAvatar>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Initial: Story = { args: { imageUrl: null } };
export const TeamEarth: Story = {
  args: { name: 'Team Earth', teamEarth: true },
};
export const Lazy: Story = { args: { lazy: true } };
