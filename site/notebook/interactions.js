import { introduceWelcome } from './welcome-ink.js';
import { wireWorkshopMechanisms } from './mechanism.js';

const legacyProjects = new Map([
  ['mania', 'mania'], ['Syukatu-Note', 'career'], ['Streaming-Screen', 'stream'],
  ['Yomiage_Discord_Bot', 'voice'], ['Shindo_Discord_Bot', 'weather'],
  ['Artificial-Moral-Architecture', 'moral'], ['ssl-inspection-prodxy', 'proxy'], ['SSL-DEMO', 'soccer'],
]);

function openLegacyBookmark() {
  if (location.pathname !== '/') return;
  const id = new URLSearchParams(location.hash.slice(1)).get('project');
  if (legacyProjects.has(id)) location.replace('/projects/' + legacyProjects.get(id) + '/');
}

function rememberWorkPosition() {
  const gallery = document.querySelector('.work-gallery');
  const key = 'notebook-work-position';
  try {
    const storage = window.sessionStorage;
    const from = document.referrer ? new URL(document.referrer) : null;
    if (!gallery) {
      // A direct visit should not inherit a position from an earlier visit.
      if (performance.getEntriesByType('navigation')[0]?.type === 'navigate' &&
          (from?.origin !== location.origin || !['/', '/works/'].includes(from.pathname))) storage.removeItem(key);
      return;
    }
    gallery.addEventListener('click', event => {
      const card = event.target.closest('a.work-card');
      if (!card || event.defaultPrevented || event.button !== 0 || event.ctrlKey ||
          event.metaKey || event.altKey || event.shiftKey) return;
      try {
        storage.setItem(key, JSON.stringify({
          id: card.id, top: card.getBoundingClientRect().top, width: innerWidth,
        }));
      } catch { /* The card fragment still works if storage is full. */ }
    });

    const card = document.getElementById(location.hash.slice(1));
    const saved = storage.getItem(key);
    storage.removeItem(key);
    if (!card?.matches('a.work-card') || !saved || !from) return;
    const position = JSON.parse(saved);
    if (from.origin !== location.origin || from.pathname !== card.pathname || position.id !== card.id ||
        position.width !== innerWidth || !Number.isFinite(position.top) || position.top >= innerHeight ||
        position.top + card.offsetHeight <= 0) return;
    const padding = getComputedStyle(document.documentElement).scrollPaddingTop;
    card.style.scrollMarginTop = 'calc(' + position.top + 'px - ' + padding + ')';
    card.focus({ preventScroll: true });
    card.scrollIntoView({ behavior: 'instant', block: 'start' });
  } catch { /* Native fragment navigation works without session storage. */ }
}

function wirePortrait() {
  const portrait = document.querySelector('[data-portrait]');
  if (!portrait) return;
  const images = portrait.querySelectorAll('img');
  let pointerType;
  Promise.all(Array.from(images, image => image.decode())).then(
    () => { portrait.disabled = false; },
    () => { /* Leave the available artwork static. */ }
  );
  portrait.addEventListener('pointerdown', event => { pointerType = event.pointerType; });
  portrait.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') portrait.setAttribute('aria-pressed', 'true');
  });
  portrait.addEventListener('click', event => {
    // WebKit can label the synthesized click after a tap as a mouse click.
    if (event.detail > 0 && pointerType === 'mouse') return;
    portrait.setAttribute('aria-pressed', String(portrait.getAttribute('aria-pressed') !== 'true'));
  });
  portrait.addEventListener('pointerleave', event => {
    if (event.pointerType === 'mouse') portrait.setAttribute('aria-pressed', 'false');
  });
}

