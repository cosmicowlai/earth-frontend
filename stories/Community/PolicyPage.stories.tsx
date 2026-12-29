import type { Meta, StoryObj } from '@storybook/react-vite';
import { PolicyPage } from '../../src/features/community/PolicyPage';

const meta = {
  title: 'Community/PolicyPage',
  component: PolicyPage,
  parameters: { layout: 'fullscreen' },
  args: { path: '/privacy' },
} satisfies Meta<typeof PolicyPage>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Privacy: Story = {};
export const CommunityRules: Story = { args: { path: '/community-rules' } };
export const ChildSafety: Story = { args: { path: '/child-safety' } };
export const About: Story = { args: { path: '/about' } };
export const DeleteAccount: Story = { args: { path: '/delete-account' } };
export const GuestDeletion: Story = {
  ...DeleteAccount,
  parameters: { guest: true },
};
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile', isRotated: false } },
};
