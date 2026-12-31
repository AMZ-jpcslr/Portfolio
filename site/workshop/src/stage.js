// The 3D stage: one canvas, one camera that travels between the works (home page) or stays at one of them (`view`, a work's own page).
// Built into site/workshop/stage.js with `npm run build:stage`.
import { PerspectiveCamera, Raycaster, Scene, SRGBColorSpace, TextureLoader, Vector2, WebGLRenderer } from 'three';
import { createTown, views } from './town.js';

// Close-ups seen while reading: the screen faces the reader and its scene is laid out below it.
const close = Object.fromEntries(['ssd', 'mania', 'weather', 'soccer', 'proxy'].map(kind => {
  const { pos, target } = views[kind];
  const [near, turn, up] = { ssd: [0.8, 0.75, 0.45], mania: [0.76, -0.5, 0.9], weather: [0.74, 0.5, 0.4], soccer: [0.77, 0.5, 0.5], proxy: [0.66, 0.35, 0.9] }[kind];
  const dx = (pos[0] - target[0]) * turn, dy = pos[1] - target[1], dz = pos[2] - target[2];
  const side = kind === 'proxy' ? 1.1 : kind === 'weather' ? -0.3 : 0;
  return [kind, [target[0] + side + dx * near, target[1] + up + dy * near * 0.85, target[2] + dz * near, target[0] + side, target[1] + up, target[2]]];
}));

const kinds = ['ssd', 'mania', 'weather', 'soccer', 'proxy'];
const ease = v => 1 - (1 - v) ** 3;

// Where the subject sits in the frame, as a share of the width and height away from the centre.
const frames = { home: [0.202, 0.005], homeTall: [0, 0], work: [-0.255, 0.03] };

// Full-size screens, fetched when the reader reaches the work.
const fullScreens = { ssd: '/assets/works/ssd.webp', mania: '/assets/works/mania.webp', weather: '/assets/works/weather.webp', soccer: '/recordings/media/soccer.jpg', proxy: '/recordings/media/proxy.jpg' };

