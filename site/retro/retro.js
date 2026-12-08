// YOMA-OS window manager and gimmicks. Everything reacts to a click, a key or a hover.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const phone = () => matchMedia('(max-width: 760px)').matches;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const restart = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

  const wins = $$('[data-win]');
  const tasks = $('[data-tasks]');
  let z = 20;

  /* ── windows ────────────────────────────────────── */
  function front(win, hash = true) {
    wins.forEach(w => w.classList.toggle('is-front', w === win));
    win.style.zIndex = ++z;
    if (hash && location.hash !== '#' + win.id) history.replaceState(null, '', '#' + win.id);
    renderTasks();
  }
  function open(id, { animate = true } = {}) {
    const win = document.getElementById(id);
    if (!win || !win.hasAttribute('data-win')) return;
    const wasClosed = win.hasAttribute('data-closed') || win.hasAttribute('data-min');
    win.removeAttribute('data-closed'); win.removeAttribute('data-min');
    front(win);
    if (wasClosed && animate && !reduced) restart(win, 'is-opening');
    $('.titlebar button', win)?.focus({ preventScroll: true });
  }
  function close(win) {
    win.setAttribute('data-closed', '');
    win.classList.remove('is-front');
    const next = topOpen();
    if (next) front(next); else { history.replaceState(null, '', location.pathname); renderTasks(); }
  }
  function minimize(win) {
    win.setAttribute('data-min', '');
    win.classList.remove('is-front');
    const next = topOpen();
    if (next) front(next); else renderTasks();
  }
  const visible = w => !w.hasAttribute('data-closed') && !w.hasAttribute('data-min');
  const topOpen = () => wins.filter(visible).sort((a, b) => (+b.style.zIndex || 0) - (+a.style.zIndex || 0))[0];

  function renderTasks() {
    tasks.replaceChildren(...wins.filter(w => !w.hasAttribute('data-closed')).map(w => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'task'; b.textContent = w.dataset.title;
      b.setAttribute('aria-pressed', String(w.classList.contains('is-front')));
      b.classList.toggle('is-min', w.hasAttribute('data-min'));
      b.addEventListener('click', () => (w.classList.contains('is-front') ? minimize(w) : open(w.id)));
      return b;
    }));
  }

  wins.forEach(win => {
    win.addEventListener('pointerdown', () => { if (!win.classList.contains('is-front')) front(win); });
    $('[data-close]', win).addEventListener('click', () => close(win));
    $('[data-min]', win).addEventListener('click', () => minimize(win));
    // drag by the title bar (desktop only)
    const bar = $('.titlebar', win);
    bar.addEventListener('pointerdown', e => {
      if (e.target.closest('button') || phone() || e.button !== 0) return;
      const area = win.parentElement.getBoundingClientRect();
      const sx = e.clientX - win.offsetLeft, sy = e.clientY - win.offsetTop;
      bar.setPointerCapture(e.pointerId);
      const move = ev => {
        win.style.left = Math.min(Math.max(ev.clientX - sx, -win.offsetWidth + 80), area.width - 80) + 'px';
        win.style.top = Math.min(Math.max(ev.clientY - sy, 0), area.height - 30) + 'px';
      };
      bar.addEventListener('pointermove', move);
      bar.addEventListener('pointerup', () => bar.removeEventListener('pointermove', move), { once: true });
    });
  });

  document.addEventListener('click', e => {
    const opener = e.target.closest('[data-open]');
    if (opener) {
      e.preventDefault();
      open(opener.dataset.open);
      if (opener.dataset.gotoStep) wizardGo(+opener.dataset.gotoStep);
      opener.closest('.menu')?.querySelector('.menu-btn')?.blur();
      return;
    }
    if (e.target.closest('[data-close-self]')) close(e.target.closest('[data-win]'));
    if (e.target.closest('[data-close-all]')) wins.forEach(w => w.setAttribute('data-closed', '')), renderTasks(), history.replaceState(null, '', location.pathname);
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const zoomed = $('.viewer-frame[aria-pressed="true"]');
    if (zoomed) { zoomed.setAttribute('aria-pressed', 'false'); return; }
    const top = topOpen();
    if (top && top.id !== 'profile') close(top);
  });
  window.addEventListener('hashchange', () => open(location.hash.slice(1)));

  /* ── menu bar extras ────────────────────────────── */
  const screen = $('[data-screen]');
  let wall = 0;
  $('[data-wallpaper]').addEventListener('click', () => { wall = (wall + 1) % 3; screen.dataset.wall = wall; });
  $('[data-tidy]').addEventListener('click', () => {
    wins.filter(visible).sort((a, b) => (+a.style.zIndex || 0) - (+b.style.zIndex || 0)).forEach((w, i) => {
      w.style.left = 24 + i * 28 + 'px'; w.style.top = 16 + i * 28 + 'px';
    });
  });
  const clock = $('[data-clock]');
  const tick = () => { const d = new Date(); clock.textContent = `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  tick(); setInterval(tick, 20000);

  // CRT power: collapse to a line, then show a dark screen; press again to switch on.
  const crt = $('[data-crt]');
  $$('[data-power]').forEach(b => b.addEventListener('click', () => {
    if (crt.classList.contains('is-off')) {
      crt.classList.remove('is-off'); restart(crt, 'is-booting');
      setTimeout(() => crt.classList.remove('is-booting'), 420);
    } else {
      crt.classList.add('is-turning');
      setTimeout(() => { crt.classList.remove('is-turning'); crt.classList.add('is-off'); }, reduced ? 0 : 330);
    }
  }));

  /* ── profile terminal ───────────────────────────── */
  const term = $('[data-term]');
  const caretLine = term.lastElementChild;
  let typing = null;
  $$('[data-cmd]').forEach(btn => btn.addEventListener('click', () => {
    if (typing) { clearInterval(typing.id); typing.out.textContent = typing.text; typing = null; }
    const cmd = document.createElement('p'); cmd.innerHTML = '<b>A:\\&gt;</b> '; cmd.append(btn.dataset.cmd);
    const out = document.createElement('p'); out.className = 'term-out';
    term.insertBefore(cmd, caretLine); term.insertBefore(out, caretLine);
    const text = btn.dataset.out;
    if (reduced) { out.textContent = text; term.scrollTop = term.scrollHeight; return; }
    let i = 0;
    typing = { out, text, id: setInterval(() => {
      i = Math.min(text.length, i + 4); out.textContent = text.slice(0, i); term.scrollTop = term.scrollHeight;
      if (i >= text.length) { clearInterval(typing.id); typing = null; }
    }, 16) };
  }));
  const portrait = $('[data-portrait]');
  portrait.addEventListener('click', () => portrait.setAttribute('aria-pressed', String(portrait.getAttribute('aria-pressed') !== 'true')));

  /* ── works folder ───────────────────────────────── */
  const files = $('[data-files]');
  const head = $('.list-head');
  $$('[data-view]').forEach(b => b.addEventListener('click', () => {
    $$('[data-view]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    files.classList.toggle('is-list', b.dataset.view === 'list');
    head.classList.toggle('is-list', b.dataset.view === 'list');
  }));
  $$('[data-filter]').forEach(b => b.addEventListener('click', () => {
    $$('[data-filter]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    let n = 0;
    $$('li', files).forEach(li => { const show = b.dataset.filter === 'all' || li.dataset.type === b.dataset.filter; li.hidden = !show; n += show; });
    $('#works [data-count]').textContent = `${n} 項目 ・ アイコンを押すと開きます`;
  }));

  /* ── tabs ───────────────────────────────────────── */
  $$('[role="tablist"]').forEach(list => {
    const tabs = $$('[role="tab"]', list);
    const select = tab => tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      panel.toggleAttribute('data-off', !on);
      if (on) restart(panel, 'is-shown');
      if (!on) panel.querySelectorAll('video').forEach(v => v.pause());
    });
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(tab));
      tab.addEventListener('keydown', e => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        const next = tabs[(i + d + tabs.length) % tabs.length]; next.focus(); select(next);
      });
    });
  });
  $$('[data-zoom]').forEach(b => b.addEventListener('click', () => b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'))));

  /* ── route wizard ───────────────────────────────── */
  const wizard = $('[data-wizard]');
  const pages = $$('.wz-page', wizard), stepItems = $$('.wz-steps li', wizard);
  let step = 0;
  function wizardGo(n) {
    step = Math.max(0, Math.min(pages.length - 1, n));
    pages.forEach((p, i) => { p.toggleAttribute('data-off', i !== step); if (i === step) restart(p, 'is-shown'); });
    stepItems.forEach((li, i) => { li.classList.toggle('is-done', i < step); li.toggleAttribute('aria-current', i === step); if (i === step) li.setAttribute('aria-current', 'step'); });
    $('[data-prev]', wizard).disabled = step === 0;
    const next = $('[data-next]', wizard);
    next.textContent = step === pages.length - 1 ? '完了' : '次へ >';
    $('.wz-count', wizard).textContent = `${step + 1} / ${pages.length}`;
  }
  $('[data-prev]', wizard).addEventListener('click', () => wizardGo(step - 1));
  $('[data-next]', wizard).addEventListener('click', () => (step === pages.length - 1 ? close($('#route')) : wizardGo(step + 1)));
  $$('[data-step]', wizard).forEach(b => b.addEventListener('click', () => wizardGo(+b.dataset.step)));

  /* ── contact form: open the mail app with the subject and body ── */
  $('[data-mail]').addEventListener('submit', e => {
    e.preventDefault();
    const f = e.currentTarget;
    const q = new URLSearchParams({ subject: f.subject.value, body: f.body.value }).toString().replace(/\+/g, '%20');
    location.href = `${f.action}?${q}`;
  });

  /* ── start: profile is open; a #hash opens that window ── */
  $$('[data-win]:not([data-closed])').forEach(w => front(w, false));
  const start = location.hash.slice(1);
  if (start && document.getElementById(start)?.hasAttribute('data-win')) open(start, { animate: false });
  renderTasks();
})();
