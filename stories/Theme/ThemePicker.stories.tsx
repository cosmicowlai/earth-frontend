import { themeStorageKey } from '../../src/features/theme/theme';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { ThemePicker } from '../../src/features/theme/ThemePicker';

const meta = {
  title: 'Theme/ThemePicker',
  component: ThemePicker,
  decorators: [
    (Story) => (
      <div style={{ minHeight: 240 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ThemePicker>;
export default meta;
type Story = StoryObj<typeof meta>;

function themeFixture(value: string) {
  return () => {
    const previous = localStorage.getItem(themeStorageKey);
    localStorage.setItem(themeStorageKey, value);
    return () => {
      if (previous === null) localStorage.removeItem(themeStorageKey);
      else localStorage.setItem(themeStorageKey, previous);
    };
  };
}

export const Default: Story = { beforeEach: themeFixture('system') };
export const Light: Story = {
  beforeEach: themeFixture('light'),
  globals: { theme: 'light' },
};
export const Dark: Story = {
  beforeEach: themeFixture('dark'),
  globals: { theme: 'dark' },
};
