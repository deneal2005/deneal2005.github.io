/**
 * The search index of the operations map, built with the site and fetched the
 * first time somebody searches. One flat list: sectors, projects, the sections
 * of their reports, every skill and tool, and the log.
 */
import type { APIRoute } from 'astro';
import { render } from 'astro:content';
import { path } from '../data/path';
import { sections } from '../data/sections';
import { formatDate, getJourney, getWorks, journeyHref } from '../lib/content';

export interface SearchItem {
  /** Group the result is listed under. */
  group: string;
  title: string;
  detail: string;
  href: string;
  /** More words to find it by, not shown. */
  words?: string;
}

const list = new Intl.ListFormat('en-GB');

export const GET: APIRoute = async () => {
  const [works, journey] = await Promise.all([getWorks(), getJourney()]);
  const places = new Map<string, { name: string; href: string }>();
  for (const w of works) places.set(w.id, { name: w.data.title, href: `/work/${w.id}/` });
  for (const j of journey) places.set(j.id, { name: `the log: ${j.data.title}`, href: journeyHref(j) });

  const items: SearchItem[] = sections.map((s) => ({
    group: 'Sectors',
    title: s.title,
    detail: s.file,
    href: `/#${s.id}`,
    words: `${s.nav} ${s.ja} ${s.reading}`,
  }));

  for (const work of works) {
    const { data } = work;
    items.push({ group: 'Projects', title: data.title, detail: data.summary, href: `/work/${work.id}/`, words: [data.kind, data.year, data.status, ...data.features].join(' ') });
  }
  for (const work of works) {
    const { headings } = await render(work);
    const texts = (work.body ?? '')
      .replace(/<!--[\s\S]*?-->/g, '')
      .split(/^## .*$/m)
      .slice(1);
    headings
      .filter((h) => h.depth === 2)
      .forEach((h, i) =>
        items.push({
          group: 'In the reports',
          title: h.text,
          detail: work.data.title,
          href: `/work/${work.id}/#${h.slug}`,
          words: texts[i]?.replace(/[*_`#>]+/g, '').replace(/\s+/g, ' ').trim(),
        }),
      );
  }

  // The roadmap's skills and the projects' stacks as one list: a tool both name appears once.
  const tools = new Map<string, { name: string; area: string; usedIn: Set<string> }>();
  const tool = (name: string, area = '') => {
    const key = name.toLowerCase();
    if (!tools.has(key)) tools.set(key, { name, area, usedIn: new Set() });
    return tools.get(key)!;
  };
  for (const area of path) {
    for (const skill of area.skills) {
      const { usedIn } = tool(skill.name, area.title);
      for (const id of skill.usedIn ?? []) usedIn.add(id);
    }
  }
  for (const work of works) for (const name of work.data.stack) tool(name).usedIn.add(work.id);
  for (const { name, area, usedIn } of tools.values()) {
    const used = [...usedIn].map((id) => places.get(id)).filter((p) => p !== undefined);
    items.push({
      group: 'Skills and tools',
      title: name,
      detail: used.length ? `Used in ${list.format(used.map((p) => p.name))}` : 'In training',
      href: used[0]?.href ?? '/#arsenal',
      words: area,
    });
  }

  for (const entry of journey) {
    const { data } = entry;
    items.push({ group: 'Campaign log', title: data.title, detail: formatDate(data.date), href: journeyHref(entry), words: [data.category, data.summary, ...data.stack].join(' ') });
  }

  return new Response(JSON.stringify(items), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
