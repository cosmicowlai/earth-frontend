import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import type { FixtureArgs } from '../story-utils';
import { trip, quickie } from '../fixtures';
import { loading, failure } from '../mock-api';
import { clickElement } from '../story-utils';
import { PlanRequests } from '../../src/features/community/PlanRequests';

const meta = {
  title: 'Community/PlanRequests',
  component: PlanRequests,
  args: {
    apiData: {},
    id: trip.id,
    kind: 'travel',
    onChanged: fn(),
    onProfile: fn(),
    onEdit: fn(),
    onCancelled: fn(),
  },
} satisfies Meta<FixtureArgs<typeof PlanRequests>>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Loading: Story = {
  parameters: { scenario: { '/trips/trip-1/requests': loading } },
  play: clickElement('button', 'View requests'),
};
export const Error: Story = {
  parameters: { scenario: { '/trips/trip-1/requests': failure } },
  play: clickElement('button', 'View requests'),
};
export const Empty: Story = {
  parameters: { scenario: { '/trips/trip-1/requests': { body: [] } } },
  play: clickElement('button', 'View requests'),
};
export const QuickieRequests: Story = {
  args: { id: quickie.id, kind: 'activity' },
  play: clickElement('button', 'Requests'),
};
export const Open: Story = { play: clickElement('button', 'Requests') };

export const ActiveQuickieBoost: Story = {
  args: { id: quickie.id, kind: 'activity' },
  parameters: {
    scenario: {
      [`/quickies/${quickie.id}/boost`]: {
        body: { boostedUntil: Date.now() + 3_600_000 },
      },
    },
  },
};
