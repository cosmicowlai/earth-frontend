import { clickElement } from '../story-utils';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import type { FixtureArgs } from '../story-utils';
import { peer, review } from '../fixtures';
import { failure } from '../mock-api';
import { ProfileReviews } from '../../src/features/community/ProfileReviews';

const meta = {
  title: 'Community/ProfileReviews',
  component: ProfileReviews,
  args: {
    apiData: {},
    profileId: peer.id,
    initialReviews: [review],
    total: 1,
    onProfile: fn(),
  },
} satisfies Meta<FixtureArgs<typeof ProfileReviews>>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Empty: Story = { args: { initialReviews: [], total: 0 } };
export const NextPage: Story = {
  args: { total: 2 },
  parameters: {
    scenario: {
      '/profiles/noor/reviews': {
        body: {
          reviews: [
            { ...review, id: 'review-2', text: 'Great travel companion.' },
          ],
          nextOffset: null,
        },
      },
    },
  },
};
export const PaginationError: Story = {
  args: { total: 2 },
  parameters: { scenario: { '/profiles/noor/reviews': failure } },
};

export const OpenReview: Story = { play: clickElement('.review-card-open') };
