// FORGE interactions: every gimmick starts only from a hover, tap or click. No page transitions.
(() => {
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* reading meter: slides with the scroll position, swings like a weight on a chain, drag to scroll */
  const meter = document.querySelector('[data-meter]');
  if (meter) {
    const hang = meter.querySelector('[data-meter-hang]');
    const swingEl = meter.querySelector('[data-meter-swing]');
    const drums = [...meter.querySelectorAll('[data-meter-digits] b')];
    const scroller = document.scrollingElement;
    let ticking = false, last = scrollY, angle = 0, speed = 0, frame = 0;
    const update = () => {
      ticking = false;
      const max = scroller.scrollHeight - scroller.clientHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
      const pct = Math.round(ratio * 100);
      meter.style.setProperty('--p', ratio.toFixed(4));
      meter.setAttribute('aria-valuenow', String(pct));
      String(pct).padStart(3, '0').split('').forEach((d, i) => { if (drums[i].textContent !== d) drums[i].textContent = d; });
    };
    const swing = () => {
      speed = speed * .86 - angle * .07;
      angle += speed;
      swingEl.style.setProperty('--swing', angle.toFixed(2) + 'deg');
      frame = Math.abs(angle) > .05 || Math.abs(speed) > .05 ? requestAnimationFrame(swing) : 0;
    };
    addEventListener('scroll', () => {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
      if (still) return;
      const delta = scrollY - last; last = scrollY;
      speed += Math.max(-3, Math.min(3, delta * .05));
      if (!frame) frame = requestAnimationFrame(swing);
    }, { passive: true });
    addEventListener('resize', update);
    update();
    hang.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      e.preventDefault();
      hang.setPointerCapture(e.pointerId);
      meter.classList.add('dragging');
      const move = ev => {
        const r = meter.getBoundingClientRect();
        const ratio = Math.min(1, Math.max(0, (ev.clientX - r.left - 48) / (r.width - 120)));
        scroller.scrollTop = ratio * (scroller.scrollHeight - scroller.clientHeight);
      };
      const release = () => { meter.classList.remove('dragging'); hang.removeEventListener('pointermove', move); };
      hang.addEventListener('pointermove', move);
      hang.addEventListener('pointerup', release, { once: true });
      hang.addEventListener('pointercancel', release, { once: true });
    });
  }

  /* 要点だけ lever */
  const lever = document.querySelector('[data-brief-toggle]');
  const state = document.querySelector('[data-brief-state]');
  const syncLever = () => {
    const on = root.classList.contains('brief');
    lever?.setAttribute('aria-pressed', String(on));
    if (state) state.textContent = on ? 'オン' : 'オフ';
  };
  syncLever();
  lever?.addEventListener('click', () => {
    root.classList.toggle('brief');
    try { localStorage.setItem('forge-brief', root.classList.contains('brief') ? '1' : '0'); } catch (e) { /* private mode */ }
    syncLever();
  });

  /* hero engine switch */
  const engine = document.querySelector('[data-engine]');
  engine?.querySelector('[data-engine-toggle]')?.addEventListener('click', e => {
    const on = engine.classList.toggle('running');
    e.currentTarget.setAttribute('aria-pressed', String(on));
    engine.querySelector('[data-engine-label]').textContent = on ? '工房を止める' : '工房を動かす';
  });

  /* gauges: on touch, the first tap swings the needle, the second follows the link */
  document.querySelectorAll('.gauge-link').forEach(link => {
    let touch = false;
    link.addEventListener('pointerdown', e => { touch = e.pointerType !== 'mouse'; });
    link.addEventListener('click', e => {
      const gauge = link.closest('.gauge');
      if (touch && !gauge.classList.contains('on')) {
        e.preventDefault();
        document.querySelectorAll('.gauge.on').forEach(g => g.classList.remove('on'));
        gauge.classList.add('on');
      }
    });
  });

  /* oscilloscope: normal vibration, then a fault; the alarm fires once 8 of 10 frames cross the threshold */
  document.querySelectorAll('[data-scope]').forEach(box => {
    const line = box.querySelector('[data-scope-line]');
    const out = box.querySelector('[data-scope-readout]');
    const btn = box.querySelector('[data-scope-run]');
    box.querySelectorAll('.knob').forEach((k, i) => { k.style.transformOrigin = i ? '297px 170px' : '297px 96px'; });
    const W = 200, N = 160, faultAt = 92, th = 52;
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const sample = i => {
      const base = 118 + Math.sin(i * .55) * 6 + (rnd() - .5) * 10;
      if (i < faultAt) return base;
      const k = Math.min(1, (i - faultAt) / 6);
      return base - k * (62 + rnd() * 26);
    };
    const pts = Array.from({ length: N }, (_, i) => sample(i));
    const draw = n => { line.setAttribute('points', pts.slice(0, n).map((y, i) => `${(i / (N - 1) * W).toFixed(1)},${y.toFixed(1)}`).join(' ')); };
    let alarmAt = -1;
    for (let i = faultAt, hits = []; i < N; i++) { hits.push(pts[i] < th); if (hits.length > 10) hits.shift(); if (hits.filter(Boolean).length >= 8) { alarmAt = i; break; } }
    const finish = () => { draw(N); box.classList.add('alarm'); box.classList.remove('running'); out.textContent = '警報 ─ 故障から約43ms'; btn.disabled = false; btn.textContent = 'もう一度流す'; };
    draw(40);
    btn?.addEventListener('click', () => {
      box.classList.remove('alarm'); box.classList.add('running'); btn.disabled = true;
      out.textContent = '正常 ─ 予測どおり';
      if (still) { finish(); return; }
      let n = 0, last = 0;
      const step = t => {
        if (t - last > 18) { n++; last = t; draw(n); if (n === faultAt) out.textContent = '故障データに切り替え'; if (n === alarmAt) { box.classList.add('alarm'); out.textContent = '警報 ─ 故障から約43ms'; } }
        if (n < N) requestAnimationFrame(step); else finish();
      };
      requestAnimationFrame(step);
    });
  });

  /* telegraph: press to copy the address; the tape prints its Morse code */
  const key = document.querySelector('[data-telegraph]');
  if (key) {
    const tape = document.querySelector('[data-tape]');
    const status = document.querySelector('[data-tg-status]');
    const mail = document.querySelector('.contact-list a[href^="mailto:"]')?.textContent.trim() || '';
    const morse = { a: '・－', e: '・', g: '－－・', i: '・・', l: '・－・・', m: '－－', n: '－・', o: '－－－', s: '・・・', y: '－・－－', 5: '・・・・・', c: '－・－・', '@': '・－－・－・', '.': '・－・－・－' };
    key.addEventListener('click', async () => {
      key.classList.add('pressed'); setTimeout(() => key.classList.remove('pressed'), 160);
      const code = [...mail.toLowerCase()].map(ch => morse[ch] || '').join(' ');
      if (tape) tape.textContent = code.slice(0, 64);
      try { await navigator.clipboard.writeText(mail); status.textContent = `${mail} をコピーしました。`; }
      catch (e) { status.textContent = `コピーできませんでした。${mail} を選択してお使いください。`; }
    });
  }
})();
