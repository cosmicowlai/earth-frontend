import { useRef } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '../../components/Icon';
import { useAuth } from './auth-context';
import { api } from './http';
import { encryptGroupMessage, messageForTransport } from './message-crypto';
import { RejectRequestDialog } from './RejectRequestDialog';
import type { RequestKind } from './request-decisions';

const actions = {
  cancel: {
    title: 'Cancel plan',
    description: 'Enter a reason for cancelling this plan.',
    busy: 'Cancelling…',
    notice: 'Plan cancelled.',
  },
  leave: {
    title: 'Leave plan',
    description: 'Tell the publisher and the group why you’re leaving.',
    busy: 'Leaving…',
    notice: 'I left the plan.',
  },
  remove: {
    title: 'Remove traveler',
    description: 'Tell the traveler why you’re removing them from the plan.',
    busy: 'Removing…',
    notice: 'You were removed from the plan.',
  },
};

export function PlanActionButton<Plan>({
  id,
  kind,
  action,
  traveler,
  disabled,
  onUpdated,
}: {
  id: string;
  kind: RequestKind;
  action: keyof typeof actions;
  traveler?: { id: string; name: string };
  disabled?: boolean;
  onUpdated: (plan: Plan) => void;
}) {
  const { user } = useAuth();
  const dialog = useRef<HTMLDialogElement>(null);
  const copy = actions[action];

  async function submit(reason: string) {
    if (!user) throw new Error('Log in to continue.');
    const base = `/${kind === 'travel' ? 'trips' : 'quickies'}/${id}/manage/${action}`;
    const path = traveler
      ? `${base}?traveler=${encodeURIComponent(traveler.id)}`
      : base;
    const { recipients, groupMembers } = await api<{
      recipients: string[];
      groupMembers: string[];
    }>(path);
    const notice = `${copy.notice} ${reason.trim()}`;
    const encrypt = (recipient: string) =>
      messageForTransport(user.id, recipient, notice, notice);
    const text = await encrypt(action === 'cancel' ? user.id : recipients[0]!);
    const group = groupMembers.length
      ? await encryptGroupMessage(
          id,
          user.id,
          groupMembers,
          `${user.name} left the plan. ${reason.trim()}`,
        )
      : undefined;
    const plan = await api<Plan>(path, { body: { text, group } });
    dialog.current?.close();
    onUpdated(plan);
  }

  return (
    <>
      <button
        type="button"
        className={
          traveler
            ? 'travelers-dialog-close plan-remove-traveler'
            : 'trip-secondary plan-management-button'
        }
        aria-haspopup="dialog"
        aria-label={traveler ? `Remove ${traveler.name} from plan` : undefined}
        disabled={disabled}
        onClick={() => dialog.current?.showModal()}
      >
        {traveler ? <Icon name="minus" size={16} /> : copy.title}
      </button>
      {createPortal(
        <RejectRequestDialog
          dialog={dialog}
          title={copy.title}
          description={copy.description}
          busyLabel={copy.busy}
          maxLength={1800}
          reasons={[]}
          onReject={submit}
        />,
        document.body,
      )}
    </>
  );
}
