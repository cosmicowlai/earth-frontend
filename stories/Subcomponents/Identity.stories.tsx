import type { Meta, StoryObj } from '@storybook/react-vite';
import { review } from '../fixtures';
import { Identity } from '../../src/features/community/ProfileReviews';

const meta = {
  title: 'Subcomponents/Community/Identity',
  component: Identity,
  args: { review },
} satisfies Meta<typeof Identity>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Initials: Story = {
  args: { review: { ...review, authorPhoto: null, authorJoinedAt: null } },
};
