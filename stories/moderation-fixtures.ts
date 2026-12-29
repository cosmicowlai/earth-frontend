import type { ReportCase } from '../src/features/community/ReportConversation';
import { now, peer, review, trip, user } from './fixtures';

const reports = [
  {
    reporterId: user.id,
    reporterName: user.name,
    reason: 'Unsafe behavior: Please review the meeting arrangements.',
    evidence: { title: trip.title, text: trip.description },
  },
  {
    reporterId: 'lina',
    reporterName: 'Lina Costa',
    reason: 'Spam or scam',
    evidence: { title: trip.title, text: trip.description },
  },
];

export const reportCases: ReportCase[] = [
  { id: 'report-plan', kind: 'trips', reports },
  {
    id: 'report-profile',
    kind: 'profiles',
    reports: [
      {
        ...reports[0]!,
        reason: 'Impersonation',
        evidence: {
          title: peer.name,
          text: 'Hiking and photography enthusiast.',
        },
      },
    ],
  },
  {
    id: 'report-chat',
    kind: 'direct_messages',
    reports: [
      {
        ...reports[0]!,
        reason: 'Harassment or bullying',
        evidence: {
          title: 'Reported chat message',
          text: 'Sample message excerpt.',
          sharedByReporter: true,
        },
      },
    ],
  },
  {
    id: 'report-review',
    kind: 'reviews',
    reports: [
      {
        ...reports[0]!,
        reason:
          'Inappropriate content: Please review this travel companion review.',
        evidence: { title: 'Review · 4/5 stars', text: review.text },
      },
    ],
  },
].map((item) => ({
  ...item,
  subjectId: peer.id,
  subjectName: peer.name,
  createdAt: now,
}));

export const moderatorReportInbox = {
  '/moderation/reports': { body: { isModerator: true, cases: reportCases } },
};
