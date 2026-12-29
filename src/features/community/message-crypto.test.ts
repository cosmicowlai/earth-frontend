import 'fake-indexeddb/auto';
import { expect, test, vi } from 'vitest';
import { ApiError } from './http';
import {
  flushEncryptedContacts,
  hasQueuedContact,
  isEncryptedMessage,
  messageReader,
  prepareMessaging,
  sendEncryptedContact,
} from './message-crypto';

const { request } = vi.hoisted(() => ({ request: vi.fn() }));
vi.mock('./http', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./http')>()),
  api: request,
}));

test('an introduction waits for the recipient key and is delivered as ciphertext', async () => {
  vi.stubGlobal('isSecureContext', true);
  vi.stubGlobal('window', new EventTarget());
  const keys = new Map<string, string>();
  const delivered: string[] = [];
  request.mockImplementation(
    async (path: string, options?: { body: Record<string, string> }) => {
      if (path === '/messaging-config') return { encryptionEnabled: true };
      if (path.startsWith('/messaging-keys/')) {
        if (options?.body.publicKey) keys.set(path, options.body.publicKey);
        const publicKey = keys.get(path);
        if (!publicKey) throw new ApiError('No key yet', 404);
        return { publicKey };
      }
      delivered.push(options!.body.text!);
      return { threadId: 'conversation' };
    },
  );
  try {
    const path = '/trips/example/message';
    const text = 'I would like to hear more about your trip.';
    const signal = new AbortController().signal;
    expect(
      await sendEncryptedContact('sender', 'recipient', path, text),
    ).toBeNull();
    expect(await hasQueuedContact('sender', path)).toBe(true);
    await flushEncryptedContacts('sender', signal);
    expect(delivered).toHaveLength(0);

    await prepareMessaging('recipient');
    await flushEncryptedContacts('sender', signal);
    expect(delivered).toHaveLength(1);
    expect(isEncryptedMessage(delivered[0])).toBe(true);
    const read = await messageReader('recipient', 'sender');
    expect(await read(delivered[0]!, 'sender')).toBe(text);
    expect(await hasQueuedContact('sender', path)).toBe(false);
    await flushEncryptedContacts('sender', signal);
    expect(delivered).toHaveLength(1);
  } finally {
    vi.unstubAllGlobals();
  }
});

test('plaintext testing mode skips browser key registration for new messages', async () => {
  vi.resetModules();
  request.mockReset();
  request.mockImplementation(async (path: string) => {
    if (path === '/messaging-config') return { encryptionEnabled: false };
    if (path === '/quickies/example/message') return { id: 'conversation' };
    throw new Error(`Unexpected request: ${path}`);
  });
  const { encryptGroupMessage, messageForTransport, sendEncryptedContact } =
    await import('./message-crypto');
  expect(
    await messageForTransport('sender', 'recipient', 'Private reply'),
  ).toBe('Private reply');
  expect(
    await messageForTransport(
      'sender',
      'recipient',
      'Encrypted rejection text',
      'Rejection reason',
    ),
  ).toBe('Rejection reason');
  expect(
    await encryptGroupMessage('group', 'sender', ['recipient'], 'Group reply'),
  ).toEqual({ text: 'Group reply', keys: {} });
  await expect(
    sendEncryptedContact(
      'sender',
      'recipient',
      '/quickies/example/message',
      'Can I join?',
    ),
  ).resolves.toEqual({ id: 'conversation' });
  expect(request.mock.calls).toEqual([
    ['/messaging-config'],
    [
      '/quickies/example/message',
      { body: { text: 'Can I join?', seats: undefined } },
    ],
  ]);
});
