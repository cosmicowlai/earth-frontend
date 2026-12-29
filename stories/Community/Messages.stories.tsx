import { moderatorReportInbox } from '../moderation-fixtures';
import { chat } from '../mock-api';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn, userEvent } from 'storybook/test';
import type { FixtureArgs } from '../story-utils';
import {
  user,
  peer,
  trip,
  thread,
  verification,
  now,
  teamThread,
} from '../fixtures';
import { loading, failure } from '../mock-api';
import { clickElement, controlled } from '../story-utils';
import { Messages } from '../../src/features/community/Messages';

const meta = {
  title: 'Community/Messages',
  component: Messages,
  args: {
    apiData: {},
    selectedId: thread.id,
    refresh: 0,
    mobileBackSlot: null,
    onSelect: fn(),
    onBack: fn(),
    onChanged: fn(),
    onUnreadChange: fn(),
    onOpenTrip: fn(),
    onOpenQuickie: fn(),
    onProfile: fn(),
    onPullProfile: fn(),
    returnToPulls: false,
  },
  parameters: { layout: 'fullscreen' },
  render: controlled(Messages, { onSelect: 'selectedId' }),
} satisfies Meta<FixtureArgs<typeof Messages>>;
export default meta;
type Story = StoryObj<typeof meta> & {
  args?: { apiData?: Record<string, unknown> };
};

export const Default: Story = {};
export const Loading: Story = {
  parameters: { scenario: { '/messages': loading } },
};
export const Error: Story = {
  parameters: { scenario: { '/messages': failure } },
};
export const Empty: Story = {
  parameters: { scenario: { '/messages': { body: [] } } },
};
export const NoChat: Story = { args: { selectedId: null } };
export const NoSharedPlans: Story = {
  parameters: {
    scenario: {
      '/messages/chat-1': {
        body: { ...chat, sharedPlans: { trips: [], quickies: [] } },
      },
    },
  },
};
export const GroupChat: Story = {
  parameters: {
    scenario: {
      '/messages/chat-1': {
        body: {
          ...chat,
          groupMembers: [user.id, peer.id],
          otherUser: { id: trip.id, name: trip.title },
        },
      },
    },
  },
};
export const VerificationReview: Story = {
  args: { selectedId: 'verification:' + verification.id },
};
export const TeamEarth: Story = { args: { selectedId: teamThread.id } };
export const PendingRequest: Story = {
  parameters: {
    scenario: {
      '/messages/chat-1': {
        body: {
          ...chat,
          approved: false,
          canReply: false,
          request: { id: 'request-1', seats: 1, status: 'pending' },
        },
      },
    },
  },
};
export const Guest: Story = { parameters: { guest: true } };
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile', isRotated: false } },
};

export const EditableContent: Story = {
  args: { apiData: { '/messages/chat-1': chat } },
};

export const ReplyAndReactions: Story = {
  parameters: {
    scenario: {
      '/messages/chat-1': {
        body: {
          ...chat,
          messages: [
            ...chat.messages,
            {
              id: 3,
              senderId: peer.id,
              senderName: peer.name,
              kind: 'text',
              text: 'I’ll bring snacks for the trail.',
              createdAt: now,
              reply: {
                id: 2,
                senderName: user.name,
                senderId: user.id,
                text: 'Yes, see you there!',
              },
              reactions: [
                { emoji: '❤️', mine: 1 },
                { emoji: '👍', mine: 0 },
              ],
            },
          ],
        },
      },
    },
  },
};

export const Sending: Story = {
  ...Default,
  parameters: { scenario: { 'POST /messages/chat-1': loading } },
  play: async (context) => {
    const composer = await context.canvas.findByLabelText('Your message');
    await userEvent.type(composer, 'See you there!');
    await clickElement('.message-composer button', 'Send')(context);
    await context.canvas.findByRole('button', { name: 'Sending…' });
  },
};

export const DeliveryError: Story = {
  ...Default,
  parameters: { scenario: { 'POST /messages/chat-1': failure } },
  play: async (context) => {
    const composer = await context.canvas.findByLabelText('Your message');
    await userEvent.type(composer, 'See you there!');
    await clickElement('.message-composer button', 'Send')(context);
    await context.canvas.findByRole('button', {
      name: /retry sending message/i,
    });
  },
};

export const ModeratorReports: Story = {
  args: { selectedId: `reports:${peer.id}` },
  parameters: { scenario: moderatorReportInbox },
};
export const NoOpenReports: Story = {
  args: { selectedId: `reports:${peer.id}` },
  parameters: {
    scenario: {
      '/moderation/reports': { body: { isModerator: true, cases: [] } },
    },
  },
};
export const ClosedChat: Story = {
  parameters: {
    scenario: {
      '/messages/chat-1': {
        body: { ...chat, readOnly: true, canReply: false },
      },
    },
  },
  play: clickElement('summary[aria-label="Chat actions"]'),
};
export const ClosedGroupChat: Story = {
  parameters: {
    scenario: {
      '/messages/chat-1': {
        body: {
          ...chat,
          groupMembers: [],
          blockContact: peer,
          readOnly: true,
          canReply: false,
          otherUser: { id: trip.id, name: trip.title },
        },
      },
    },
  },
  play: ClosedChat.play,
};
