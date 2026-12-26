import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/** Generated plates available under /plates/{name}-{a|b}.svg (see src/lib/plates). */
export const PLATES = ['greenup', 'rentmate'] as const;

/** Files starting with "_" (like _template.md) are ignored, so templates can live beside entries. */
const entries = (base: string) => glob({ pattern: '**/[^_]*.md', base });

const link = z.object({ label: z.string(), href: z.url() });

/**
 * Projects: polished, shipped work. One Markdown file each in src/content/work.
 * Optional fields are simply not shown when missing.
 */
const work = defineCollection({
  loader: entries('./src/content/work'),
  schema: ({ image }) =>
    z
      .object({
        order: z.number().int().positive(),
        /** `secondary` projects are shown small, in a row under the main ones. */
        tier: z.enum(['main', 'secondary']).default('main'),
        title: z.string(),
        /** What it is, in one line. */
        summary: z.string(),
        kind: z.string(),
        year: z.number().int(),
        status: z.enum(['Live', 'Open source', 'In progress', 'Archived']),
        /** Your role, in your words. Hidden when empty. */
        role: z.string().optional(),
        stack: z.array(z.string()).min(1),
        features: z.array(z.string()).default([]),
        links: z
          .object({ repo: z.url().optional(), live: z.url().optional(), other: z.array(link).default([]) })
          .default({ other: [] }),
        /** A drawing that stands in when there are no screenshots, and its description. */
        plate: z.enum(PLATES).optional(),
        alt: z.string().default(''),
        /** Real screenshots, stored next to the entry in src/assets/work/. Shown on the case study. */
        screens: z.array(z.object({ src: image(), alt: z.string(), caption: z.string().optional() })).default([]),
      })
      .refine((data) => data.screens.length > 0 || (data.plate && data.alt), 'A project needs screenshots, or a plate with its alt text.'),
});

/**
 * Journey: the running record. One Markdown file per entry in src/content/journey.
 * Frontmatter alone makes a timeline row; write a body and the entry gets its own page.
 */
const journey = defineCollection({
  loader: entries('./src/content/journey'),
  schema: ({ image }) =>
    z.object({
      date: z.coerce.date(),
      title: z.string(),
      category: z.enum([
        'Learning',
        'Building',
        'Experiment',
        'Project',
        'AI',
        'Design',
        'Milestone',
        'Reading',
        'Discovery',
        'Note',
      ]),
      summary: z.string(),
      status: z.enum(['Done', 'In progress', 'Paused', 'Abandoned']).optional(),
      stack: z.array(z.string()).default([]),
      learned: z.string().optional(),
      next: z.string().optional(),
      /** Link the entry to a project in src/content/work by its file name. */
      project: reference('work').optional(),
      links: z
        .object({ github: z.url().optional(), external: z.url().optional() })
        .default({}),
      image: image().optional(),
      imageAlt: z.string().optional(),
    }),
});

export const collections = { work, journey };
