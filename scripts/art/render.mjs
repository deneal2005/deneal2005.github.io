// Renders the opening scene and the closing one, layer by layer, from the shaders in glsl/.
//
//   npm run art                         everything, at full size (about half an hour on four cores)
//   npm run art -- wide/titan tall/sky  only these layers
//   npm run art -- --draft              everything small and rough, for judging a change
//
// Every layer goes through one camera, so the page can stack them back into the picture and
// move them apart with nothing but transforms and opacity. Results are cached by shader source
// in node_modules/.cache/art, so only what changed is rendered again. The encoded files and
// layers.json (where each crop sits in its frame) land in src/assets/wall and are committed;
// builds never run this.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { openRenderer, sourceOf } from './gl.mjs';
import { SIGN } from './sign.mjs';
import { ash, beam } from './sprites.mjs';

const args = process.argv.slice(2);
const draft = args.includes('--draft');
const only = args.filter((a) => !a.startsWith('--'));
const path = (p) => fileURLToPath(new URL(p, import.meta.url));
const CACHE = path('../../node_modules/.cache/art/');
const OUT = draft ? path('../../node_modules/.cache/art/draft/') : path('../../src/assets/wall/');
mkdirSync(CACHE, { recursive: true });
mkdirSync(OUT, { recursive: true });

/** Rendered larger than needed, then scaled down: that is the antialiasing. */
const OVERSAMPLE = draft ? 1 : 1.5;
const SCALE = draft ? 0.4 : 1;

const scene = {
  sky: { file: 'sky.glsl', opaque: true, q: 72 },
  // `cut`: nothing below this height ever shows, because the wall stands in front of it
  titan: { file: 'titan.glsl', define: { LIT: 0, EYES: 0 }, q: 64, cut: 0.62 },
  lit: { file: 'titan.glsl', define: { LIT: 1, EYES: 0 }, q: 62, cut: 0.62 },
  eyes: { file: 'titan.glsl', define: { LIT: 0, EYES: 1 }, q: 60 },
  depth: { file: 'depth.glsl', q: 55 },
  hand: { file: 'hand.glsl', define: { FRONT: 0 }, q: 62, cut: 0.72 },
  fingers: { file: 'hand.glsl', define: { FRONT: 1 }, q: 62 },
  wall: { file: 'wall.glsl', define: { BROKEN: 1 }, sign: true, q: 60 },
  whole: { file: 'wall.glsl', define: { BROKEN: 0 }, sign: true, hidden: true },
  crack1: { file: 'cracks.glsl', define: { REACH: '1.1' }, q: 55 },
  crack2: { file: 'cracks.glsl', define: { REACH: '2.2' }, q: 55 },
  crack3: { file: 'cracks.glsl', define: { REACH: '4.2' }, hidden: true },
};

const VIEWS = {
  wide: { width: 2400, height: 1350, define: { PORTRAIT: 0 }, layers: scene },
  tall: { width: 1080, height: 1920, define: { PORTRAIT: 1 }, layers: scene },
  beyond: {
    width: 2400, height: 1280, define: { PORTRAIT: 0 },
    layers: { wide: { file: 'beyond.glsl', opaque: true, q: 56, define: { MOUNTAIN: '-.110' }, uniforms: { uEye: [2.70, 2.50, -4.9], uAim: [3.62, 3.02, 0], uLens: 1.60, uWho: [2.06, 1.725, -0.66], uWhoSize: 1.75 } } },
  },
  'beyond-tall': {
    width: 1080, height: 1512, define: { PORTRAIT: 0 },
    layers: { tall: { file: 'beyond.glsl', opaque: true, q: 56, define: { MOUNTAIN: '-.085' }, uniforms: { uEye: [2.42, 2.46, -4.9], uAim: [2.05, 1.95, 0], uLens: 2.0, uWho: [1.98, 1.725, -0.66], uWhoSize: 1.75 } } },
  },
  sheet: {
    width: 1440, height: 480, define: { PORTRAIT: 0 },
    layers: { dust: { file: 'dust.glsl', q: 46, uniforms: { uCols: 3, uRows: 1 }, whole: true } },
  },
  'sheet-debris': {
    width: 1280, height: 640, define: { PORTRAIT: 0 },
    layers: { debris: { file: 'debris.glsl', q: 52, uniforms: { uCols: 4, uRows: 2 }, whole: true } },
  },
  // the personnel file in Sector 02
  'sheet-paper': {
    width: 1080, height: 1320, define: {},
    layers: { paper: { file: 'paper.glsl', q: 58, whole: true } },
  },
};

