import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn, userEvent } from 'storybook/test';
import { useArgs } from 'storybook/preview-api';
import type { FixtureArgs } from '../story-utils';
import { clickElement } from '../story-utils';
import AuthForm from '../../src/features/community/AuthForm';

const meta = {
  title: 'Community/AuthForm',
  component: AuthForm,
  args: {
    apiData: {},
    register: false,
    busy: false,
    error: '',
    setBusy: fn(),
    onSignedIn: fn(),
    onError: fn(),
    onToggleRegister: fn(),
  },
  render: function AuthStory(args) {
    const [, update] = useArgs<typeof args>();
    return (
      <AuthForm
        {...args}
        setBusy={(busy) => {
          args.setBusy(busy);
          update({ busy });
        }}
        onError={(error) => {
          args.onError(error);
          update({ error });
        }}
        onToggleRegister={() => {
          args.onToggleRegister();
          update({ register: !args.register });
        }}
      />
    );
  },
} satisfies Meta<FixtureArgs<typeof AuthForm>>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Signup: Story = { args: { register: true } };
export const Busy: Story = { args: { busy: true } };
export const SignInError: Story = {
  args: { error: 'Enter a valid email address or password.' },
};
export const ResetPassword: Story = {
  play: clickElement('button', 'Forgot password'),
};

async function enterContact({ canvasElement }: { canvasElement: HTMLElement }) {
  const email = canvasElement.querySelector<HTMLInputElement>(
    'input[name="email"]',
  );
  if (!email) throw new Error('Email input is unavailable.');
  await userEvent.type(email, 'traveler@example.com');
}

const sendCode = clickElement('button', 'Send code');

export const CodeSignIn: Story = {
  play: clickElement('button', 'Use a verification code'),
};

export const CodeSent: Story = {
  play: async (context) => {
    await clickElement('button', 'Use a verification code')(context);
    await enterContact(context);
    await sendCode(context);
  },
};

export const SignupCode: Story = {
  args: { register: true },
  play: async (context) => {
    await enterContact(context);
    await sendCode(context);
  },
};

export const SignupDetails: Story = {
  ...SignupCode,
  play: async (context) => {
    await enterContact(context);
    await sendCode(context);
    const code = await context.canvas.findByLabelText('Verification code');
    await userEvent.type(code, '123456');
    await clickElement('button', 'Verify code')(context);
    await context.canvas.findByLabelText('Your name');
  },
};

export const RecoveryCode: Story = {
  play: async (context) => {
    await clickElement('button', 'Forgot password')(context);
    await enterContact(context);
    await sendCode(context);
  },
};
