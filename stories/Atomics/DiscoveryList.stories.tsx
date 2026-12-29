import type { Meta, StoryObj } from '@storybook/react-vite';
import { DiscoveryList } from '../../src/components/DiscoveryList';

const meta = {
  title: 'Atomics/DiscoveryList',
  component: DiscoveryList,
  args: { cards: ['Lake Tahoe', 'Monterey'] },
  render: (args) => (
    <DiscoveryList
      cards={args.cards.map((item, index) => (
        <article key={index} className="trip-card">
          {item}
        </article>
      ))}
    />
  ),
} satisfies Meta<typeof DiscoveryList>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Empty: Story = { args: { cards: [] } };
export const Single: Story = { args: { cards: ['Lake Tahoe'] } };
