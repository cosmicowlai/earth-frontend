import type { Meta, StoryObj } from '@storybook/react-vite';
import { useArgs } from 'storybook/preview-api';
import { fn, userEvent } from 'storybook/test';
import type { FixtureArgs } from '../story-utils';
import { CityInput } from '../../src/components/CityInput';

type Args = FixtureArgs<typeof CityInput>;

function CityInputStory({ apiData, ...args }: Args) {
  const [, update] = useArgs<Args>();
  return (
    <CityInput
      {...args}
      key={JSON.stringify(apiData)}
      onValueChange={(value) => {
        args.onValueChange?.(value);
        update({ value });
      }}
    />
  );
}

const meta = {
  title: 'Atomics/CityInput',
  component: CityInput,
  render: CityInputStory,
  args: {
    apiData: {},
    placeholder: 'Search for a city',
    value: '',
    onValueChange: fn(),
  },
} satisfies Meta<FixtureArgs<typeof CityInput>>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithCountry: Story = {
  args: { includeCountry: true, value: 'San Francisco' },
};
export const Disabled: Story = { args: { disabled: true } };
export const Required: Story = { args: { required: true } };
export const Suggestions: Story = {
  play: async ({ canvasElement }) => {
    const input = canvasElement.querySelector('input');
    if (input) await userEvent.type(input, 'San');
  },
};
export const NoMatches: Story = {
  args: { value: 'Unknown place' },
  parameters: { scenario: { '/location/cities': { body: [] } } },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('textbox'));
  },
};

export const LoadingSuggestions: Story = {
  ...Suggestions,
  parameters: { scenario: { '/location/cities': { delay: 60_000 } } },
};

export const SearchError: Story = {
  ...Suggestions,
  parameters: { scenario: { '/location/cities': { status: 503 } } },
};
