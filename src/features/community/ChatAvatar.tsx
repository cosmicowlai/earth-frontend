import { avatarStyle } from '../../components/avatar-color';

export function ChatAvatar({
  name,
  imageUrl,
  lazy,
  teamEarth,
  initialsOnly,
}: {
  name: string;
  imageUrl?: string | null;
  lazy?: boolean;
  teamEarth?: boolean;
  initialsOnly?: boolean;
}) {
  return (
    <span
      className="avatar"
      aria-hidden="true"
      style={teamEarth ? undefined : avatarStyle(name)}
    >
      {teamEarth ? (
        <span className="wordmark">
          earth<span>.</span>
        </span>
      ) : imageUrl ? (
        <img src={imageUrl} alt="" loading={lazy ? 'lazy' : undefined} />
      ) : initialsOnly ? (
        name
      ) : (
        name.slice(0, 1)
      )}
    </span>
  );
}
