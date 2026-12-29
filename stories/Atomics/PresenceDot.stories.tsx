import type { Meta, StoryObj } from '@storybook/react-vite';
import { PresenceDot } from '../../src/features/community/PresenceDot';

const meta = {
  title: 'Atomics/PresenceDot',
  component: PresenceDot,
  args: { indicator: 'online' },
  decorators: [
    (Story) => (
      <span className="presence-avatar">
        <span className="avatar">N</span>
        <Story />
      </span>
    ),
  ],
} satisfies Meta<typeof PresenceDot>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const RecentlyActive: Story = { args: { indicator: 'yesterday' } };
export const Offline: Story = { args: { indicator: undefined } };