function trackReadingProgress() {
  const meter = document.querySelector('.reading-progress');
  const root = document.scrollingElement;
  // A three-drum odometer reads the percentage; each drum rolls to its digit.
  const odometer = document.createElement('span');
  odometer.className = 'reading-odometer';
  odometer.setAttribute('aria-hidden', 'true');
  odometer.innerHTML = '<span class="odometer-drum"><span>0123456789</span></span>'.repeat(3) + '<small>%</small>';
  const drums = odometer.querySelectorAll('.odometer-drum');
  meter.append(odometer);
  let frame = 0;
  function update() {
    frame = 0;
    const range = root.scrollHeight - root.clientHeight;
    meter.hidden = range <= 0;
    if (meter.hidden) return;
    const position = Math.max(0, root.scrollTop);
    // Fractional pixels can leave the bottom just short of the integer scroll height.
    const ratio = position > 0 && range - position < 1 ? 1 : Math.min(1, position / range);
    meter.style.setProperty('--reading-ratio', ratio);
    const percent = String(Math.round(ratio * 100));
    percent.padStart(3, '0').split('').forEach((digit, index) => drums[index].style.setProperty('--digit', digit));
    if (meter.getAttribute('aria-valuenow') !== percent) meter.setAttribute('aria-valuenow', percent);
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', schedule);
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(document.body);
  update();
}

// Elements are visible in static HTML and whenever motion or observation is unavailable.
function animateNotebookEntries() {
  if (!('IntersectionObserver' in window)) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      if (!reduced.matches) entry.target.classList.add('ink-appears');
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.08 });
  for (const element of document.querySelectorAll('[data-reveal]')) observer.observe(element);
}

// The header stays reachable: it tucks away while reading down and comes back on any scroll up.
function followHeader() {
  const header = document.querySelector('.site-header');
  if (!header) return;
  let last = scrollY, ticking = false;
  const update = () => {
    ticking = false;
    const y = Math.max(0, scrollY);
    header.classList.toggle('is-stuck', y > 4);
    if (Math.abs(y - last) < 6) return;
    header.classList.toggle('is-hidden', !header.classList.contains('menu-open') && y > last && y > header.offsetHeight * 2);
    last = y;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  // The page meter hangs just below the header while the header shows.
  const measure = () => document.documentElement.style.setProperty('--header-h', header.offsetHeight + 'px');
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(header);
  measure();
  update();
}

// The page links fold into one brass button. Without this script the links stay in the header as plain plates.
function wireMenu() {
  const header = document.querySelector('.site-header');
  const button = header?.querySelector('.menu-button');
  const panel = header?.querySelector('.site-nav');
  if (!button || !panel) { document.documentElement.classList.remove('menu-js'); return; }
  const menu = button.parentElement;
  const isOpen = () => button.getAttribute('aria-expanded') === 'true';
  function setOpen(open, { focus = false } = {}) {
    if (open === isOpen()) return;
    button.setAttribute('aria-expanded', String(open));
    header.classList.toggle('menu-open', open);
    if (open) {
      header.classList.remove('is-hidden');
      if (focus) panel.querySelector('a')?.focus({ preventScroll: true });
    } else if (focus) button.focus({ preventScroll: true });
  }
  button.hidden = false;
  document.documentElement.classList.add('menu-js');
  button.addEventListener('click', () => setOpen(!isOpen(), { focus: true }));
  panel.addEventListener('click', event => { if (event.target.closest('a')) setOpen(false); });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !isOpen()) return;
    // Focus returns to the button unless the reader has already moved on to something else.
    setOpen(false, { focus: menu.contains(document.activeElement) || document.activeElement === document.body });
  });
  document.addEventListener('pointerdown', event => { if (!menu.contains(event.target)) setOpen(false); });
  // Tabbing past the last link closes the list behind the reader.
  menu.addEventListener('focusout', event => {
    if (event.relatedTarget && !menu.contains(event.relatedTarget)) setOpen(false);
  });
  // A page restored from the back/forward cache comes back with the list closed.
  addEventListener('pageshow', () => setOpen(false));
}

wireMenu();
openLegacyBookmark();
followHeader();
rememberWorkPosition();
trackReadingProgress();
window.addEventListener('hashchange', openLegacyBookmark);
wirePortrait();
introduceWelcome();
animateNotebookEntries();
wireWorkshopMechanisms();
