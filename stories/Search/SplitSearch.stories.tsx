import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import type { FixtureArgs } from '../story-utils';
import { city, search } from '../fixtures';
import { controlled } from '../story-utils';
import { emptySearchOptions } from '../../src/features/search/search-options';
import { SplitSearch } from '../../src/features/search/SplitSearch';

const meta = {
  title: 'Search/SplitSearch',
  component: SplitSearch,
  args: {
    apiData: {},
    place: city,
    options: search,
    searchLabel: 'Find trips',
    onPlaceChange: fn(),
    onOptionsChange: fn(),
  },
  render: controlled(SplitSearch, {
    onPlaceChange: 'place',
    onOptionsChange: 'options',
  }),
} satisfies Meta<FixtureArgs<typeof SplitSearch>>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Empty: Story = {
  args: { place: '', options: emptySearchOptions },
};
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile', isRotated: false } },
};
