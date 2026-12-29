import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import type { FixtureArgs } from '../story-utils';
import { city, resolvedLocation } from '../fixtures';
import { loading, failure } from '../mock-api';
import { controlled, clickElement } from '../story-utils';
import { CityPicker } from '../../src/features/community/CityPicker';

const meta = {
  title: 'Community/CityPicker',
  component: CityPicker,
  args: {
    apiData: {},
    city,
    location: resolvedLocation,
    countryCode: 'US',
    locating: false,
    error: '',
    onSelect: fn(),
    onLocate: fn(),
  },
  render: controlled(CityPicker, { onSelect: 'city' }),
} satisfies Meta<FixtureArgs<typeof CityPicker>>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Loading: Story = {
  play: clickElement('summary'),
  parameters: { scenario: { '/location/city-lists': loading } },
};
export const Error: Story = {
  play: clickElement('summary'),
  parameters: { scenario: { '/location/city-lists': failure } },
};
export const Empty: Story = {
  play: clickElement('summary'),
  parameters: {
    scenario: {
      '/location/city-lists': { body: { topCities: [], worldCities: [] } },
    },
  },
};
export const Locating: Story = {
  args: { locating: true },
  play: clickElement('summary'),
};
export const LocationDenied: Story = {
  play: clickElement('summary'),
  args: { error: 'Allow location access or choose a city.' },
};
export const Quickies: Story = { args: { activities: true } };
export const NoCity: Story = {
  args: { city: 'All', location: null, countryCode: null },
};
export const OpenPicker: Story = { play: clickElement('summary') };
