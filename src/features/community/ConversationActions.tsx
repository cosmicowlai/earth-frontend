import { useRef } from 'react';
import { Icon, type IconName } from '../../components/Icon';
import { useDismissibleDetails } from '../search/useDismissibleDetails';

type MenuAction = {
  label: string;
  icon?: IconName;
  disabled?: boolean;
  dialog?: boolean;
  onSelect: () => void;
};

export function ConversationActions({
  label,
  actions,
}: {
  label: string;
  actions: MenuAction[];
}) {
  const menu = useRef<HTMLDetailsElement>(null);
  useDismissibleDetails(menu);
  function close() {
    if (!menu.current) return;
    menu.current.open = false;
    menu.current.querySelector('summary')?.focus();
  }
  return (
    <details
      className="overflow-menu conversation-actions"
      ref={menu}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && menu.current?.open) {
          event.stopPropagation();
          close();
        }
      }}
    >
      <summary aria-label={label}>
        <Icon name="more" size={20} />
      </summary>
      <div className="overflow-menu-panel">
        {actions.map((action) => (
          <button
            type="button"
            key={action.label}
            disabled={action.disabled}
            aria-haspopup={action.dialog === false ? undefined : 'dialog'}
            onClick={() => {
              close();
              action.onSelect();
            }}
          >
            {action.icon && <Icon name={action.icon} size={16} />}
            {action.label}
          </button>
        ))}
      </div>
    </details>
  );
}
