import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { peer } from '../fixtures';
import { dialog } from '../story-utils';
import { ChatActionDialog } from '../../src/features/community/ChatActionDialog';

const meta = {
  title: 'Community/ChatActionDialog',
  component: ChatActionDialog,
  args: {
    dialog: { current: null },
    name: peer.name,
    action: 'block',
    safetyCode: '',
    safetyError: '',
    onConfirm: fn(async () => {}),
  },
  argTypes: { dialog: { control: false } },
  render: dialog(ChatActionDialog),
} satisfies Meta<typeof ChatActionDialog>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Delete: Story = { args: { action: 'delete' } };
export const SafetyCode: Story = {
  args: { action: 'safety', safetyCode: '12345 67890 12345' },
};
export const SafetyLoading: Story = { args: { action: 'safety' } };
export const SafetyError: Story = {
  args: { action: 'safety', safetyError: 'Safety code is unavailable.' },
};
