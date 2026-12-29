import { setTimeout } from 'node:timers/promises';

const target = process.env.API_PROXY_TARGET ?? 'http://127.0.0.1:3000';
const healthURL = `${target.replace(/\/$/, '')}/api/health`;
const deadline = Date.now() + 120_000;

console.log(`Waiting for the API at ${healthURL} before starting Vite…`);

let ready = false;
while (Date.now() < deadline) {
  try {
    const response = await fetch(healthURL, {
      signal: AbortSignal.timeout(1000),
    });
    const body = await response.json();
    if (response.ok && body.status === 'ok') {
      ready = true;
      break;
    }
  } catch {
    // Compilation and initialization can take a few seconds.
  }
  await setTimeout(250);
}

if (!ready) {
  console.error(
    `API did not become ready at ${healthURL} within 120 seconds. Check the backend logs and ensure API_PROXY_TARGET matches ../earth-backend/.env PORT.`,
  );
  process.exitCode = 1;
}
