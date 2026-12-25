// Renders the image each page shows when its link is shared: public/og/*.jpg, 1200 by 630.
// Works from the built site, so the wall, the type and the screenshots are the page's own.
//
// Usage: npm run build && npm run preview, then: npm run share [http://localhost:4321]
import { mkdir, readdir, readFile } from 'node:fs/promises';
import sharp from 'sharp';
import { profile } from '../src/data/profile.ts';
import { mark } from '../src/lib/mark.ts';
import { launch } from './lib/cdp.mjs';

const base = (process.argv[2] ?? 'http://localhost:4321').replace(/\/$/, '');
const text = (value) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;');

const brand = `<p class="s-brand"><svg viewBox="0 0 ${mark.size} ${mark.size}"><path fill="#ebe5d8" d="${mark.stem}"/><path fill="#b3231c" d="${mark.bowl}"/></svg>${text(profile.name)}</p>`;

const css = `
  body > *:not(main):not(.s-card), .wall__open, .wall__skip, main > *:not(.wall) { display: none !important; }
  .s-card { position: fixed; inset: 0; z-index: 999; padding: 56px 60px; color: var(--bone); font-family: var(--type-sans); }
  .s-card p, .s-card h1 { margin: 0; }
  .s-scrim { background: linear-gradient(0deg, rgb(7 7 7 / .96) 0, rgb(7 7 7 / .74) 34%, rgb(7 7 7 / 0) 66%), linear-gradient(180deg, rgb(7 7 7 / .6), rgb(7 7 7 / 0) 24%); }
  .s-ground { background: var(--void); overflow: hidden; }
  .s-brand { display: flex; align-items: center; gap: 14px; font: 800 26px/1 var(--type-display); font-stretch: 75%; letter-spacing: .02em; text-transform: uppercase; }
  .s-brand svg { width: 36px; height: 36px; }
  .s-foot { position: absolute; left: 60px; bottom: 52px; }
  .s-title { font: 800 150px/.84 var(--type-display); font-stretch: 62%; text-transform: uppercase; letter-spacing: -.005em; white-space: nowrap; }
  .s-line { font-size: 30px; line-height: 1.35; color: var(--bone); text-wrap: balance; }
  .s-shot { position: absolute; left: 560px; top: 132px; height: 560px; border: 1px solid rgb(235 229 216 / .16); }
`;

/** Lays a card over the page that is open, waits for its pictures and type, and saves it. */
async function save(page, name, card) {
  await page.eval(`(async () => {
    const style = document.createElement('style');
    style.textContent = ${JSON.stringify(css)};
    document.head.append(style);
    document.body.insertAdjacentHTML('beforeend', ${JSON.stringify(card)});
    const title = document.querySelector('.s-title');
    const room = Number(title.dataset.room);
    title.style.fontSize = Math.min(150 * room / title.scrollWidth, Number(title.dataset.max)) + 'px';
    await document.fonts.ready;
    await Promise.all([...document.images].filter((i) => i.offsetParent !== null || i.closest('.s-card')).map((i) => { i.loading = 'eager'; return i.decode().catch(() => {}); }));
    await new Promise((r) => setTimeout(r, 500));
  })()`);
  const file = `public/og/${name}.jpg`;
  const { size } = await sharp(await page.screenshot())
    .jpeg({ quality: 86, mozjpeg: true, chromaSubsampling: '4:4:4' })
    .toFile(file);
  console.log(`${file}  ${Math.round(size / 1024)} KB`);
}

await mkdir('public/og', { recursive: true });
const page = await launch();
await page.viewport(1200, 630, { reducedMotion: true });

// The homepage: the finished opening scene over the name.
await page.goto(`${base}/`);
await save(
  page,
  'home',
  `<div class="s-card s-scrim"><div class="s-foot"><p class="s-line" style="margin-bottom:22px;max-width:640px">${text(profile.role)}. ${text(profile.statement)}</p><h1 class="s-title" data-room="1080" data-max="260">${text(profile.name)}</h1></div></div>`,
);

// The log: the same scene, further down the page's own title.
await page.goto(`${base}/`);
await save(page, 'log', `<div class="s-card s-scrim">${brand}<div class="s-foot"><h1 class="s-title" data-room="1080" data-max="250">Log</h1></div></div>`);

// Each project: its name beside its own homepage.
for (const file of (await readdir('src/content/work')).filter((f) => f.endsWith('.md') && !f.startsWith('_'))) {
  const id = file.replace(/\.md$/, '');
  const front = await readFile(`src/content/work/${file}`, 'utf8');
  const field = (key) => front.match(new RegExp(`^${key}: (.*)$`, 'm'))?.[1] ?? '';
  const shot = [...front.matchAll(/^ {2}- src: .*\/([\w-]+\.\w+)$/gm)].map((m) => m[1]).find((f) => f.includes('-home')) ?? '';
  if (!shot) throw new Error(`${file} has no homepage screenshot to share.`);
  const image = `data:image/jpeg;base64,${(await readFile(`src/assets/work/${shot}`)).toString('base64')}`;
  await page.goto(`${base}/work/${id}/`);
  await save(
    page,
    id,
    `<div class="s-card s-ground">${brand}<img class="s-shot" src="${image}" alt=""><div class="s-foot"><h1 class="s-title" data-room="460" data-max="170">${text(field('title'))}</h1><p class="s-line" style="margin-top:24px;max-width:440px;color:var(--gray)">${text(field('summary').split('. ')[0].replace(/\.$/, ''))}.</p></div></div>`,
  );
}

page.close();
process.exit(0);
