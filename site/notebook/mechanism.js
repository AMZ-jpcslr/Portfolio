// Workshop details: static label tiles, typewriter keys, cranked viewing cases, the hanging page counter and a dark mode lantern.
// Every effect is decoration on top of complete static HTML.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const storageKey = 'workshop-light';

function whenVisible(elements, callback, options = { threshold: 0.35 }) {
  if (!elements.length) return;
  if (!('IntersectionObserver' in window)) { elements.forEach(callback); return; }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      callback(entry.target);
    }
  }, options);
  for (const element of elements) observer.observe(element);
}

function pinCurrentPlate() {
  const path = location.pathname;
  for (const link of document.querySelectorAll('.site-nav a')) {
    const target = new URL(link.href, location.href);
    if (target.origin !== location.origin) continue;
    if (target.pathname === path && !target.hash) link.setAttribute('aria-current', 'page');
    // The works plate keeps its pin on each work's own page.
    else if (target.pathname === '/works/' && path.startsWith('/projects/')) link.dataset.current = '';
  }
}

// Splits text into letters. "text" keeps one readable copy for assistive tech,
// "label" names a link by its words, and "hidden" is for text that is already decoration.
function splitFlaps(element, mode) {
  if ('flap' in element.dataset) return [...element.querySelectorAll('.flap-char')];
  element.dataset.flap = '';
  const words = element.textContent.replace(/[←↗→↓]/g, '').replace(/\s+/g, ' ').trim();
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) {
    const hidden = walker.currentNode.parentElement.closest('[aria-hidden="true"]');
    if (!hidden || hidden === element || !element.contains(hidden)) nodes.push(walker.currentNode);
  }
  for (const node of nodes) {
    const tokens = node.data.match(/\s+|[　-ヿ㐀-鿿＀-￯]|[^\s　-ヿ㐀-鿿＀-￯]+/g) || [];
    // One wrapper per text run keeps flex gaps in buttons from opening up between letters.
    const fragment = document.createElement('span');
    fragment.className = 'flap-line';
    for (const token of tokens) {
      if (/^\s+$/.test(token)) { fragment.append(token); continue; }
      const word = document.createElement('span');
      word.className = 'flap-word';
      for (const letter of Array.from(token)) {
        const char = document.createElement('span');
        char.className = 'flap-char';
        char.textContent = letter;
        word.append(char);
      }
      fragment.append(word);
    }
    node.replaceWith(fragment);
  }
  if (mode === 'text') {
    const face = document.createElement('span');
    face.setAttribute('aria-hidden', 'true');
    face.append(...element.childNodes);
    const copy = document.createElement('span');
    copy.className = 'sr-only';
    copy.textContent = words;
    element.append(copy, face);
  } else if (mode === 'label') {
    element.setAttribute('aria-label', words);
  }
  return [...element.querySelectorAll('.flap-char')];
}

function wireFlaps() {
  for (const label of document.querySelectorAll(':is(.section-label, .type-label) .type-text')) {
    splitFlaps(label, label.closest('[aria-hidden="true"]') ? 'hidden' : 'text');
  }
}

// Every press springs back like a typewriter key.
function springKeys() {
  if (reduced.matches) return;
  document.addEventListener('click', event => {
    const key = event.target.closest('button, .site-nav a, .chapter-link, .workshop-entry, .github-link, .work-card');
    if (!key) return;
    key.classList.remove('key-spring');
    void key.offsetWidth;
    key.classList.add('key-spring');
    key.addEventListener('animationend', () => key.classList.remove('key-spring'), { once: true });
  });
}

