import type { Preview } from '@storybook/react-vite';
import { action } from 'storybook/actions';
import { Context } from '../src/features/community/auth-context';
import { user } from '../stories/fixtures';
import { setStoryDevices, type CameraState } from '../stories/browser-fixtures';
import { setStoryApi, type MockRoutes } from '../stories/mock-api';
import '../src/styles/index.css';

const preview: Preview = {
  tags: ['autodocs'],
  globalTypes: {
    theme: {
      description: 'Earth color theme',
      toolbar: {
        title: 'Theme',
        icon: 'paintbrush',
        items: ['light', 'dark'],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: 'light' },
  parameters: {
    controls: { expanded: true, sort: 'requiredFirst' },
    docs: { story: { inline: false, iframeHeight: 350 } },
    viewport: {
      options: {
        mobile: { name: 'Phone', styles: { width: '390px', height: '844px' } },
        desktop: {
          name: 'Desktop',
          styles: { width: '1280px', height: '900px' },
        },
      },
    },
  },
  argTypes: {
    apiData: {
      control: 'object',
      description:
        'Override mock response bodies by endpoint, for example { "/profiles/noor": { … } }.',
      table: { category: 'Story fixtures' },
    },
  },
  decorators: [
    (Story, context) => {
      const { scenario, guest, authReady, camera } = context.parameters as {
        scenario?: MockRoutes;
        guest?: boolean;
        authReady?: boolean;
        camera?: CameraState;
      };
      const apiData = (context.args.apiData ?? {}) as Record<string, unknown>;
      setStoryApi(scenario ?? {}, apiData);
      setStoryDevices(camera ?? 'denied');
      document.documentElement.dataset.theme = context.globals.theme;
      document.documentElement.style.colorScheme = context.globals.theme;
      return (
        <Context.Provider
          key={JSON.stringify(apiData)}
          value={{
            user: guest ? null : user,
            ready: authReady ?? true,
            requireLogin: (callback) => {
              if (guest) action('Login required')();
              else callback(user);
            },
            logout: async () => {
              action('Log out')();
            },
          }}
        >
          <Story />
        </Context.Provider>
      );
    },
  ],
};

export default preview;
