import { isEncryptedMessage } from './message-crypto';
import { useState } from 'react';
import { Icon } from '../../components/Icon';
import { ChatAvatar } from './ChatAvatar';
import { chatPresence, statusLabel } from './chat-presence';
import { PresenceDot } from './PresenceDot';
import { ChatVerificationBadge } from './VerificationBadge';
import type { InboxThread } from './http';

const categories = [
  'all',
  'unread',
  'requests',
  'pulls',
  'verification',
  'reports',
] as const;
export type InboxFilter = (typeof categories)[number] | null;
const previewDate = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
});

function threadSubtitle(thread: InboxThread) {
  return thread.pull ? 'Travel & social introduction' : thread.tripTitle;
}

function formatPreviewDate(timestamp: string) {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime())
    ? date.toString()
    : previewDate.format(date);
}

export function InboxList({
  threads,
  selectedId,
  isVerificationModerator,
  isReportModerator = false,
  magnetEnabled = false,
  filter,
  onFilterChange,
  closingVerificationIds,
  onSelect,
  loaded,
  error,
}: {
  threads: InboxThread[];
  selectedId: string | null;
  isVerificationModerator: boolean;
  isReportModerator?: boolean;
  magnetEnabled?: boolean;
  filter: InboxFilter;
  onFilterChange: (filter: InboxFilter) => void;
  closingVerificationIds: string[];
  onSelect: (id: string) => void;
  loaded: boolean;
  error: string;
}) {
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const counts = {
    all: 0,
    unread: 0,
    requests: 0,
    pulls: 0,
    verification: 0,
    reports: 0,
  };
  const visibleThreads: InboxThread[] = [];
  for (const thread of threads) {
    if (thread.pull) {
      counts.pulls++;
      if (filter !== 'pulls' || !magnetEnabled) continue;
    } else if (thread.reportThread) {
      counts.reports++;
      if (filter !== 'reports') continue;
    } else if (thread.verificationRequest) {
      counts.verification++;
      if (filter !== 'verification') continue;
    } else {
      const status =
        thread.request?.status ??
        thread.activityRequest?.status ??
        thread.messageRequest?.status;
      const approved =
        thread.approved ?? (status === 'accepted' || status === undefined);
      const requestCount = thread.requestCount ?? Number(!approved);
      const approvedUnread =
        thread.approvedUnread ?? (approved ? thread.unread : 0);
      counts.all += thread.messageCount;
      counts.unread += approvedUnread;
      counts.requests += requestCount;

      if (
        filter === 'verification' ||
        filter === 'pulls' ||
        filter === 'reports'
      )
        continue;
      if (filter === 'requests' ? !requestCount : filter !== 'all' && !approved)
        continue;
      if (filter === 'unread' && !approvedUnread) continue;
    }
    if (
      !query ||
      [
        thread.otherName,
        threadSubtitle(thread),
        isEncryptedMessage(thread.last?.text) ? undefined : thread.last?.text,
      ].some((text) => text?.toLowerCase().includes(query))
    ) {
      visibleThreads.push(thread);
    }
  }

  return (
    <aside className="inbox-list" aria-label="Conversations">
      <div className="inbox-list-heading">
        <h2>Messages</h2>
        <label className="inbox-search">
          <Icon name="search" size={18} />
          <span className="sr-only">Search conversations</span>
          <input
            type="search"
            placeholder="Search messages"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <div
          className="inbox-filters selection-tags"
          aria-label="Filter conversations"
        >
          {categories
            .filter(
              (category) =>
                (category !== 'verification' || isVerificationModerator) &&
                (category !== 'reports' || isReportModerator) &&
                (category !== 'pulls' || magnetEnabled),
            )
            .map((category) => (
              <button
                key={category}
                aria-pressed={filter === category}
                onClick={() =>
                  onFilterChange(filter === category ? null : category)
                }
              >
                {category === 'verification'
                  ? 'Verifications'
                  : category === 'pulls'
                    ? 'Pulls'
                    : category === 'reports'
                      ? 'Reports'
                      : statusLabel(category)}{' '}
                ({counts[category]})
              </button>
            ))}
        </div>
      </div>
      <div className="inbox-threads">
        {visibleThreads.length ? (
          visibleThreads.map((thread) => {
            const selected =
              !!selectedId &&
              (selectedId === thread.id ||
                thread.threadIds?.includes(selectedId));
            const request =
              thread.request ?? thread.activityRequest ?? thread.messageRequest;
            const subtitle = threadSubtitle(thread);
            return (
              <button
                className={`inbox-thread ${selected ? 'selected' : ''} ${thread.unread ? 'is-unread' : ''} ${closingVerificationIds.includes(thread.id) ? 'verification-thread-exit' : ''}`}
                aria-current={selected ? 'true' : undefined}
                key={thread.id}
                onClick={() => onSelect(thread.id)}
              >
                <span className="presence-avatar">
                  <ChatAvatar
                    name={thread.otherName}
                    imageUrl={thread.otherAvatarUrl}
                    teamEarth={thread.teamEarth}
                    initialsOnly={thread.pull}
                    lazy
                  />
                  <PresenceDot
                    indicator={chatPresence(thread.otherPresence)?.indicator}
                  />
                </span>
                <span className="inbox-thread-copy">
                  <strong className="chat-verified-name">
                    <span>{thread.otherName}</span>
                    <ChatVerificationBadge
                      verification={thread.otherVerification}
                      teamEarth={thread.teamEarth}
                    />
                  </strong>
                  {subtitle && (
                    <span className="inbox-thread-title" title={subtitle}>
                      {subtitle}
                    </span>
                  )}
                  {thread.last && (
                    <span className="inbox-thread-preview">
                      <span>
                        {isEncryptedMessage(thread.last.text)
                          ? 'Encrypted message'
                          : thread.last.text}
                      </span>
                      <time dateTime={thread.last.created_at}>
                        {formatPreviewDate(thread.last.created_at)}
                      </time>
                    </span>
                  )}
                  {request && (
                    <small className={`request-status ${request.status}`}>
                      {statusLabel(request.status)}
                    </small>
                  )}
                </span>
                {thread.unread > 0 && (
                  <span className="inbox-unread">
                    <span className="sr-only">{thread.unread} unread</span>
                  </span>
                )}
              </button>
            );
          })
        ) : (
          <div className="inbox-empty">
            {!loaded ? (
              <p role="status">
                {error
                  ? 'Couldn’t load conversations.'
                  : 'Loading conversations…'}
              </p>
            ) : (
              <>
                <Icon name="message" size={20} />
                <strong>
                  {query
                    ? 'No matching conversations'
                    : filter === 'unread'
                      ? 'You’re all caught up'
                      : filter === 'requests'
                        ? 'No requests'
                        : filter === 'verification'
                          ? 'No verification requests'
                          : filter === 'pulls'
                            ? 'No pulls yet'
                            : filter === 'reports'
                              ? 'No open reports'
                              : 'No conversations yet'}
                </strong>
                {!query && filter === 'all' && (
                  <p>Find a trip or Quickie to meet other travelers.</p>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