// Screenshots stay in view; a crank pans each one from top to bottom on hover, focus or touch.
function wireCases() {
  const cards = [...document.querySelectorAll('.work-card')];
  for (const image of document.querySelectorAll('.case-window > img')) {
    if (image.complete) continue;
    const frame = image.parentElement;
    frame.classList.add('case-loading');
    const done = () => frame.classList.remove('case-loading');
    image.addEventListener('load', done, { once: true });
    image.addEventListener('error', done, { once: true });
  }
  if (!cards.length || reduced.matches) return;
  for (const card of cards) {
    card.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') card.classList.add('case-open'); });
    card.addEventListener('pointerleave', event => { if (event.pointerType === 'mouse') card.classList.remove('case-open'); });
    card.addEventListener('focus', () => card.classList.add('case-open'));
    card.addEventListener('blur', () => { if (!card.matches(':hover')) card.classList.remove('case-open'); });
  }
  // Touch screens cannot hover, so each case is cranked once while it sits well inside the view.
  if (!matchMedia('(hover: hover)').matches) {
    whenVisible(cards, card => {
      card.classList.add('case-open');
      setTimeout(() => card.classList.remove('case-open'), 3200);
    }, { threshold: 0.7 });
  }
}

// The odometer hangs on a chain from the tip of the reading bar and swings as the page moves.
function hangReadingTag() {
  const meter = document.querySelector('.reading-progress');
  const odometer = meter?.querySelector('.reading-odometer');
  if (!odometer) return;
  const hanger = document.createElement('span');
  hanger.className = 'reading-hanger';
  hanger.setAttribute('aria-hidden', 'true');
  hanger.innerHTML = '<span class="reading-hook"></span><span class="reading-chain"></span>';
  odometer.before(hanger);
  hanger.append(odometer);
  // Grab the tag and drag it along the bar to move through the page.
  hanger.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    event.preventDefault();
    hanger.setPointerCapture(event.pointerId);
    hanger.classList.add('dragging');
    const move = moveEvent => {
      const root = document.scrollingElement;
      const ratio = Math.min(1, Math.max(0, moveEvent.clientX / meter.clientWidth));
      root.scrollTop = ratio * (root.scrollHeight - root.clientHeight);
    };
    const release = () => {
      hanger.classList.remove('dragging');
      hanger.removeEventListener('pointermove', move);
    };
    hanger.addEventListener('pointermove', move);
    hanger.addEventListener('pointerup', release, { once: true });
    hanger.addEventListener('pointercancel', release, { once: true });
  });
  if (reduced.matches) return;
  let last = scrollY;
  let angle = 0;
  let speed = 0;
  let frame = 0;
  function swing() {
    speed = speed * .86 - angle * .07;
    angle = Math.max(-9, Math.min(9, angle + speed)); // stays inside its lane
    hanger.style.setProperty('--swing', angle.toFixed(2) + 'deg');
    frame = Math.abs(angle) > .05 || Math.abs(speed) > .05 ? requestAnimationFrame(swing) : 0;
  }
  addEventListener('scroll', () => {
    const delta = scrollY - last;
    last = scrollY;
    // The tip runs ahead and the tag lags behind it, like a weight on a chain.
    speed += Math.max(-3, Math.min(3, delta * .05));
    if (!frame) frame = requestAnimationFrame(swing);
  }, { passive: true });
}

function setNight(on, switching) {
  const root = document.documentElement;
  if (switching && !reduced.matches) {
    root.classList.add('workshop-switching');
    setTimeout(() => root.classList.remove('workshop-switching'), 250);
  }
  if (on) root.dataset.workshop = 'night';
  else delete root.dataset.workshop;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', on ? '#29231f' : '#f7f3e9');
}

const lanternArt = `<svg viewBox="0 0 32 44" aria-hidden="true" focusable="false">
  <circle class="lantern-glow" cx="16" cy="23" r="15"/>
  <path d="M11 7a5 5 0 0 1 10 0" fill="none" stroke="#6f513b" stroke-width="2"/>
  <path d="M10 11h12l-2.5-4h-7z" fill="#cba569" stroke="#6f513b" stroke-width="1.2" stroke-linejoin="round"/>
  <rect class="lantern-glass" x="9.5" y="11" width="13" height="22" rx="3"/>
  <g class="lantern-flame"><path d="M16 17.5c3.2 4 4 7.2 0 10.5c-4-3.3-3.2-6.5 0-10.5z" fill="#f39b3c"/><path d="M16 21c1.6 2.2 2 3.9 0 5.6c-2-1.7-1.6-3.4 0-5.6z" fill="#fff4cf"/></g>
  <path class="lantern-smoke" d="M16 18q-2-3 0-6t0-6" fill="none" stroke="#9a9184" stroke-width="1.6" stroke-linecap="round"/>
  <rect x="15" y="27.5" width="2" height="4" fill="#3a322c"/>
  <g stroke="#6f513b" stroke-width="1.6"><path d="M9.8 11v22M22.2 11v22"/></g>
  <rect x="7" y="32.5" width="18" height="5" rx="1.6" fill="#cba569" stroke="#6f513b" stroke-width="1.2"/>
  <rect x="9.5" y="37.5" width="13" height="2.5" rx="1" fill="#6f513b"/>
</svg>`;

