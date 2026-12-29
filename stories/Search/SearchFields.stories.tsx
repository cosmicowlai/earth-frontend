import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import type { FixtureArgs } from '../story-utils';
import { city, search } from '../fixtures';
import { controlled } from '../story-utils';
import { emptySearchOptions } from '../../src/features/search/search-options';
import { SearchFields } from '../../src/features/search/SearchFields';

const meta = {
  title: 'Search/SearchFields',
  component: SearchFields,
  args: {
    apiData: {},
    id: 'search',
    destination: city,
    options: search,
    onDestinationChange: fn(),
    onOptionsChange: fn(),
  },
  render: controlled(SearchFields, {
    onDestinationChange: 'destination',
    onOptionsChange: 'options',
  }),
} satisfies Meta<FixtureArgs<typeof SearchFields>>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Required: Story = {
  args: { required: true, destination: '', options: emptySearchOptions },
};
