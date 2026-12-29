import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import type { FixtureArgs } from '../story-utils';
import { city, search } from '../fixtures';
import { controlled } from '../story-utils';
import { emptySearchOptions } from '../../src/features/search/search-options';
import { DestinationSearch } from '../../src/features/search/DestinationSearch';

const meta = {
  title: 'Search/DestinationSearch',
  component: DestinationSearch,
  args: {
    apiData: {},
    destination: city,
    options: search,
    searchLabel: 'Find trips',
    onDestinationChange: fn(),
    onOptionsChange: fn(),
    onSearch: fn(),
  },
  render: controlled(DestinationSearch, {
    onDestinationChange: 'destination',
    onOptionsChange: 'options',
  }),
} satisfies Meta<FixtureArgs<typeof DestinationSearch>>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Empty: Story = {
  args: { destination: '', options: emptySearchOptions },
};
export const InvalidDates: Story = {
  args: { options: { ...search, from: search.to, to: search.from } },
};
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile', isRotated: false } },
};
