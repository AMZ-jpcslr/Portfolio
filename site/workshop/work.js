// A featured work's page: its own place in the model, beside the title.
import { openScene } from './scene.js';

const host = document.querySelector('[data-stage]');

async function openPlace() {
  const stage = await openScene(host, document.querySelector('[data-motion]'), { view: host.dataset.view, wide: matchMedia('(min-width: 700px)').matches });
  if (stage) new IntersectionObserver(([entry]) => stage.show(entry.isIntersecting)).observe(host);
}

// The model's files are fetched only once the reader comes near it; on phones it sits below the facts.
function waitForReader() {
  new IntersectionObserver(([entry], observer) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    openPlace();
  }, { rootMargin: '80px' }).observe(host);
}

if (document.readyState === 'complete') waitForReader(); else addEventListener('load', waitForReader, { once: true });
