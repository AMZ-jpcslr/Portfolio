// Home page behaviour on top of notebook/interactions.js (menu, meter, lantern).
// The page is complete without it; the 3D model is loaded afterwards.
import { openScene, prefersStill } from './scene.js';

const root = document.documentElement;
const wideScreen = matchMedia('(min-width: 1000px)');

// Screens lean toward the pointer.
function wireScreens() {
  if (!matchMedia('(hover: hover)').matches) return;
  for (const figure of document.querySelectorAll('.work-screen')) {
    figure.addEventListener('pointermove', event => {
      if (prefersStill.matches) return;
      const box = figure.getBoundingClientRect();
      figure.style.setProperty('--ry', `${((event.clientX - box.left) / box.width - 0.5) * 9}deg`);
      figure.style.setProperty('--rx', `${(0.5 - (event.clientY - box.top) / box.height) * 7}deg`);
    });
    figure.addEventListener('pointerleave', () => { figure.style.removeProperty('--rx'); figure.style.removeProperty('--ry'); });
  }
}

function followReader(host, stage) {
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

async function openTown() {
  const host = document.querySelector('[data-stage]');
  const links = [...document.querySelectorAll('[data-place]')];
  const stage = await openScene(host, document.querySelector('[data-motion]'), {
    wide: wideScreen.matches,
    build: root.classList.contains('will-build') && performance.now() < 2400,
    onHover: kind => links.forEach(link => link.classList.toggle('is-near', link.dataset.place === kind)),
    onPick: kind => { document.getElementById(`work-${kind}`).scrollIntoView({ behavior: prefersStill.matches ? 'auto' : 'smooth' }); },
  });
  root.classList.remove('will-build');
  if (!stage) return;
  for (const link of links) {
    link.addEventListener('pointerenter', () => stage.hover(link.dataset.place));
    link.addEventListener('pointerleave', () => stage.hover(null));
    link.addEventListener('focus', () => stage.hover(link.dataset.place));
    link.addEventListener('blur', () => stage.hover(null));
  }
  // The two layouts frame the town differently, so crossing the breakpoint starts afresh.
  wideScreen.addEventListener('change', () => location.reload());
  followReader(host, stage);
}

wireScreens();
if (document.readyState === 'complete') openTown(); else addEventListener('load', openTown, { once: true });
