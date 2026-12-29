import type { Meta, StoryObj } from '@storybook/react-vite';
import type { FixtureArgs } from '../story-utils';
import { SocialLogin } from '../../src/features/community/SocialLogin';

const meta = {
  title: 'Community/SocialLogin',
  component: SocialLogin,
  args: { apiData: {}, disabled: false },
} satisfies Meta<FixtureArgs<typeof SocialLogin>>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Available: Story = {
  parameters: {
    scenario: {
      '/auth/social/config': { body: { apple: true, google: true } },
    },
  },
};
export const Signup: Story = {
  args: { register: true },
  parameters: {
    scenario: {
      '/auth/social/config': { body: { apple: true, google: true } },
    },
  },
};
export const Disabled: Story = {
  args: { disabled: true },
  parameters: {
    scenario: {
      '/auth/social/config': { body: { apple: true, google: true } },
    },
  },
};
