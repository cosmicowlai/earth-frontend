import type { Meta, StoryObj } from '@storybook/react-vite';
import { clickElement } from '../story-utils';
import { MoreFilters } from '../../src/features/search/MoreFilters';

const meta = {
  title: 'Search/MoreFilters',
  component: MoreFilters,
  args: { children: 'Filter by distance or budget', focusRadius: false },
} satisfies Meta<typeof MoreFilters>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Open: Story = { play: clickElement('summary') };
export const FocusRadius: Story = { args: { focusRadius: true } };