const wanted = (id) => !only.length || only.some((o) => id === o || id.startsWith(`${o}/`));

let renderer, signed;
const programs = new Map();

async function render(view, layer, size, crop) {
  renderer ??= await openRenderer();
  if (layer.sign && !signed) signed = await renderer.texture('uSign', SIGN.width, SIGN.height, SIGN.draw);
  const define = { SS: 1, ...view.define, ...layer.define };
  const key = layer.file + JSON.stringify(define);
  if (!programs.has(key)) programs.set(key, await renderer.program(layer.file, define));
  return renderer.render(programs.get(key), { ...size, crop, uniforms: layer.uniforms });
}

/** The box around everything visible, in pixels. */
function bounds({ data, info }, threshold = 3) {
  let x0 = info.width, y0 = info.height, x1 = -1, y1 = -1;
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
    if (data[(y * info.width + x) * 4 + 3] <= threshold) continue;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  return x1 < 0 ? null : { x: x0, y: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 };
}

/** A finished layer at output size, with its position in the frame. From the cache when nothing changed. */
async function layerOf(viewName, name) {
  const view = VIEWS[viewName], layer = view.layers[name];
  const width = Math.round(view.width * SCALE), height = Math.round(view.height * SCALE);
  const id = createHash('sha1').update(JSON.stringify([
    sourceOf(layer.file), view.define, layer.define, layer.uniforms, width, height, OVERSAMPLE, layer.sign && SIGN.draw,
  ])).digest('hex').slice(0, 16);
  const file = `${CACHE}${id}.png`, note = `${CACHE}${id}.json`;
  if (!existsSync(file) || !existsSync(note)) {
    const started = Date.now();
    const full = { width: Math.round(width * OVERSAMPLE), height: Math.round(height * OVERSAMPLE) };
    // a small pass first, to learn where the layer is; then only that window at full size
    let box = { x: 0, y: 0, width, height };
    if (!layer.opaque && !layer.whole) {
      const tiny = { width: Math.round(width / 6), height: Math.round(height / 6) };
      const found = bounds(await render(view, layer, tiny));
      if (!found) throw new Error(`${viewName}/${name} is empty.`);
      const x = Math.max(0, (found.x - 2) * 6), y = Math.max(0, (found.y - 2) * 6);
      box = { x, y, width: Math.min(width - x, (found.width + 4) * 6), height: Math.min(height - y, (found.height + 4) * 6) };
      // window edges that fall on whole pixels in both sizes
      for (const [a, b] of [['x', 'width'], ['y', 'height']]) { const end = box[a] + box[b]; box[a] -= box[a] % 2; box[b] = end - box[a]; box[b] -= box[b] % 2; }
    }
    const crop = { x: box.x * OVERSAMPLE, y: box.y * OVERSAMPLE, width: box.width * OVERSAMPLE, height: box.height * OVERSAMPLE };
    const image = await render(view, layer, full, crop);
    await sharp(image.data, { raw: image.info }).resize(box.width, box.height, { kernel: 'lanczos3', fit: 'fill' }).png().toFile(file);
    writeFileSync(note, JSON.stringify(box));
    console.log(`${viewName}/${name}  ${box.width}×${box.height}  ${((Date.now() - started) / 1000).toFixed(0)} s`);
  }
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, info, box: JSON.parse(readFileSync(note, 'utf8')) };
}

