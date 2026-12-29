import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import type { FixtureArgs } from '../story-utils';
import { quickie, deviceLocation } from '../fixtures';
import { loading, failure } from '../mock-api';
import { controlled } from '../story-utils';
import { emptySearchOptions } from '../../src/features/search/search-options';
import { Quickies } from '../../src/features/quickies/Quickies';

const meta = {
  title: 'Quickies/Quickies',
  component: Quickies,
  args: {
    apiData: {},
    search: { place: '', options: emptySearchOptions },
    deviceLocation,
    locationSlot: null,
    mobileLayout: false,
    mobileBackSlot: null,
    initialQuickie: null,
    publishing: false,
    onMessage: fn(),
    onChanged: fn(),
    onProfile: fn(),
    onClearSearch: fn(),
    onExpandSearch: fn(),
    onPublishingChange: fn(),
  },
  parameters: { layout: 'fullscreen' },
  render: controlled(Quickies, { onPublishingChange: 'publishing' }),
} satisfies Meta<FixtureArgs<typeof Quickies>>;
export default meta;
type Story = StoryObj<typeof meta> & {
  args?: { apiData?: Record<string, unknown> };
};

export const Default: Story = {};
export const Loading: Story = {
  parameters: { scenario: { '/quickies': loading } },
};
export const Error: Story = {
  parameters: { scenario: { '/quickies': failure } },
};
export const Empty: Story = {
  parameters: { scenario: { '/quickies': { body: [] } } },
};
export const Detail: Story = { args: { initialQuickie: quickie } };
export const JoinedDetail: Story = {
  args: {
    initialQuickie: {
      ...quickie,
      joined: true,
      requestStatus: 'accepted',
      threadId: 'chat-1',
    },
  },
};
export const Publishing: Story = { args: { publishing: true } };
export const Guest: Story = { parameters: { guest: true } };
export const Mobile: Story = {
  args: { mobileLayout: true },
  globals: { viewport: { value: 'mobile', isRotated: false } },
};

export const EditableContent: Story = {
  args: { apiData: { '/quickies': [quickie] } },
};

export const FeaturedWithActiveBoost: Story = {
  parameters: {
    scenario: {
      '/quickies': {
        body: [
          {
            ...quickie,
            id: 'boosted-quickie',
            title: 'Coffee and sketching',
            boostedUntil: Date.now() + 3_600_000,
          },
          quickie,
        ],
      },
    },
  },
};
