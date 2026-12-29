import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import type { FixtureArgs } from '../story-utils';
import { verification } from '../fixtures';
import { clickElement } from '../story-utils';
import { VerificationConversation } from '../../src/features/community/VerificationConversation';

const meta = {
  title: 'Community/VerificationConversation',
  component: VerificationConversation,
  args: {
    apiData: {},
    request: verification,
    backButton: null,
    onProfile: fn(),
    onResolved: fn(),
  },
  decorators: [
    (Story) => (
      <div className="conversation-pane" style={{ minHeight: 440 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<FixtureArgs<typeof VerificationConversation>>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Approved: Story = {
  args: { resolution: { message: 'Verification approved.', closing: false } },
};
export const Rejected: Story = {
  args: { resolution: { message: 'Verification rejected.', closing: false } },
};
export const UnavailablePhoto: Story = {
  args: { request: { ...verification, id: 'missing-photo' } },
};
export const RejectDialog: Story = { play: clickElement('button', 'Reject') };

export const FadingOut: Story = {
  args: { resolution: { message: 'Verification approved.', closing: true } },
};
