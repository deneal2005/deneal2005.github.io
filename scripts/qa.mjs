// End-to-end QA against a running site (dev or preview).
// Crawls every internal link from the homepage, then checks each page for:
// HTTP status, console errors, horizontal overflow on a 375px phone, a single
// h1, broken #anchors, WCAG 2.2 AA and best practices (axe-core, on a phone and
// on a desktop) and the files its <head> points to. External links get a status
// check, and the key interactions get exercised.
//
// Usage: node scripts/qa.mjs [baseUrl=http://localhost:4321] [--skip-external]
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { launch, sleep } from './lib/cdp.mjs';

const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const base = (process.argv.slice(2).find((a) => !a.startsWith('--')) ?? 'http://localhost:4321').replace(/\/$/, '');
const skipExternal = process.argv.includes('--skip-external');
const failures = [];
const notes = [];
const fail = (where, what) => failures.push(`${where}: ${what}`);

const page = await launch();

// ── Crawl ────────────────────────────────────────────────
const seen = new Set(['/']);
const queue = ['/'];
const external = new Map();
const anchors = [];
const idsByPage = new Map();
const files = new Map();

/** Every accessibility rule the open page breaks at its current size. */
async function audit(where) {
  await page.eval(`${axe}; 0`);
  const broken = await page.eval(`axe.run(document, {
    runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'],
  }).then(({ violations }) => violations.flatMap((v) => v.nodes.slice(0, 4).map((n) => v.id + ': ' + n.target.join(' ') + ' (' + (n.any[0]?.message ?? v.help) + ')')))`);
  broken.forEach((what) => fail(where, what));
}

while (queue.length) {
  const path = queue.shift();
  const res = await fetch(base + path);
  if (res.status !== 200) {
    fail(path, `HTTP ${res.status}`);
    continue;
  }
  if (!(res.headers.get('content-type') ?? '').includes('text/html')) continue;

  page.errors.length = 0;
  await page.viewport(375, 812, { mobile: true });
  await page.goto(base + path, 1500);

  const report = await page.eval(`(() => {
    return {
      // clientWidth, not innerWidth: on phones the layout viewport grows to fit overflowing content.
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      h1: document.querySelectorAll('h1').length,
      files: [...document.querySelectorAll('link[rel~="icon"], link[rel="manifest"], link[rel="apple-touch-icon"], link[rel="alternate"], meta[property="og:image"]')].map((e) => e.href || e.content),
      links: [...document.querySelectorAll('a[href]')].map((a) => a.href),
      ids: [...document.querySelectorAll('[id]')].map((e) => e.id),
    };
  })()`);

  if (report.overflow > 1) fail(path, `horizontal overflow of ${report.overflow}px at 375px`);
  if (report.h1 !== 1) fail(path, `${report.h1} h1 elements (expected 1)`);
  // The host in these can be the published one; the file has to be on this build either way.
  report.files.forEach((href) => files.set(new URL(href, base).pathname, path));
  await audit(`${path} (phone)`);
  await page.viewport(1440, 900);
  await sleep(300);
  await audit(`${path} (desktop)`);
  page.errors.forEach((e) => fail(path, `console: ${e}`));

  for (const href of report.links) {
    const url = new URL(href);
    if (url.origin !== new URL(base).origin) {
      if (url.protocol.startsWith('http')) external.set(url.href, path);
      continue;
    }
    if (url.hash) anchors.push({ from: path, page: url.pathname, id: decodeURIComponent(url.hash.slice(1)) });
    if (!seen.has(url.pathname)) {
      seen.add(url.pathname);
      queue.push(url.pathname);
    }
  }
  idsByPage.set(path, new Set(report.ids));
}

for (const { from, page: target, id } of anchors) {
  if (id === 'top') continue;
  if (!idsByPage.get(target)?.has(id)) fail(from, `link to ${target}#${id}, but no element has that id`);
}

