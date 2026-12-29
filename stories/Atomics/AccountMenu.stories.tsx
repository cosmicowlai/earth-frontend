import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import type { FixtureArgs } from '../story-utils';
import { clickElement } from '../story-utils';
import { AccountMenu } from '../../src/components/AccountMenu';

const meta = {
  title: 'Atomics/AccountMenu',
  component: AccountMenu,
  args: {
    apiData: {},
    publishLabel: 'Publish a trip',
    revision: 0,
    onSettings: fn(),
    onProfile: fn(),
    onLogout: fn(),
    onPublish: fn(),
  },
} satisfies Meta<FixtureArgs<typeof AccountMenu>>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Open: Story = { play: clickElement('summary') };
export const Guest: Story = { parameters: { guest: true } };
export const QuickiesPublisher: Story = {
  args: { publishLabel: 'Publish an activity' },
};
