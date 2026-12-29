import { readFile } from 'node:fs/promises';
import sharp from 'sharp';

const manifest =
  process.argv[2] || 'output/imagegen/oil-event-cover-sources.json';
const entries = JSON.parse(await readFile(manifest, 'utf8'));
const tiles = [];
for (const [index, { key }] of entries.entries()) {
  const base = `public/images/event-covers/${key}`;
  const metadata = await sharp(`${base}-animated.webp`, {
    animated: true,
  }).metadata();
  if (
    !(metadata.pages > 1) ||
    metadata.loop !== 0 ||
    metadata.delay.reduce((sum, duration) => sum + duration, 0) !== 5760
  ) {
    throw new Error(`Invalid animation: ${key}`);
  }
  tiles.push({
    input: await sharp(`${base}.webp`).resize(256, 128).toBuffer(),
    left: (index % 4) * 256,
    top: Math.floor(index / 4) * 128,
  });
}
await sharp({
  create: {
    width: 1024,
    height: Math.ceil(entries.length / 4) * 128,
    channels: 3,
    background: '#fffbf5',
  },
})
  .composite(tiles)
  .webp({ quality: 85 })
  .toFile('output/imagegen/oil-event-covers-preview.webp');
console.log(
  `Validated ${entries.length} animated covers and saved the oil painting preview.`,
);
