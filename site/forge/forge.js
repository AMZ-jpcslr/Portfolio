// FORGE interactions: every gimmick starts only from a hover, tap or click. No page transitions.
(() => {
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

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
        if (t - last > 18) { n++; last = t; draw(n); if (n === faultAt) out.textContent = '故障を注入'; if (n === alarmAt) { box.classList.add('alarm'); out.textContent = '警報 ─ 故障から約43ms'; } }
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
      try { await navigator.clipboard.writeText(mail); status.textContent = `打電しました。${mail} をコピーしました。`; }
      catch (e) { status.textContent = `コピーできませんでした。${mail} を選択してお使いください。`; }
    });
  }
})();
