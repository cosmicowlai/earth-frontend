import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { MessageMenu } from '../../src/features/community/MessageMenu';

const meta = {
  title: 'Community/MessageMenu',
  component: MessageMenu,
  args: {
    x: 80,
    y: 100,
    canReply: true,
    canUnsend: false,
    onAction: fn(),
    onClose: fn(),
  },
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof MessageMenu>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const SentMessage: Story = { args: { canUnsend: true } };
export const ReadOnly: Story = { args: { canReply: false } };
export const Reacted: Story = { args: { reaction: '❤️' } };
