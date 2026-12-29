import { api } from './http';
import { messageForTransport } from './message-crypto';

export type RequestKind = 'travel' | 'activity';

export async function respondToRequest(
  kind: RequestKind,
  id: string,
  senderId: string,
  recipientId: string,
  reason?: string,
) {
  const text = reason?.trim();
  if (reason !== undefined && (!text || text.length < 10))
    throw new Error('Please give a reason of at least 10 characters.');

  return api(
    `/${kind === 'activity' ? 'activity-requests' : 'requests'}/${id}/respond`,
    {
      body: {
        status: text ? 'declined' : 'accepted',
        ...(text
          ? {
              text: await messageForTransport(
                senderId,
                recipientId,
                `${kind === 'activity' ? 'Activity' : 'Travel'} request declined. ${text}`,
                text,
              ),
            }
          : {}),
      },
    },
  );
}
