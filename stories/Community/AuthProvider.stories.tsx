import type { Meta, StoryObj } from '@storybook/react-vite';
import type { FixtureArgs } from '../story-utils';
import { loading } from '../mock-api';
import { clickElement } from '../story-utils';
import { AuthProvider } from '../../src/features/community/AuthContext';
import { useAuth } from '../../src/features/community/auth-context';

function AuthStatus({ children }: { children: React.ReactNode }) {
  const { ready, user, requireLogin } = useAuth();
  return (
    <div>
      <p>{children}</p>
      {!ready ? (
        <p>Checking session…</p>
      ) : user ? (
        <p>Signed in as {user.name}</p>
      ) : (
        <button onClick={() => requireLogin(() => {})}>Open sign-in</button>
      )}
    </div>
  );
}

const meta = {
  title: 'Community/AuthProvider',
  component: AuthProvider,
  args: { apiData: {}, children: 'Preview sign-in flow' },
  render: (args) => (
    <AuthProvider>
      <AuthStatus>{args.children}</AuthStatus>
    </AuthProvider>
  ),
} satisfies Meta<FixtureArgs<typeof AuthProvider>>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const SignedOut: Story = {
  parameters: { scenario: { '/auth/me': { body: { user: null } } } },
  play: clickElement('button', 'Open sign-in'),
};
export const Loading: Story = {
  parameters: { scenario: { '/auth/me': loading } },
};
