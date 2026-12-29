import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { StorybookConfig } from '@storybook/react-vite';
import { mergeConfig } from 'vite';

const selfie = fileURLToPath(
  new URL('../public/images/demo/portrait-2.webp', import.meta.url),
);
const selfiePath = 'api/verification-requests/review-1/photo';

const config: StorybookConfig = {
  stories: ['../stories/**/*.stories.@(ts|tsx)'],
  core: { disableTelemetry: true },
  staticDirs: ['../public'],
  addons: ['@storybook/addon-docs'],
  framework: { name: '@storybook/react-vite', options: {} },
  async viteFinal(config, { configType }) {
    // The application Vite proxy must not forward Storybook requests to the backend.
    return mergeConfig(
      { ...config, server: { ...config.server, proxy: {} } },
      {
        css: {
          transformer: 'lightningcss',
          lightningcss: { drafts: { customMedia: true } },
        },
        plugins: [
          {
            name: 'storybook-verification-photo',
            configureServer(server) {
              server.middlewares.use('/' + selfiePath, (_req, res) => {
                res.setHeader('Content-Type', 'image/webp');
                res.end(readFileSync(selfie));
              });
            },
            generateBundle() {
              if (configType === 'PRODUCTION')
                this.emitFile({
                  type: 'asset',
                  fileName: selfiePath,
                  source: readFileSync(selfie),
                });
            },
          },
        ],
      },
    );
  },
};

export default config;
