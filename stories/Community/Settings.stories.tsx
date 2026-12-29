import { preferences } from '../fixtures';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, waitFor, within } from 'storybook/test';
import { checkoutRequired, magnetOffer } from '../billing-fixtures';
import type { FixtureArgs } from '../story-utils';
import { peer } from '../fixtures';
import { loading, failure } from '../mock-api';
import { Settings } from '../../src/features/community/Settings';

const meta = {
  title: 'Community/Settings',
  component: Settings,
  args: {
    apiData: {},
    onBack: fn(),
    onProfile: fn(),
    onChanged: fn(),
    onDeleted: fn(),
  },
} satisfies Meta<FixtureArgs<typeof Settings>>;
export default meta;
type Story = StoryObj<typeof meta> & {
  args?: { apiData?: Record<string, unknown> };
};

export const Default: Story = {};
export const Loading: Story = {
  parameters: { scenario: { '/settings': loading } },
};
export const Error: Story = {
  parameters: { scenario: { '/settings': failure } },
};
export const Guest: Story = { parameters: { guest: true } };
export const CheckingSession: Story = {
  parameters: { authReady: false, guest: true },
};
export const BlockedTravelers: Story = {
  parameters: { scenario: { '/settings/blocks': { body: [peer] } } },
};
export const PrivacyOptions: Story = {
  parameters: {
    scenario: {
      '/settings': {
        body: {
          ...preferences,
          profilePicture: false,
          location: false,
          lastSeen: false,
        },
      },
    },
  },
};
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile', isRotated: false } },
};

export const EditableContent: Story = {
  args: { apiData: { '/settings': preferences } },
};

export const MagnetEnabled: Story = {
  parameters: {
    scenario: { '/settings': { body: { ...preferences, magnetMode: true } } },
  },
};

export const MagnetPurchaseRequired: Story = {
  parameters: {
    scenario: {
      'POST /settings': checkoutRequired,
      'POST /billing/offers/magnet': { body: magnetOffer },
    },
  },
  play: async ({ canvas, canvasElement, userEvent }) => {
    const magnet = await canvas.findByRole('switch', { name: /magnet mode/i });
    await waitFor(() => expect(magnet).toBeEnabled());
    await userEvent.click(magnet);
    await expect(
      await within(canvasElement.ownerDocument.body).findByRole('dialog', {
        name: 'Buy Magnet mode',
      }),
    ).toBeVisible();
    await expect(magnet).not.toBeChecked();
  },
};

export const PurchaseHistory: Story = {
  parameters: {
    scenario: {
      '/settings': { body: { ...preferences, magnetMode: true } },
      '/billing/purchases': {
        body: {
          magnetAccessStatus: 'active',
          magnetValidUntil: Date.now() + 27 * 86_400_000,
          purchases: [
            {
              id: 'boost-1',
              product: 'boost',
              currency: 'USD',
              amount: 50,
              purchasedAt: Date.now(),
              validUntil: null,
              usedAt: Date.now(),
            },
            {
              id: 'magnet-1',
              product: 'magnet',
              currency: 'INR',
              amount: 34000,
              purchasedAt: Date.now() - 3 * 86_400_000,
              validUntil: Date.now() + 27 * 86_400_000,
              usedAt: null,
            },
          ],
        },
      },
    },
  },
  play: async ({ canvas, canvasElement, userEvent }) => {
    const payments = within(canvas.getByRole('region', { name: /^Payments$/ }));
    await userEvent.click(payments.getByRole('button', { name: 'Purchases' }));
    const dialog = await within(canvasElement.ownerDocument.body).findByRole(
      'dialog',
      { name: 'Purchases' },
    );
    await expect(await within(dialog).findByText('$0.50')).toBeVisible();
  },
};

export const MagnetLocationOff: Story = {
  parameters: {
    scenario: {
      '/settings': { body: { ...preferences, location: false } },
    },
  },
};
export const MagnetUnlimited: Story = {
  parameters: {
    scenario: {
      '/billing/purchases': {
        body: {
          magnetAccessStatus: 'unlimited',
          magnetValidUntil: null,
          purchases: [],
        },
      },
    },
  },
};
export const MagnetUnavailable: Story = {
  parameters: {
    scenario: {
      '/billing/purchases': {
        body: {
          magnetAccessStatus: 'disabled',
          magnetValidUntil: null,
          purchases: [],
        },
      },
    },
  },
};
