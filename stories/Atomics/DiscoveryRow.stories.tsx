import type { Meta, StoryObj } from '@storybook/react-vite';
import { DiscoveryRow } from '../../src/components/DiscoveryRow';

const meta = {
  title: 'Atomics/DiscoveryRow',
  component: DiscoveryRow,
  args: { label: 'Upcoming plans', children: 'Sample plan' },
} satisfies Meta<typeof DiscoveryRow>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Carousel: Story = {
  args: { carousel: true },
  render: (args) => (
    <DiscoveryRow {...args}>
      {['Lake Tahoe', 'Monterey', 'Yosemite', 'Sonoma'].map((place) => (
        <article key={place} className="trip-card">
          {place}
        </article>
      ))}
    </DiscoveryRow>
  ),
};
export const Empty: Story = { args: { children: null } };
