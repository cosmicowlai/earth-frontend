import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { thread, teamThread } from '../fixtures';
import { controlled } from '../story-utils';
import { InboxList } from '../../src/features/community/InboxList';

const meta = {
  title: 'Community/InboxList',
  component: InboxList,
  args: {
    threads: [thread, teamThread],
    selectedId: thread.id,
    isVerificationModerator: true,
    filter: null,
    closingVerificationIds: [],
    loaded: true,
    error: '',
    onFilterChange: fn(),
    onSelect: fn(),
  },
  render: controlled(InboxList, {
    onFilterChange: 'filter',
    onSelect: 'selectedId',
  }),
} satisfies Meta<typeof InboxList>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Loading: Story = { args: { loaded: false, threads: [] } };
export const Error: Story = {
  args: { loaded: false, threads: [], error: 'Inbox unavailable' },
};
export const Empty: Story = { args: { threads: [] } };
export const Unread: Story = { args: { filter: 'unread' } };
export const Requests: Story = {
  args: {
    filter: 'requests',
    threads: [
      {
        ...thread,
        approved: false,
        requestCount: 1,
        request: { id: 'request', seats: 1, status: 'pending' },
      },
    ],
  },
};
export const Verifications: Story = {
  args: {
    filter: 'verification',
    threads: [
      { ...thread, id: 'verification:review-1', verificationRequest: true },
    ],
  },
};

export const MagnetPulls: Story = {
  args: {
    magnetEnabled: true,
    filter: 'pulls',
    selectedId: 'pull-1',
    threads: [
      { ...thread, id: 'pull-1', pull: true, tripId: null, distanceKm: 0.4 },
    ],
  },
};

const reportThread = {
  ...thread,
  id: 'reports:noor',
  reportThread: true,
  tripId: null,
  tripTitle: 'Content reports',
  unread: 0,
  requestCount: 0,
};

export const Reports: Story = {
  args: {
    isReportModerator: true,
    filter: 'reports',
    threads: [reportThread, thread],
    selectedId: reportThread.id,
  },
};

export const EmptyReports: Story = {
  args: { isReportModerator: true, filter: 'reports', threads: [thread] },
};
