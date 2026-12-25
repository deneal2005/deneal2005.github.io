/**
 * Which diagram follows which heading of a project's report: project file name,
 * then the heading's id (its text in lower case, joined with hyphens). The text
 * stays plain Markdown; the build fails if a heading is renamed without its diagram.
 */
import RentMateSystem from './RentMateSystem.astro';
import RentMateSeam from './RentMateSeam.astro';
import RentMateChecks from './RentMateChecks.astro';
import GreenUpSystem from './GreenUpSystem.astro';
import GreenUpQueue from './GreenUpQueue.astro';

type Figure = typeof RentMateSystem;

export const figures: Record<string, Record<string, Figure>> = {
  rentmate: {
    'how-its-built': RentMateSystem,
    'one-seam-between-the-interface-and-the-api': RentMateSeam,
    'money-and-permissions': RentMateChecks,
  },
  greenup: {
    'how-its-built': GreenUpSystem,
    'the-before-photo-cant-be-lost': GreenUpQueue,
  },
};
