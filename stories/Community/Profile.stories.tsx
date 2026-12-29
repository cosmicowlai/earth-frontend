import { completedTrip, profile, review } from '../fixtures';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import type { FixtureArgs } from '../story-utils';
import { user, peer } from '../fixtures';
import { loading, failure } from '../mock-api';
import { controlled } from '../story-utils';
import { Profile } from '../../src/features/community/Profile';

const meta = {
  title: 'Community/Profile',
  component: Profile,
  args: {
    apiData: {},
    id: peer.id,
    editing: false,
    onEditingChange: fn(),
    onBack: fn(),
    onMessage: fn(),
    onTrip: fn(),
    onProfile: fn(),
    onChanged: fn(),
  },
  render: controlled(Profile, { onEditingChange: 'editing' }),
} satisfies Meta<FixtureArgs<typeof Profile>>;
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
export const OwnProfile: Story = { args: { id: user.id } };
export const Editing: Story = { args: { id: user.id, editing: true } };
export const Blocked: Story = {
  parameters: {
    scenario: { '/profiles/noor': { body: { ...profile, isBlocked: true } } },
  },
};
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile', isRotated: false } },
};
export const NoPhotosOrReviews: Story = {
  parameters: {
    scenario: {
      '/profiles/noor': {
        body: {
          ...profile,
          avatarUrl: null,
          coverUrl: null,
          avatarVerified: false,
          reviews: [],
          reviewCount: 0,
          averageRating: null,
        },
      },
    },
  },
};

export const EditableContent: Story = {
  args: { apiData: { '/profiles/noor': profile } },
};

const scrollableProfile = {
  ...profile,
  completedTrips: Array.from({ length: 8 }, (_, index) => ({
    ...completedTrip,
    id: `completed-${index}`,
    title: `Completed adventure ${index + 1}`,
  })),
  reviews: Array.from({ length: 8 }, (_, index) => ({
    ...review,
    id: `review-${index}`,
    text: `Review ${index + 1}. We had a great time exploring the city together.`,
  })),
  completedCount: 8,
  reviewCount: 8,
};

export const ScrollableCollections: Story = {
  parameters: {
    layout: 'fullscreen',
    scenario: { '/profiles/noor': { body: scrollableProfile } },
  },
};

export const ScrollableCollectionsMobile: Story = {
  ...ScrollableCollections,
  globals: Mobile.globals,
};
