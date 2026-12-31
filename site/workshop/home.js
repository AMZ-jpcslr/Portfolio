// Home page behaviour on top of notebook/interactions.js (menu, meter, lantern).
// The page is complete without it; the 3D model is loaded afterwards.
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const wideScreen = matchMedia('(min-width: 1000px)');
const store = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch { /* The choice lasts for this page only. */ } },
};

// Screens lean toward the pointer.
function wireScreens() {
  if (!matchMedia('(hover: hover)').matches) return;
  for (const figure of document.querySelectorAll('.work-screen')) {
    figure.addEventListener('pointermove', event => {
      if (reduced.matches) return;
      const box = figure.getBoundingClientRect();
      figure.style.setProperty('--ry', `${((event.clientX - box.left) / box.width - 0.5) * 9}deg`);
      figure.style.setProperty('--rx', `${(0.5 - (event.clientY - box.top) / box.height) * 7}deg`);
    });
    figure.addEventListener('pointerleave', () => { figure.style.removeProperty('--rx'); figure.style.removeProperty('--ry'); });
  }
}

function canDraw3d() {
  if (navigator.connection?.saveData || navigator.deviceMemory < 2) return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: !/[?&]stage=force/.test(location.search) });
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(gl);
  } catch { return false; }
}

let stage = null;
let paused = store.get('town-paused') === 'yes';
const motionButton = document.querySelector('[data-motion]');

// The header lantern (notebook/mechanism.js) turns the day into night; the model follows it.
new MutationObserver(() => stage?.night(root.dataset.workshop === 'night')).observe(root, { attributes: true, attributeFilter: ['data-workshop'] });
function showMotion() {
  motionButton.classList.toggle('is-paused', paused);
  motionButton.hidden = !stage || reduced.matches;
  motionButton.querySelector('span').textContent = paused ? '模型を動かす' : '模型の動きを止める';
}
function setPaused(value) { paused = value; stage?.pause(value); showMotion(); }
motionButton.addEventListener('click', () => { setPaused(!paused); store.set('town-paused', paused ? 'yes' : 'no'); });

function followReader(host) {
  const hero = document.querySelector('.hero');
  const works = document.getElementById('featured');
  const stops = [...document.querySelectorAll('[data-stop]')];
  let queued = false;
  const update = () => {
    queued = false;
    const line = innerHeight * 0.55;
    const heroBox = hero.getBoundingClientRect(), worksBox = works.getBoundingClientRect();
    const inHero = heroBox.bottom > 0;
    const inWorks = wideScreen.matches && worksBox.top < innerHeight && worksBox.bottom > 0;
    stage.show(inHero || inWorks);
    host.classList.toggle('is-away', !(inHero || inWorks));
    if (inWorks && worksBox.top < line) {
      const passed = stops.filter(stop => stop.getBoundingClientRect().top < line);
      stage.go((passed.at(-1) || stops[0]).dataset.stop);
    } else if (inHero) stage.go('home');
    else if (inWorks) stage.go(stops[0].dataset.stop);
  };
  const schedule = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule);
  update();
}

async function openStage() {
  const host = document.querySelector('[data-stage]');
  if (!canDraw3d()) { root.classList.remove('will-build'); return; }
  const links = [...document.querySelectorAll('[data-place]')];
  const mark = kind => links.forEach(link => link.classList.toggle('is-near', link.dataset.place === kind));
  try {
    const { startStage } = await import('/workshop/stage.js');
    stage = await startStage(host, {
      night: root.dataset.workshop === 'night', still: reduced.matches, paused, wide: wideScreen.matches,
      build: root.classList.contains('will-build') && performance.now() < 2400,
      onHover: mark,
      onPick: kind => { document.getElementById(`work-${kind}`).scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth' }); },
    });
  } catch (error) { console.info('The town stays a picture on this device.', error?.message); root.classList.remove('will-build'); return; }
  root.classList.add('is-3d');
  root.classList.remove('will-build');
  for (const link of links) {
    link.addEventListener('pointerenter', () => stage.hover(link.dataset.place));
    link.addEventListener('pointerleave', () => stage.hover(null));
    link.addEventListener('focus', () => stage.hover(link.dataset.place));
    link.addEventListener('blur', () => stage.hover(null));
  }
  host.addEventListener('stage:slow', () => setPaused(true));
  host.addEventListener('stage:lost', () => { root.classList.remove('is-3d'); motionButton.hidden = true; });
  reduced.addEventListener('change', () => { stage.still(reduced.matches); showMotion(); });
  // The two layouts frame the town differently, so crossing the breakpoint starts afresh.
  wideScreen.addEventListener('change', () => location.reload());
  followReader(host);
  showMotion();
}

wireScreens();
showMotion();
if (document.readyState === 'complete') openStage(); else addEventListener('load', openStage, { once: true });
