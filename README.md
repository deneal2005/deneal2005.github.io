# Delin Thangjam: portfolio

The portfolio of **Delin Thangjam**, set inside a dark Japanese military world: a colossal wall, and a titan that rises behind it and breaks through as you scroll. Six sectors follow, each filed like a military record, with Japanese labels that mean what they say. Charcoal, weathered stone and paper, metal, and red used only as a signal.

Everything on the site is either a fact from the projects themselves (their code, READMEs and live sites) or something written for the site. Nothing is invented. Fields that aren't filled in yet hide themselves instead of showing placeholders.

**Stack:** Astro 7 (static output) · TypeScript · plain CSS with design tokens · no client framework · a few KB of JavaScript (gzipped), no dependencies in the browser.

---

## Quick start

Requires Node 22.12 or newer.

```bash
npm install
npm run dev        # http://localhost:4321
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run check` | Type-checks the code and validates every content file against its schema |
| `npm run build` | Static build into `dist/` |
| `npm run preview` | Serves the build locally |
| `npm run qa` | Crawls a running site: broken links and anchors, a 404 check, horizontal overflow at 375px, WCAG 2.2 AA (axe-core, phone and desktop), console errors, the icons and share images each page points to, and the key interactions |
| `npm run shot` | Saves a page as screenshots, one per screen |
| `npm run share` | Re-renders the images shown when a link is shared (`public/og/*.jpg`) from the running build |
| `npm run icons` | Re-renders the favicon and app icons from the mark (`src/lib/mark.ts`) |
| `npm run fonts` | Cuts the Japanese font down to the characters in use |
| `npm run art` | Re-renders the wall, the titan and the view beyond (see "The opening sequence") |

The QA and screenshot scripts drive a local Chrome or Edge in headless mode. Set `CHROME_PATH` if neither is in a standard location.

---

## Updating the site

Almost everything is edited in one of three places: **`src/data/`** for identity, **`src/content/`** for projects and log entries, and **`public/`** for files like a résumé.

### Your identity: `src/data/profile.ts`

Name, role, the one-sentence statement, the About text and every link. The site deliberately states no location. An empty value hides whatever depends on it:

| Field | When empty |
| --- | --- |
| `links.linkedin` | No LinkedIn icon anywhere |
| `links.email` (or `PUBLIC_CONTACT_EMAIL`) | No email icon, and "Email me" and "Copy address" disappear |
| `links.phone` | No phone icon. Use the international format, e.g. `+919862667033` |
| `links.resume` | No résumé link. To add one, put `resume.pdf` in `public/` and set `resume: '/resume.pdf'` |
| `about.exploring`, `about.learning` | Those lists are hidden in The Soldier |
| `portrait` | The avatar in `public/media/portrait.jpg` stands in, and without that the dossier says "No photograph on file" |

LinkedIn, email and phone always appear as icons (`tel:` and `mailto:` links), never as raw URLs or addresses.

### Education: `src/data/education.ts`

Shown in The Soldier (Sector 02). Mark the ongoing entry with `current: true` and a `status`.

### What you're doing now: `src/data/now.ts`

The "Currently" panel on the homepage and the journey page. Edit the lists and bump `updated`. The "last pushed" line fills itself in from GitHub.

### A journey entry: `src/content/journey/`

Copy `_template.md` to something like `2026-11-02-learned-row-level-security.md` and fill in the frontmatter. That's the whole process: the timeline, the homepage preview, the counts and the skills index all update on their own.

- **Frontmatter only:** the entry is a row on the timeline (good for "Today I learned…").
- **Frontmatter plus a body:** it also gets its own page at `/journey/<file-name>/`, with the template's "What I tried / What worked / What failed / Next" sections.
- The log also has a feed at `/journey/rss.xml`.
- `project: greenup` links the entry to a case study, and the case study lists it in return.

### A project: `src/content/work/`

One Markdown file per project. The frontmatter holds the facts (summary, status, stack, features, repository and live links). The body is the case study and can contain any `##` sections you like, which become the page's table of contents. To add screenshots, put the images in `src/assets/work/` and list them under `screens:`; they're resized and served in modern formats automatically.

