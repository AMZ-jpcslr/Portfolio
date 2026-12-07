// Split-flap gimmicks for the retro prototype. One shared rAF loop, no page transitions.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LETTERS = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const DIGITS = '0123456789';
  const STEP = 60; // ms per flap
  const jobs = [];
  let running = false;

  const tick = el => {
    el.classList.remove('is-tick');
    void el.offsetWidth; // restart the CSS animation
    el.classList.add('is-tick');
  };

  function loop(now) {
    for (let i = jobs.length - 1; i >= 0; i--) {
      const job = jobs[i];
      if (now < job.at) continue;
      job.set(job.seq[job.i++]);
      tick(job.el);
      if (job.i >= job.seq.length) jobs.splice(i, 1);
      else job.at = now + STEP;
    }
    if (jobs.length) requestAnimationFrame(loop);
    else running = false;
  }

  function queue(el, seq, set, delay) {
    if (reduced || !seq.length) { set(seq[seq.length - 1]); return; }
    const old = jobs.findIndex(job => job.el === el);
    if (old >= 0) jobs.splice(old, 1);
    jobs.push({ el, seq, set, i: 0, at: performance.now() + delay });
    if (!running) { running = true; requestAnimationFrame(loop); }
  }

  // A run of characters from the current one up to the target, capped so it stays short.
  function charRun(from, to, max) {
    const set = DIGITS.includes(to) ? DIGITS : LETTERS.includes(to) ? LETTERS : null;
    if (!set) return [to];
    let i = Math.max(0, set.indexOf(from));
    const end = set.indexOf(to);
    const run = [];
    while (i !== end && run.length < 40) { i = (i + 1) % set.length; run.push(set[i]); }
    return run.length > max ? run.slice(-max) : run.length ? run : [to];
  }

  function spinFlaps(group, delay = 0, max = 7) {
    const target = [...group.dataset.flap];
    [...group.children].forEach((cell, index) => {
      const to = target[index] ?? ' ';
      const from = cell.dataset.shown ?? ' ';
      const seq = charRun(from === to ? ' ' : from, to, max);
      cell.dataset.shown = to;
      const face = cell.firstElementChild;
      queue(cell, seq, ch => { face.textContent = ch === ' ' ? '\u00a0' : ch; }, delay + index * 35);
    });
  }

  function spinStrip(strip, delay = 0) {
    const face = strip.firstElementChild;
    const pool = strip.dataset.pool.split('|').filter(text => text !== strip.dataset.strip);
    const seq = [];
    for (let n = 0; n < 2 && pool.length; n++) seq.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    seq.push(strip.dataset.strip);
    queue(strip, seq, text => { face.textContent = text; }, delay);
  }

  // Start each board blank, then flip it in when it first scrolls into view.
  if (!reduced) {
    document.querySelectorAll('[data-flap]:not(.flaps--clock) .flap i').forEach(face => { face.textContent = '\u00a0'; });
    const seen = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        seen.unobserve(entry.target);
        entry.target.querySelectorAll('[data-flap]').forEach((group, i) => spinFlaps(group, i * 90));
        entry.target.querySelectorAll('[data-strip]').forEach((strip, i) => spinStrip(strip, 120 + i * 70));
      });
    }, { rootMargin: '0px 0px -10% 0px' });
    document.querySelectorAll('.hero-name, .dep, .tools li, .quals li').forEach(el => seen.observe(el));
  }

  // Board clock: only the digits that change flip, once a minute.
  const clock = document.querySelector('[data-clock] [data-flap]');
  function updateClock() {
    const now = new Date();
    const text = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    if (clock.dataset.flap !== text) { clock.dataset.flap = text; spinFlaps(clock, 0, 3); }
    setTimeout(updateClock, 60000 - (now.getSeconds() * 1000 + now.getMilliseconds()) + 20);
  }
  if (clock) { clock.dataset.flap = ''; updateClock(); }

  // Works filter: hide other lines, then flip the remaining rows again like a board refresh.
  const buttons = document.querySelectorAll('[data-filter]');
  buttons.forEach(button => button.addEventListener('click', () => {
    const type = button.dataset.filter;
    buttons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    let shown = 0;
    document.querySelectorAll('.dep').forEach(row => {
      const match = type === 'all' || row.dataset.type === type;
      row.hidden = !match;
      if (match) row.querySelectorAll('[data-strip]').forEach(strip => spinStrip(strip, shown * 80));
      if (match) shown++;
    });
  }));

  // Load a work's screenshot only when its row is opened.
  document.querySelectorAll('.dep details').forEach(details => details.addEventListener('toggle', () => {
    const img = details.querySelector('img[data-src]');
    if (details.open && img) { img.src = img.dataset.src; img.removeAttribute('data-src'); }
  }));

  // Ticket: punch it at the gate.
  const punch = document.querySelector('[data-punch]');
  punch?.addEventListener('click', () => {
    const ticket = punch.closest('[data-ticket]');
    const on = !ticket.classList.contains('is-punched');
    ticket.classList.toggle('is-punched', on);
    punch.setAttribute('aria-pressed', String(on));
    punch.textContent = on ? '入鋏済み ✓' : '改札にとおす';
  });
})();