/** Same frame, two states: what has to lie on top of `after` to show `before`. */
function difference(before, after, frame) {
  const out = Buffer.alloc(frame.width * frame.height * 4), mask = new Float32Array(frame.width * frame.height);
  const at = (layer, x, y) => {
    const u = x - layer.box.x, v = y - layer.box.y;
    return u < 0 || v < 0 || u >= layer.info.width || v >= layer.info.height ? -1 : (v * layer.info.width + u) * 4;
  };
  for (let y = 0; y < frame.height; y++) for (let x = 0; x < frame.width; x++) {
    const a = at(before, x, y), b = at(after, x, y);
    if (a < 0) continue;
    let d = 0;
    for (let c = 0; c < 4; c++) d = Math.max(d, Math.abs(before.data[a + c] - (b < 0 ? 0 : after.data[b + c])));
    mask[y * frame.width + x] = d > 5 ? 1 : 0;
  }
  // grow and soften the mask so no seam shows
  const R = 3, soft = new Float32Array(mask.length);
  for (let y = R; y < frame.height - R; y++) for (let x = R; x < frame.width - R; x++) {
    let s = 0;
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) s = Math.max(s, mask[(y + j) * frame.width + x + i] * (1 - Math.hypot(i, j) / (R + 1.5)));
    soft[y * frame.width + x] = Math.min(1, s * 1.6);
  }
  for (let y = 0; y < frame.height; y++) for (let x = 0; x < frame.width; x++) {
    const k = y * frame.width + x, a = at(before, x, y);
    if (!soft[k] || a < 0) continue;
    for (let c = 0; c < 3; c++) out[k * 4 + c] = before.data[a + c];
    out[k * 4 + 3] = Math.round(before.data[a + 3] * soft[k]);
  }
  return { layer: { data: out, info: { ...frame, channels: 4 }, box: { x: 0, y: 0, ...frame } }, mask: soft };
}

/** Splits a layer along a mask: the part inside it, and the rest. */
function split(layer, mask, frame) {
  const inside = Buffer.from(layer.data), outside = Buffer.from(layer.data);
  for (let y = 0; y < layer.info.height; y++) for (let x = 0; x < layer.info.width; x++) {
    const i = (y * layer.info.width + x) * 4 + 3, m = mask[(y + layer.box.y) * frame.width + x + layer.box.x];
    inside[i] = Math.round(inside[i] * m);
    outside[i] = Math.round(outside[i] * (1 - m));
  }
  return [{ ...layer, data: inside }, { ...layer, data: outside }];
}

/** Drops everything under `line`, with a short fade so no edge shows while the layer moves. */
function below(layer, line) {
  const rows = Math.min(layer.info.height, line - layer.box.y), { width } = layer.info, fade = 24;
  const data = Buffer.from(layer.data.subarray(0, rows * width * 4));
  for (let y = Math.max(0, rows - fade); y < rows; y++) for (let x = 0; x < width; x++) data[(y * width + x) * 4 + 3] *= (rows - y) / fade;
  return { data, info: { ...layer.info, height: rows }, box: { ...layer.box, height: rows } };
}

const round = (n) => Math.round(n * 10000) / 10000;

/** Notes where a layer sits, straight away, so an interrupted run leaves files and positions in step. */
function place(viewName, name, box) {
  const file = `${OUT}layers.json`;
  const manifest = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  (manifest[viewName] ??= {})[name] = box;
  writeFileSync(file, `${JSON.stringify(manifest, null, 2)}\n`);
}

