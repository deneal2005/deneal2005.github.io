// Renders a GLSL fragment shader to an RGBA buffer through headless Chrome (WebGL2).
// Works on a GPU or on Chrome's software renderer; frames are rendered in tiles so
// neither ever holds one draw call for too long.
import { readFileSync } from 'node:fs';
import { launch } from '../lib/cdp.mjs';

const here = new URL('./', import.meta.url);
const read = (file) => readFileSync(new URL(file, here), 'utf8');

/** Resolves `#include "file.glsl"` relative to glsl/. */
const include = (source) => source.replace(/^#include "(.+)"$/gm, (_, file) => include(read(`glsl/${file}`)));

/** A shader with its includes, as compiled. */
export const sourceOf = (file) => include(read(`glsl/${file}`));

export async function openRenderer() {
  const page = await launch({ args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'] });
  await page.goto('about:blank', 100);
  await page.eval(`(() => { ${read('gl-page.js')} })()`);
  let count = 0;

  return {
    page,
    texture: (name, width, height, draw) => page.eval(`artTexture(${JSON.stringify(name)}, ${width}, ${height}, ${JSON.stringify(draw)})`),

    /** `defines` become #define lines; a new program is compiled per combination. */
    async program(file, defines = {}) {
      const name = `p${count++}`;
      const head = Object.entries(defines).map(([k, v]) => `#define ${k} ${v}`).join('\n');
      const source = `#version 300 es\nprecision highp float;\nprecision highp int;\n${head}\nuniform vec2 uSize;\nuniform vec2 uTile;\nout vec4 fragColor;\n${sourceOf(file)}`;
      try {
        await page.eval(`artProgram(${JSON.stringify(name)}, ${JSON.stringify(source)})`);
      } catch (error) {
        const lines = source.split('\n');
        const at = [...String(error).matchAll(/ERROR: \d+:(\d+)/g)].slice(0, 4).map((m) => `${m[1]}: ${lines[m[1] - 1]}`);
        throw new Error(`${file}: ${error.message}\n${at.join('\n')}`);
      }
      return name;
    },

    /** Renders width × height (or just the `crop` window of it) and returns raw RGBA. */
    async render(program, { width, height, crop, tile = 320, uniforms = {} }) {
      const view = crop ?? { x: 0, y: 0, width, height };
      const out = Buffer.alloc(view.width * view.height * 4);
      for (let y = 0; y < view.height; y += tile) {
        for (let x = 0; x < view.width; x += tile) {
          const tw = Math.min(tile, view.width - x);
          const th = Math.min(tile, view.height - y);
          const args = { width, height, x: view.x + x, y: view.y + y, tw, th, uniforms };
          const data = Buffer.from(await page.eval(`artTile(${JSON.stringify(program)}, ${JSON.stringify(args)})`), 'base64');
          // WebGL rows run bottom-up
          for (let row = 0; row < th; row++) {
            data.copy(out, ((y + th - 1 - row) * view.width + x) * 4, row * tw * 4, (row + 1) * tw * 4);
          }
        }
      }
      return { data: out, info: { width: view.width, height: view.height, channels: 4 } };
    },
    close: () => page.close(),
  };
}
