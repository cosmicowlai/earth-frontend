import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { dialog } from '../story-utils';
import { RejectRequestDialog } from '../../src/features/community/RejectRequestDialog';

const meta = {
  title: 'Community/RejectRequestDialog',
  component: RejectRequestDialog,
  args: {
    dialog: { current: null },
    title: 'Reject request',
    description: 'Share a reason with the traveler.',
    onReject: fn(async () => {}),
  },
  argTypes: { dialog: { control: false } },
  render: dialog(RejectRequestDialog),
} satisfies Meta<typeof RejectRequestDialog>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Report: Story = {
  args: { title: 'Report chat', reasons: ['Spam', 'Other'], minDetails: 0 },
};
export const WithServerError: Story = {
  args: {
    onReject: fn(async () => {
      throw new Error('Please try again.');
    }),
  },
};
export const NoCategories: Story = {
  args: { reasons: [], title: 'Cancel plan' },
};
