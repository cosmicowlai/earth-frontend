import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '../../components/Icon';

const reactions = [
  ['❤️', 'Love'],
  ['👍', 'Like'],
  ['😂', 'Laugh'],
  ['😮', 'Surprised'],
  ['😢', 'Sad'],
  ['🙏', 'Thanks'],
] as const;

export type MessageMenuAction =
  | { action: 'react'; reaction: string | null }
  | { action: 'reply' | 'unsend' | 'delete-for-you' | 'report' };

export function MessageMenu({
  x,
  y,
  canReply,
  canUnsend,
  canReport,
  reaction,
  onAction,
  onClose,
}: {
  x: number;
  y: number;
  canReply: boolean;
  canUnsend: boolean;
  canReport?: boolean;
  reaction?: string;
  onAction: (action: MessageMenuAction) => void;
  onClose: (restoreFocus?: boolean) => void;
}) {
  const menu = useRef<HTMLDivElement>(null);
  const [showReactions, setShowReactions] = useState(false);

  useLayoutEffect(() => {
    const element = menu.current;
    if (!element) return;
    const gap = 8;
    const left = Math.max(
      gap,
      Math.min(x, window.innerWidth - element.offsetWidth - gap),
    );
    const top =
      y + element.offsetHeight + gap <= window.innerHeight
        ? y
        : Math.max(gap, y - element.offsetHeight);
    element.style.left = `${left}px`;
    element.style.top = `${top}px`;
    element.querySelector('button')?.focus({ preventScroll: true });
  }, [x, y, showReactions]);

  useEffect(() => {
    function dismiss(event: PointerEvent) {
      if (event.target instanceof Node && !menu.current?.contains(event.target))
        onClose();
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose(true);
      }
    }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', escape);
    const dismissOnLayoutChange = (event: Event) => {
      if (event.target instanceof Node && menu.current?.contains(event.target))
        return;
      onClose();
    };
    window.addEventListener('resize', dismissOnLayoutChange);
    window.addEventListener('scroll', dismissOnLayoutChange, true);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('keydown', escape);
      window.removeEventListener('resize', dismissOnLayoutChange);
      window.removeEventListener('scroll', dismissOnLayoutChange, true);
    };
  }, [onClose]);

  return createPortal(
    <div
      ref={menu}
      className="overflow-menu-panel message-action-menu"
      role="group"
      aria-label={showReactions ? 'Choose a reaction' : 'Message actions'}
    >
      {showReactions ? (
        <>
          <button type="button" onClick={() => setShowReactions(false)}>
            <Icon name="back" size={16} /> Message actions
          </button>
          <div className="message-reaction-options">
            {reactions.map(([emoji, label]) => (
              <button
                key={emoji}
                type="button"
                aria-label={label}
                aria-pressed={emoji === reaction}
                onClick={() =>
                  onAction({
                    action: 'react',
                    reaction: emoji === reaction ? null : emoji,
                  })
                }
              >
                {emoji}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <button type="button" onClick={() => setShowReactions(true)}>
            <Icon name="smile" size={16} /> React{' '}
            <Icon name="chevron" className="message-action-chevron" size={16} />
          </button>
          {canReply && (
            <button type="button" onClick={() => onAction({ action: 'reply' })}>
              <Icon name="reply" size={16} /> Reply
            </button>
          )}
          {canReport && (
            <button
              type="button"
              onClick={() => onAction({ action: 'report' })}
            >
              <Icon name="flag" size={16} /> Report message
            </button>
          )}
          {canUnsend && (
            <button
              type="button"
              onClick={() => onAction({ action: 'unsend' })}
            >
              <Icon name="unsend" size={16} /> Unsend
            </button>
          )}
          <button
            type="button"
            onClick={() => onAction({ action: 'delete-for-you' })}
          >
            <Icon name="close" size={16} /> Delete for you
          </button>
        </>
      )}
    </div>,
    document.body,
  );
}