The first `screens:` entry is the cover. The page is split into chapters at each `##`, and a chapter can carry a diagram: draw it as a component in `src/components/work/figures/` and map it to the chapter's heading in `figures/index.ts`. If the heading is later renamed, the build stops and says so. Diagrams only show what the case study says.

A project without screenshots needs a `plate`, a drawing that stands in for them, and its `alt` text. Plates live in `src/lib/plates/index.ts`.

`tier: secondary` shows a project as a small card under the main ones. It still gets its own report.

After adding or renaming a project, run `npm run share` for its share image.

### Skills: `src/data/path.ts`

Sector 03, The Arsenal, is the roadmap toward software backend engineering in Japan: eleven areas, from Java fundamentals to Japanese, exactly as in the roadmap. The section shows only the skills in use; the full roadmap folds out below them. Each skill can carry:

- `usedIn: ['rentmate']`: the file name of a project or journey entry where the skill really shows up. The skill then joins the short list at the top of the section, where choosing a project lights the skills it used. The build fails if the name doesn't exist.
- `status: 'learning'` or `'comfortable'`: a small label, shown only when set.

The Japanese area has a JLPT ladder (`ladder.current` marks where you are now; the target is N3).

### Japanese characters

Noto Sans JP is cut down to exactly the characters the site uses, and the result is committed (`src/assets/fonts/`). After adding Japanese text, run `npm run fonts`. If you forget, the build stops and lists the missing characters.

---

## GitHub data

At build time the site asks the GitHub API for weekly commit counts across your public repositories, which powers the activity chart in the journey. Repositories are never listed as projects: only the files in `src/content/work` are. The "last pushed" line in the Currently panel only considers repositories that belong to a project. No token is needed. If GitHub can't be reached, those areas say so instead of showing anything made up. For offline builds set `GITHUB_OFFLINE=true`. Setting `GITHUB_TOKEN` only raises the rate limit. It stays on the build server and never reaches the browser.

The data is a snapshot from the last build. To keep it current, redeploy regularly (see below).

---

## Environment variables

Copy `.env.example` to `.env`. Everything is optional.

| Variable | Purpose |
| --- | --- |
| `PUBLIC_SITE_URL` | The deployed URL. Enables canonical URLs, absolute share-image URLs, structured data, the feed's links and the sitemap. **Set this in production.** |
| `PUBLIC_CONTACT_EMAIL` | Public email address. Overrides `profile.links.email`. |
| `GITHUB_TOKEN` | Optional. Raises the GitHub API rate limit during builds. |
| `GITHUB_OFFLINE` | `true` skips GitHub requests. |

---

## The sectors

| No. | Section | 日本語 | What |
| --- | --- | --- | --- |
| 01 | The Wall | 壁 (kabe) | The opening sequence and introduction |
| 02 | The Soldier | 兵士 (heishi) | About: a personnel dossier, education, links |
| 03 | The Arsenal | 武器庫 (bukiko) | Skills, from `src/data/path.ts` |
| 04 | The Expeditions | 遠征 (ensei) | Projects; each has an expedition report at `/work/<id>/` |
| 05 | The Campaigns | 戦歴 (senreki) | The record: Currently, latest log entries, GitHub activity; the full log is `/journey/` |
| 06 | Beyond the Wall | 壁の外 (kabe no soto) | Contact |

Sector names, numbers and Japanese titles live in `src/data/sections.ts`; the navigation, the dock, the operations map and the footer all read from it.

**Navigation.** Desktop: a command bar with the sectors, the current one underlined in red, and a line along its lower edge for how far down the page you are. Below desktop width: a menu button at the top and, once the opening is behind you, a dock at the bottom within thumb reach (`Dock.astro`: current sector and progress, Contact, the map).

**The operations map** (作戦図) opens from the menu button, or with Ctrl K / ⌘K. It lists the sectors and searches the whole site: sectors, projects, the text inside each report, skills and log entries. The index is a static file built from the content (`src/pages/search.json.ts`), fetched the first time the map opens.

**Projects** are shown with real screenshots (`src/components/work/ProjectSpread.astro`, and `ProjectCard.astro` for the secondary ones), sized and encoded at build time by `Screen.astro`. Each has a report at `/work/<id>/` with its facts, a table of contents that follows you, diagrams, and the log entries that mention it.

