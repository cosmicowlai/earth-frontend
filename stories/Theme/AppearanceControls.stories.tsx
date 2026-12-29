import { userEvent } from 'storybook/test';
import { applyAppearance } from '../../src/features/theme/appearance';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { AppearanceControls } from '../../src/features/theme/AppearanceControls';

const meta = {
  title: 'Theme/AppearanceControls',
  component: AppearanceControls,
} satisfies Meta<typeof AppearanceControls>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Dark: Story = { globals: { theme: 'dark' } };

export const CustomPalette: Story = {
  beforeEach: () => {
    applyAppearance({
      primary: '#134E4A',
      secondary: '#F4F0E8',
      tertiary: '#994529',
    });
    return () => applyAppearance({});
  },
};
export const InvalidHex: Story = {
  play: async ({ canvas }) => {
    const input = canvas.getByRole('textbox', { name: 'Primary hex code' });
    await userEvent.clear(input);
    await userEvent.type(input, 'invalid');
  },
};
