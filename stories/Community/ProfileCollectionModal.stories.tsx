import { clickElement } from '../story-utils';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import type { FixtureArgs } from '../story-utils';
import { peer } from '../fixtures';
import { loading, failure } from '../mock-api';
import { ProfileCollectionModal } from '../../src/features/community/ProfileCollectionModal';

const meta = {
  title: 'Community/ProfileCollectionModal',
  component: ProfileCollectionModal,
  args: {
    apiData: {},
    profileId: peer.id,
    kind: 'reviews',
    total: 1,
    onClose: fn(),
    onTrip: fn(),
    onProfile: fn(),
  },
} satisfies Meta<FixtureArgs<typeof ProfileCollectionModal>>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Loading: Story = {
  parameters: { scenario: { '/profiles/noor/reviews': loading } },
};
export const Error: Story = {
  parameters: { scenario: { '/profiles/noor/reviews': failure } },
};
export const Empty: Story = {
  parameters: {
    scenario: {
      '/profiles/noor/reviews': { body: { reviews: [], nextOffset: null } },
    },
  },
};
export const CompletedTrips: Story = { args: { kind: 'completed-trips' } };

export const ReportReview: Story = {
  play: clickElement('.content-report-link'),
};
