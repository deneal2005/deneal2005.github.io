# Working on this repo

Delin Thangjam's portfolio, set in a dark Japanese military world: a colossal wall and a titan that breaks through it as you scroll, then six sectors filed like military records. Astro 7, static output, no client framework.

## Ground rules

- **Never invent personal information.** No made-up projects, clients, metrics, dates, skills or quotes. Facts come from `src/data/profile.ts`, the Markdown content, or the projects themselves. A missing field stays empty and its UI hides itself.
- **Projects are the ones the owner chose** (`src/content/work`). Main: RentMate, GreenUP, Regulars (the café management platform, repo `Smart-Cafe-Management`) and Blue Quire. Secondary (`tier: secondary`): ThreatDesk, Harbor and MLBB Store (repo `Game-Selling-web`). Don't add other GitHub repositories as projects. The RentMate and Regulars repos are private: link the live site only.
- **Skills are the roadmap in `src/data/path.ts`**, as the owner wrote it. Don't add skills. Names stay concise ("SQL", "Linux", "DSA"): no "basics", sub-topics or beginner descriptions. Only add a `usedIn` link when the project's code really uses the skill.
- **No location or nationality** in the introduction, hero, metadata or anywhere describing where the owner is based. (The GitHub profile's location field is wrong; never use it.)
- LinkedIn, email and phone render as icons only (`ProfileLinks`), never as raw URLs or addresses.
- Keep the visual system: tokens in `src/styles/tokens.css`, motion in `src/styles/motion.css`. Dark ground, bone type, red (`--red`) only as a signal (primary action, active sector, seals, warnings, section numbers); red text uses `--red-light`. No neon, glow or busy gradients.
- Japanese text must mean what it says and fit its place (sector labels, classifications, stamps, warnings). Never decorative filler.
- All art is original and drawn in code. Never copy official Attack on Titan logos, characters, panels or promotional art.
- The opening sequence must stay compositor-only: animate `transform`/`opacity` on separate elements, never per-frame paint properties (see README, "The opening sequence"). Its values are registered with `@property` (non-inheriting) and set only on the elements listed in `USES` in `wall.ts`.
- No em-dashes or en-dash separators in visible copy.
- `public/media/`: the opening footage (`reel-*`) and soundtrack (`theme.mp3`) and the dossier avatar (`portrait.jpg`) are committed and deployed by the owner's choice; they are third-party *Attack on Titan* material, so expect they may need removing on a takedown. Anything else there stays git-ignored. Builds must keep working without any of it: the hero opens on the wall and the sound toggle hides (`src/lib/media.ts`).
- Every animation must respect `prefers-reduced-motion`, and content must be readable without JavaScript (hidden states only apply under `html.js`).

## Where things live

| What | Where |
| --- | --- |
| Name, role, statement, links (LinkedIn, email, phone), résumé | `src/data/profile.ts` |
| Education (Sector 02) | `src/data/education.ts` |
| "Currently" panel | `src/data/now.ts` |
| Skills roadmap (Sector 03) | `src/data/path.ts` |
| Sector names, numbers, Japanese titles | `src/data/sections.ts` |
| Projects | `src/content/work/*.md` (presented by `src/components/work/ProjectSpread.astro`, secondary ones by `ProjectCard.astro`) |
| Navigation (command bar, mobile dock, operations map and its search) | `src/components/chrome/`, `src/scripts/search.ts`, `src/pages/search.json.ts` |
| The logo mark | `src/lib/mark.ts` (then `npm run icons` and `npm run share`) |
| Case-study diagrams | `src/components/work/figures/` (mapped to chapter headings in `index.ts`) |
| Journey entries | `src/content/journey/*.md` (copy `_template.md`) |
| Generated images ("plates") | `src/lib/plates/`, served from `/plates/{name}-{a,b}.svg` |
| Build-time GitHub data | `src/lib/github.ts` |
| Opening sequence (wall, titan) | `src/components/sections/Hero.astro`, `src/scripts/wall.ts`; layers in `src/assets/wall/`, rendered by `scripts/art/`; footage in `public/media/` |
| Deploys | `.github/workflows/pages.yml` (push, by hand) and `refresh.yml` (nightly). Never add a schedule to `pages.yml` |

## Commands

```
npm run dev        # dev server
npm run check      # types and content schemas
npm run build      # static build into dist/
npm run qa         # crawl a running site: links, overflow at 375px, WCAG 2.2 AA, console errors, interactions
npm run share      # re-render public/og/*.jpg from the running build
npm run icons      # favicon and app icons, from src/lib/mark.ts
npm run fonts      # after adding Japanese text
npm run art        # re-render the scene (slow; `-- --draft` to preview)
```

When starting the dev server in an agent session, use `astro dev --background` and manage it with `astro dev stop|status|logs`.
