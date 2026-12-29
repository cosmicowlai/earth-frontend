import { readFile, mkdir, stat } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const manifestPath = process.argv[2];
if (!manifestPath)
  throw new Error(
    'Provide a JSON array of { key, source } generated illustrations.',
  );
const entries = JSON.parse(await readFile(manifestPath, 'utf8'));
const force = process.argv.includes('--force');
const output = path.resolve('public/images/event-covers');
await mkdir(output, { recursive: true });
for (const { key, source } of entries) {
  if (!/^[a-z]+$/.test(key)) throw new Error('Invalid asset key');
  const still = path.join(output, `${key}.webp`);
  const animated = path.join(output, `${key}-animated.webp`);
  if (
    !force &&
    (await stat(animated).then(
      () => true,
      () => false,
    ))
  )
    continue;
  await sharp(source)
    .resize(960, 480, { fit: 'cover' })
    .webp({ quality: 82 })
    .toFile(still);
  const frameCount = 32,
    width = 640,
    height = 320;
  const frames = [];
  for (let frame = 0; frame < frameCount; frame++) {
    const phase = (frame / frameCount) * Math.PI * 2;
    const zoom = 1.04 + 0.015 * Math.cos(phase);
    const scaledWidth = Math.ceil((width * zoom) / 2) * 2;
    const scaledHeight = Math.ceil((height * zoom) / 2) * 2;
    const left = Math.round((scaledWidth - width) / 2 + Math.sin(phase) * 4);
    const top = Math.round((scaledHeight - height) / 2 + Math.cos(phase) * 2);
    frames.push(
      await sharp(source)
        .resize(scaledWidth, scaledHeight, { fit: 'cover' })
        .extract({ left, top, width, height })
        .removeAlpha()
        .raw()
        .toBuffer(),
    );
  }
  await sharp(Buffer.concat(frames), {
    raw: {
      width,
      height: height * frameCount,
      channels: 3,
      pageHeight: height,
    },
  })
    .webp({
      quality: 68,
      effort: 3,
      loop: 0,
      delay: Array(frameCount).fill(180),
    })
    .toFile(animated);
  console.log(`Built ${key}: animated WebP + reduced-motion still`);
}
