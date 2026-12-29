import {
  messageForTransport,
  encryptGroupMessage,
  groupMessageReader,
  isEncryptedMessage,
  messageReader,
  messagingEncryptionEnabled,
  messagingSafetyCode,
} from './message-crypto';
import { chatDateLabel, chatPresence, statusLabel } from './chat-presence';
import { InboxList, type InboxFilter } from './InboxList';
import { ReportConversation, type ReportCase } from './ReportConversation';
import { VerificationConversation } from './VerificationConversation';
import { ChatVerificationBadge } from './VerificationBadge';
import { ChatActionDialog, type ChatAction } from './ChatActionDialog';
import { reportReasons } from './dialog-reasons';
import { CompactProfile } from './Profile';
import { ChatAvatar } from './ChatAvatar';
import { PresenceDot } from './PresenceDot';
import { MessageMenu, type MessageMenuAction } from './MessageMenu';
import { RejectRequestDialog } from './RejectRequestDialog';
import { respondToRequest, type RequestKind } from './request-decisions';
import { Icon } from '../../components/Icon';
import { MobileBackButton } from '../../components/MobileBackButton';
import { MobilePageTitle } from '../../components/MobilePageTitle';
import { createPortal } from 'react-dom';
import { ConversationActions } from './ConversationActions';
import {
  Fragment,
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type SubmitEvent,
} from 'react';
import { useAuth } from './auth-context';
import {
  api,
  ApiError,
  errorMessage,
  type InboxThread,
  type ChatVerification,
  type VerificationRequest,
  type TravelRequest,
  type MessageRequest,
  type User,
} from './http';
import type { Trip } from '../trips/api';
import { TripCard } from '../trips/TripCard';
import { QuickieCard } from '../quickies/QuickieCard';
import type { Quickie } from '../quickies/quickie';

type VerificationResolution = {
  request: VerificationRequest;
  message: string;
  expiresAt: number;
  closing: boolean;
};

const verificationThreadId = (id: string) => `verification:${id}`;

type ChatRequest = {
  id: string;
  kind: RequestKind;
  status: TravelRequest['status'];
  planId: string;
  planTitle: string;
  canDecide: boolean;
};
type UpcomingPlan =
  | { kind: 'travel'; date: string; trip: Trip }
  | { kind: 'activity'; date: string; quickie: Quickie };

function mergeHistory(
  current: Conversation['messages'],
  older: Conversation['messages'],
) {
  const byId = new Map([...older, ...current].map((m) => [m.id, m]));
  return [...byId.values()].sort(
    (a, b) => a.createdAt.localeCompare(b.createdAt) || a.id - b.id,
  );
}
type Conversation = {
  expandedHistory?: boolean;
  history?: { thread: string; before: number }[];
  id: string;
  trip: Trip | null;
  teamEarth?: boolean;
  pull?: boolean;
  sharedPlans?: { trips: Trip[]; quickies: Quickie[] };
  quickie?: Quickie;
  otherUser: User & {
    avatarUrl?: string | null;
    lastSeen?: string | null;
    active?: boolean;
  } & ChatVerification;
  otherLastReadMessageId: number;
  viewerAvatarUrl?: string | null;
  messages: {
    id: number;
    sourceId?: number;
    sourceThreadId?: string;
    canReply?: boolean;
    seen?: boolean;
    request?: ChatRequest;
    senderId: string;
    senderName: string;
    senderAvatarUrl?: string | null;
    text: string;
    kind: string;
    createdAt: string;
    clientMessageId?: string | null;
    reply?: {
      id: number;
      text: string | null;
      senderName: string | null;
      senderId?: string | null;
    } | null;
    reactions?: { emoji: string; mine: number }[];
  }[];
  request?: TravelRequest;
  messageRequest?: MessageRequest;
  activityRequest?: MessageRequest;
  approved?: boolean;
  canReply?: boolean;
  readOnly?: boolean;
  groupMembers?: string[];
  blockContact?: { id: string; name: string };
  sendThreadId?: string;
  isPublisher: boolean;
};
async function decryptConversation(detail: Conversation, viewerId: string) {
  if (
    !detail.messages.some(
      ({ text, reply }) =>
        isEncryptedMessage(text) || isEncryptedMessage(reply?.text),
    )
  )
    return detail;
  const read = detail.groupMembers
    ? groupMessageReader(detail.id, viewerId)
    : await messageReader(viewerId, detail.otherUser.id).catch(
        () => async (text: string) =>
          isEncryptedMessage(text)
            ? 'Unable to decrypt on this browser.'
            : text,
      );
  detail.messages = await Promise.all(
    detail.messages.map(async (message) => ({
      ...message,
      text: await read(message.text, message.senderId),
      reply: message.reply?.text
        ? {
            ...message.reply,
            text: await read(message.reply.text, message.reply.senderId ?? ''),
          }
        : message.reply,
    })),
  );
  return detail;
}
type ChatMessage = Conversation['messages'][number];
type OutgoingMessage = {
  id: string;
  threadId: string;
  senderId: string;
  text: string;
  reply: ChatMessage | null;
  error: string | null;
  sent?: boolean;
  resending?: boolean;
  sample?: boolean;
};

