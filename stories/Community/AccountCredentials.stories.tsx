import { credentials } from '../fixtures';
import type { Meta, StoryObj } from '@storybook/react-vite';
import type { FixtureArgs } from '../story-utils';
import { loading, failure } from '../mock-api';
import AccountCredentials from '../../src/features/community/AccountCredentials';

const meta = {
  title: 'Community/AccountCredentials',
  component: AccountCredentials,
  args: { apiData: {} },
} satisfies Meta<FixtureArgs<typeof AccountCredentials>>;
export default meta;
type Story = StoryObj<typeof meta> & {
  args?: { apiData?: Record<string, unknown> };
};

export const Default: Story = {};
export const Loading: Story = {
  parameters: { scenario: { '/settings/account': loading } },
};
export const Error: Story = {
  parameters: { scenario: { '/settings/account': failure } },
};
export const PhoneAndEmail: Story = {
  parameters: {
    scenario: {
      '/settings/account': {
        body: { ...credentials, hasPhone: true, phone: '+12025550123' },
      },
    },
  },
};
export const NoPassword: Story = {
  parameters: {
    scenario: {
      '/settings/account': { body: { ...credentials, hasPassword: false } },
    },
  },
};

export const EditableContent: Story = {
  args: { apiData: { '/settings/account': credentials } },
};
