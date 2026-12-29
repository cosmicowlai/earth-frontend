import { avatarStyle } from './avatar-color';
import { useEffect, useRef, useState } from 'react';
import { Icon } from './Icon';

import { useAuth } from '../features/community/auth-context';
import { api } from '../features/community/http';
export function AccountMenu({
  onSettings,
  onProfile,
  onLogout,
  onPublish,
  publishLabel,
  revision,
}: {
  onSettings: () => void;
  onProfile: (id: string) => void;
  onLogout: () => void;
  onPublish: () => void;
  publishLabel?: string;
  revision: number;
}) {
  const { user, requireLogin } = useAuth();
  const [photo, setPhoto] = useState<string | null>(null);
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    api<{ avatarUrl: string | null }>(`/profiles/${user.id}`, {
      signal: controller.signal,
    })
      .then((profile) => setPhoto(profile.avatarUrl))
      .catch(() => {});
    return () => controller.abort();
  }, [user, revision]);
  useEffect(() => {
    function dismiss(event: PointerEvent) {
      if (!menu.current?.contains(event.target as Node))
        menu.current?.removeAttribute('open');
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') menu.current?.removeAttribute('open');
    }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('keydown', escape);
    };
  }, []);
  function close(action: () => void) {
    menu.current?.removeAttribute('open');
    action();
  }
  const profilePicture = photo ? (
    <img src={photo} alt="" />
  ) : (
    user?.name.slice(0, 1)
  );
  return (
    <div className="account-controls">
      <button
        type="button"
        className="avatar account-profile"
        aria-label={user ? 'Open my profile' : 'Log in'}
        style={user ? avatarStyle(user.name) : undefined}
        onClick={() =>
          close(() => {
            if (user) onProfile(user.id);
            else requireLogin(() => {});
          })
        }
      >
        {user ? profilePicture : <Icon name="user" />}
      </button>
      <details className="account-menu" ref={menu}>
        <summary aria-label="Account and appearance">
          <span className="account-menu-toggle">
            <Icon name="menu" />
          </span>
        </summary>
        <div className="account-menu-panel">
          {publishLabel && (
            <button
              type="button"
              className="account-menu-publish"
              aria-haspopup="dialog"
              onClick={() => close(onPublish)}
            >
              <Icon name="plus" />
              {publishLabel}
            </button>
          )}
          {user && (
            <button onClick={() => close(() => onProfile(user.id))}>
              <span
                className="avatar account-menu-avatar"
                style={avatarStyle(user.name)}
                aria-hidden="true"
              >
                {profilePicture}
              </span>
              My profile
            </button>
          )}
          <button onClick={() => close(onSettings)}>
            <Icon name="settings" />
            Settings
          </button>
          {user ? (
            <button onClick={() => close(onLogout)}>
              <Icon name="arrow" />
              Log out
            </button>
          ) : (
            <button onClick={() => close(() => requireLogin(() => {}))}>
              <Icon name="user" />
              Log in
            </button>
          )}
        </div>
      </details>
    </div>
  );
}
