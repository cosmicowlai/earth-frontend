import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import type { FixtureArgs } from '../story-utils';
import { deviceLocation } from '../fixtures';
import { loading, failure } from '../mock-api';
import { AroundYou } from '../../src/features/community/AroundYou';

const meta = {
  title: 'Community/AroundYou',
  component: AroundYou,
  args: {
    apiData: {},
    resource: 'trips',
    deviceLocation,
    mobileLayout: false,
    refresh: 0,
    emptyContent: 'No plans are nearby.',
    renderCard: (plan: unknown) => (
      <article className="trip-card">
        {(plan as { title: string }).title}
      </article>
    ),
    onSeeAll: fn(),
    onExpandSearch: fn(),
  },
} satisfies Meta<FixtureArgs<typeof AroundYou>>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Loading: Story = {
  parameters: { scenario: { '/trips': loading } },
};
export const Error: Story = { parameters: { scenario: { '/trips': failure } } };
export const Empty: Story = {
  parameters: { scenario: { '/trips': { body: [] } } },
};
export const Quickies: Story = { args: { resource: 'quickies' } };
export const HiddenWhenEmpty: Story = {
  args: { hideWhenEmpty: true },
  parameters: { scenario: { '/trips': { body: [] } } },
};
export const NoLocation: Story = {
  args: {
    deviceLocation: {
      ...deviceLocation,
      city: 'All',
      coordinates: undefined,
      location: null,
    },
  },
};
export const Mobile: Story = {
  args: { mobileLayout: true },
  globals: { viewport: { value: 'mobile', isRotated: false } },
};
