import type { Meta, StoryObj } from '@storybook/react-vite';
import { billingStoryUrl, boostOffer, magnetOffer } from '../billing-fixtures';

function HostedCheckout({
  product,
  currency,
}: {
  product: 'boost' | 'magnet';
  currency: 'USD' | 'INR';
}) {
  const offer = product === 'boost' ? boostOffer : magnetOffer;
  const price =
    currency === 'USD'
      ? `$${(offer.usdAmount / 100).toFixed(2)}`
      : `₹${(offer.inrAmount / 100).toFixed(2)}`;
  return (
    <div className="settings-page">
      <section className="settings-card" aria-label="Simulated checkout">
        <h2>Simulated checkout</h2>
        <p>
          {product === 'boost' ? 'One Boost' : '30 days of Magnet mode'} ·{' '}
          {price}
        </p>
        <p>
          {currency === 'USD' ? 'Card payment' : 'UPI or card payment'}. No
          payment details are collected.
        </p>
        <div className="trip-connect-buttons">
          <a
            className="trip-primary"
            href={billingStoryUrl(`paymentreturn--${product}-confirmed`)}
          >
            Simulate successful payment
          </a>
          <a
            className="trip-secondary"
            href={billingStoryUrl('paymentreturn--pending')}
          >
            Simulate pending payment
          </a>
          <a
            className="text-button"
            href={billingStoryUrl('paymentreturn--expired-or-cancelled')}
          >
            Cancel checkout
          </a>
        </div>
      </section>
    </div>
  );
}

const meta = {
  title: 'Community/HostedCheckout',
  component: HostedCheckout,
  args: { product: 'boost', currency: 'USD' },
} satisfies Meta<typeof HostedCheckout>;
export default meta;
type Story = StoryObj<typeof meta>;

export const BoostCard: Story = {};
export const BoostUpi: Story = { args: { currency: 'INR' } };
export const MagnetCard: Story = { args: { product: 'magnet' } };
export const MagnetUpi: Story = {
  args: { product: 'magnet', currency: 'INR' },
};