export function Messages({
  selectedId,
  refresh,
  mobileBackSlot,
  onSelect,
  onBack,
  onChanged,
  onUnreadChange,
  onOpenTrip,
  onOpenQuickie,
  onProfile,
  onPullProfile,
  returnToPulls,
}: {
  selectedId: string | null;
  refresh: number;
  mobileBackSlot: HTMLElement | null;
  onSelect: (id: string | null) => void;
  onBack: () => void;
  onChanged: () => void;
  onUnreadChange: (unread: number) => void;
  onOpenTrip: (id: string) => void;
  onOpenQuickie: (quickie: Quickie) => void;
  onProfile: (id: string) => void;
  onPullProfile: (id: string) => void;
  returnToPulls: boolean;
}) {
  const { user, requireLogin } = useAuth();
  const [encryptionEnabled, setEncryptionEnabled] = useState(false);
  useEffect(() => {
    let active = true;
    void messagingEncryptionEnabled()
      .then((enabled) => {
        if (active) setEncryptionEnabled(enabled);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  const [loaded, setLoaded] = useState(false);
  const [threads, setThreads] = useState<InboxThread[]>([]);
  const [magnetEnabled, setMagnetEnabled] = useState(false);
  const selectedPull = useRef<string | null>(returnToPulls ? selectedId : null);
  const [verificationInbox, setVerificationInbox] = useState<{
    isModerator: boolean;
    requests: VerificationRequest[];
  }>({ isModerator: false, requests: [] });
  const [reportInbox, setReportInbox] = useState<{
    isModerator: boolean;
    cases: ReportCase[];
  }>({ isModerator: false, cases: [] });
  const reviewingReports = selectedId?.startsWith('reports:');
  const reviewingVerification = selectedId?.startsWith('verification:');
  const [inboxFilter, setInboxFilter] = useState<InboxFilter>(() =>
    reviewingReports
      ? 'reports'
      : reviewingVerification
        ? 'verification'
        : returnToPulls
          ? 'pulls'
          : null,
  );
  const [verificationResolutions, setVerificationResolutions] = useState<
    Record<string, VerificationResolution>
  >({});
  const showingVerifications =
    inboxFilter === 'verification' &&
    (verificationInbox.isModerator || (!loaded && reviewingVerification));
  const verificationRequests = new Map(
    verificationInbox.requests.map((request) => [request.id, request]),
  );
  for (const { request } of Object.values(verificationResolutions))
    verificationRequests.set(request.id, request);
  const verificationRequest = [...verificationRequests.values()].find(
    (request) => verificationThreadId(request.id) === selectedId,
  );
  const verificationThreads = [...verificationRequests.values()].map(
    (request): InboxThread => ({
      id: verificationThreadId(request.id),
      verificationRequest: true,
      tripId: null,
      tripTitle: 'Private verification',
      location: '',
      otherName: request.name,
      otherVerification: request,
      last: {
        text:
          verificationResolutions[request.id]?.message ??
          'Selfie awaiting review',
        created_at: request.submittedAt,
      },
      unread: 0,
      messageCount: 1,
      requestCount: 0,
      isPublisher: false,
    }),
  );
  const reportGroups = new Map<string, ReportCase[]>();
  for (const item of reportInbox.cases) {
    const id = `reports:${item.subjectId}`;
    const cases = reportGroups.get(id) ?? [];
    cases.push(item);
    reportGroups.set(id, cases);
  }
  const selectedReports = selectedId ? reportGroups.get(selectedId) : undefined;
  const reportThreads = [...reportGroups].map(([id, cases]): InboxThread => ({
    id,
    reportThread: true,
    tripId: null,
    tripTitle: 'Content reports',
    location: '',
    otherName: cases[0]!.subjectName,
    last: {
      text: cases.some(({ childSafety }) => childSafety)
        ? 'Priority child safety report'
        : `${cases.length} open ${cases.length === 1 ? 'case' : 'cases'}`,
      created_at: cases[0]!.createdAt,
    },
    unread: 0,
    messageCount: cases.length,
    requestCount: 0,
    isPublisher: false,
  }));
  const [loadedConversation, setConversation] = useState<Conversation | null>(
    null,
  );
  const [historyBusy, setHistoryBusy] = useState(false);
  const historyRequest = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      historyRequest.current?.abort();
    },
    [selectedId],
  );
  const conversation =
    loadedConversation?.id === selectedId ? loadedConversation : null;
  const [activeChatAction, setActiveChatAction] = useState<ChatAction | null>(
    null,
  );
  const [safetyCode, setSafetyCode] = useState('');
  const [safetyError, setSafetyError] = useState('');
  const chatActionDialog = useRef<HTMLDialogElement>(null);
  const chatReportDialog = useRef<HTMLDialogElement>(null);
  const safetyRequest = useRef(0);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const [draft, setDraft] = useState('');
  const [outgoing, setOutgoing] = useState<OutgoingMessage[]>([]);
  const sampleAdded = useRef(false);
  const sending = useRef(false);
  const [reportedMessage, setReportedMessage] = useState<ChatMessage | null>(
    null,
  );
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [messageMenu, setMessageMenu] = useState<{
    id: number;
    x: number;
    y: number;
  } | null>(null);
  const press = useRef<{ timer: number; x: number; y: number } | null>(null);
  const heldMessage = useRef<number | null>(null);
  const menuTrigger = useRef<HTMLElement | null>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const composingMessage = useRef(false);
  const messageActionPending = useRef(false);
  const closeMessageMenu = useCallback((restoreFocus = false) => {
    setMessageMenu(null);
    if (restoreFocus) menuTrigger.current?.focus({ preventScroll: true });
  }, []);
  const [expandedMessage, setExpandedMessage] = useState<number | null>(null);
  const [dismissedSeen, setDismissedSeen] = useState<{
    threadId: string;
    messageId: number;
  } | null>(null);
  const rejectionDialog = useRef<HTMLDialogElement>(null);
  const [rejecting, setRejecting] = useState<ChatRequest | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const planRequest = useRef<AbortController | null>(null);
  useEffect(() => {
    if (!user) return;
    const viewerId = user.id;
    let loading = false;
    const controller = new AbortController();
    async function load() {
      if (loading) return;
      loading = true;
      try {
        const [inbox, reviews, reports, pulls] = await Promise.allSettled([
          api<InboxThread[]>('/messages?grouped=true', {
            signal: controller.signal,
          }),
          api<typeof verificationInbox>('/verification-requests', {
            signal: controller.signal,
          }),
          api<typeof reportInbox>('/moderation/reports', {
            signal: controller.signal,
          }),
          api<{ enabled: boolean; threads: InboxThread[] }>('/magnet/pulls', {
            signal: controller.signal,
          }),
        ]);
        if (controller.signal.aborted) return;
        if (reviews.status === 'fulfilled') setVerificationInbox(reviews.value);
        if (reports.status === 'fulfilled') setReportInbox(reports.value);
        if (inbox.status === 'rejected') throw inbox.reason;
        const pullThreads =
          pulls.status === 'fulfilled' ? pulls.value.threads : [];
        if (pulls.status === 'fulfilled') {
          setMagnetEnabled(pulls.value.enabled);
          if (!pulls.value.enabled)
            setInboxFilter((current) => (current === 'pulls' ? null : current));
        }
        const list = [...inbox.value, ...pullThreads];
        setThreads(list);
        setLoaded(true);
        let unread = list.reduce((sum, thread) => sum + thread.unread, 0);
        if (!selectedId || reviewingVerification || reviewingReports) {
          onUnreadChange(unread);
          if (reviewingVerification && reviews.status === 'rejected')
            throw reviews.reason;
          if (reviewingReports && reports.status === 'rejected')
            throw reports.reason;
          setError('');
          return;
        }
        const isPull =
          pulls.status === 'fulfilled'
            ? pullThreads.some(({ id }) => id === selectedId)
            : selectedPull.current === selectedId;
        if (isPull) selectedPull.current = selectedId;
        try {
          const detail = await api<Conversation>(
            isPull
              ? `/magnet/pulls/${selectedId}`
              : `/messages/${selectedId}?grouped=true`,
            {
              signal: controller.signal,
            },
          );
          await decryptConversation(detail, viewerId);
          if (controller.signal.aborted) return;
          if (!isPull && selectedPull.current === selectedId) {
            selectedPull.current = null;
            setInboxFilter(null);
          }
          setConversation((previous) => {
            if (
              !previous ||
              previous.id !== detail.id ||
              !previous.expandedHistory
            )
              return detail;
            const cursors = detail.history ?? [];
            const older = previous.messages.filter((m) =>
              cursors.some(
                (cursor) =>
                  cursor.thread === (m.sourceThreadId ?? detail.id) &&
                  (m.sourceId ?? m.id) < cursor.before,
              ),
            );
            return {
              ...detail,
              expandedHistory: true,
              history: previous.history,
              messages: mergeHistory(detail.messages, older),
            };
          });
          const delivered = new Set(
            detail.messages.map((message) => message.clientMessageId),
          );
          setOutgoing((current) =>
            current.some((message) => delivered.has(message.id))
              ? current.filter((message) => !delivered.has(message.id))
              : current,
          );
          if (
            import.meta.env.DEV &&
            !detail.pull &&
            !detail.readOnly &&
            !sampleAdded.current
          ) {
            sampleAdded.current = true;
            const sample: OutgoingMessage = {
              id: 'failed-message-sample',
              threadId: detail.id,
              senderId: viewerId,
              text: 'Sample message for testing retry.',
              reply: null,
              error: 'Simulated network error',
              sample: true,
            };
            setOutgoing((current) => [...current, sample]);
          }
          const current = list.find(
            (thread) =>
              thread.id === selectedId ||
              thread.threadIds?.includes(selectedId),
          );
          const read = current?.unread;
          if (read && !detail.history?.length) {
            unread -= read;
            setThreads(
              list.map((thread) =>
                thread.id === current?.id
                  ? { ...thread, unread: 0, approvedUnread: 0 }
                  : thread,
              ),
            );
          }
          setError('');
        } catch (error) {
          if (
            !controller.signal.aborted &&
            error instanceof ApiError &&
            (error.status === 403 || error.status === 404)
          ) {
            setConversation(null);
            if (selectedPull.current === selectedId) {
              selectedPull.current = null;

              onSelect(null);
              return;
            }
          }
          throw error;
        } finally {
          if (!controller.signal.aborted) onUnreadChange(unread);
        }
      } catch (error) {
        if (!controller.signal.aborted) setError(errorMessage(error));
      } finally {
        loading = false;
      }
    }
    void load();
    const timer = window.setInterval(() => {
      if (!document.hidden) void load();
    }, 15000);
    window.addEventListener('focus', load);
    window.addEventListener('earth-magnet-location', load);
    window.addEventListener('earth-settings-changed', load);
    return () => {
      planRequest.current?.abort();
      controller.abort();
      window.clearInterval(timer);
      window.removeEventListener('focus', load);
      window.removeEventListener('earth-magnet-location', load);
      window.removeEventListener('earth-settings-changed', load);
    };
  }, [
    user,
    selectedId,
    reviewingVerification,
    reviewingReports,
    refresh,
    reload,
    onSelect,
    onUnreadChange,
  ]);
  useEffect(() => {
    const timers = Object.entries(verificationResolutions).map(
      ([id, resolution]) =>
        window.setTimeout(
          () => {
            if (!resolution.closing) {
              setVerificationResolutions((current) => ({
                ...current,
                [id]: { ...resolution, closing: true },
              }));
              return;
            }
            setVerificationResolutions((current) => {
              const next = { ...current };
              delete next[id];
              return next;
            });
            setVerificationInbox((current) => ({
              ...current,
              requests: current.requests.filter((request) => request.id !== id),
            }));
            if (selectedId === verificationThreadId(id)) onSelect(null);
            setReload((value) => value + 1);
          },
          Math.max(
            0,
            resolution.expiresAt + (resolution.closing ? 240 : 0) - Date.now(),
          ),
        ),
    );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [onSelect, selectedId, verificationResolutions]);

  // The server filters shared plans in the destination's time zone.
  const plans: UpcomingPlan[] = [
    ...(conversation?.sharedPlans?.trips ?? []).flatMap((trip) =>
      !trip.cancelled
        ? [{ kind: 'travel' as const, date: trip.startDate, trip }]
        : [],
    ),
    ...(conversation?.sharedPlans?.quickies ?? []).flatMap((quickie) =>
      !quickie.cancelled
        ? [
            {
              kind: 'activity' as const,
              date: quickie.date ?? '9999-12-31',
              quickie,
            },
          ]
        : [],
    ),
  ];
  plans.sort((a, b) => a.date.localeCompare(b.date));
  const latestMessageId = conversation?.messages.at(-1)?.id;
  const threadOutgoing = outgoing.filter(
    (message) =>
      message.threadId === selectedId && message.senderId === user?.id,
  );
  const latestOutgoingId = threadOutgoing.at(-1)?.id;
  useEffect(() => {
    const history = end.current?.parentElement;
    if (history) history.scrollTop = history.scrollHeight;
  }, [conversation?.id, latestMessageId, latestOutgoingId]);
  const cancelPress = useCallback(() => {
    if (press.current) window.clearTimeout(press.current.timer);
    press.current = null;
  }, []);
  useEffect(() => cancelPress, [cancelPress]);
  function openMessageMenu(
    messageId: number,
    x: number,
    y: number,
    trigger: HTMLElement,
  ) {
    menuTrigger.current = trigger;
    setMessageMenu((current) =>
      current?.id === messageId ? current : { id: messageId, x, y },
    );
  }
  function startPress(
    event: ReactPointerEvent<HTMLDivElement>,
    messageId: number,
  ) {
    if (event.pointerType === 'mouse' || !event.isPrimary) return;
    cancelPress();
    heldMessage.current = null;
    const { clientX: x, clientY: y, currentTarget } = event;
    press.current = {
      x,
      y,
      timer: window.setTimeout(() => {
        press.current = null;
        heldMessage.current = messageId;
        openMessageMenu(messageId, x, y, currentTarget);
      }, 500),
    };
  }
  function trackPress(event: ReactPointerEvent) {
    if (
      press.current &&
      Math.hypot(
        event.clientX - press.current.x,
        event.clientY - press.current.y,
      ) > 10
    )
      cancelPress();
  }
  async function actOnMessage(message: ChatMessage, input: MessageMenuAction) {
    closeMessageMenu();
    if (input.action === 'report') {
      setReportedMessage(message);
      chatReportDialog.current?.showModal();
      return;
    }
    if (input.action === 'reply') {
      setReplyTo(message);
      composer.current?.focus();
      return;
    }
    menuTrigger.current?.focus({ preventScroll: true });
    if (!selectedId || messageActionPending.current) return;
    messageActionPending.current = true;
    try {
      await api(
        `/messages/${message.sourceThreadId ?? selectedId}/items/${message.sourceId ?? message.id}`,
        { body: input },
      );
      if (input.action !== 'react') {
        setReplyTo((current) => (current?.id === message.id ? null : current));
        setExpandedMessage((current) =>
          current === message.id ? null : current,
        );
      }
      setReload((value) => value + 1);
      if (input.action !== 'react') onChanged();
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      messageActionPending.current = false;
    }
  }
  function select(id: string | null) {
    if (id === selectedId) return;
    const row = threads.find((thread) => thread.id === id);
    if (row?.pull && !row.messageCount) {
      onSelect(null);
      onPullProfile(row.id);
      return;
    }
    selectedPull.current = threads.some(
      (thread) => thread.pull && thread.id === id,
    )
      ? id
      : null;
    rejectionDialog.current?.close();
    chatActionDialog.current?.close();
    chatReportDialog.current?.close();
    safetyRequest.current++;
    setConversation(null);
    setError('');
    setNotice('');
    setDraft('');
    setExpandedMessage(null);
    setReplyTo(null);
    closeMessageMenu();
    cancelPress();
    onSelect(id);
  }
  async function openQuickie(id: string) {
    planRequest.current?.abort();
    const controller = new AbortController();
    planRequest.current = controller;
    try {
      const quickie = await api<Quickie>(`/quickies/${id}`, {
        signal: controller.signal,
      });
      if (!controller.signal.aborted) onOpenQuickie(quickie);
    } catch (error) {
      if (!controller.signal.aborted) setError(errorMessage(error));
    }
  }
  async function olderMessages() {
    if (!conversation || !user || historyBusy || !conversation.history?.length)
      return;
    const [cursor, ...rest] = conversation.history;
    if (!cursor) return;
    const controller = new AbortController();
    historyRequest.current = controller;
    setHistoryBusy(true);
    try {
      const page = await api<Conversation>(
        `/messages/${cursor.thread}?grouped=true&before=${cursor.before}`,
        { signal: controller.signal },
      );
      await decryptConversation(page, user.id);
      if (controller.signal.aborted) return;
      const element = end.current?.parentElement;
      const height = element?.scrollHeight ?? 0;
      setConversation((prev) =>
        prev?.id === conversation.id
          ? {
              ...prev,
              expandedHistory: true,
              history: [...rest, ...(page.history ?? [])],
              messages: mergeHistory(prev.messages, page.messages),
            }
          : prev,
      );
      requestAnimationFrame(() => {
        if (element) element.scrollTop += element.scrollHeight - height;
      });
    } catch (error) {
      if (!controller.signal.aborted) setError(errorMessage(error));
    } finally {
      setHistoryBusy(false);
    }
  }
  function send(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = draft.trim();
    if (busy || sending.current || !text || !conversation || !user) return;
    const message: OutgoingMessage = {
      id: crypto.randomUUID(),
      threadId: conversation.id,
      senderId: user.id,
      text,
      reply: replyTo,
      error: null,
    };
    setOutgoing((current) => [...current, message]);
    setDraft('');
    setReplyTo(null);
    setExpandedMessage(null);
    void deliver(message);
  }
  async function deliver(message: OutgoingMessage) {
    if (busy || sending.current) return;
    sending.current = true;
    const latest = conversation?.messages.at(-1);
    setBusy(true);
    setError('');
    if (message.error !== null) {
      setOutgoing((current) =>
        current.map((item) =>
          item.id === message.id
            ? { ...item, error: null, resending: true }
            : item,
        ),
      );
    }
    const isSample = import.meta.env.DEV && message.sample;
    try {
      if (isSample) {
        await new Promise<void>((resolve) => window.setTimeout(resolve, 800));
      } else {
        if (!conversation || conversation.id !== message.threadId) return;
        const encrypted = conversation.groupMembers
          ? await encryptGroupMessage(
              conversation.id,
              message.senderId,
              conversation.groupMembers,
              message.text,
            )
          : {
              text: await messageForTransport(
                message.senderId,
                conversation.otherUser.id,
                message.text,
              ),
            };
        await api(
          `/messages/${message.reply?.sourceThreadId ?? conversation.sendThreadId ?? message.threadId}${conversation.groupMembers ? '/group' : ''}`,
          {
            body: {
              ...encrypted,
              replyTo: message.reply?.sourceId ?? message.reply?.id,
              clientMessageId: message.id,
            },
          },
        );
      }
      setOutgoing((current) =>
        current.map((item) =>
          item.id === message.id
            ? { ...item, sent: true, resending: false }
            : item,
        ),
      );
      if (isSample) return;
      if (latest)
        setDismissedSeen({ threadId: message.threadId, messageId: latest.id });
      setReload((value) => value + 1);
    } catch (error) {
      if (
        conversation?.groupMembers &&
        error instanceof ApiError &&
        error.status === 409
      )
        setReload((value) => value + 1);
      setOutgoing((current) =>
        current.map((item) =>
          item.id === message.id
            ? { ...item, error: errorMessage(error), resending: false }
            : item,
        ),
      );
      return;
    } finally {
      sending.current = false;
      setBusy(false);
    }
    onChanged();
  }
  async function decide(request: ChatRequest, reason?: string) {
    if (!user || !conversation || busy) return;
    setBusy(true);
    setError('');
    try {
      await respondToRequest(
        request.kind,
        request.id,
        user.id,
        conversation.otherUser.id,
        reason,
      );
      setReload((value) => value + 1);
      onChanged();
    } catch (error) {
      if (reason !== undefined) throw error;
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  async function openChatAction(action: ChatAction | 'report') {
    if (!user || !conversation) return;
    if (action === 'report') {
      setReportedMessage(null);
      chatReportDialog.current?.showModal();
      return;
    }
    setActiveChatAction(action);
    chatActionDialog.current?.showModal();
    if (action !== 'safety') return;

    const request = ++safetyRequest.current;
    setSafetyCode('');
    setSafetyError('');
    try {
      const code = await messagingSafetyCode(
        user.id,
        conversation.otherUser.id,
      );
      if (request !== safetyRequest.current) return;
      if (code) setSafetyCode(code);
      else setSafetyError('A safety code is unavailable for this chat.');
    } catch (failure) {
      if (request === safetyRequest.current)
        setSafetyError(errorMessage(failure));
    }
  }
  function reject(request: ChatRequest) {
    setRejecting(request);
    rejectionDialog.current?.showModal();
  }
  async function chatAction(
    action: 'block' | 'report' | 'delete',
    reason?: string,
  ) {
    if (!conversation || busy) return;
    const { id, otherUser } = conversation;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (action === 'block') {
        const contact = conversation.blockContact ?? otherUser;
        await api(`/settings/blocks/${contact.id}/block`, { body: {} });
        select(null);
        setNotice(`${contact.name} was blocked.`);
      } else if (action === 'delete') {
        await api(`/messages/${id}/hide?grouped=true`, { body: {} });
        select(null);
        setThreads((current) =>
          current.filter(
            (thread) => thread.id !== id && !thread.threadIds?.includes(id),
          ),
        );
        setNotice('Chat removed from your inbox.');
      } else {
        await api(
          conversation.pull
            ? `/profiles/${otherUser.id}/report`
            : `/messages/${reportedMessage?.sourceThreadId ?? id}/report`,
          {
            body: {
              text: reason,
              ...(reportedMessage && !conversation.pull
                ? {
                    messageId: reportedMessage.sourceId ?? reportedMessage.id,
                    excerpt:
                      reportedMessage.text.trim().slice(0, 2000) || undefined,
                  }
                : {}),
            },
          },
        );
        if (conversation.pull) select(null);
        setNotice('Report submitted.');
      }
      if (conversation.pull) {
        setThreads((current) => current.filter((thread) => thread.id !== id));
        setReload((value) => value + 1);
      }
      onChanged();
    } finally {
      setBusy(false);
    }
  }

  async function decidePull(status: 'accepted' | 'declined') {
    if (!conversation?.pull || busy) return;
    setBusy(true);
    setError('');
    try {
      const { threadId } = await api<{ threadId: string | null }>(
        `/magnet/pulls/${conversation.id}/respond`,
        { body: { status } },
      );
      setThreads((current) =>
        current.filter(({ id }) => id !== conversation.id),
      );

      if (threadId) setInboxFilter(null);
      select(threadId);
      setReload((value) => value + 1);
      onChanged();
    } catch (failure) {
      setError(errorMessage(failure));
      setReload((value) => value + 1);
    } finally {
      setBusy(false);
    }
  }

  function openConversationProfile() {
    if (!conversation) return;
    if (conversation.pull) onPullProfile(conversation.id);
    else onProfile(conversation.otherUser.id);
  }
  const latest = conversation?.messages.at(-1);
  const seenMessageId =
    latest &&
    latest.senderId === user?.id &&
    (latest.seen ?? latest.id <= (conversation?.otherLastReadMessageId ?? 0)) &&
    !(
      dismissedSeen?.threadId === selectedId &&
      dismissedSeen.messageId === latest.id
    )
      ? latest.id
      : null;
  const presence = chatPresence(conversation?.otherUser);
  const menuMessage = conversation?.messages.find(
    ({ id }) => id === messageMenu?.id,
  );
  const canReply =
    conversation?.canReply ??
    conversation?.approved ??
    (conversation?.request?.status ??
      conversation?.activityRequest?.status ??
      conversation?.messageRequest?.status ??
      'accepted') === 'accepted';
  const groupChat = Boolean(conversation?.groupMembers);
  const readOnly = !!conversation?.readOnly;
  const approvalRequest =
    conversation?.activityRequest ?? conversation?.messageRequest;
  const chatBackButton = (
    <MobileBackButton label="Back to Messages" onClick={() => select(null)} />
  );

  return (
    <section className="messages-section" aria-label="Messages">
      {mobileBackSlot &&
        !conversation &&
        !verificationRequest &&
        !selectedReports &&
        createPortal(
          selectedId ? chatBackButton : <MobileBackButton onClick={onBack} />,
          mobileBackSlot,
        )}
      {!conversation && !verificationRequest && !selectedReports && (
        <MobilePageTitle title="Messages" slot={mobileBackSlot} />
      )}
      <div className="page-back-navigation messages-back">
        <button
          className="text-button back-button messages-page-back"
          onClick={onBack}
        >
          <Icon name="back" />
          Back
        </button>
      </div>
      {!user ? (
        <div className="trip-empty">
          {!mobileBackSlot && <h2>Messages</h2>}
          <p>Log in to send messages and manage requests.</p>
          <button
            className="trip-primary"
            onClick={() => requireLogin(() => {})}
          >
            Log in
          </button>
        </div>
      ) : (
        <>
          {notice && (
            <p className="inbox-notice" role="status">
              {notice}
            </p>
          )}
          {error && (
            <p role="alert" className="trip-error">
              {error}{' '}
              {!selectedId && (
                <button
                  className="text-button"
                  onClick={() => setReload((value) => value + 1)}
                >
                  Try again.
                </button>
              )}
            </p>
          )}
          <div
            className={`inbox-layout ${selectedId ? 'has-conversation' : ''}`}
          >
            <InboxList
              threads={[...reportThreads, ...verificationThreads, ...threads]}
              isReportModerator={reportInbox.isModerator}
              isVerificationModerator={verificationInbox.isModerator}
              magnetEnabled={magnetEnabled}
              filter={inboxFilter}
              onFilterChange={(next) => {
                setInboxFilter(next);
                if (
                  (next === 'verification') !== showingVerifications ||
                  (next === 'reports') !== (inboxFilter === 'reports') ||
                  (next === 'pulls') !== (inboxFilter === 'pulls')
                )
                  select(null);
              }}
              closingVerificationIds={Object.values(verificationResolutions)
                .filter(({ closing }) => closing)
                .map(({ request }) => verificationThreadId(request.id))}
              selectedId={selectedId}
              onSelect={select}
              loaded={loaded}
              error={error}
            />
            <div className="conversation-pane">
              {selectedId && conversation && (
                <header className="conversation-header">
                  {chatBackButton}
                  {groupChat || readOnly ? (
                    <span className="presence-avatar conversation-avatar group-conversation-avatar">
                      <ChatAvatar
                        name={conversation.otherUser.name}
                        imageUrl={conversation.otherUser.avatarUrl}
                        teamEarth={conversation.teamEarth}
                      />
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="presence-avatar conversation-avatar"
                      aria-label={`View ${conversation.otherUser.name}'s profile`}
                      onClick={openConversationProfile}
                    >
                      <ChatAvatar
                        name={conversation.otherUser.name}
                        imageUrl={conversation.otherUser.avatarUrl}
                        initialsOnly={conversation.pull}
                      />
                      <PresenceDot indicator={presence?.indicator} />
                    </button>
                  )}
                  <div className="conversation-identity">
                    <div className="chat-verified-name">
                      {groupChat || readOnly ? (
                        <strong>{conversation.otherUser.name}</strong>
                      ) : (
                        <button
                          className="publisher-name"
                          onClick={openConversationProfile}
                        >
                          {conversation.otherUser.name}
                        </button>
                      )}
                      <ChatVerificationBadge
                        verification={conversation.otherUser}
                        teamEarth={conversation.teamEarth}
                      />
                    </div>
                    {presence &&
                      (presence.indicator === 'online' ? (
                        <span className="conversation-context conversation-last-seen">
                          {presence.label}
                        </span>
                      ) : (
                        <time
                          className="conversation-context conversation-last-seen"
                          dateTime={
                            conversation.otherUser.lastSeen ?? undefined
                          }
                        >
                          Last seen {presence.label}
                        </time>
                      ))}
                  </div>
                  {!conversation.teamEarth && (
                    <ConversationActions
                      key={conversation.id}
                      label="Chat actions"
                      actions={[
                        ...(encryptionEnabled && !groupChat && !readOnly
                          ? [
                              {
                                label: 'Encryption safety code',
                                onSelect: () => void openChatAction('safety'),
                              },
                            ]
                          : []),
                        ...(
                          [
                            { action: 'block', label: 'Block', icon: 'ban' },
                            { action: 'report', label: 'Report', icon: 'flag' },
                            {
                              action: 'delete',
                              label: 'Delete chat',
                              icon: 'trash',
                            },
                          ] as const
                        )
                          .filter(
                            ({ action }) =>
                              (!groupChat ||
                                !!conversation.blockContact ||
                                action !== 'block') &&
                              (!conversation.pull || action !== 'delete'),
                          )
                          .map(({ action, label, icon }) => ({
                            label,
                            icon,
                            disabled: busy,
                            onSelect: () => void openChatAction(action),
                          })),
                      ]}
                    />
                  )}
                </header>
              )}
              {selectedReports ? (
                <ReportConversation
                  key={selectedId}
                  cases={selectedReports}
                  backButton={chatBackButton}
                  onProfile={onProfile}
                  onResolved={(item, message) => {
                    setReportInbox((current) => ({
                      ...current,
                      cases: current.cases.filter(({ id }) => id !== item.id),
                    }));
                    if (selectedReports.length === 1) select(null);
                    setNotice(message);
                    setReload((value) => value + 1);
                  }}
                />
              ) : reviewingReports && loaded && !error ? (
                <div className="conversation-placeholder">
                  <p>This report thread is no longer available.</p>
                </div>
              ) : verificationRequest ? (
                <VerificationConversation
                  key={verificationRequest.id}
                  request={verificationRequest}
                  backButton={chatBackButton}
                  onProfile={onProfile}
                  resolution={verificationResolutions[verificationRequest.id]}
                  onResolved={(request, message) => {
                    const expiresAt = Date.now() + 5000;
                    setVerificationResolutions((current) => ({
                      ...current,
                      [request.id]: {
                        request,
                        message,
                        expiresAt,
                        closing: false,
                      },
                    }));
                  }}
                />
              ) : reviewingVerification && loaded && !error ? (
                <div className="conversation-placeholder">
                  <p>This verification request is no longer available.</p>
                </div>
              ) : !selectedId ? (
                <div className="conversation-placeholder">
                  <span className="conversation-symbol">
                    <Icon name="message" size={28} />
                  </span>
                  <h3>Your messages</h3>
                  <p>Select a conversation to open it.</p>
                </div>
              ) : !conversation ? (
                error ? (
                  <div className="conversation-placeholder">
                    <h3>Let’s try that again.</h3>
                    <p>The conversation couldn’t be loaded.</p>
                    <button
                      className="trip-primary"
                      onClick={() => setReload((value) => value + 1)}
                    >
                      Try again
                    </button>
                  </div>
                ) : (
                  <div className="conversation-placeholder">
                    <p role="status">Loading conversation…</p>
                  </div>
                )
              ) : (
                <>
                  <div className="message-history" aria-label="Message history">
                    {!!conversation.history?.length && (
                      <button
                        type="button"
                        className="trip-secondary"
                        disabled={historyBusy}
                        onClick={() => void olderMessages()}
                      >
                        {historyBusy ? 'Loading…' : 'Load older messages'}
                      </button>
                    )}
                    {conversation.messages.map((message, index) => {
                      const mine = message.senderId === user.id;
                      const seen = message.id === seenMessageId;
                      const expanded = message.id === expandedMessage;
                      const metadataId = `message-meta-${message.id}`;
                      const day = new Date(message.createdAt);
                      const previous = conversation.messages[index - 1];
                      const newDay =
                        !previous ||
                        new Date(previous.createdAt).toDateString() !==
                          day.toDateString();
                      const reactions = new Map<string, number>();
                      for (const { emoji } of message.reactions ?? [])
                        reactions.set(emoji, (reactions.get(emoji) ?? 0) + 1);
                      return (
                        <Fragment key={message.id}>
                          {newDay && (
                            <div className="message-date">
                              <time dateTime={message.createdAt}>
                                {chatDateLabel(day)}
                              </time>
                            </div>
                          )}
                          <div
                            className={`message-row ${groupChat ? 'group-message-row' : ''} ${mine ? 'mine' : ''} ${seen ? 'has-seen' : ''} ${expanded ? 'details-open' : ''}`}
                          >
                            <div
                              className="message-bubble"
                              tabIndex={0}
                              aria-haspopup={
                                readOnly || conversation.pull ? undefined : true
                              }
                              onContextMenu={(event) => {
                                if (readOnly || conversation.pull) return;
                                event.preventDefault();
                                if (press.current)
                                  heldMessage.current = message.id;
                                cancelPress();
                                const box =
                                  event.currentTarget.getBoundingClientRect();
                                openMessageMenu(
                                  message.id,
                                  event.clientX || box.left,
                                  event.clientY || box.bottom,
                                  event.currentTarget,
                                );
                              }}
                              onKeyDown={(event) => {
                                if (
                                  !readOnly &&
                                  !conversation.pull &&
                                  (event.key === 'ContextMenu' ||
                                    (event.shiftKey && event.key === 'F10'))
                                ) {
                                  event.preventDefault();
                                  const box =
                                    event.currentTarget.getBoundingClientRect();
                                  openMessageMenu(
                                    message.id,
                                    box.left,
                                    box.bottom,
                                    event.currentTarget,
                                  );
                                }
                              }}
                              onPointerDown={(event) =>
                                !readOnly &&
                                !conversation.pull &&
                                startPress(event, message.id)
                              }
                              onPointerMove={trackPress}
                              onPointerUp={cancelPress}
                              onPointerCancel={cancelPress}
                              onPointerLeave={cancelPress}
                            >
                              {groupChat && (
                                <ChatAvatar
                                  name={message.senderName}
                                  imageUrl={message.senderAvatarUrl}
                                />
                              )}
                              {groupChat && !mine && !readOnly ? (
                                <button
                                  className="text-button message-sender-name"
                                  type="button"
                                  onPointerDown={(event) =>
                                    event.stopPropagation()
                                  }
                                  onClick={() => onProfile(message.senderId)}
                                >
                                  {message.senderName}
                                </button>
                              ) : (
                                <span
                                  className={
                                    groupChat && !mine ? undefined : 'sr-only'
                                  }
                                >
                                  {message.senderName}
                                  {groupChat && !mine ? '' : ': '}
                                </span>
                              )}
                              {message.reply && (
                                <blockquote className="message-reply-quote">
                                  {message.reply.senderName && (
                                    <strong>{message.reply.senderName}</strong>
                                  )}
                                  <span>
                                    {message.reply.text ??
                                      'Message unavailable'}
                                  </span>
                                </blockquote>
                              )}
                              {message.request ? (
                                <div
                                  className="message-request-card"
                                  onPointerDown={(event) =>
                                    event.stopPropagation()
                                  }
                                >
                                  <div className="request-summary-heading">
                                    <strong>
                                      {message.request.kind === 'travel'
                                        ? 'Travel Request'
                                        : 'Activity Request'}
                                    </strong>
                                    <span
                                      className={`request-status ${message.request.status}`}
                                    >
                                      {statusLabel(message.request.status)}
                                    </span>
                                  </div>
                                  <p>{message.text}</p>
                                  <div className="message-request-plan">
                                    <button
                                      type="button"
                                      className="text-button message-plan-link"
                                      title={message.request.planTitle}
                                      disabled={readOnly}
                                      onClick={() => {
                                        const request = message.request!;
                                        if (request.kind === 'travel')
                                          onOpenTrip(request.planId);
                                        else void openQuickie(request.planId);
                                      }}
                                    >
                                      <span>{message.request.planTitle}</span>
                                      <span
                                        className="message-plan-arrow"
                                        aria-hidden="true"
                                      >
                                        ↗
                                      </span>
                                    </button>
                                    {message.request.canDecide && !readOnly && (
                                      <div className="trip-connect-buttons request-actions">
                                        <button
                                          className="trip-primary"
                                          disabled={busy}
                                          onClick={() =>
                                            void decide(message.request!)
                                          }
                                        >
                                          Accept
                                        </button>
                                        <button
                                          className="trip-secondary"
                                          disabled={busy}
                                          onClick={() =>
                                            reject(message.request!)
                                          }
                                        >
                                          Reject
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              ) : (
                                <p>{message.text}</p>
                              )}
                              {!readOnly && (
                                <button
                                  type="button"
                                  className="message-details-toggle"
                                  aria-label={
                                    expanded
                                      ? 'Hide message details'
                                      : 'Show message details'
                                  }
                                  aria-expanded={expanded}
                                  aria-controls={metadataId}
                                  onClick={() => {
                                    if (heldMessage.current === message.id) {
                                      heldMessage.current = null;
                                      return;
                                    }
                                    setExpandedMessage(
                                      expanded ? null : message.id,
                                    );
                                  }}
                                />
                              )}
                            </div>
                            {reactions.size > 0 && (
                              <div
                                className="message-reactions"
                                aria-label="Message reactions"
                              >
                                {[...reactions].map(([emoji, count]) => (
                                  <span key={emoji}>
                                    {emoji} {count > 1 ? count : ''}
                                  </span>
                                ))}
                              </div>
                            )}
                            <div
                              className="message-details"
                              id={metadataId}
                              onTransitionEnd={(event) => {
                                if (
                                  expanded &&
                                  event.propertyName === 'grid-template-rows'
                                ) {
                                  event.currentTarget.scrollIntoView({
                                    block: 'nearest',
                                    inline: 'nearest',
                                  });
                                }
                              }}
                            >
                              <div className="message-meta">
                                <time dateTime={message.createdAt}>
                                  <Icon name="clock" size={12} />
                                  {new Date(
                                    message.createdAt,
                                  ).toLocaleTimeString([], {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </time>
                                <span className="message-receipt">
                                  <Icon
                                    name={
                                      seen ? 'eye' : mine ? 'plane' : 'check'
                                    }
                                    size={12}
                                  />
                                  {seen ? 'Seen' : mine ? 'Sent' : 'Received'}
                                </span>
                              </div>
                            </div>
                          </div>
                        </Fragment>
                      );
                    })}
                    {threadOutgoing.map((message) => (
                      <div
                        className={`message-row mine${groupChat ? ' group-message-row' : ''}`}
                        key={message.id}
                      >
                        <div className="message-bubble">
                          {groupChat && (
                            <ChatAvatar
                              name={user.name}
                              imageUrl={conversation.viewerAvatarUrl}
                            />
                          )}
                          {message.reply && (
                            <blockquote className="message-reply-quote">
                              <strong>{message.reply.senderName}</strong>
                              <span>{message.reply.text}</span>
                            </blockquote>
                          )}
                          <p>{message.text}</p>
                        </div>
                        {message.error !== null ? (
                          <button
                            type="button"
                            className="message-retry"
                            aria-label="Message failed to send. Retry sending message"
                            title={message.error}
                            disabled={busy}
                            onClick={() => void deliver(message)}
                          >
                            <Icon name="warning" />
                            <span>Resend</span>
                          </button>
                        ) : message.resending ? (
                          <span className="message-resending" role="status">
                            Resending
                          </span>
                        ) : (
                          !message.sent && (
                            <span className="sr-only" role="status">
                              Sending message
                            </span>
                          )
                        )}
                      </div>
                    ))}
                    <div ref={end} />
                  </div>
                  {conversation.pull ? (
                    conversation.messageRequest?.isRecipient ? (
                      <div className="message-request-note trip-connect-buttons request-actions">
                        <button
                          className="trip-primary"
                          disabled={busy}
                          onClick={() => void decidePull('accepted')}
                        >
                          Accept
                        </button>
                        <button
                          className="trip-secondary"
                          disabled={busy}
                          onClick={() => void decidePull('declined')}
                        >
                          Reject
                        </button>
                      </div>
                    ) : (
                      <p className="message-request-note">Request sent</p>
                    )
                  ) : conversation.teamEarth ? null : readOnly ? (
                    <p className="message-request-note">
                      This conversation is read-only.
                    </p>
                  ) : canReply ? (
                    <>
                      {replyTo && (
                        <div className="message-reply-preview">
                          <div>
                            <strong>Replying to {replyTo.senderName}</strong>
                            <span>{replyTo.text}</span>
                          </div>
                          <button
                            type="button"
                            className="text-button"
                            aria-label="Cancel reply"
                            onClick={() => setReplyTo(null)}
                          >
                            <Icon name="close" size={16} />
                          </button>
                        </div>
                      )}
                      <form className="message-composer" onSubmit={send}>
                        <label className="sr-only" htmlFor="message-text">
                          Your message
                        </label>
                        <textarea
                          id="message-text"
                          ref={composer}
                          rows={1}
                          maxLength={2000}
                          required
                          placeholder="Write a message…"
                          value={draft}
                          enterKeyHint="send"
                          onChange={(event) => setDraft(event.target.value)}
                          onCompositionStart={() => {
                            composingMessage.current = true;
                          }}
                          onCompositionEnd={() => {
                            composingMessage.current = false;
                          }}
                          onBlur={() => {
                            composingMessage.current = false;
                          }}
                          onKeyDown={(event) => {
                            if (
                              event.key !== 'Enter' ||
                              event.shiftKey ||
                              event.nativeEvent.isComposing ||
                              composingMessage.current
                            ) {
                              return;
                            }
                            event.preventDefault();
                            if (!event.repeat && !busy && draft.trim())
                              event.currentTarget.form?.requestSubmit();
                          }}
                        />
                        <button
                          className="trip-primary"
                          disabled={busy || !draft.trim()}
                        >
                          <Icon name="plane" />
                          {busy ? 'Sending…' : 'Send'}
                        </button>
                      </form>
                    </>
                  ) : (
                    <p className="message-request-note">
                      {(conversation.request?.status ??
                        approvalRequest?.status) === 'declined'
                        ? 'This request was declined.'
                        : (conversation.request?.status ??
                              approvalRequest?.status) === 'left'
                          ? 'You must be part of the activity to chat.'
                          : conversation.trip && !conversation.request
                            ? 'Request to join this plan for the publisher to approve your chat.'
                            : 'Messaging requires an approved activity.'}
                    </p>
                  )}
                </>
              )}
            </div>
            <aside
              className={`inbox-plan ${inboxFilter === 'pulls' ? 'pull-plan-pane' : ''}`}
              aria-labelledby={
                conversation?.teamEarth ? undefined : 'inbox-plan-title'
              }
              aria-label={
                conversation?.teamEarth ? 'Team Earth updates' : undefined
              }
            >
              {!conversation?.teamEarth && (
                <header className="inbox-plan-heading">
                  <h2 id="inbox-plan-title">
                    {showingVerifications || inboxFilter === 'reports'
                      ? 'Profile'
                      : 'The plans'}
                  </h2>
                </header>
              )}
              <div className="inbox-plan-content discovery-groups">
                {inboxFilter === 'reports' ? (
                  selectedReports ? (
                    <CompactProfile
                      key={selectedReports[0]!.subjectId}
                      id={selectedReports[0]!.subjectId}
                    />
                  ) : (
                    <p>
                      Select a report thread to preview the reported profile.
                    </p>
                  )
                ) : showingVerifications ? (
                  verificationRequest ? (
                    <CompactProfile
                      key={verificationRequest.userId}
                      id={verificationRequest.userId}
                    />
                  ) : !loaded && reviewingVerification ? (
                    <p role="status">Loading profile…</p>
                  ) : (
                    <p>
                      Select a verification request to preview the traveler’s
                      profile.
                    </p>
                  )
                ) : plans.length > 0 ? (
                  <div className="inbox-plans-list">
                    {plans.map((plan) =>
                      plan.kind === 'travel' ? (
                        <TripCard
                          key={`trip-${plan.trip.id}`}
                          trip={plan.trip}
                          onOpen={onOpenTrip}
                          onProfile={onProfile}
                          onUpdate={() => {}}
                        />
                      ) : (
                        <QuickieCard
                          key={`quickie-${plan.quickie.id}`}
                          item={plan.quickie}
                          onOpen={() => void openQuickie(plan.quickie.id)}
                          onProfile={onProfile}
                        />
                      ),
                    )}
                  </div>
                ) : (
                  <p>
                    {conversation
                      ? conversation.teamEarth
                        ? 'Team Earth sends the updates here.'
                        : groupChat
                          ? 'No upcoming plans for this group yet.'
                          : `No upcoming plans with ${conversation.otherUser.name} yet.`
                      : !selectedId || reviewingVerification
                        ? 'Select a chat to see shared plans.'
                        : error
                          ? 'Couldn’t load plans for this chat.'
                          : 'Loading plans…'}
                  </p>
                )}
              </div>
            </aside>
          </div>
        </>
      )}
      {!readOnly && !conversation?.pull && messageMenu && menuMessage && (
        <MessageMenu
          x={messageMenu.x}
          y={messageMenu.y}
          canReply={canReply && (menuMessage.canReply ?? true)}
          canReport={
            menuMessage.senderId !== user?.id && menuMessage.kind === 'text'
          }
          canUnsend={
            menuMessage.senderId === user?.id && menuMessage.kind === 'text'
          }
          reaction={menuMessage.reactions?.find(({ mine }) => mine)?.emoji}
          onAction={(action) => void actOnMessage(menuMessage, action)}
          onClose={closeMessageMenu}
        />
      )}
      <ChatActionDialog
        dialog={chatActionDialog}
        action={activeChatAction}
        name={
          activeChatAction === 'block'
            ? (conversation?.blockContact ?? conversation?.otherUser)?.name
            : conversation?.otherUser.name
        }
        safetyCode={safetyCode}
        safetyError={safetyError}
        onConfirm={chatAction}
      />
      <RejectRequestDialog
        dialog={chatReportDialog}
        title={reportedMessage ? 'Report message' : 'Report chat'}
        description={
          reportedMessage
            ? 'The selected message and your details will be sent to the Earth moderation team.'
            : 'Tell Team Earth why you’re reporting this chat. Include any relevant details you want the moderation team to see.'
        }
        busyLabel="Submitting…"
        reasons={reportReasons}
        minDetails={0}
        onReject={(reason) => chatAction('report', reason)}
      />
      <RejectRequestDialog
        dialog={rejectionDialog}
        onReject={async (reason) => {
          if (rejecting) await decide(rejecting, reason);
        }}
      />
    </section>
  );
}
