import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import { WomenOnlyChoice } from '../../src/components/WomenOnlyChoice';

const meta = {
  title: 'Atomics/WomenOnlyChoice',
  component: WomenOnlyChoice,
  args: { selected: false, disabled: false, onToggle: fn() },
} satisfies Meta<typeof WomenOnlyChoice>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Available: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Women only' }));
    await expect(args.onToggle).toHaveBeenCalledTimes(1);
  },
};
export const Selected: Story = { args: { selected: true } };
export const Disabled: Story = { args: { disabled: true } };
