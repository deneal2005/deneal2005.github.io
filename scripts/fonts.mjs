// Cuts the Japanese face down to the characters the site uses.
//
//   npm run fonts
//
// Reads every kana and kanji under src/ and scripts/art/, takes Noto Sans JP from
// a pinned npm package (downloaded to a temporary folder, not a dependency) and writes
// src/assets/fonts/noto-sans-jp-{700,900}.woff2 plus the list of characters inside.
// Run it after adding Japanese text; the build stops with a reminder if you forget.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import subsetFont from 'subset-font';
import { collectGlyphs } from './collect-glyphs.mjs';

const SOURCE = '@expo-google-fonts/noto-sans-jp@0.4.4';
const FACES = { 700: '700Bold/NotoSansJP_700Bold.ttf', 900: '900Black/NotoSansJP_900Black.ttf' };
const out = new URL('../src/assets/fonts/', import.meta.url);

const glyphs = collectGlyphs('./src', './scripts/art');
const dir = mkdtempSync(join(tmpdir(), 'fonts-'));

try {
  const tarball = execFileSync('npm', ['pack', SOURCE, '--silent', '--pack-destination', dir], { encoding: 'utf8' }).trim().split('\n').pop();
  execFileSync('tar', ['-xzf', join(dir, tarball), '-C', dir, 'package/LICENSE_FONT', ...Object.values(FACES).map((f) => `package/${f}`)]);
  for (const [weight, file] of Object.entries(FACES)) {
    const font = await subsetFont(readFileSync(join(dir, 'package', file)), glyphs, { targetFormat: 'woff2' });
    writeFileSync(new URL(`noto-sans-jp-${weight}.woff2`, out), font);
    console.log(`noto-sans-jp-${weight}.woff2  ${(font.length / 1024).toFixed(1)} KB`);
  }
  writeFileSync(new URL('LICENSE.txt', out), readFileSync(join(dir, 'package/LICENSE_FONT')));
  writeFileSync(new URL('glyphs.txt', out), `${glyphs}\n`);
  console.log(`${[...glyphs].length} characters`);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
