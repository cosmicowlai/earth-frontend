import type { Meta, StoryObj } from '@storybook/react-vite';
import { ReportContent } from '../../src/features/community/ReportContent';
import { clickElement } from '../story-utils';
import { review, quickie, trip } from '../fixtures';
import { failure } from '../mock-api';

const meta = {
  title: 'Community/ReportContent',
  component: ReportContent,
  args: { kind: 'reviews', id: review.id, label: 'review' },
} satisfies Meta<typeof ReportContent>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Review: Story = {};
export const Trip: Story = {
  args: { kind: 'trips', id: trip.id, label: 'trip' },
};
export const Quickie: Story = {
  args: { kind: 'quickies', id: quickie.id, label: 'Quickie' },
};
export const ReportDialog: Story = {
  play: clickElement('.content-report-link'),
};
export const ReportError: Story = {
  ...ReportDialog,
  parameters: { scenario: { [`POST /reports/reviews/${review.id}`]: failure } },
};
export const Guest: Story = { ...ReportDialog, parameters: { guest: true } };
