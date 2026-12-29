# Earth

Use Node 24 and npm 11. Run `npm ci` in each fresh clone.
For a fresh backend copy .env.example to .env and configure it.

Keep earth-backend and earth-frontend side by side. Run `npm run dev:all`
from earth-frontend to start both. Open http://localhost:5173 once Vite is ready.
Alternatively run `npm run dev` in each project separately.
Vite forwards /api to http://127.0.0.1:3000. If changing PORT, set
API_PROXY_TARGET in the frontend shell to match.

Run `npm run build` and `npm test` in either project.
Run `npm run test:e2e` in earth-backend with both projects installed and Playwright Chromium available.

When updating city-catalog.json, display-city.ts or policy-version.ts, synchronize
backend src/community with frontend src/features/community. Backend seeds and
tests use local images/ copied from the frontend public/images/ directory.

## Apple and Google login

The login and registration dialogs show Apple and Google icons. Sign-in stays disabled for providers unavailable at `/api/auth/social/config`. Set `VITE_APPLE_LOGIN=false` or `VITE_GOOGLE_LOGIN=false` in .env.local to hide a provider, then restart Vite or rebuild. Both switches default to true. Keep all secrets on the backend. Route /api through the same public origin as the frontend and register the callback URLs described in the backend README.
