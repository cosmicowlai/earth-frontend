import { profile } from '../fixtures';
import type { Meta, StoryObj } from '@storybook/react-vite';
import type { FixtureArgs } from '../story-utils';
import { peer } from '../fixtures';
import { loading, failure } from '../mock-api';
import { CompactProfile } from '../../src/features/community/Profile';

const meta = {
  title: 'Community/CompactProfile',
  component: CompactProfile,
  args: { apiData: {}, id: peer.id },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 360 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<FixtureArgs<typeof CompactProfile>>;
export default meta;
type Story = StoryObj<typeof meta> & {
  args?: { apiData?: Record<string, unknown> };
};

export const Default: Story = {};
export const Loading: Story = {
  parameters: { scenario: { '/profiles/noor': loading } },
};
export const Error: Story = {
  parameters: { scenario: { '/profiles/noor': failure } },
};
export const NarrowSidebar: Story = {
  decorators: [
    (Story) => (
      <div style={{ width: 280 }}>
        <Story />
      </div>
    ),
  ],
};
export const Unverified: Story = {
  parameters: {
    scenario: {
      '/profiles/noor': {
        body: {
          ...profile,
          privateVerified: false,
          avatarVerified: false,
          identityVerified: false,
          demoIdentity: false,
        },
      },
    },
  },
};

export const EditableContent: Story = {
  args: { apiData: { '/profiles/noor': profile } },
};