const skyDial = `<svg class="sky-dial" viewBox="-50 -50 100 100" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="sky-day" x1="0" y1="-50" x2="0" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#8fc3dd"/><stop offset="1" stop-color="#f4e2b4"/></linearGradient>
    <linearGradient id="sky-night" x1="0" y1="50" x2="0" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#141a33"/><stop offset="1" stop-color="#36406b"/></linearGradient>
  </defs>
  <path d="M-50 0a50 50 0 0 1 100 0z" fill="url(#sky-day)"/>
  <path d="M-50 0a50 50 0 0 0 100 0z" fill="url(#sky-night)"/>
  <g transform="translate(-19 -24) scale(.85)"><g stroke="#e0922f" stroke-width="2" stroke-linecap="round">${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<line x1="0" y1="-11" x2="0" y2="-14" transform="rotate(${a})"/>`).join('')}</g><circle r="8" fill="#f5b544" stroke="#c97a22" stroke-width="1.5"/></g>
  <g transform="translate(19 24) rotate(180) scale(.9)"><path d="M-2-9a9 9 0 1 0 9 12a7 7 0 1 1-9-12z" fill="#f2e6c2" stroke="#c9b98a" stroke-width="1"/></g>
  <g fill="#f2e6c2"><circle cx="-10" cy="30" r="1.3"/><circle cx="-30" cy="14" r="1"/><circle cx="8" cy="40" r="1"/><circle cx="40" cy="8" r="1.2"/></g>
  <g fill="#fffaf0" opacity=".85"><path d="M14-30q4-5 9-1q5-3 7 2q4 1 2 4h-20q-2-3 2-5z"/></g>
  <line x1="-50" y1="0" x2="50" y2="0" stroke="#6f513b" stroke-width="1.2"/>
</svg>`;

// Dark mode switch: a lantern in the header with a sky dial behind it.
function addLantern() {
  const header = document.querySelector('.site-header');
  if (!header) return;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'lantern-switch';
  button.setAttribute('role', 'switch');
  button.setAttribute('aria-label', 'ダークモード');
  button.innerHTML = '<span class="lantern">' + lanternArt + '</span>';
  // Behind the lantern a sky dial turns half a revolution with each press: the sun sets and the moon rises.
  button.insertAdjacentHTML('afterbegin', '<span class="sky-window" aria-hidden="true">' + skyDial + '</span>');
  let turns = document.documentElement.dataset.workshop === 'night' ? 1 : 0;
  button.style.setProperty('--sky-turn', turns * 180 + 'deg');
  const night = document.documentElement.dataset.workshop === 'night';
  button.setAttribute('aria-checked', String(night));
  setNight(night, false);
  // The lamp sits before the menu, so the menu button keeps the corner and the tab order matches what is seen.
  header.insertBefore(button, header.querySelector('.site-menu'));
  // The room changes at once; only the sky dial turns, in a quarter of a second.
  button.addEventListener('click', () => {
    const on = button.getAttribute('aria-checked') !== 'true';
    turns++;
    button.style.setProperty('--sky-turn', turns * 180 + 'deg');
    button.setAttribute('aria-checked', String(on));
    try { localStorage.setItem(storageKey, on ? 'night' : 'day'); } catch { /* The switch still works for this page. */ }
    setNight(on, true);
  });
}

export function wireWorkshopMechanisms() {
  pinCurrentPlate();
  wireFlaps();
  springKeys();
  wireCases();
  hangReadingTag();
  addLantern();
}
