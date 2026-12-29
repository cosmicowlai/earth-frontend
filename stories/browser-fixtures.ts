import { photo } from './fixtures';

export type CameraState = 'denied' | 'unavailable' | 'waiting' | 'preview';

export function setStoryDevices(camera: CameraState) {
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition = (callback) => {
      callback({
        timestamp: Date.now(),
        coords: {
          latitude: 37.8,
          longitude: -122.4,
          accuracy: 1000,
          altitude: null,
          altitudeAccuracy: null,
          heading: null,
          speed: null,
          toJSON: () => ({ latitude: 37.8, longitude: -122.4 }),
        },
        toJSON: () => ({}),
      });
    };
  }
  if (!navigator.mediaDevices) return;
  navigator.mediaDevices.getUserMedia = async () => {
    if (camera === 'waiting') return new Promise<MediaStream>(() => {});
    if (camera === 'unavailable')
      throw new DOMException('No story camera', 'NotFoundError');
    if (camera === 'denied')
      throw new DOMException('Story camera denied', 'NotAllowedError');

    const image = new Image();
    image.src = photo;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 320;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Story camera preview requires a canvas.');
    const stream = canvas.captureStream(12);
    const draw = () => context.drawImage(image, 0, 0, 320, 320);
    draw();
    const interval = window.setInterval(() => {
      if (stream.getVideoTracks().some((track) => track.readyState === 'live'))
        draw();
      else window.clearInterval(interval);
    }, 100);
    return stream;
  };
}
