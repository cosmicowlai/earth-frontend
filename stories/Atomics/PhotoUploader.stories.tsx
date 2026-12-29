import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn, userEvent } from 'storybook/test';
import { useState } from 'react';
import { useArgs } from 'storybook/preview-api';
import type { FixtureArgs } from '../story-utils';
import { photo, cover } from '../fixtures';
import { PhotoUploader } from '../../src/components/PhotoUploader';

const meta = {
  title: 'Atomics/PhotoUploader',
  component: PhotoUploader,
  args: {
    apiData: {},
    id: 'story-photos',
    label: 'Trip photos',
    description: 'Add up to six photos.',
    photos: [],
    busy: false,
    uploading: false,
    setPhotos: fn(),
    setUploading: fn(),
    setError: fn(),
  },
  render: function UploadStory(args) {
    const [, update] = useArgs<typeof args>();
    const [error, setError] = useState('');
    return (
      <>
        <PhotoUploader
          {...args}
          setPhotos={(value) => {
            args.setPhotos(value);
            update({
              photos: typeof value === 'function' ? value(args.photos) : value,
            });
          }}
          setError={(message) => {
            args.setError(message);
            setError(message);
          }}
          setUploading={(uploading) => {
            args.setUploading(uploading);
            update({ uploading });
          }}
        />
        {error && (
          <p role="alert" className="trip-error">
            {error}
          </p>
        )}
      </>
    );
  },
} satisfies Meta<FixtureArgs<typeof PhotoUploader>>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithPhotos: Story = { args: { photos: [cover, photo] } };
export const Uploading: Story = { args: { uploading: true } };
export const Busy: Story = { args: { busy: true } };
export const AtLimit: Story = {
  args: {
    photos: Array.from(
      { length: 6 },
      (_, index) => `${cover}?preview=${index}`,
    ),
  },
};

async function uploadFixture({
  canvasElement,
}: {
  canvasElement: HTMLElement;
}) {
  const input =
    canvasElement.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) throw new Error('Photo input is unavailable.');
  const blob = await (await fetch(photo)).blob();
  await userEvent.upload(
    input,
    new File([blob], 'storybook-photo.webp', { type: 'image/webp' }),
  );
}
export const AwaitingReview: Story = {
  parameters: {
    scenario: { 'POST /photos': { body: { url: photo, status: 'pending' } } },
  },
  play: uploadFixture,
};
export const UploadError: Story = {
  parameters: {
    scenario: {
      'POST /photos': {
        status: 503,
        body: { message: 'Could not upload this photo.' },
      },
    },
  },
  play: uploadFixture,
};
