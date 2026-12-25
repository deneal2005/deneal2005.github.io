import type { SearchItem } from '../pages/search.json';

/** Lower case without accents, so "resume" finds "Résumé". */
const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

/** The title with the part that matched marked. Lengths only line up when nothing was stripped; otherwise it stays plain. */
function marked(title: string, terms: string[]) {
  const strong = document.createElement('strong');
  const text = plain(title);
  const term = terms.find((t) => text.includes(t));
  if (!term || text.length !== title.length) {
    strong.textContent = title;
    return strong;
  }
  const at = text.indexOf(term);
  const mark = document.createElement('mark');
  mark.textContent = title.slice(at, at + term.length);
  strong.append(title.slice(0, at), mark, title.slice(at + term.length));
  return strong;
}

/**
 * Search in the operations map. The index is a small JSON file, fetched on the
 * first visit to the field; the map stays in view until there is something to show.
 */
export function initSearch(dialog: HTMLDialogElement) {
  const input = dialog.querySelector<HTMLInputElement>('[data-search]');
  const results = dialog.querySelector<HTMLElement>('[data-search-results]');
  const plan = dialog.querySelector<HTMLElement>('[data-search-plan]');
  const status = dialog.querySelector<HTMLElement>('[data-search-status]');
  const key = dialog.querySelector<HTMLElement>('[data-search-key]');
  if (!input || !results || !plan || !status) return null;

  if (key && matchMedia('(hover: hover)').matches) {
    key.textContent = /Mac|iP(hone|ad)/.test(navigator.userAgent) ? '⌘ K' : 'Ctrl K';
    key.hidden = false;
  }

  let index: (SearchItem & { text: string })[] | null = null;
  let loading: Promise<void> | null = null;
  const load = () =>
    (loading ??= fetch('/search.json')
      .then((response) => {
        if (!response.ok) throw new Error(String(response.status));
        return response.json() as Promise<SearchItem[]>;
      })
      .then((items) => {
        index = items.map((item) => ({ ...item, text: plain([item.title, item.detail, item.words].join(' ')) }));
      })
      .catch(() => {
        loading = null; // try again on the next key press
      }));

  const message = (text: string) => {
    const p = document.createElement('p');
    p.className = 'none';
    p.textContent = text;
    results.replaceChildren(p);
    status.textContent = text;
  };

  const show = async () => {
    const query = input.value.trim();
    const searching = query.length > 0;
    results.hidden = !searching;
    plan.hidden = searching;
    if (!searching) {
      results.replaceChildren();
      status.textContent = '';
      return;
    }

    if (!index) await load();
    if (query !== input.value.trim()) return; // typed on while it was loading
    if (!index) return message('The search index didn’t load. Check your connection and keep typing to try again.');

    const terms = plain(query).split(/\s+/);
    const score = (item: { title: string }) => {
      const title = plain(item.title);
      return title.startsWith(terms[0]) ? 0 : terms.some((t) => title.includes(t)) ? 1 : 2;
    };
    const found = index
      .filter((item) => terms.every((t) => item.text.includes(t)))
      .map((item, i) => ({ item, i, s: score(item) }))
      .sort((a, b) => a.s - b.s || a.i - b.i)
      .map(({ item }) => item);
    if (!found.length) return message(`Nothing matches “${query}”. Try a tool, a project or a month.`);

    const groups = new Map<string, HTMLUListElement>();
    results.replaceChildren();
    for (const item of found.slice(0, 24)) {
      if (!groups.has(item.group)) {
        const section = document.createElement('section');
        const heading = document.createElement('h3');
        heading.textContent = item.group;
        const rows = document.createElement('ul');
        section.append(heading, rows);
        results.append(section);
        groups.set(item.group, rows);
      }
      const link = document.createElement('a');
      link.className = 'hit';
      link.href = item.href;
      link.dataset.contentsLink = '';
      const detail = document.createElement('span');
      detail.textContent = item.detail;
      link.append(marked(item.title, terms), detail);
      const row = document.createElement('li');
      row.append(link);
      groups.get(item.group)!.append(row);
    }
    status.textContent = `${found.length} result${found.length === 1 ? '' : 's'}`;
  };

  const links = () => [...results.querySelectorAll<HTMLAnchorElement>('a')];

  input.addEventListener('focus', load, { once: true });
  input.addEventListener('input', show);
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') links()[0]?.click();
    if (event.key === 'ArrowDown' && links().length) {
      event.preventDefault();
      links()[0].focus();
    }
  });
  results.addEventListener('keydown', (event) => {
    const all = links();
    const at = all.indexOf(document.activeElement as HTMLAnchorElement);
    if (at < 0 || !['ArrowDown', 'ArrowUp'].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'ArrowUp' && at === 0) input.focus();
    else all[Math.min(all.length - 1, at + (event.key === 'ArrowDown' ? 1 : -1))].focus();
  });

  return {
    focus: () => input.focus(),
    reset: () => {
      input.value = '';
      show();
    },
  };
}
