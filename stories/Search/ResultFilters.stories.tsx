import { search } from '../fixtures';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import type { FixtureArgs } from '../story-utils';
import { controlled } from '../story-utils';
import { emptySearchOptions } from '../../src/features/search/search-options';
import { ResultFilters } from '../../src/features/search/ResultFilters';

const meta = {
  title: 'Search/ResultFilters',
  component: ResultFilters,
  args: {
    apiData: {},
    value: emptySearchOptions,
    children: 'Matching trips',
    onChange: fn(),
  },
  render: controlled(ResultFilters, { onChange: 'value' }),
} satisfies Meta<FixtureArgs<typeof ResultFilters>>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const BudgetAndCategories: Story = {
  args: {
    value: {
      ...search,
      minBudget: '50',
      maxBudget: '250',
      categories: ['Nature'],
      minRating: '4',
      mode: 'Train',
    },
  },
};
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile', isRotated: false } },
};