export async function startStage(host, { night = false, still = false, paused = false, wide = true, build = false, view = null, onPick, onHover } = {}) {
  const canvas = document.createElement('canvas');
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.outputColorSpace = SRGBColorSpace;
  let ratio = Math.min(devicePixelRatio || 1, wide ? 1.75 : 2);

  const loader = new TextureLoader();
  const names = [...kinds.map(k => [k, `tex-${k}`]), ['yoma', 'yoma']];
  const textures = Object.fromEntries(await Promise.all(names.map(async ([key, file]) => {
    const texture = await loader.loadAsync(key === 'yoma' ? '/workshop/model/yoma.webp' : `/workshop/shots/${file}.webp`);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return [key, texture];
  })));

  const scene = new Scene();
  const town = await createTown(textures, { renderer, wide });
  scene.add(town.group);
  const camera = new PerspectiveCamera(32, 1, 1, 200);

  const homeName = () => (wide ? 'home' : 'homeTall');
  // Cylindrical coordinates around the town, so the camera travels round it and never through it.
  const pose = name => {
    let { pos, target } = views[name];
    if (close[name]) [pos, target] = [close[name].slice(0, 3), close[name].slice(3)];
    const [x, y] = view ? [0, 0] : frames[name] || frames.work;
    return { a: Math.atan2(pos[0], pos[2]), r: Math.hypot(pos[0], pos[2]), y: pos[1], tx: target[0], ty: target[1], tz: target[2], fx: x, fy: y };
  };
  const sharpen = async kind => {
    const texture = textures[kind], source = fullScreens[kind];
    if (!source || !wide) return;
    delete fullScreens[kind];
    try {
      const image = new Image(); image.src = source; await image.decode();
      const shape = image.width / image.height / 1.6;
      texture.dispose();
      texture.image = image;
      if (shape > 1) texture.repeat.set(1 / shape, 1); else { texture.repeat.set(1, shape); texture.offset.set(0, 1 - shape); }
      texture.needsUpdate = true;
      request();
    } catch { /* The small screen stays. */ }
  };
  let stop = view || 'home', hover = null, active = view;
  let now = pose(view || homeName());
  const goal = () => {
    if (stop !== 'home') return pose(stop);
    const home = pose(homeName());
    if (!hover || !wide) return home;
    const near = pose(hover);
    near.fx = home.fx; near.fy = home.fy;
    for (const key in home) home[key] += (near[key] - home[key]) * 0.22;
    return home;
  };

  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  let width = 0, height = 0, time = 6, intro = 1, introAt = 0, nightNow = night ? 1 : 0;
  let visible = true, frame = 0, last = 0, slow = 0, frozen = false;

  function resize() {
    width = host.clientWidth; height = host.clientHeight;
    if (!width || !height) return;
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Keep the whole island in a frame that is narrower than the one the views were drawn for.
    camera.zoom = stop === 'home' ? (wide ? Math.min(1, camera.aspect / 1.6) * 0.77 : Math.min(1.12, camera.aspect / 1.02)) : 1;
    camera.updateProjectionMatrix();
    draw(0);
  }

  function draw(dt) {
    const to = goal();
    const k = still ? 1 : 1 - Math.exp(-dt * 3.2);
    for (const key in now) now[key] += (to[key] - now[key]) * k;
    pointer.sx += (pointer.x - pointer.sx) * k; pointer.sy += (pointer.y - pointer.sy) * k;
    const sway = still || paused ? 0 : 1;
    const a = now.a + pointer.sx * 0.07 * sway, y = now.y - pointer.sy * 0.8 * sway;
    camera.position.set(Math.sin(a) * now.r, y, Math.cos(a) * now.r);
    camera.lookAt(now.tx, now.ty, now.tz);
    camera.setViewOffset(width, height, -now.fx * width, -now.fy * height, width, height);
    const light = night ? 1 : 0;
    nightNow = still ? light : nightNow + (light - nightNow) * Math.min(1, dt * 4);
    town.setNight(nightNow);
    town.setIntro(intro);
    town.setActive(active);
    town.update(time, dt);
    renderer.render(scene, camera);
  }

  const settled = () => {
    const to = goal();
    return Object.keys(to).every(key => Math.abs(to[key] - now[key]) < 0.004) && Math.abs((night ? 1 : 0) - nightNow) < 0.01 && intro === 1;
  };

  function tick(ms) {
    frame = 0;
    const gap = ms - last;
    // Phones draw every other frame: the town reads the same and the battery lasts longer.
    if (!wide && gap < 30) { frame = requestAnimationFrame(tick); return; }
    const dt = Math.min(0.1, gap / 1000 || 0);
    last = ms;
    if (!paused) time += dt;
    if (intro < 1) { introAt += dt; intro = Math.min(1, ease(Math.min(1, introAt / 1.5))); if (introAt >= 1.5) intro = 1; }
    draw(dt);
    // A device that cannot keep up gets a lower resolution first, then a still town.
    if (gap > 55 && gap < 1000) slow += 1; else slow = Math.max(0, slow - 0.5);
    if (slow > 24) {
      slow = 0;
      if (ratio > 1) { ratio = 1; resize(); } else if (!frozen) { frozen = true; host.dispatchEvent(new CustomEvent('stage:slow')); }
    }
    if (!paused || !settled()) request();
  }
  function request() {
    if (still) { if (visible) draw(0); return; }
    if (visible && !frame && !document.hidden) { last = performance.now(); frame = requestAnimationFrame(tick); }
  }
  function halt() { cancelAnimationFrame(frame); frame = 0; }

  if (view && matchMedia('(hover: hover)').matches) {
    host.addEventListener('pointermove', event => {
      const box = host.getBoundingClientRect();
      pointer.x = ((event.clientX - box.left) / box.width * 2 - 1) * 2; pointer.y = (event.clientY - box.top) / box.height * 2 - 1;
      request();
    }, { passive: true });
  } else if (wide && matchMedia('(hover: hover)').matches) {
    const ray = new Raycaster(), at = new Vector2();
    const pick = event => {
      if (event.target.closest('a, button, .hero-copy h1')) return null;
      const box = canvas.getBoundingClientRect();
      at.set((event.clientX - box.left) / box.width * 2 - 1, 1 - (event.clientY - box.top) / box.height * 2);
      ray.setFromCamera(at, camera);
      return kinds.map(kind => [kind, ray.intersectObject(town.places[kind].hit, true)[0]?.distance]).filter(hit => hit[1]).sort((p, q) => p[1] - q[1])[0]?.[0] || null;
    };
    const hero = host.closest('.hero');
    hero.addEventListener('pointermove', event => {
      pointer.x = event.clientX / innerWidth * 2 - 1; pointer.y = event.clientY / innerHeight * 2 - 1;
      if (stop !== 'home') return;
      const kind = pick(event);
      hero.classList.toggle('is-over-place', Boolean(kind));
      if (!event.target.closest('[data-place]')) { api.hover(kind); onHover?.(kind); }
    }, { passive: true });
    hero.addEventListener('pointerleave', () => { api.hover(null); onHover?.(null); });
    hero.addEventListener('click', event => { const kind = pick(event); if (kind) onPick?.(kind); });
  }

  const api = {
    go(name) { if (name === stop) return; stop = name; sharpen(name); hover = null; active = name === 'home' ? null : name; resize(); request(); },
    hover(kind) { if (kind === hover) return; hover = kind; if (stop === 'home') active = kind; request(); },
    show(on) { if (on === visible) return; visible = on; if (on) request(); else halt(); },
    night(on) { night = on; request(); },
    pause(on) { paused = on; request(); },
    still(on) { still = on; halt(); request(); },
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) halt(); else request(); });
  new ResizeObserver(resize).observe(host);
  canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); halt(); canvas.remove(); host.dispatchEvent(new CustomEvent('stage:lost')); });

  if (view) sharpen(view);
  host.append(canvas);
  if (build && !still && !paused && scrollY < 80) { intro = 0; introAt = 0; }
  resize();
  request();
  return api;
}
