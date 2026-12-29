import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, waitFor, within } from 'storybook/test';
import { PlanBoostButton } from '../../src/features/community/PlanBoostButton';
import { boostOffer, checkoutRequired } from '../billing-fixtures';
import { failure, loading } from '../mock-api';

const path = '/trips/trip-1/boost';
const meta = {
  title: 'Community/PlanBoostButton',
  component: PlanBoostButton,
  args: { path, onBoosted: fn() },
} satisfies Meta<typeof PlanBoostButton>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Available: Story = {};
export const Loading: Story = { parameters: { scenario: { [path]: loading } } };
export const LoadFailed: Story = {
  parameters: { scenario: { [path]: failure } },
};
export const ActivationFailed: Story = {
  parameters: { scenario: { [`POST ${path}`]: failure } },
  play: async ({ canvas, userEvent }) => {
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: 'Boost' })).toBeEnabled(),
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Boost' }));
    await expect(await canvas.findByRole('alert')).toHaveTextContent(
      failure.body.message,
    );
  },
};
export const Activated: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: 'Boost' })).toBeEnabled(),
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Boost' }));
    await expect(
      await canvas.findByRole('button', { name: 'Boost active' }),
    ).toBeDisabled();
    await expect(args.onBoosted).toHaveBeenCalledTimes(1);
  },
};
export const PurchaseRequired: Story = {
  parameters: {
    scenario: {
      [`POST ${path}`]: checkoutRequired,
      'POST /billing/offers/boost': { body: boostOffer },
    },
  },
  play: async ({ canvas, canvasElement, userEvent }) => {
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: 'Boost' })).toBeEnabled(),
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Boost' }));
    await expect(
      await within(canvasElement.ownerDocument.body).findByRole('dialog', {
        name: 'Buy a Boost',
      }),
    ).toBeVisible();
  },
};
