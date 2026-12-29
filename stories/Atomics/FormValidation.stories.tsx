import type { Meta, StoryObj } from '@storybook/react-vite';
import { useInlineValidation } from '../../src/components/useInlineValidation';
import { clickElement } from '../story-utils';

function ValidationExample({
  label,
  placeholder,
  disabled,
}: {
  label: string;
  placeholder: string;
  disabled: boolean;
}) {
  const validation = useInlineValidation();
  return (
    <form
      className="trip-form"
      noValidate
      onInput={validation.onInput}
      onSubmit={(event) => {
        event.preventDefault();
        validation.validate(event.currentTarget);
      }}
    >
      <label>
        {label}
        <input
          name="title"
          placeholder={placeholder}
          required
          minLength={3}
          disabled={disabled}
          {...validation.props('title')}
        />
      </label>
      {validation.message('title')}
      <button className="trip-primary" type="submit" disabled={disabled}>
        Continue
      </button>
    </form>
  );
}

const meta = {
  title: 'Atomics/Form validation',
  component: ValidationExample,
  args: { label: 'Title', placeholder: 'Weekend plans', disabled: false },
} satisfies Meta<typeof ValidationExample>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const RequiredError: Story = {
  play: clickElement('button', 'Continue'),
};
export const Disabled: Story = { args: { disabled: true } };
