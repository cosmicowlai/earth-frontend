import { plans } from '../mock-api';
import { quickie, trip } from '../fixtures';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import type { FixtureArgs } from '../story-utils';
import { loading, failure } from '../mock-api';
import { clickElement } from '../story-utils';
import { Plans } from '../../src/features/community/Plans';

const meta = {
  title: 'Community/Plans',
  component: Plans,
  args: {
    apiData: {},
    refresh: 0,
    tab: 'published',
    onTabChange: fn(),
    onOpen: fn(),
    onOpenQuickie: fn(),
    onProfile: fn(),
  },
} satisfies Meta<FixtureArgs<typeof Plans>>;
export default meta;
type Story = StoryObj<typeof meta> & {
  args?: { apiData?: Record<string, unknown> };
};

export const Default: Story = {};
export const Loading: Story = {
  parameters: { scenario: { '/plans': loading } },
};
export const Error: Story = { parameters: { scenario: { '/plans': failure } } };
export const Empty: Story = {
  parameters: {
    scenario: { '/plans': { body: { ...plans, joined: [], published: [] } } },
  },
};
export const Guest: Story = { parameters: { guest: true } };
export const Published: Story = {
  parameters: {
    scenario: {
      '/plans': {
        body: { ...plans, published: [{ ...trip, isOrganizer: true }] },
      },
    },
  },
  play: clickElement('button', 'Published'),
};

export const EditableContent: Story = {
  args: { apiData: { '/plans': plans } },
};

export const Requested: Story = {
  args: { tab: 'requested' },
  parameters: {
    scenario: {
      '/plans': {
        body: { ...plans, requested: [trip], requestedQuickies: [quickie] },
      },
    },
  },
};
export const NoRequests: Story = { args: { tab: 'requested' } };
