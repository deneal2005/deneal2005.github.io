// Renders the mark (src/lib/mark.ts) as every icon a browser or a phone asks for.
// Usage: npm run icons
import { mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { mark } from '../src/lib/mark.ts';

const paths = `<path fill="#ebe5d8" d="${mark.stem}"/><path fill="#b3231c" d="${mark.bowl}"/>`;

/** The mark on its dark ground. `fill` is how much of the tile it takes up, `radius` rounds the corners (0-0.5). */
const tile = (fill, radius = 0) => {
  const scale = fill;
  const offset = (mark.size * (1 - scale)) / 2;
  const n = (value) => +value.toFixed(3);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${mark.size} ${mark.size}"><rect width="${mark.size}" height="${mark.size}" rx="${n(mark.size * radius)}" fill="#0c0b0a"/><g transform="translate(${n(offset)} ${n(offset)}) scale(${n(scale)})">${paths}</g></svg>`;
};

const png = (svg, size) => sharp(Buffer.from(svg), { density: (72 * size) / mark.size }).resize(size, size).png({ compressionLevel: 9 });
const done = (file) => console.log(file);

await mkdir('public/icons', { recursive: true });

// Browser tab: the ground keeps the pale half visible on light tab bars.
const tab = tile(0.86, 0.16);
await writeFile('public/favicon.svg', `${tab}\n`);
done('public/favicon.svg');

// iOS cuts its own corners. Android's "maskable" icons may lose everything outside the middle 80%.
await png(tile(0.66), 180).toFile('public/apple-touch-icon.png');
done('public/apple-touch-icon.png');
for (const size of [192, 512]) {
  await png(tile(0.72, 0.16), size).toFile(`public/icons/icon-${size}.png`);
  done(`public/icons/icon-${size}.png`);
}
await png(tile(0.54), 512).toFile('public/icons/icon-maskable-512.png');
done('public/icons/icon-maskable-512.png');

// favicon.ico for whatever still asks for it: PNGs in a minimal ICO container.
const sizes = [16, 32, 48];
const images = await Promise.all(sizes.map((size) => png(tab, size).toBuffer()));
const head = Buffer.alloc(6 + 16 * sizes.length);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(sizes.length, 4);
let at = head.length;
sizes.forEach((size, i) => {
  const entry = 6 + 16 * i;
  head.writeUInt8(size, entry);
  head.writeUInt8(size, entry + 1);
  head.writeUInt16LE(1, entry + 4);
  head.writeUInt16LE(32, entry + 6);
  head.writeUInt32LE(images[i].length, entry + 8);
  head.writeUInt32LE(at, entry + 12);
  at += images[i].length;
});
await writeFile('public/favicon.ico', Buffer.concat([head, ...images]));
done('public/favicon.ico');
