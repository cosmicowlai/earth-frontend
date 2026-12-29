import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { cities } from '../fixtures';
import { CityPickerRow } from '../../src/features/community/CityPicker';

const meta = {
  title: 'Subcomponents/Community/CityPickerRow',
  component: CityPickerRow,
  args: {
    item: cities[0]!,
    selected: false,
    subtitle: 'California, United States',
    onSelect: fn(),
  },
} satisfies Meta<typeof CityPickerRow>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Selected: Story = { args: { selected: true } };
export const WithoutSubtitle: Story = { args: { subtitle: null } };
