import type { Meta, StoryObj } from '@storybook/react-vite';
import { Icon } from '../../src/components/Icon';

const iconNames = [
  'warning',
  'clock',
  'check',
  'close',
  'edit',
  'ban',
  'flag',
  'trash',
  'smile',
  'reply',
  'unsend',
  'eye',
  'menu',
  'more',
  'settings',
  'filters',
  'wallet',
  'plane',
  'bike',
  'bus',
  'train',
  'verified',
  'search',
  'pin',
  'group',
  'road',
  'nature',
  'adventure',
  'calendar',
  'message',
  'add-person',
  'plus',
  'minus',
  'arrow',
  'back',
  'chevron',
  'bed',
  'food',
  'info',
  'discover',
  'user',
  'heart',
  'culture',
  'relaxed',
  'star',
  'stamp',
  'compass',
  'sparkles',
  'luggage',
  'globe',
] as const;

const meta = {
  title: 'Atomics/Icon',
  component: Icon,
  args: { name: 'globe', size: 24 },
  argTypes: { name: { control: 'select', options: iconNames } },
} satisfies Meta<typeof Icon>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Small: Story = { args: { size: 16 } };
export const Large: Story = { args: { size: 40 } };

export const Gallery: Story = {
  render: ({ size }) => (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))',
        gap: 16,
      }}
    >
      {iconNames.map((name) => (
        <div key={name}>
          <Icon name={name} size={size} /> <span>{name}</span>
        </div>
      ))}
    </div>
  ),
};
