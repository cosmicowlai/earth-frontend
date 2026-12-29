import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import { ConversationActions } from '../../src/features/community/ConversationActions';

const meta = {
  title: 'Community/ConversationActions',
  component: ConversationActions,
  args: {
    label: 'Conversation actions',
    actions: [
      { label: 'Report', onSelect: fn() },
      { label: 'Block', onSelect: fn() },
    ],
  },
} satisfies Meta<typeof ConversationActions>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = {};
export const Open: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByLabelText('Conversation actions'));
    await expect(canvas.getByRole('button', { name: 'Report' })).toBeVisible();
  },
};