## The mark

A D that stands like the wall, cracked through, its hollow the breach. It is two paths in `src/lib/mark.ts`, used by the header, the dossier, the favicon, the app icons and the share images. After changing it, run `npm run icons` and `npm run share`.

## The opening sequence

`src/components/sections/Hero.astro` is a tall section (460vh, 360vh on phones) with a sticky stage. Scroll progress drives one sequence, and scrolling back reverses it exactly: the wall at night, footsteps, falling grit and the first cracks, a head rising a heave at a time, a hand coming down on the parapet, the eyes, the wall breaking open, the camera pulling back, and then the way in, through the breach. The Beyond the Wall sector is the view from the other side of that hole.

**The art is original and made by code.** `scripts/art` holds the scene as ray-marched sculpture in GLSL: the wall, the titan, the hand, the broken masonry, the sky. `npm run art` renders it in headless Chrome through one shared camera, as separate layers with transparency, in two framings (wide and upright), then encodes them as AVIF and WebP into `src/assets/wall/`, next to `layers.json`, which records where each crop sits in the frame. Those files are committed; ordinary builds never render anything. Use `npm run art -- --draft` to judge a change quickly, or name layers to render only those.

**How it stays smooth.** Every layer is its own element and moves with `transform` or `opacity` only, so the browser composites instead of repainting. `src/scripts/wall.ts` turns scroll progress into about thirty values and sets each one on the few elements that use it (the `USES` table). The values are registered as non-inheriting with `@property` in `Hero.astro`, so nothing else is restyled. To add one: register it, use it in the CSS, and list it in `USES`. The script stops when the section is off screen.

**Without it.** The registered initial values are the finished scene, so under reduced motion, or without JavaScript, the section is one still screen. On desktop a searchlight follows the pointer; touch screens never run that.

### Opening footage and soundtrack

If `public/media/` holds footage, it plays as the opening shot and hands over to the wall on the first scroll; if it holds `theme.mp3`, a Sound switch appears in the command bar. The current footage and soundtrack are third-party *Attack on Titan* material, published by the owner's decision and credited in the footer; to take them down, delete the files (and purge them from history if needed). The dossier avatar (`portrait.jpg`, used when `profile.portrait` is empty) is published the same way. Anything else in `public/media/` is git-ignored and local only. Builds without the files still work: the page opens straight on the wall, and the Sound switch hides itself.

| File | What |
| --- | --- |
| `reel-720.mp4`, `reel-480.mp4` | The opening shot for desktops and phones. H.264, no audio, colour grade baked in. |
| `reel-720-av1.mp4`, `reel-480-av1.mp4` | Optional. The same two in AV1, about a third of the size, for browsers that say they decode it smoothly. |
| `reel-poster.jpg` | Optional first frame, shown until playback starts. |
| `theme.mp3` | Optional soundtrack. On by default as far as browsers allow: most wait for the first click or key. The choice is remembered. |

The footage plays natively at its own frame rate; it is never seeked from the scroll, which is what makes scroll-scrubbed video stutter. It loads only when the section is on screen, pauses once it has faded out, and is skipped under Save-Data. The soundtrack starts downloading only after the page itself has loaded. Bake the grade into the file instead of using CSS filters over it, then make the AV1 versions from the result:

```
ffmpeg -i source.mp4 -an -vf "scale=1280:-2,eq=saturation=0.55:contrast=1.1:brightness=-0.06,vignette=PI/4.5" -r 30 -c:v libx264 -profile:v high -preset slow -crf 23 -g 60 -pix_fmt yuv420p -movflags +faststart public/media/reel-720.mp4
ffmpeg -i public/media/reel-720.mp4 -an -c:v libsvtav1 -preset 5 -crf 40 -g 300 -pix_fmt yuv420p10le -svtav1-params tune=0 -movflags +faststart public/media/reel-720-av1.mp4
ffmpeg -i public/media/reel-480.mp4 -an -c:v libsvtav1 -preset 5 -crf 42 -g 300 -pix_fmt yuv420p10le -svtav1-params tune=0 -movflags +faststart public/media/reel-480-av1.mp4
```

---

## Deploying

