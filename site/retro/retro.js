// Retro prototype gimmicks. Everything starts from a hover, focus or click; nothing runs on page change.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LETTERS = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const DIGITS = '0123456789';
  const STEP = 55; // ms per flap
  const jobs = [];
  let running = false;

  const restart = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

  function loop(now) {
    for (let i = jobs.length - 1; i >= 0; i--) {
      const job = jobs[i];
      if (now < job.at) continue;
      job.set(job.seq[job.i++]);
      restart(job.el, 'is-tick');
      if (job.i >= job.seq.length) jobs.splice(i, 1);
      else job.at = now + STEP;
    }
    if (jobs.length) requestAnimationFrame(loop);
    else running = false;
  }

  function queue(el, seq, set, delay = 0) {
    const old = jobs.findIndex(job => job.el === el);
    if (old >= 0) jobs.splice(old, 1);
    if (reduced) { set(seq[seq.length - 1]); return; }
    jobs.push({ el, seq, set, i: 0, at: performance.now() + delay });
    if (!running) { running = true; requestAnimationFrame(loop); }
  }

  // Run from a random start up to the target character, so the flap visibly cycles.
  function charRun(to, steps) {
    const set = DIGITS.includes(to) ? DIGITS : LETTERS.includes(to) ? LETTERS : null;
    if (!set) return [to];
    const end = set.indexOf(to);
    const run = [];
    for (let k = steps; k > 0; k--) run.push(set[(end - k + set.length * 4) % set.length]);
    run.push(to);
    return run;
  }

  function spinCell(cell, delay = 0, steps = 6) {
    if (jobs.some(job => job.el === cell)) return;
    const face = cell.firstElementChild;
    const to = cell.dataset.to ?? face.textContent.replace(' ', ' ');
    cell.dataset.to = to;
    queue(cell, charRun(to, steps), ch => { face.textContent = ch === ' ' ? ' ' : ch; }, delay);
  }

  const spinGroup = (group, delay = 0, steps = 6) =>
    group.querySelectorAll('.flap').forEach((cell, i) => spinCell(cell, delay + i * 40, steps));

  function spinStrip(strip, delay = 0) {
    if (jobs.some(job => job.el === strip)) return;
    const face = strip.firstElementChild;
    const pool = strip.dataset.pool.split('|').filter(text => text !== strip.dataset.strip);
    const seq = [];
    for (let n = 0; n < 2 && pool.length; n++) seq.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    seq.push(strip.dataset.strip);
    queue(strip, seq, text => { face.textContent = text; }, delay);
  }

  // Home: each letter flips on hover; tapping the name flips the whole board.
  const hero = document.querySelector('[data-shuffle]');
  if (hero) {
    hero.querySelectorAll('.flap').forEach(cell => cell.addEventListener('pointerenter', () => spinCell(cell, 0, 8)));
    hero.addEventListener('click', () => hero.querySelectorAll('[data-flap]').forEach((g, i) => spinGroup(g, i * 160, 10)));
  }

  // Home: board clock, only changed digits flip.
  const clock = document.querySelector('[data-clock] [data-flap]');
  function updateClock() {
    const now = new Date();
    const text = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    clock.querySelectorAll('.flap').forEach((cell, i) => {
      if (cell.dataset.to !== text[i]) { cell.dataset.to = text[i]; spinCell(cell, i * 40, 2); }
    });
    setTimeout(updateClock, 60000 - (now.getSeconds() * 1000 + now.getMilliseconds()) + 20);
  }
  if (clock) updateClock();

  // Home: LED board changes its message on click.
  const led = document.querySelector('[data-led]');
  if (led) {
    const lines = JSON.parse(led.dataset.led);
    let n = 0;
    led.addEventListener('click', () => {
      n = (n + 1) % lines.length;
      led.querySelector('.led-text').textContent = lines[n];
      restart(led, 'is-swap');
    });
  }

  // Works: hovering or focusing a row flips its signs; the filter refreshes the board.
  document.querySelectorAll('.dep-link').forEach(link => {
    const flip = () => {
      link.querySelectorAll('[data-strip]').forEach((s, i) => spinStrip(s, i * 80));
      link.querySelectorAll('.dep-no [data-flap]').forEach(g => spinGroup(g, 0, 4));
    };
    link.addEventListener('pointerenter', flip);
    link.addEventListener('focus', flip);
  });
  const filters = document.querySelectorAll('[data-filter]');
  filters.forEach(button => button.addEventListener('click', () => {
    const type = button.dataset.filter;
    filters.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    let shown = 0;
    document.querySelectorAll('.dep').forEach(row => {
      const match = type === 'all' || row.dataset.type === type;
      row.hidden = !match;
      if (match) row.querySelectorAll('[data-strip]').forEach(s => spinStrip(s, shown * 70));
      if (match) shown++;
    });
  }));

  // Work detail: the slide projects (enlarges) on click; Esc puts it back.
  document.querySelectorAll('[data-slide]').forEach(slide => {
    const button = slide.querySelector('.slide-frame');
    const set = on => { slide.classList.toggle('is-projected', on); button.setAttribute('aria-pressed', String(on)); };
    button.addEventListener('click', () => set(!slide.classList.contains('is-projected')));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
  });

  // Work detail: index-card tabs.
  document.querySelectorAll('[role="tablist"]').forEach(list => {
    const tabs = [...list.querySelectorAll('[role="tab"]')];
    const select = tab => tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      panel.toggleAttribute('data-inactive', !on);
      if (on) restart(panel, 'is-shown');
    });
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(tab));
      tab.addEventListener('keydown', e => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        const next = tabs[(i + d + tabs.length) % tabs.length];
        next.focus(); select(next);
      });
    });
  });

  // Route: hovering or pressing a station shows its station sign.
  const stops = document.querySelectorAll('[data-stop]');
  const showStop = btn => stops.forEach(b => {
    const on = b === btn;
    if (on && b.getAttribute('aria-expanded') === 'true') return;
    b.setAttribute('aria-expanded', String(on));
    const sign = document.getElementById(b.getAttribute('aria-controls'));
    sign.toggleAttribute('data-inactive', !on);
    if (on) restart(sign, 'is-shown');
  });
  stops.forEach(btn => {
    btn.addEventListener('click', () => showStop(btn));
    btn.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') showStop(btn); });
  });

  // Skills: the odometer rolls up when a tool row is hovered, focused or tapped.
  document.querySelectorAll('.tool').forEach(row => {
    const roll = () => row.querySelectorAll('[data-flap]').forEach(g => spinGroup(g, 0, 9));
    row.addEventListener('pointerenter', roll);
    row.addEventListener('focus', roll);
    row.addEventListener('click', roll);
  });

  // Skills: press a station stamp onto each qualification card.
  document.querySelectorAll('.stamp-card').forEach(card => card.addEventListener('click', () => {
    card.setAttribute('aria-pressed', String(card.getAttribute('aria-pressed') !== 'true'));
  }));

  // Contact: pass the ticket through the gate to punch it.
  const punch = document.querySelector('[data-punch]');
  punch?.addEventListener('click', () => {
    const ticket = document.querySelector('[data-ticket]');
    const on = !ticket.classList.contains('is-punched');
    ticket.classList.toggle('is-punched', on);
    punch.setAttribute('aria-pressed', String(on));
    punch.querySelector('.gate-text').textContent = on ? '入鋏済み。お通りください' : '切符を改札にとおす';
  });
})();
