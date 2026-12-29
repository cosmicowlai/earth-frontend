import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { photo, cover, peer, trip } from '../fixtures';
import { DiscoveryCard } from '../../src/components/DiscoveryCard';

const meta = {
  title: 'Atomics/DiscoveryCard',
  component: DiscoveryCard,
  args: {
    title: trip.title,
    location: trip.location,
    dateLabel: '12–13 June',
    publisherName: peer.name,
    avatarUrl: photo,
    photo: cover,
    badge: '5 spots left',
    distanceKm: 36,
    averageRating: 4.9,
    reviewCount: 8,
    onOpen: fn(),
    onProfile: fn(),
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 360 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DiscoveryCard>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Featured: Story = { args: { featured: true } };
export const FallbackCover: Story = {
  args: { photo: undefined, fallbackCover: 'nature', avatarUrl: null },
};
export const WomenOnly: Story = { args: { womenOnly: true } };
export const Unrated: Story = { args: { averageRating: null, reviewCount: 0 } };
