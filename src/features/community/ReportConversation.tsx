import { useRef, useState, type ReactNode } from 'react';
import { ChatAvatar } from './ChatAvatar';
import { RejectRequestDialog } from './RejectRequestDialog';
import { reportReasons } from './dialog-reasons';
import { api, ApiError } from './http';

export type ReportCase = {
  id: string;
  kind: string;
  subjectId: string;
  subjectName: string;
  createdAt: string;
  childSafety?: boolean;
  reports: {
    reporterId: string;
    reporterName: string;
    reason: string;
    evidence: {
      title: string;
      text?: string;
      photos?: string[];
      sharedByReporter?: boolean;
    };
  }[];
};

const actions = {
  'Ban user': 'ban',
  'Remove content': 'remove',
  'Warn user': 'warn',
  'No action needed': 'none',
} as const;

function reportDetails(reason: string) {
  const category = reportReasons.find(
    (option) => reason === option || reason.startsWith(`${option}: `),
  );
  return category
    ? { category, description: reason.slice(category.length + 2) }
    : { category: 'Other', description: reason };
}

function contentLabel(kind: string) {
  if (kind === 'profiles') return 'Profile';
  if (kind === 'reviews') return 'Review';
  if (kind === 'trips' || kind === 'quickies') return 'Plan';
  return 'Chat';
}

export function ReportConversation({
  cases,
  backButton,
  onProfile,
  onResolved,
}: {
  cases: ReportCase[];
  backButton: ReactNode;
  onProfile: (id: string) => void;
  onResolved: (item: ReportCase, notice: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [active, setActive] = useState<ReportCase | null>(null);
  const subject = cases[0];
  if (!subject) return null;

  return (
    <div className="verification-conversation">
      <header className="conversation-header">
        {backButton}
        <button
          type="button"
          className="presence-avatar conversation-avatar"
          aria-label={`View ${subject.subjectName}'s profile`}
          onClick={() => onProfile(subject.subjectId)}
        >
          <ChatAvatar name={subject.subjectName} />
        </button>
        <div className="conversation-identity">
          <strong>{subject.subjectName}</strong>
          <span className="conversation-context">Reports</span>
        </div>
      </header>
      <div className="message-history" aria-label="Reports for this account">
        {cases.map((item) => (
          <div className="message-row" key={item.id}>
            <div className="message-bubble report-case-bubble">
              <strong>Reported {contentLabel(item.kind).toLowerCase()}</strong>
              {item.childSafety && (
                <p className="trip-error">Priority child safety report</p>
              )}
              {item.reports.map(
                ({ reporterId, reporterName, reason, evidence }) => {
                  const { category, description } = reportDetails(reason);
                  return (
                    <div className="report-case-evidence" key={reporterId}>
                      <strong>{evidence.title}</strong>
                      {evidence.sharedByReporter && (
                        <small>Excerpt shared by the reporter</small>
                      )}
                      {evidence.text && <p>{evidence.text}</p>}
                      {evidence.photos
                        ?.filter((url) => url.startsWith('/api/media/'))
                        .map((url, index) => (
                          <img
                            key={`${url}:${index}`}
                            src={url}
                            alt="Reported content"
                            loading="lazy"
                          />
                        ))}
                      <p>
                        <strong>Reported by </strong>
                        <button
                          type="button"
                          className="text-button report-profile-link"
                          onClick={() => onProfile(reporterId)}
                        >
                          {reporterName}
                        </button>
                      </p>
                      <p>
                        <strong>Reported for </strong>
                        {category}
                      </p>
                      {description && (
                        <p>
                          <strong>Description </strong>
                          {description}
                        </p>
                      )}
                    </div>
                  );
                },
              )}
              <div className="trip-connect-buttons request-actions">
                <button
                  type="button"
                  className="trip-primary"
                  onClick={() => {
                    setActive(item);
                    dialog.current?.showModal();
                  }}
                >
                  Take action
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
      <RejectRequestDialog
        dialog={dialog}
        title="Take action"
        description="Team Earth will send the decision and any remarks to the reported user and everyone who reported this content. Keep reporter identities out of the remarks."
        reasons={Object.keys(actions)}
        labels={{
          category: 'Action',
          placeholder: 'Select an action',
          details: 'Remarks (optional)',
          submit: 'Confirm action',
        }}
        minDetails={0}
        busyLabel="Saving…"
        onReject={async (_reason, { category, details }) => {
          if (!active) return;
          try {
            await api(`/moderation/reports/${active.id}`, {
              body: {
                action: actions[category as keyof typeof actions],
                remarks: details,
              },
            });
            onResolved(active, 'Report resolved. Team Earth sent the update.');
          } catch (error) {
            if (!(error instanceof ApiError && error.status === 404))
              throw error;
            onResolved(active, 'This report is already closed.');
          }
        }}
      />
    </div>
  );
}
