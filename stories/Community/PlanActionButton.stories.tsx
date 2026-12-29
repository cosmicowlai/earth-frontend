import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import type { FixtureArgs } from '../story-utils';
import { peer, trip } from '../fixtures';
import { clickElement } from '../story-utils';
import { PlanActionButton } from '../../src/features/community/PlanActionButton';

const meta = {
  title: 'Community/PlanActionButton',
  component: PlanActionButton,
  args: {
    apiData: {},
    id: trip.id,
    kind: 'travel',
    action: 'cancel',
    onUpdated: fn(),
  },
} satisfies Meta<FixtureArgs<typeof PlanActionButton>>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Leave: Story = { args: { action: 'leave' } };
export const Remove: Story = { args: { action: 'remove', traveler: peer } };
export const Disabled: Story = { args: { disabled: true } };
export const Confirm: Story = { play: clickElement('button', 'Cancel plan') };
