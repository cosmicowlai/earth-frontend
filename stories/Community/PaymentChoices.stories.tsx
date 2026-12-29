import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, within } from 'storybook/test';
import { PaymentChoices } from '../../src/features/community/Payment';
import { boostOffer, magnetOffer } from '../billing-fixtures';
import { failure } from '../mock-api';

const meta = {
  title: 'Community/PaymentChoices',
  component: PaymentChoices,
  args: { product: 'boost', offer: boostOffer, onDismiss: fn() },
  render: (args, { viewMode }) => (
    <PaymentChoices {...args} preview={viewMode === 'docs'} />
  ),
} satisfies Meta<typeof PaymentChoices>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Boost: Story = {
  parameters: { docs: { story: { inline: true } } },
};
export const MagnetMode: Story = {
  args: { product: 'magnet', offer: magnetOffer },
  parameters: { docs: { story: { inline: true } } },
};
export const ResumeCard: Story = {
  args: { offer: { ...boostOffer, pendingCurrency: 'USD' } },
};
export const ResumeUpi: Story = {
  args: {
    product: 'magnet',
    offer: { ...magnetOffer, pendingCurrency: 'INR' },
  },
};
export const CheckoutUnavailable: Story = {
  parameters: { scenario: { 'POST /billing/checkout/boost/USD': failure } },
  play: async ({ canvasElement, userEvent }) => {
    const canvas = within(canvasElement.ownerDocument.body);
    await userEvent.click(
      canvas.getByRole('button', { name: 'Pay $0.50 by card' }),
    );
    await expect(await canvas.findByRole('alert')).toHaveTextContent(
      failure.body.message,
    );
  },
};

export const MobileDark: Story = {
  args: { product: 'magnet', offer: magnetOffer },
  globals: { theme: 'dark', viewport: { value: 'mobile', isRotated: false } },
};
