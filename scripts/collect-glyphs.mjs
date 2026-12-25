import { readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';

// Which Japanese characters the site uses. The Japanese face ships only these:
// `npm run fonts` cuts the subset, and every build checks that it is still complete.
const JAPANESE = /[　-〿぀-ヿ㐀-䶿一-鿿＀-￯]/gu;
const SOURCE_EXTENSIONS = new Set(['.astro', '.md', '.mdx', '.ts', '.js', '.mjs']);

/** @param {string[]} roots */
export function collectGlyphs(...roots) {
  const glyphs = new Set();

  /** @param {string} dir */
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (SOURCE_EXTENSIONS.has(extname(name))) {
        for (const glyph of readFileSync(path, 'utf8').match(JAPANESE) ?? []) glyphs.add(glyph);
      }
    }
  };

  roots.forEach(walk);
  return [...glyphs].sort().join('');
}
