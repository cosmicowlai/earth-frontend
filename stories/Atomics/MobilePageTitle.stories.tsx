import { useState, type ComponentProps } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { MobilePageTitle } from '../../src/components/MobilePageTitle';

const meta = {
  title: 'Atomics/MobilePageTitle',
  component: MobilePageTitle,
  globals: { viewport: { value: 'mobile', isRotated: false } },
  args: { title: 'Messages' },
  parameters: { layout: 'padded' },
} satisfies Meta<typeof MobilePageTitle>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const LongTitle: Story = {
  args: { title: 'Explore weekend plans and activities' },
};

function PortalTitle(args: ComponentProps<typeof MobilePageTitle>) {
  const [slot, setSlot] = useState<HTMLDivElement | null>(null);
  return (
    <>
      <div ref={setSlot} />
      <MobilePageTitle {...args} slot={slot} />
    </>
  );
}
export const InHeaderSlot: Story = { render: PortalTitle };
export const WaitingForSlot: Story = { args: { slot: null } };
