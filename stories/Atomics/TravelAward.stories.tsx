import type { Meta, StoryObj } from '@storybook/react-vite';
import { badge } from '../fixtures';
import { TravelAward } from '../../src/components/TravelAward';

const meta = {
  title: 'Atomics/TravelAward',
  component: TravelAward,
  args: { badge },
  decorators: [
    (Story) => (
      <div style={{ width: 96 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TravelAward>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const AnotherBadge: Story = { args: { badge: { id: 'first-stamp' } } };