The build is a folder of static files (`dist/`), so it runs on any static host. This repository deploys to GitHub Pages at https://deneal2005.github.io/ through two workflows:

- **Publish** (`.github/workflows/pages.yml`) builds and deploys on every push to `main`, or by hand from the Actions tab.
- **Nightly refresh** (`.github/workflows/refresh.yml`) runs Publish once a day so the commit chart stays fresh.

They are separate on purpose. GitHub switches off any workflow with a schedule after 60 days without a commit, and that stops all of its triggers. With the schedule in its own file, only the nightly refresh can go to sleep; pushing always publishes. To wake it, open Actions, choose Nightly refresh and press "Enable workflow".

Elsewhere:

- **Vercel / Netlify / Cloudflare Pages:** import the repository. Build command `npm run build`, output directory `dist`, and set `PUBLIC_SITE_URL` in the project's environment variables.
- **Anything else:** run `npm run build` and upload `dist/`.

CI (`.github/workflows/ci.yml`) runs the type and content checks, the build and the QA crawl on every push and pull request.

---

## Project structure

```
src/
  data/          profile, now, education, the skills path, sections
  content/       work/, journey/ (Markdown, with _template.md files)
  assets/        rendered layers of the scene (wall/), screenshots (work/), the Japanese font
  components/
    chrome/      command bar, dock, operations map, footer
    sections/    the homepage sectors, in order
    journey/     Currently panel, timeline, commit chart
    work/        project spread, screenshots, chapters, figures/ (the diagrams)
    ui/          shared pieces: section header, the mark, icons, links, arrow, scene layers
  lib/           scene layout, the mark, icons, type measurements, plates, media lookup, GitHub client, content queries
  pages/         routes: /, /work/[slug], /journey, /journey/[slug], 404, feed, search index, manifest, sitemap, robots
  scripts/       client JS: the wall sequence, sound, reveals, chrome, map and search, interactions
  styles/        tokens, base, motion, figures
scripts/         QA, screenshots, share images, icons, font subset, art/ (the scene's shaders and renderer)
```

## Design system

- **Colour:** charcoal and black, weathered stone, dirty beige and weathered paper (dossiers, `data-tone="paper"`), muted brown, metal, and off-white type. Red (`--red`, small text `--red-light`) is a signal only: the primary action, the active sector, seals and warnings. Defined once in `src/styles/tokens.css`. Alternate sectors (`data-tone="ink"`) sit on charcoal that fades in and out of the void, so there are no seams.
- **Type:** Archivo at its narrowest, heaviest widths for industrial display type and at normal width for text, IBM Plex Mono for what is typed on the dossier, Noto Sans JP (gothic, heavy) for Japanese labels. Japanese is used as signage and classification, always meaning what it says (人事記録, 在学中, 巨人接近).
- **Icons:** Phosphor (bold), copied into `src/lib/icons.ts`.
- **Motion:** restrained and deliberate. The wall sequence carries the drama; everything after it is quiet. A project's screenshot grows into its report through a cross-document view transition.
- **Accessibility:** semantic landmarks, a skip link, visible focus, a native `<dialog>` for the operations map, `aria-current` on the active sector, a keyboard-readable chart with a table view, no single-key shortcuts, and reduced-motion support throughout. `npm run qa` checks every page against WCAG 2.2 AA, and CI runs it on every pull request.

## Still to fill in

Things only you can provide. Each one is a single field, and nothing shows until it's set:

- [ ] Your role in your own words (`profile.role`, plus a `role:` line on each project)
- [ ] Résumé PDF (`public/resume.pdf` + `profile.links.resume`)
- [ ] What you're learning and exploring (`profile.about`, `now.ts`), and `status` on the skills you're working on (`path.ts`)
- [ ] Your current JLPT level (`ladder.current` in `path.ts`)
- [ ] "What I learned" sections in the case studies
- [ ] A log entry about this rebuild: the newest one still describes the previous version

## Credits

Fonts under the SIL Open Font License: Archivo, IBM Plex Mono, Noto Sans JP. Icons from Phosphor, under the MIT License. The scene is generated by the code in `scripts/art`; the project screenshots are of the projects themselves. The footage, soundtrack and avatar in `public/media/` come from *Attack on Titan* and belong to its rights holders.