for (const [path, from] of files) {
  const res = await fetch(base + path);
  if (res.status !== 200) fail(from, `<head> points to ${path}, which answered ${res.status}`);
}

// ── 404 ──────────────────────────────────────────────────
const missing = await fetch(`${base}/this-page-does-not-exist/`);
if (missing.status !== 404) fail('/this-page-does-not-exist/', `expected 404, got ${missing.status}`);

// ── External links ───────────────────────────────────────
if (!skipExternal) {
  for (const [href, from] of external) {
    try {
      const res = await fetch(href, { method: 'GET', redirect: 'follow', signal: AbortSignal.timeout(10_000) });
      if (res.status >= 400 && res.status !== 429 && res.status !== 999) fail(from, `external ${href} answered ${res.status}`);
    } catch (error) {
      notes.push(`could not reach ${href} (${error.message}); check it by hand`);
    }
  }
}

// ── Interactions (homepage, desktop) ─────────────────────
await page.viewport(1440, 900);
await page.goto(base + '/', 3000);

const contents = await page.eval(`(async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const dialog = document.getElementById('contents');
  document.querySelector('[data-contents-open]').click();
  await wait(300);
  const opened = dialog.open && dialog.contains(document.activeElement);
  dialog.querySelector('a.ops__row[href="/#campaigns"]').click();
  // The page glides there: done once it has stopped moving.
  for (let last = -1, still = 0; still < 5; last = scrollY) {
    await wait(60);
    still = scrollY === last ? still + 1 : 0;
  }
  const top = Math.round(document.getElementById('campaigns').getBoundingClientRect().top);
  return { opened, closed: !dialog.open, top, focused: document.activeElement.id };
})()`);
if (!contents.opened) fail('/', 'operations map did not open with focus inside');
if (!contents.closed) fail('/', 'operations map stayed open after choosing a sector');
if (Math.abs(contents.top) > 120) fail('/', `choosing a sector left it ${contents.top}px from the top of the viewport`);
if (contents.focused !== 'campaigns') fail('/', `focus went to "${contents.focused}" instead of the chosen sector`);

const search = await page.eval(`(async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  document.querySelector('[data-contents-open]').click();
  const field = document.querySelector('[data-search]');
  const results = document.querySelector('[data-search-results]');
  const ask = async (words) => {
    field.value = words;
    field.dispatchEvent(new Event('input', { bubbles: true }));
    await wait(600);
    return [...results.querySelectorAll('a[href]')].map((a) => a.getAttribute('href'));
  };
  const found = await ask('redis');
  const none = await ask('zzzzzz');
  document.getElementById('contents').close();
  return { found, none };
})()`);
if (!search.found.some((href) => href.startsWith('/work/'))) fail('/', 'searching the map for "redis" did not find the project that uses it');
if (search.none.length) fail('/', 'searching the map for nonsense still listed results');

const chart = await page.eval(`(async () => {
  const plot = document.querySelector('[data-activity]');
  if (!plot) return { present: false };
  plot.focus();
  plot.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
  const tip = plot.querySelector('[data-activity-tip]');
  return { present: true, shown: !tip.hidden, text: tip.textContent.trim() };
})()`);
if (chart.present && !chart.shown) fail('/', 'activity chart tooltip did not appear on keyboard focus');
if (!chart.present) notes.push('no activity chart rendered (GitHub unavailable at build time, or no commits)');

page.close();

// ── Report ───────────────────────────────────────────────
console.log(`Checked ${seen.size} pages, ${anchors.length} in-page anchors, ${skipExternal ? 0 : external.size} external links.`);
notes.forEach((n) => console.log(`note: ${n}`));
if (failures.length) {
  console.log(`\n${failures.length} problem(s):`);
  failures.forEach((f) => console.log(`  ✗ ${f}`));
  process.exit(1);
}
console.log('All checks passed.');
process.exit(0);
