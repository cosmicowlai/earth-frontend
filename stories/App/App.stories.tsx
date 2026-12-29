import type { Meta, StoryObj } from '@storybook/react-vite';
import type { FixtureArgs } from '../story-utils';
import { failure } from '../mock-api';
import { clickElement } from '../story-utils';
import { App } from '../../src/App';

const meta = {
  title: 'App/App',
  component: App,
  args: { apiData: {} },
  parameters: { layout: 'fullscreen' },
} satisfies Meta<FixtureArgs<typeof App>>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Guest: Story = { parameters: { guest: true } };
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile', isRotated: false } },
};
export const DiscoverError: Story = {
  parameters: { scenario: { '/trips/nearby': failure, '/trips': failure } },
};
export const Messages: Story = {
  play: clickElement('.desktop-nav button', 'Messages'),
};
export const Plans: Story = {
  play: clickElement('.desktop-nav button', 'Plans'),
};
