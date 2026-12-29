import { getJson } from '../../lib/api';

export async function getHealth(signal?: AbortSignal): Promise<void> {
  const data = await getJson('/api/health', signal);
  if (
    typeof data !== 'object' ||
    data === null ||
    !('status' in data) ||
    data.status !== 'ok'
  ) {
    throw new Error('Unexpected health response');
  }
}
