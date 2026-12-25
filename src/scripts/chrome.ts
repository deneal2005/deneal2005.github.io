import { clamp, onFrame } from './env';

/**
 * Command bar and mobile dock: when they show, which sector is on screen
 * (marked in the bar, the operations map and the dock) and reading progress.
 */
export function initChrome() {
  const masthead = document.querySelector<HTMLElement>('[data-masthead]');
  const dock = document.querySelector<HTMLElement>('[data-dock]');
  const dockTitle = document.querySelector<HTMLElement>('[data-dock-title]');
  const dockJa = document.querySelector<HTMLElement>('[data-dock-ja]');
  const progressBars = [...document.querySelectorAll<HTMLElement>('[data-read-fill]')];
  const navLinks = [...document.querySelectorAll<HTMLAnchorElement>('[data-nav]')];
  const sectors = [...document.querySelectorAll<HTMLElement>('[data-sector]')];
  const wall = document.querySelector<HTMLElement>('[data-wall]');

  let lastY = scrollY;
  let current: HTMLElement | null = null;

  onFrame(() => {
    const y = scrollY;
    const vh = innerHeight;
    // Where the opening ends. Pages without one start at zero.
    const wallEnd = wall ? wall.offsetTop + wall.offsetHeight : 0;

    if (masthead) {
      // Over the opening the bar stays clear, so the frame is never boxed in.
      const clearUntil = wallEnd - masthead.offsetHeight;
      masthead.toggleAttribute('data-scrolled', y > Math.max(8, clearUntil));
      if (Math.abs(y - lastY) > 4) masthead.toggleAttribute('data-hidden', y > lastY && y > wallEnd + vh * 0.6);
    }

    // The dock waits until the opening has almost left the screen, so it never covers the hero's own buttons.
    dock?.toggleAttribute('data-shown', y > (wall ? wallEnd - vh * 0.35 : vh * 0.4));

    const max = document.documentElement.scrollHeight - vh;
    const progress = String(max > 0 ? clamp(y / max) : 0);
    for (const bar of progressBars) bar.style.setProperty('--progress', progress);

    // The sector on screen: the last one whose top has passed the upper third.
    let active: HTMLElement | null = null;
    for (const sector of sectors) if (sector.getBoundingClientRect().top <= vh * 0.34) active = sector;
    active ??= sectors[0] ?? null;
    if (active !== current) {
      current = active;
      for (const link of navLinks) {
        if (link.dataset.nav === active?.id) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      }
      if (dockTitle) dockTitle.textContent = active?.dataset.sectorTitle ?? '';
      if (dockJa) dockJa.textContent = active?.dataset.sectorJa ?? '';
    }

    lastY = y;
  });
}
