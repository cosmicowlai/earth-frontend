import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import type { FixtureArgs } from '../story-utils';
import { credentials } from '../fixtures';
import { CredentialDialog } from '../../src/features/community/AccountCredentials';

const meta = {
  title: 'Subcomponents/Community/CredentialDialog',
  component: CredentialDialog,
  args: {
    apiData: {},
    action: 'password',
    credentials,
    close: fn(),
    onSave: fn(),
  },
} satisfies Meta<FixtureArgs<typeof CredentialDialog>>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const LinkPhone: Story = { args: { action: { phone: '+12025550123' } } };
export const LinkEmail: Story = {
  args: {
    action: { email: 'maya@example.com' },
    credentials: {
      ...credentials,
      primaryContact: 'phone',
      hasEmail: false,
      hasPhone: true,
      email: null,
      phone: '+12025550123',
    },
  },
};
export const AwaitingCode: Story = {
  args: {
    initialChallenge: { email: 'maya@example.com', challengeId: 'challenge-1' },
  },
};
