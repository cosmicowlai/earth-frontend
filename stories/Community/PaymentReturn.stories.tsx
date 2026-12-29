import { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { PaymentReturn } from '../../src/features/community/Payment';
import { failure } from '../mock-api';

const id = '00000000-0000-4000-8000-000000000001';
const path = `POST /billing/confirm/${id}`;

const meta = {
  title: 'Community/PaymentReturn',
  component: PaymentReturn,
  args: { signedIn: true },
  render: function ReturnStory(args) {
    const [ready, setReady] = useState(false);
    useEffect(() => {
      const before = window.location.href;
      const url = new URL(before);
      url.searchParams.set('checkout', id);
      window.history.replaceState(window.history.state, '', url);
      setReady(true);
      return () =>
        window.history.replaceState(window.history.state, '', before);
    }, []);
    return <>{ready && <PaymentReturn {...args} />}</>;
  },
} satisfies Meta<typeof PaymentReturn>;
export default meta;
type Story = StoryObj<typeof meta>;

export const BoostConfirmed: Story = {
  parameters: {
    scenario: { [path]: { body: { status: 'paid', product: 'boost' } } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement.ownerDocument.body);
    await expect(await canvas.findByRole('status')).toHaveTextContent(
      'Select Boost',
    );
  },
};
export const MagnetConfirmed: Story = {
  parameters: {
    scenario: { [path]: { body: { status: 'paid', product: 'magnet' } } },
  },
};
export const Pending: Story = {
  parameters: {
    scenario: { [path]: { body: { status: 'pending', product: 'boost' } } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement.ownerDocument.body);
    await expect(
      await canvas.findByRole('button', { name: 'Check again' }),
    ).toBeVisible();
  },
};
export const ExpiredOrCancelled: Story = {
  parameters: {
    scenario: { [path]: { body: { status: 'closed', product: 'boost' } } },
  },
};
export const ConfirmationUnavailable: Story = {
  parameters: { scenario: { [path]: failure } },
};
