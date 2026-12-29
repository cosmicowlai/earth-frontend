import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { badge } from '../fixtures';
import { ProfileBadgeCollection } from '../../src/features/community/ProfileBadgeCollection';

const meta = {
  title: 'Community/ProfileBadgeCollection',
  component: ProfileBadgeCollection,
  args: { badges: [badge], onClose: fn() },
} satisfies Meta<typeof ProfileBadgeCollection>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Empty: Story = { args: { badges: [] } };
