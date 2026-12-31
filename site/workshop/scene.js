// Opens the 3D model inside a page. The page is complete without it: a picture stands in its place.
export const prefersStill = matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement;
const pauseKey = 'town-paused';

function canDraw3d() {
  if (navigator.connection?.saveData || navigator.deviceMemory < 2) return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: !/[?&]stage=force/.test(location.search) });
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(gl);
  } catch { return false; }
}

export async function openScene(host, motionButton, options) {
  if (!canDraw3d()) return null;
  let paused = false;
  try { paused = localStorage.getItem(pauseKey) === 'yes'; } catch { /* Moves unless told otherwise. */ }
  const isNight = () => root.dataset.workshop === 'night';
  let stage;
  try {
    const { startStage } = await import('/workshop/stage.js');
    stage = await startStage(host, { ...options, night: isNight(), still: prefersStill.matches, paused });
  } catch (error) {
    console.info('The model stays a picture on this device.', error?.message);
    return null;
  }
  root.classList.add('is-3d');
  const showMotion = () => {
    motionButton.hidden = prefersStill.matches || !root.classList.contains('is-3d');
    motionButton.classList.toggle('is-paused', paused);
    motionButton.querySelector('span').textContent = paused ? '模型を動かす' : '模型の動きを止める';
  };
  const setPaused = value => { paused = value; stage.pause(value); showMotion(); };
  motionButton.addEventListener('click', () => {
    setPaused(!paused);
    try { localStorage.setItem(pauseKey, paused ? 'yes' : 'no'); } catch { /* The choice lasts for this page only. */ }
  });
  host.addEventListener('stage:slow', () => setPaused(true));
  host.addEventListener('stage:lost', () => { root.classList.remove('is-3d'); showMotion(); });
  prefersStill.addEventListener('change', () => { stage.still(prefersStill.matches); showMotion(); });
  // The header lantern (notebook/mechanism.js) turns the day into night; the model follows it.
  new MutationObserver(() => stage.night(isNight())).observe(root, { attributes: true, attributeFilter: ['data-workshop'] });
  showMotion();
  return stage;
}
