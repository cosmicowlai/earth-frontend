import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { ClampedText } from '../../src/features/community/ClampedText';

const longCopy =
  'We met at the trailhead and walked around the lake together. Everyone brought something to share at the picnic. The trip was relaxed, and we still had time to explore the village before heading home.';

const meta = {
  title: 'Atomics/ClampedText',
  component: ClampedText,
  args: { text: longCopy, lines: 2, onMore: fn() },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 320 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ClampedText>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Short: Story = { args: { text: 'An easy walk around the lake.' } };
export const WithoutMore: Story = { args: { onMore: undefined } };
export const ThreeLines: Story = { args: { lines: 3 } };
