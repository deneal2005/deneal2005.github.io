// @ts-check
import { readFileSync } from 'node:fs';
import { defineConfig, envField, fontProviders, sharpImageService } from 'astro/config';
import { loadEnv } from 'vite';
import { collectGlyphs } from './scripts/collect-glyphs.mjs';

const env = loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), '');

// Japanese text added since the subset was cut would fall back to another face, one character at a time.
const cut = readFileSync(new URL('./src/assets/fonts/glyphs.txt', import.meta.url), 'utf8');
const missing = [...collectGlyphs('./src')].filter((glyph) => !cut.includes(glyph));
if (missing.length) throw new Error(`The Japanese font has no ${missing.join(' ')} yet. Run "npm run fonts" and commit the result.`);

/** Latin subsets are self-hosted straight from the installed Fontsource packages. */
const fontsource = (/** @type {string} */ pkg, /** @type {string} */ file) =>
  `./node_modules/${pkg}/files/${file}`;

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  site: env.PUBLIC_SITE_URL || undefined,
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
  build: { inlineStylesheets: 'auto' },
  // Screenshots are mostly small coloured text, which halved colour resolution smears.
  image: {
    service: sharpImageService({ avif: { chromaSubsampling: '4:4:4', effort: 5 }, webp: { smartSubsample: true, effort: 5 } }),
  },
  // Code samples are short and set in the volume's own mono; no highlighter needed.
  markdown: { syntaxHighlight: false },
  env: {
    schema: {
      // Overrides profile.email in src/data/profile.ts when set.
      PUBLIC_CONTACT_EMAIL: envField.string({ context: 'client', access: 'public', optional: true }),
      // Optional. Raises the GitHub API rate limit for build-time data; never sent to the browser.
      GITHUB_TOKEN: envField.string({ context: 'server', access: 'secret', optional: true }),
      // Set to "1" to skip GitHub requests (offline builds); the site shows its fallback state.
      GITHUB_OFFLINE: envField.boolean({ context: 'server', access: 'public', default: false }),
    },
  },
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Archivo',
      cssVariable: '--font-sans',
      fallbacks: ['Arial', 'sans-serif'],
      options: {
        variants: [
          {
            src: [fontsource('@fontsource-variable/archivo', 'archivo-latin-wdth-normal.woff2')],
            weight: '100 900',
            style: 'normal',
            stretch: '62% 125%',
          },
        ],
      },
    },
    {
      provider: fontProviders.local(),
      name: 'IBM Plex Mono',
      cssVariable: '--font-mono',
      fallbacks: ['ui-monospace', 'monospace'],
      options: {
        variants: [
          { src: [fontsource('@fontsource/ibm-plex-mono', 'ibm-plex-mono-latin-400-normal.woff2')], weight: 400, style: 'normal' },
          { src: [fontsource('@fontsource/ibm-plex-mono', 'ibm-plex-mono-latin-500-normal.woff2')], weight: 500, style: 'normal' },
        ],
      },
    },
    {
      // Cut to the characters the site uses by `npm run fonts`; see scripts/fonts.mjs.
      provider: fontProviders.local(),
      name: 'Noto Sans JP',
      cssVariable: '--font-jp',
      fallbacks: ['Hiragino Sans', 'Yu Gothic', 'sans-serif'],
      options: {
        variants: [
          { src: ['./src/assets/fonts/noto-sans-jp-700.woff2'], weight: 700, style: 'normal' },
          { src: ['./src/assets/fonts/noto-sans-jp-900.woff2'], weight: 900, style: 'normal' },
        ],
      },
    },
  ],
});
