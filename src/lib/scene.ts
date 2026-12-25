import type { ImageMetadata } from 'astro';
import manifest from '../assets/wall/layers.json';

/**
 * The rendered scene, as the page uses it. `npm run art` writes one image per layer
 * into src/assets/wall and notes where each crop sits in its frame (layers.json).
 * Two framings exist: `wide` (16:9) and `tall` (9:16, for upright screens).
 */
const files = import.meta.glob<{ default: ImageMetadata }>('../assets/wall/*.{avif,webp}', { eager: true });

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Shot {
  avif: string;
  webp: string;
  width: number;
  height: number;
  box: Box;
}

type Manifest = Record<string, Record<string, Box>>;

const file = (name: string) => {
  const found = files[`../assets/wall/${name}`];
  if (!found) throw new Error(`Missing src/assets/wall/${name}. Run "npm run art".`);
  return found.default;
};

/** One image of the set, e.g. shot('wide', 'titan'). `view` is its key in layers.json. */
export function shot(view: string, name: string, prefix = view): Shot {
  const avif = file(`${prefix}-${name}.avif`);
  const box = (manifest as Manifest)[view]?.[name] ?? { x: 0, y: 0, w: 100, h: 100 };
  return { avif: avif.src, webp: file(`${prefix}-${name}.webp`).src, width: avif.width, height: avif.height, box };
}

/** An image for CSS: AVIF where it is understood, WebP elsewhere. */
export const cssImage = (name: string) =>
  `image-set(url("${file(`${name}.avif`).src}") type("image/avif"), url("${file(`${name}.webp`).src}") type("image/webp"))`;

/** Where the wall is struck, in percent of the frame: the middle of the first crack. */
export const breach = (view: 'wide' | 'tall') => {
  const { x, y, w, h } = shot(view, 'crack1').box;
  return { x: x + w / 2, y: y + h / 2 };
};
