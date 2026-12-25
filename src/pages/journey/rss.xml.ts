import type { APIRoute } from 'astro';
import { site as owner } from '../../data/site';
import { getJourney, journeyHref } from '../../lib/content';

const escape = (text: string) => text.replace(/[<>&'"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** The campaign log as a feed. Links need an address to be absolute, so set PUBLIC_SITE_URL when building for real. */
export const GET: APIRoute = async ({ site }) => {
  const absolute = (path: string) => (site ? new URL(path, site).href : path);
  const items = (await getJourney()).map(
    ({ id, data, ...entry }) => `    <item>
      <title>${escape(data.title)}</title>
      <link>${escape(absolute(journeyHref({ id, data, ...entry })))}</link>
      <guid isPermaLink="false">${escape(id)}</guid>
      <pubDate>${data.date.toUTCString()}</pubDate>
      <category>${escape(data.category)}</category>
      <description>${escape(data.summary)}</description>
    </item>`,
  );
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escape(`${owner.name}: campaign log`)}</title>
    <link>${escape(absolute('/journey/'))}</link>
    <atom:link href="${escape(absolute('/journey/rss.xml'))}" rel="self" type="application/rss+xml" />
    <description>${escape(`What ${owner.name} is learning, building and shipping.`)}</description>
    <language>en</language>
${items.join('\n')}
  </channel>
</rss>
`,
    { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } },
  );
};
