import { finePointer, reducedMotion } from './env';
import { initSearch } from './search';

/** The operations map: opening and closing it, its search, and in-page jumps once it has closed. */
export function initContents() {
  const dialog = document.querySelector<HTMLDialogElement>('#contents');
  if (!dialog) return;
  const openers = document.querySelectorAll<HTMLButtonElement>('[data-contents-open]');
  const search = initSearch(dialog);

  const open = () => {
    if (dialog.open) return;
    dialog.showModal();
    openers.forEach((button) => button.setAttribute('aria-expanded', 'true'));
    // On a touch screen this would throw the keyboard over the map before anyone asked to type.
    if (finePointer.matches) search?.focus();
  };

  openers.forEach((button) => {
    button.setAttribute('aria-expanded', 'false');
    button.addEventListener('click', open);
  });

  addEventListener('keydown', (event) => {
    if (event.key.toLowerCase() !== 'k' || !(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return;
    event.preventDefault();
    open();
    search?.focus();
  });

  dialog.querySelector('[data-contents-close]')?.addEventListener('click', () => dialog.close());

  dialog.addEventListener('close', () => {
    openers.forEach((button) => button.setAttribute('aria-expanded', 'false'));
    search?.reset();
  });

  // Following a link closes the map first. Same-page sectors are scrolled to by hand,
  // because the page is still scroll-locked when the browser would handle the jump.
  dialog.addEventListener('click', (event) => {
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[data-contents-link]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
    const url = new URL(link.href);
    const target = url.pathname === location.pathname && url.hash ? document.getElementById(url.hash.slice(1)) : null;
    dialog.close();
    if (!target) return;
    event.preventDefault();
    history.pushState(null, '', url.hash);
    // scrollIntoView forces the style update, so the scroll lock from the open dialog is already gone.
    target.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'start' });
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  });
}
