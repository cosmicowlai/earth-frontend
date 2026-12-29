import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { ReportConversation } from '../../src/features/community/ReportConversation';
import { reportCases } from '../moderation-fixtures';
import { failure } from '../mock-api';
import { clickElement, type FixtureArgs } from '../story-utils';

const meta = {
  title: 'Community/ReportConversation',
  component: ReportConversation,
  args: {
    apiData: {},
    cases: [reportCases[0]!],
    backButton: null,
    onProfile: fn(),
    onResolved: fn(),
  },
  decorators: [
    (Story) => (
      <div className="conversation-pane" style={{ minHeight: 440 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<FixtureArgs<typeof ReportConversation>>;
export default meta;
type Story = StoryObj<typeof meta>;

export const MultipleReporters: Story = {};
export const Profile: Story = { args: { cases: [reportCases[1]!] } };
export const ChatMessage: Story = { args: { cases: [reportCases[2]!] } };
export const Review: Story = { args: { cases: [reportCases[3]!] } };
export const MultipleCases: Story = { args: { cases: reportCases } };
export const TakeAction: Story = {
  play: clickElement('button', 'Take action'),
};
export const ActionError: Story = {
  ...TakeAction,
  parameters: { scenario: { 'POST /moderation/reports/report-plan': failure } },
};
