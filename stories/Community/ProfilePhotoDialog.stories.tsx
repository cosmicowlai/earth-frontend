import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { photo, cover } from '../fixtures';
import { ProfilePhotoDialog } from '../../src/features/community/ProfilePhotoDialog';

const meta = {
  title: 'Community/ProfilePhotoDialog',
  component: ProfilePhotoDialog,
  args: { type: 'avatar', aspect: 1, photo, onApply: fn(), onClose: fn() },
} satisfies Meta<typeof ProfilePhotoDialog>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const NoPhoto: Story = { args: { photo: null } };
export const CoverCrop: Story = {
  args: { type: 'cover', aspect: 2.4, photo: cover },
};
export const BrokenImage: Story = {
  args: { photo: '/missing-profile-photo.webp' },
};
