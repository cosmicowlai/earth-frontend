import { api, ApiError } from './http';

const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });
const prefix = 'e2ee:v1:';
const groupPrefix = 'e2ee:group:v1:';
type Identity = { privateKey: CryptoKey; publicKey: string };
type LocalValue = Identity | string;
let database: Promise<IDBDatabase> | undefined;

function localKeys() {
  return (database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('earth-messaging', 2);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('keys')) db.createObjectStore('keys');
      db.createObjectStore('contacts', { keyPath: 'id' });
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        database = undefined;
        db.close();
      };
      db.onclose = () => {
        database = undefined;
      };
      resolve(db);
    };
    request.onerror = () => reject(request.error);
  }).catch((error: unknown) => {
    database = undefined;
    throw error;
  }));
}

async function localValue<T extends LocalValue>(id: string, initial?: T) {
  const db = await localKeys();
  return new Promise<T | undefined>((resolve, reject) => {
    const transaction = db.transaction(
      'keys',
      initial ? 'readwrite' : 'readonly',
    );
    const store = transaction.objectStore('keys');
    const request = store.get(id);
    let value: T | undefined;
    request.onsuccess = () => {
      value = (request.result as T | undefined) ?? initial;
      if (initial && request.result === undefined) store.add(initial, id);
    };
    transaction.oncomplete = () => resolve(value);
    transaction.onabort = () => reject(transaction.error);
  });
}

const base64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
const bytes = (value: string) =>
  Uint8Array.from(
    atob(value.replace(/-/g, '+').replace(/_/g, '/')),
    (character) => character.charCodeAt(0),
  );

let messagingConfig: Promise<boolean> | undefined;
export function messagingEncryptionEnabled() {
  return (messagingConfig ??= api<{ encryptionEnabled: boolean }>(
    '/messaging-config',
  )
    .then(({ encryptionEnabled }) => encryptionEnabled !== false)
    .catch((error: unknown) => {
      messagingConfig = undefined;
      throw error;
    }));
}

export async function messageForTransport(
  userId: string,
  recipient: string,
  text: string,
  plaintext = text,
) {
  return (await messagingEncryptionEnabled())
    ? encryptMessage(userId, recipient, text)
    : plaintext;
}

const identities = new Map<string, Promise<Identity>>();
export function prepareMessaging(userId: string) {
  if (!globalThis.isSecureContext || !globalThis.crypto?.subtle) {
    return Promise.reject(
      new Error('Encrypted messaging requires a secure connection.'),
    );
  }
  let ready = identities.get(userId);
  if (!ready) {
    ready = (async () => {
      const id = `identity:${userId}`;
      let identity = await localValue<Identity>(id);
      if (!identity) {
        const pair = await crypto.subtle.generateKey(
          { name: 'ECDH', namedCurve: 'P-256' },
          false,
          ['deriveBits'],
        );
        identity = await localValue(id, {
          privateKey: pair.privateKey,
          publicKey: base64url(
            new Uint8Array(
              await crypto.subtle.exportKey('raw', pair.publicKey),
            ),
          ),
        });
      }
      if (!identity) throw new Error('Unable to save your messaging key.');
      await api(`/messaging-keys/${userId}`, {
        body: { publicKey: identity.publicKey },
        notifyAuthRequired: false,
      });
      return identity;
    })().catch((error: unknown) => {
      identities.delete(userId);
      throw error;
    });
    identities.set(userId, ready);
  }
  return ready;
}

export class PeerKeyPending extends Error {
  constructor() {
    super(
      'Encrypted delivery is available after this traveler signs in on a supported browser.',
    );
  }
}

async function peerKey(userId: string, otherId: string) {
  const { publicKey } = await api<{ publicKey: string }>(
    `/messaging-keys/${otherId}`,
  ).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 404)
      throw new PeerKeyPending();
    throw error;
  });
  const key = await crypto.subtle.importKey(
    'raw',
    bytes(publicKey),
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    [],
  );
  const pinned = await localValue(`peer:${userId}:${otherId}`, publicKey);
  if (publicKey !== pinned)
    throw new Error(
      'This person’s messaging key changed. Encrypted messages are blocked.',
    );
  return { publicKey, key };
}

