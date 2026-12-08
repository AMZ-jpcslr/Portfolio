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
  // hash: 'replace' (default), 'push' (phones, so the back button closes the window) or false
  function front(win, hash = 'replace') {
    wins.forEach(w => w.classList.toggle('is-front', w === win));
    win.style.zIndex = ++z;
    if (hash && location.hash !== '#' + win.id) history[hash === 'push' ? 'pushState' : 'replaceState'](null, '', '#' + win.id);
    renderTasks();
  }
  // keep a window inside the screen on desktop sizes
  function fit(win) {
    if (phone() || !win.offsetWidth) return;
    const area = win.parentElement;
    const left = Math.min(win.offsetLeft, Math.max(0, area.clientWidth - win.offsetWidth - 8));
    const top = Math.min(win.offsetTop, Math.max(0, area.clientHeight - Math.min(win.offsetHeight, area.clientHeight) - 6));
    if (left !== win.offsetLeft) win.style.left = left + 'px';
    if (top !== win.offsetTop) win.style.top = top + 'px';
  }
  function open(id, { animate = true, hash = phone() ? 'push' : 'replace' } = {}) {
    const win = document.getElementById(id);
    if (!win || !win.hasAttribute('data-win')) return;
    const wasClosed = win.hasAttribute('data-closed') || win.hasAttribute('data-min');
    win.removeAttribute('data-closed'); win.removeAttribute('data-min');
    front(win, hash);
    fit(win);
    if (wasClosed && animate && !reduced) restart(win, 'is-opening');
    if (!tourOn) $('.titlebar button', win)?.focus({ preventScroll: true });
  }
  function showDesktop() {
    wins.filter(visible).forEach(w => { w.setAttribute('data-min', ''); w.classList.remove('is-front'); });
    if (location.hash) history.replaceState(null, '', location.pathname);
    renderTasks();
  }
  let tourOn = false;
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
    if (!boot.hidden) { leaveBoot(openReadme); return; }
    if (tourOn) { endTour(); return; }
    const zoomed = $('.viewer-frame[aria-pressed="true"]');
    if (zoomed) { zoomed.setAttribute('aria-pressed', 'false'); return; }
    const top = topOpen();
    if (top && top.id !== 'profile') close(top);
  });
  // back/forward: a #hash opens that window; no hash shows the desktop (phones use this to "go back")
  const followHash = () => {
    const id = location.hash.slice(1);
    if (id && document.getElementById(id)?.hasAttribute('data-win')) open(id, { hash: false });
    else if (phone()) showDesktop();
  };
  window.addEventListener('popstate', followHash);
  window.addEventListener('hashchange', followHash);
  window.addEventListener('resize', () => { wins.filter(visible).forEach(fit); if (tourOn) placeCoach(); });

  // menus: hover on desktop, tap to open/close on touch screens
  const menus = $$('.menu');
  // A second tap on the same name, a tap outside, or choosing an item closes the menu.
  const closeMenus = () => {
    menus.forEach(m => { m.classList.remove('open'); $('.menu-btn', m).setAttribute('aria-expanded', 'false'); });
    if (document.activeElement?.closest('.menubar')) document.activeElement.blur();
  };
  menus.forEach(menu => $('.menu-btn', menu).addEventListener('click', e => {
    e.stopPropagation();
    const on = !menu.classList.contains('open');
    closeMenus();
    if (!on) return;
    menu.classList.add('open');
    e.currentTarget.setAttribute('aria-expanded', 'true');
    if (!e.currentTarget.matches(':focus')) e.currentTarget.focus({ preventScroll: true });
  }));
  document.addEventListener('click', e => {
    if (!e.target.closest('.menu-btn')) closeMenus();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && menus.some(m => m.classList.contains('open'))) closeMenus(); });
  $('[data-home]').addEventListener('click', showDesktop);

  /* ── menu bar extras ────────────────────────────── */
  const screen = $('[data-screen]');
  let wall = 0;
  /* ── 表示サイズ (text size): 小 / 中 / 大, remembered on this device ── */
  const zoomBtns = $$('[data-zoom-set]');
  const setZoom = (z, save = true) => {
    if (z === 'm') delete document.documentElement.dataset.zoom; else document.documentElement.dataset.zoom = z;
    zoomBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.zoomSet === z)));
    if (save) { try { localStorage.setItem('yoma-zoom', z); } catch { /* private mode */ } }
  };
  setZoom(document.documentElement.dataset.zoom || 'm', false);
  zoomBtns.forEach(b => b.addEventListener('click', () => setZoom(b.dataset.zoomSet)));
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
    $$('[data-group]', files).forEach(li => { li.hidden = b.dataset.filter !== 'all'; });
    $$('li[data-type]', files).forEach(li => { const show = b.dataset.filter === 'all' || li.dataset.type === b.dataset.filter; li.hidden = !show; n += show; });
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

  /* ── tutorial: a ring around one part of the screen and a card that explains it ── */
  const store = {
    get: (k, s = localStorage) => { try { return s.getItem(k); } catch { return null; } },
    set: (k, v, s = localStorage) => { try { s.setItem(k, v); } catch { /* private mode */ } },
  };
  const coach = $('[data-coach]');
  const ring = $('[data-coach-ring]');
  const card = $('.coach-card', coach);
  const steps = [
    { target: '.dicons', spTarget: '.dicons li:first-child', prep: () => { showDesktop(); $('.desktop').scrollTop = 0; }, title: 'デスクトップのアイコン',
      pc: 'アイコンをクリックすると、その内容がウィンドウで開きます。作品・歩み・スキル・連絡先がそれぞれ別のウィンドウです。',
      sp: 'アイコンをタップすると、その内容が画面いっぱいに開きます。作品・歩み・スキル・連絡先がそれぞれ別の画面です。' },
    { target: '#profile .titlebar', prep: () => open('profile', { hash: false, animate: false }), title: 'ウィンドウの操作',
      pc: 'タイトルバーをつかむとウィンドウを動かせます。右上のボタンで最小化と閉じるができます。',
      sp: '右上の「＿」でしまう、「×」で閉じます。スマホの戻る操作でも閉じられます。' },
    { target: '#profile .term-keys', prep: () => open('profile', { hash: false, animate: false }), title: 'ボタンを押して遊ぶ',
      pc: 'ボタンを押すとコマンドが打ち込まれ、答えが返ってきます。ほかのウィンドウにも、押すと動く仕掛けがあります。',
      sp: 'ボタンを押すとコマンドが打ち込まれ、答えが返ってきます。ほかの画面にも、押すと動く仕掛けがあります。' },
    { target: '.taskbar', title: 'タスクバー',
      pc: '開いているウィンドウが並びます。押すと前面に出ます。左端の YOMA-OS を押すとデスクトップに戻ります。',
      sp: '開いている画面が並び、押すと切り替わります。左端の YOMA-OS でデスクトップに戻ります。' },
    { target: '.menubar', title: 'メニュー',
      pc: '「移動」から各ページへ直接行けます。「ヘルプ」からこの説明をもう一度見られます。',
      sp: '「移動」をタップすると各ページへ直接行けます。「ヘルプ」からこの説明をもう一度見られます。' },
    { target: '.dicons li:nth-child(3)', prep: () => { showDesktop(); $('.desktop').scrollTop = 0; }, title: '準備完了です', last: true,
      pc: 'まずは作品フォルダから見るのがおすすめです。',
      sp: 'まずは作品フォルダから見るのがおすすめです。' },
  ];
  let stepIndex = 0;
  let lastFocus = null;
  function placeCoach() {
    const step = steps[stepIndex];
    const target = $(phone() && step.spTarget || step.target);
    if (!target) return;
    const box = screen.getBoundingClientRect();
    const r = target.getBoundingClientRect();
    const pad = 6;
    const x = Math.max(2, r.left - box.left - pad), y = Math.max(2, r.top - box.top - pad);
    const w = Math.min(r.width + pad * 2, box.width - x - 2), h = Math.min(r.height + pad * 2, box.height - y - 2);
    ring.style.width = w + 'px'; ring.style.height = h + 'px';
    ring.style.transform = `translate(${x}px, ${y}px)`;
    // card: below the target if it fits, otherwise above, otherwise over the middle
    const cw = card.offsetWidth, ch = card.offsetHeight;
    const clampX = v => Math.min(Math.max(8, v), Math.max(8, box.width - cw - 8));
    const clampY = v => Math.min(Math.max(8, v), Math.max(8, box.height - ch - 8));
    let left = clampX(x), top;
    if (y + h + 10 + ch <= box.height - 8) top = y + h + 10;
    else if (y - ch - 10 >= 8) top = y - ch - 10;
    else {
      // tall target: put the card beside it, at its middle
      top = clampY(y + h / 2 - ch / 2);
      left = x - cw - 12 >= 8 ? x - cw - 12 : clampX(x + w + 12);
    }
    card.style.transform = `translate(${phone() ? 0 : left}px, ${top}px)`;
  }
  function showStep(i) {
    stepIndex = i;
    const s = steps[i];
    s.prep?.();
    $('[data-coach-step]').textContent = `使い方 ${i + 1} / ${steps.length}`;
    $('[data-coach-title]').textContent = s.title;
    $('[data-coach-text]').textContent = phone() ? s.sp : s.pc;
    $('[data-coach-prev]').hidden = i === 0 || !!s.last;
    $('[data-coach-next]').textContent = s.last ? '作品フォルダを開く' : '次へ';
    $('[data-coach-skip]').textContent = s.last ? '閉じる' : 'スキップ';
    requestAnimationFrame(() => requestAnimationFrame(placeCoach));
    $('[data-coach-next]').focus({ preventScroll: true });
  }
  function startTour() {
    menus.forEach(m => m.classList.remove('open'));
    lastFocus = document.activeElement;
    tourOn = true;
    coach.hidden = false;
    // first placement jumps straight to the target; later steps slide
    ring.style.transition = card.style.transition = 'none';
    setTimeout(() => { ring.style.transition = card.style.transition = ''; }, 80);
    card.setAttribute('aria-labelledby', 'coach-title');
    showStep(0);
  }
  function endTour() {
    tourOn = false;
    coach.hidden = true;
    store.set('yoma-tour', 'done');
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
  }
  $$('[data-tour]').forEach(b => b.addEventListener('click', startTour));
  $('[data-coach-skip]').addEventListener('click', endTour);
  $('[data-coach-prev]').addEventListener('click', () => showStep(Math.max(0, stepIndex - 1)));
  $('[data-coach-next]').addEventListener('click', () => {
    if (!steps[stepIndex].last) { showStep(stepIndex + 1); return; }
    endTour();
    open('works');
  });

  /* ── boot screen: "Welcome to Yoma's Portfolio" once per visit ── */
  const boot = $('[data-boot]');
  function showBoot() {
    menus.forEach(m => m.classList.remove('open'));
    boot.classList.remove('is-leaving');
    boot.hidden = false;
    $('[data-boot-start]').focus({ preventScroll: true });
  }
  // after the boot screen, the recruiter summary opens first; closing it leaves the desktop to explore
  const openReadme = () => open('readme', { hash: 'replace' });
  function leaveBoot(then) {
    if (boot.hidden || boot.classList.contains('is-leaving')) return;
    store.set('yoma-boot', '1', sessionStorage);
    const done = () => { boot.hidden = true; boot.classList.remove('is-leaving'); then?.(); };
    if (reduced) { done(); return; }
    boot.classList.add('is-leaving');
    setTimeout(done, 260);
  }
  $('[data-boot-start]').addEventListener('click', e => { e.stopPropagation(); leaveBoot(openReadme); });
  boot.addEventListener('click', e => { if (!e.target.closest('.boot-inner')) leaveBoot(openReadme); });
  document.addEventListener('keydown', e => {
    if (boot.hidden || e.key !== 'Enter' || e.target.closest('button')) return;
    e.preventDefault();
    leaveBoot(openReadme);
  });
  $('[data-reboot]').addEventListener('click', showBoot);

  /* ── start: profile is open; a #hash opens that window ── */
  $$('[data-win]:not([data-closed])').forEach(w => front(w, false));
  const start = location.hash.slice(1);
  const deepLink = start && document.getElementById(start)?.hasAttribute('data-win');
  if (deepLink) open(start, { animate: false, hash: false });
  else if (phone()) showDesktop();
  renderTasks();
  if (!deepLink && !store.get('yoma-boot', sessionStorage)) showBoot();
})();
