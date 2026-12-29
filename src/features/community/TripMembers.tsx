import { avatarStyle } from '../../components/avatar-color';
import { useEffect, useState } from 'react';
import { Icon } from '../../components/Icon';
import { api, errorMessage } from './http';

type Memberships = {
  members: {
    id: string;
    name: string;
    city: string;
    avatarUrl: string | null;
    seats: number;
  }[];
  unlinkedTravelers: number;
};

export function TripMembers({
  tripId,
  quickieId,
  onProfile,
  host,
}: {
  tripId?: string;
  quickieId?: string;
  onProfile: (id: string) => void;
  host?: {
    id: string;
    name: string;
    city: string;
    avatarUrl?: string | null;
  } | null;
}) {
  const [data, setData] = useState<Memberships | null>(null);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    api<Memberships>(
      `/${quickieId ? 'quickies' : 'trips'}/${quickieId ?? tripId}/members`,
      { signal: controller.signal },
    )
      .then((memberships) => {
        setData(memberships);
        setError('');
      })
      .catch((error) => {
        if (!controller.signal.aborted) setError(errorMessage(error));
      });
    return () => controller.abort();
  }, [tripId, quickieId, reload]);
  return (
    <section
      className="joined-travelers"
      aria-labelledby="joined-travelers-heading"
    >
      <h3 id="joined-travelers-heading" className="sr-only">
        Trip profiles
      </h3>
      {error ? (
        <p className="trip-error" role="alert">
          {error}{' '}
          <button
            className="text-button"
            onClick={() => {
              setError('');
              setReload((value) => value + 1);
            }}
          >
            Try again.
          </button>
        </p>
      ) : !data ? (
        <p role="status">Loading travelers…</p>
      ) : (
        <>
          {data.members.length || host ? (
            <div className="joined-travelers-list">
              {[
                ...(host
                  ? [
                      {
                        ...host,
                        avatarUrl: host.avatarUrl ?? null,
                        seats: 1,
                        isHost: true,
                      },
                    ]
                  : []),
                ...data.members.map((member) => ({ ...member, isHost: false })),
              ].map((member) => (
                <button
                  className="joined-traveler-card"
                  key={member.id}
                  onClick={() => onProfile(member.id)}
                  aria-label={`View ${member.name}'s profile`}
                >
                  <span
                    className="avatar"
                    style={avatarStyle(member.name)}
                    aria-hidden="true"
                  >
                    {member.avatarUrl ? (
                      <img src={member.avatarUrl} alt="" />
                    ) : (
                      member.name.slice(0, 1)
                    )}
                  </span>
                  <span className="joined-traveler-copy">
                    <strong>{member.name}</strong>
                    <small>
                      {member.city}
                      {member.isHost ? ' · Host' : ''}
                      {member.seats > 1
                        ? ` · +${member.seats - 1} ${member.seats === 2 ? 'friend' : 'friends'}`
                        : ''}
                    </small>
                  </span>
                  <span className="member-profile-link">
                    View profile <Icon name="arrow" />
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <p>No additional travelers have joined yet.</p>
          )}
          {data.unlinkedTravelers > 0 && (
            <p className="unlinked-travelers">
              Profiles aren’t linked for {data.unlinkedTravelers} additional{' '}
              {data.unlinkedTravelers === 1 ? 'traveler' : 'travelers'} in this
              group.
            </p>
          )}
        </>
      )}
    </section>
  );
}