async function conversationKeys(userId: string, otherId: string) {
  const identity = await prepareMessaging(userId);
  const peer =
    userId === otherId
      ? {
          publicKey: identity.publicKey,
          key: await crypto.subtle.importKey(
            'raw',
            bytes(identity.publicKey),
            { name: 'ECDH', namedCurve: 'P-256' },
            false,
            [],
          ),
        }
      : await peerKey(userId, otherId);
  const secret = await crypto.subtle.deriveBits(
    { name: 'ECDH', public: peer.key },
    identity.privateKey,
    256,
  );
  const material = await crypto.subtle.importKey('raw', secret, 'HKDF', false, [
    'deriveKey',
  ]);
  return {
    material,
    publicKeys:
      userId < otherId
        ? [userId, identity.publicKey, otherId, peer.publicKey]
        : [otherId, peer.publicKey, userId, identity.publicKey],
  };
}

async function direction(
  material: CryptoKey,
  sender: string,
  recipient: string,
) {
  const context = encoder.encode(
    JSON.stringify(['earth-message-v1', sender, recipient]),
  );
  const key = await crypto.subtle.deriveKey(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: encoder.encode('Earth encrypted messages v1'),
      info: context,
    },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
  return { key, context };
}

export async function encryptMessage(
  userId: string,
  otherId: string,
  text: string,
) {
  const payload = encoder.encode(text);
  if (!payload.length || payload.length > 8000)
    throw new Error('Enter a message of up to 2,000 characters.');
  const { material } = await conversationKeys(userId, otherId);
  const { key, context } = await direction(material, userId, otherId);
  const nonce = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: nonce, additionalData: context },
    key,
    payload,
  );
  return `${prefix}${base64url(nonce)}:${base64url(new Uint8Array(ciphertext))}`;
}

export const isEncryptedMessage = (text: string | null | undefined) =>
  Boolean(text?.startsWith(prefix) || text?.startsWith(groupPrefix));

export async function messageReader(
  userId: string,
  otherId: string,
  strict = false,
) {
  const { material } = await conversationKeys(userId, otherId);
  const outgoing = direction(material, userId, otherId);
  const incoming = direction(material, otherId, userId);
  return async (text: string, senderId: string) => {
    if (!isEncryptedMessage(text)) return text;
    try {
      if (senderId !== userId && senderId !== otherId)
        throw new Error('Unknown sender');
      const { key, context } = await (senderId === userId
        ? outgoing
        : incoming);
      const [nonce, ciphertext] = text.slice(prefix.length).split(':') as [
        string,
        string,
      ];
      return decoder.decode(
        await crypto.subtle.decrypt(
          { name: 'AES-GCM', iv: bytes(nonce), additionalData: context },
          key,
          bytes(ciphertext),
        ),
      );
    } catch (error) {
      if (strict) throw error;
      return 'Unable to decrypt this message.';
    }
  };
}

function groupContext(threadId: string, sender: string) {
  return encoder.encode(
    JSON.stringify(['earth-group-message-v1', threadId, sender]),
  );
}

export async function encryptGroupMessage(
  threadId: string,
  sender: string,
  members: string[],
  text: string,
) {
  if (!(await messagingEncryptionEnabled())) return { text, keys: {} };
  const plaintext = encoder.encode(text);
  if (!plaintext.length || plaintext.length > 8000)
    throw new Error('Enter a message of up to 2,000 characters.');
  const secret = crypto.getRandomValues(new Uint8Array(32));
  const key = await crypto.subtle.importKey('raw', secret, 'AES-GCM', false, [
    'encrypt',
  ]);
  const nonce = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv: nonce,
      additionalData: groupContext(threadId, sender),
    },
    key,
    plaintext,
  );
  const keys = Object.fromEntries(
    await Promise.all(
      members.map(
        async (recipient) =>
          [
            recipient,
            await encryptMessage(sender, recipient, base64url(secret)),
          ] as const,
      ),
    ),
  );
  return {
    text: `${prefix}${base64url(nonce)}:${base64url(new Uint8Array(encrypted))}`,
    keys,
  };
}

export function groupMessageReader(threadId: string, viewer: string) {
  const readers = new Map<string, ReturnType<typeof messageReader>>();
  return async (text: string, sender: string) => {
    if (!text.startsWith(groupPrefix)) return text;
    try {
      const [payload, wrappedKey] = JSON.parse(
        text.slice(groupPrefix.length),
      ) as [string, string];
      let reader = readers.get(sender);
      if (!reader) {
        reader = messageReader(viewer, sender, true).catch((error: unknown) => {
          readers.delete(sender);
          throw error;
        });
        readers.set(sender, reader);
      }
      const read = await reader;
      const secret = await read(wrappedKey, sender);
      const key = await crypto.subtle.importKey(
        'raw',
        bytes(secret),
        'AES-GCM',
        false,
        ['decrypt'],
      );
      const [nonce, ciphertext] = payload.slice(prefix.length).split(':') as [
        string,
        string,
      ];
      return decoder.decode(
        await crypto.subtle.decrypt(
          {
            name: 'AES-GCM',
            iv: bytes(nonce),
            additionalData: groupContext(threadId, sender),
          },
          key,
          bytes(ciphertext),
        ),
      );
    } catch {
      return 'Unable to decrypt this message.';
    }
  };
}

