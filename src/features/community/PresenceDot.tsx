export function PresenceDot({
  indicator,
}: {
  indicator?: 'online' | 'yesterday';
}) {
  if (!indicator) return null;
  return (
    <span
      className={`presence-dot is-${indicator}`}
      role="img"
      aria-label={indicator === 'online' ? 'Online' : 'Last seen yesterday'}
    />
  );
}
