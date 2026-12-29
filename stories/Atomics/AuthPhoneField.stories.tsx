import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import type { FixtureArgs } from '../story-utils';
import { controlled } from '../story-utils';
import { AuthPhoneField } from '../../src/features/community/AuthPhoneField';

const meta = {
  title: 'Atomics/AuthPhoneField',
  component: AuthPhoneField,
  args: {
    apiData: {},
    busy: false,
    mobile: '',
    label: 'Mobile number',
    onChange: fn(),
  },
  render: controlled(AuthPhoneField, { onChange: 'mobile' }),
} satisfies Meta<FixtureArgs<typeof AuthPhoneField>>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const ValidNumber: Story = { args: { mobile: '+12025550123' } };
export const Busy: Story = { args: { busy: true } };
export const RegisteredNumber: Story = {
  args: { mobile: '+12025550123', registered: { value: '+12025550123' } },
};