export async function messagingSafetyCode(userId: string, otherId: string) {
  const { publicKeys } = await conversationKeys(userId, otherId);
  const hash = new Uint8Array(
    await crypto.subtle.digest(
      'SHA-256',
      encoder.encode(JSON.stringify(publicKeys)),
    ),
  );
  return Array.from(hash, (byte) => byte.toString(16).padStart(2, '0'))
    .join('')
    .match(/.{4}/g)
    ?.join(' ');
}

type QueuedContact = {
  id: string;
  userId: string;
  recipient: string;
  path: string;
  text: string;
  seats?: number;
};

async function contactQueue<T>(
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>,
) {
  const db = await localKeys();
  return new Promise<T>((resolve, reject) => {
    const transaction = db.transaction('contacts', mode);
    const request = operation(transaction.objectStore('contacts'));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = () => reject(transaction.error);
  });
}

const contactId = (userId: string, path: string) =>
  JSON.stringify([userId, path]);
export const encryptedContactChanged = 'earth-encrypted-contact-changed';
export type ContactReceipt = { userId: string; path: string; threadId: string };

export async function hasQueuedContact(userId: string, path: string) {
  return Boolean(
    await contactQueue('readonly', (store) =>
      store.get(contactId(userId, path)),
    ),
  );
}

export async function sendEncryptedContact(
  userId: string,
  recipient: string,
  path: string,
  text: string,
  seats?: number,
) {
  try {
    return await api<{ id?: string; threadId?: string }>(path, {
      body: { text: await messageForTransport(userId, recipient, text), seats },
    });
  } catch (error) {
    if (!(error instanceof PeerKeyPending)) throw error;
    const item: QueuedContact = {
      id: contactId(userId, path),
      userId,
      recipient,
      path,
      text: await encryptMessage(userId, userId, text),
      seats,
    };
    await contactQueue('readwrite', (store) => store.put(item));
    window.dispatchEvent(new Event(encryptedContactChanged));
    return null;
  }
}

const flushing = new Set<string>();
export async function flushEncryptedContacts(
  userId: string,
  signal: AbortSignal,
) {
  if (flushing.has(userId)) return;
  flushing.add(userId);
  try {
    const items = (await contactQueue('readonly', (store) =>
      store.getAll(),
    )) as QueuedContact[];
    for (const item of items) {
      if (signal.aborted) return;
      if (item.userId !== userId) continue;
      try {
        const read = await messageReader(userId, userId, true);
        const text = await read(item.text, userId);
        const ciphertext = await encryptMessage(userId, item.recipient, text);
        const receipt = await api<{ id?: string; threadId?: string }>(
          item.path,
          { body: { text: ciphertext, seats: item.seats }, signal },
        );
        await contactQueue('readwrite', (store) => store.delete(item.id));
        const threadId = receipt.threadId ?? receipt.id;
        const detail = threadId
          ? { userId, path: item.path, threadId }
          : undefined;
        window.dispatchEvent(
          new CustomEvent(encryptedContactChanged, { detail }),
        );
      } catch {
        // Keep the encrypted introduction available for a later delivery attempt.
      }
    }
  } finally {
    flushing.delete(userId);
  }
}

export async function clearAccountMessagingData(userId: string) {
  identities.delete(userId);
  if (typeof indexedDB === 'undefined') return;
  const db = await localKeys();
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(['keys', 'contacts'], 'readwrite');
    const keys = transaction.objectStore('keys');
    const contacts = transaction.objectStore('contacts');
    keys.delete(userId);
    const peers = keys.openKeyCursor(
      IDBKeyRange.bound(`peer:${userId}:`, `peer:${userId}:\uffff`),
    );
    peers.onsuccess = () => {
      const cursor = peers.result;
      if (cursor) {
        keys.delete(cursor.primaryKey);
        cursor.continue();
      }
    };
    const queue = contacts.openCursor();
    queue.onsuccess = () => {
      const cursor = queue.result;
      if (cursor) {
        if ((cursor.value as QueuedContact).userId === userId) cursor.delete();
        cursor.continue();
      }
    };
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error);
  });
}
