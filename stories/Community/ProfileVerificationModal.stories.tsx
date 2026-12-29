import { clickElement } from '../story-utils';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import type { FixtureArgs } from '../story-utils';
import { photo, peer } from '../fixtures';
import { ProfileVerificationModal } from '../../src/features/community/ProfileVerificationModal';

const meta = {
  title: 'Community/ProfileVerificationModal',
  component: ProfileVerificationModal,
  args: {
    apiData: {},
    profileId: peer.id,
    avatarUrl: photo,
    verified: false,
    privateStatus: null,
    onClose: fn(),
    onEdit: fn(),
    onVerified: fn(),
    onSubmitted: fn(),
  },
} satisfies Meta<FixtureArgs<typeof ProfileVerificationModal>>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const NoAvatar: Story = {
  play: clickElement('button', 'Verify from profile photo'),
  args: { avatarUrl: null },
};
export const PhotoVerified: Story = {
  play: clickElement('button', 'Verify from profile photo'),
  args: { verified: true },
};
export const Pending: Story = {
  play: clickElement('button', 'Verify privately'),
  args: { privateStatus: 'pending' },
};
export const Approved: Story = {
  play: clickElement('button', 'Verify privately'),
  args: { privateStatus: 'accepted' },
};
export const Rejected: Story = {
  play: clickElement('button', 'Verify privately'),
  args: { privateStatus: 'rejected' },
};

const openCamera = clickElement('button', 'Open camera');
const choosePrivate = clickElement('button', 'Verify privately');
const takePhoto = clickElement('button', 'Take photo');

export const CameraDenied: Story = {
  play: async (context) => {
    await choosePrivate(context);
    await openCamera(context);
  },
};
export const CameraUnavailable: Story = {
  ...CameraDenied,
  parameters: { camera: 'unavailable' },
};
export const OpeningCamera: Story = {
  ...CameraDenied,
  parameters: { camera: 'waiting' },
};
export const CameraReady: Story = {
  ...CameraDenied,
  parameters: { camera: 'preview' },
};
export const CapturedSelfie: Story = {
  parameters: { camera: 'preview' },
  play: async (context) => {
    await choosePrivate(context);
    await openCamera(context);
    await takePhoto(context);
  },
};
export const UploadingSelfie: Story = {
  ...CapturedSelfie,
  parameters: {
    camera: 'preview',
    scenario: { 'POST /verification-requests': { delay: 60_000 } },
  },
  play: async (context) => {
    await choosePrivate(context);
    await openCamera(context);
    await takePhoto(context);
    await clickElement('button', 'Send for review')(context);
  },
};
