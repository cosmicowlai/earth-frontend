import { profile, user } from '../fixtures';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import type { FixtureArgs } from '../story-utils';
import { failure } from '../mock-api';
import { ProfileEditor } from '../../src/features/community/Profile';

const meta = {
  title: 'Subcomponents/Community/ProfileEditor',
  component: ProfileEditor,
  args: {
    apiData: {},
    profile: { ...profile, ...user, isSelf: true },
    onSaved: fn(),
    onCancel: fn(),
  },
} satisfies Meta<FixtureArgs<typeof ProfileEditor>>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const EmptyBio: Story = {
  args: {
    profile: {
      ...profile,
      ...user,
      isSelf: true,
      bio: '',
      avatarUrl: null,
      coverUrl: null,
      interests: [],
      languages: [],
    },
  },
};
export const SaveError: Story = {
  parameters: { scenario: { 'POST /profiles/maya': failure } },
};
