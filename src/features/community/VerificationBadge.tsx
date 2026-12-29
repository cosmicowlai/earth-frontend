import { useId } from 'react';
import type { ChatVerification } from './http';

export function VerificationBadge({
  full,
  label = full
    ? 'Profile photo verified'
    : 'Private selfie review approved · partial verification',
}: {
  full: boolean;
  label?: string;
}) {
  const fill = useId();
  return (
    <svg
      className="profile-verification-badge"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      role="img"
      aria-label={label}
    >
      <title>{label}</title>
      <defs>
        <linearGradient id={fill}>
          <stop offset="50%" stopColor="var(--accent)" />
          <stop offset="50%" stopColor="var(--surface)" />
        </linearGradient>
      </defs>
      <path
        d="M12 2 4 5v6c0 5 8 11 8 11s8-6 8-11V5l-8-3Z"
        fill={full ? 'var(--accent)' : `url(#${fill})`}
        stroke="var(--accent)"
        strokeWidth="1.5"
      />
      {!full && (
        <path
          d="m8 12 3 3 5-6"
          fill="none"
          stroke="var(--accent)"
          strokeWidth="3.5"
        />
      )}
      <path d="m8 12 3 3 5-6" fill="none" stroke="#fff" strokeWidth="2" />
    </svg>
  );
}

export function ChatVerificationBadge({
  verification,
  teamEarth,
}: {
  verification?: ChatVerification;
  teamEarth?: boolean;
}) {
  if (teamEarth)
    return <VerificationBadge full label="Verified Team Earth account" />;
  if (!verification?.avatarVerified && !verification?.privateVerified)
    return null;
  return <VerificationBadge full={!!verification.avatarVerified} />;
}
