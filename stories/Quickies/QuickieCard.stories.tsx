import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { quickie } from '../fixtures';
import { QuickieCard } from '../../src/features/quickies/QuickieCard';

const meta = {
  title: 'Quickies/QuickieCard',
  component: QuickieCard,
  args: { item: quickie, featured: false, onOpen: fn(), onProfile: fn() },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 360 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof QuickieCard>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Featured: Story = { args: { featured: true } };
export const Full: Story = {
  args: { item: { ...quickie, isFull: true, participants: 6 } },
};
export const Cancelled: Story = {
  args: { item: { ...quickie, cancelled: true } },
};
export const WomenOnly: Story = {
  args: { item: { ...quickie, womenOnly: true } },
};
export const NoDateOrPhoto: Story = {
  args: { item: { ...quickie, date: null, photos: [] } },
};
export const Business: Story = {
  args: { item: { ...quickie, publisherType: 'business' } },
};