async function save(viewName, name, layer, frame, { q, opaque, whole, cut }) {
  if (cut) layer = below(layer, Math.round(frame.height * cut));
  let image = sharp(layer.data, { raw: { ...layer.info, channels: 4 } });
  let box = layer.box;
  if (!opaque && !whole) {
    const tight = bounds(layer);
    if (!tight) return;
    image = image.extract({ left: tight.x, top: tight.y, width: tight.width, height: tight.height });
    box = { x: box.x + tight.x, y: box.y + tight.y, width: tight.width, height: tight.height };
  }
  if (opaque) image = image.removeAlpha();
  const base = `${OUT}${viewName.replace(/^(beyond|sheet)-.*/, '$1')}-${name}`;
  const buffer = await image.png().toBuffer();
  const avif = await sharp(buffer).avif({ quality: q, effort: draft ? 2 : 6, chromaSubsampling: '4:4:4' }).toFile(`${base}.avif`);
  // for the few browsers without AVIF: smaller, still good
  const webp = await sharp(buffer).resize(Math.round(box.width * 0.62)).webp({ quality: 74, alphaQuality: 82, effort: 5 }).toFile(`${base}.webp`);
  place(viewName, name, {
    x: round((box.x / frame.width) * 100), y: round((box.y / frame.height) * 100),
    w: round((box.width / frame.width) * 100), h: round((box.height / frame.height) * 100),
  });
  console.log(`  ${viewName}/${name}  ${(avif.size / 1024).toFixed(0)} KB avif, ${(webp.size / 1024).toFixed(0)} KB webp`);
}

for (const [viewName, view] of Object.entries(VIEWS)) {
  const frame = { width: Math.round(view.width * SCALE), height: Math.round(view.height * SCALE) };
  for (const [name, layer] of Object.entries(view.layers)) {
    if (!wanted(`${viewName}/${name}`) || layer.hidden) continue;
    await save(viewName, name, await layerOf(viewName, name), frame, layer);
  }
  if (!view.layers.whole) continue;
  // the wall before the breach, as a plug for the hole; the last cracks, inside the plug and around it
  if (wanted(`${viewName}/plug`)) {
    const { layer: plug, mask } = difference(await layerOf(viewName, 'whole'), await layerOf(viewName, 'wall'), frame);
    await save(viewName, 'plug', plug, frame, { q: 60 });
    const [inner, outer] = split(await layerOf(viewName, 'crack3'), mask, frame);
    await save(viewName, 'crack3', inner, frame, { q: 55 });
    await save(viewName, 'scars', outer, frame, { q: 55 });
  }
}

/** Steam: the same billows as the dust, out of focus. One colour, so only its density is blurred. */
const steam = async () => {
  const { data, info } = await layerOf('sheet', 'dust');
  const density = Buffer.alloc(info.width * info.height);
  for (let i = 0; i < density.length; i++) density[i] = data[i * 4 + 3] * (0.35 + 0.65 * Math.min(1, data[i * 4] / 170));
  const soft = await sharp(density, { raw: { width: info.width, height: info.height, channels: 1 } })
    .resize(960).blur(13).extractChannel(0).raw().toBuffer({ resolveWithObject: true });
  const out = Buffer.alloc(soft.data.length * 4);
  for (let i = 0; i < soft.data.length; i++) out.set([205, 196, 178, soft.data[i]], i * 4);
  return { data: out, info: { ...soft.info, channels: 4 } };
};

for (const [name, make, q] of [['beam', beam, 60], ['ash', ash, 58], ['steam', steam, 52]]) {
  if (!wanted(`sprite/${name}`)) continue;
  const { data, info } = await make();
  const png = await sharp(data, { raw: info }).png().toBuffer();
  const avif = await sharp(png).avif({ quality: q, effort: 6 }).toFile(`${OUT}sprite-${name}.avif`);
  const webp = await sharp(png).resize(Math.round(info.width / 2)).webp({ quality: 74 }).toFile(`${OUT}sprite-${name}.webp`);
  console.log(`  sprite/${name}  ${(avif.size / 1024).toFixed(0)} KB avif, ${(webp.size / 1024).toFixed(0)} KB webp`);
}

renderer?.close();
process.exit(0);
