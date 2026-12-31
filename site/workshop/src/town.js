// The town: a clockwork miniature he built himself, standing on the workbench while he
// winds and repairs it. Brass, walnut, maple, cream paper, verdigris. Five works stand
// where someone needs them, each with a brass viewing case showing the real screen.
//
// The model is made in Blender (scripts/model/, see its README): site/workshop/model/town.glb
// holds every part as a named mesh, light-day/night are the baked light (global illumination
// and contact shadows) and ao.webp the occlusion of the parts that move. This file loads
// them, gives them one material and moves what moves.
// Designed for: NoToneMapping, exposure 1, sRGB output, no realtime lights.
import {
  Group, Mesh, InstancedMesh, BufferGeometry, Float32BufferAttribute, InstancedBufferAttribute,
  MeshStandardMaterial, MeshBasicMaterial, ShaderMaterial, Scene, PMREMGenerator,
  Color, Vector3, Matrix4, Quaternion, Euler,
  BoxGeometry, RingGeometry, PlaneGeometry, CatmullRomCurve3, Shape, ShapeGeometry,
  TextureLoader, SRGBColorSpace, RepeatWrapping, BackSide, DoubleSide, LinearFilter, LinearMipmapLinearFilter,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const PI = Math.PI;
const C = { green: 0x405a50, enamel: 0xb0352a };

// ---------------------------------------------------------------- layout
const ISL = { rx: 12, rz: 10 };
const A = {
  ssd: { x: -6.3, z: 5.0, ry: 0.22 },
  proxy: { x: -0.3, z: 5.9, ry: 0 },
  soccer: { x: 6.5, z: 4.4, ry: -0.2 },
  weather: { x: 6.6, z: -4.4, ry: -0.2 },
  mania: { x: -2.7, z: -2.9, ry: 0 },
};
const YOMA = { x: 0.35, z: -3.0, h: 6.2 };

function toWorld(a, x, y, z) {
  const c = Math.cos(a.ry), s = Math.sin(a.ry);
  return [a.x + x * c + z * s, y, a.z - x * s + z * c];
}
function closeUp(a, f, o) {
  return { pos: toWorld(a, f[0] + o[0], f[1] + o[1], f[2] + o[2]), target: toWorld(a, f[0], f[1], f[2]) };
}
export const views = {
  home: { pos: [0, 17.6, 30.6], target: [0, -1.3, 0.4] },
  homeTall: { pos: [0, 30.0, 34.6], target: [0, -0.7, 0.3] },
  ssd: closeUp(A.ssd, [0, 1.6, -0.2], [0.9, 6.0, 12.6]),
  mania: closeUp(A.mania, [-2.4, 2.25, -2.4], [3.6, 6.4, 13.4]),
  weather: closeUp(A.weather, [0.5, 1.95, 0.2], [-4.6, 6.6, 14.2]),
  soccer: closeUp(A.soccer, [0, 1.35, -0.6], [-4.4, 6.6, 13.2]),
  proxy: closeUp(A.proxy, [-0.4, 1.3, 0.1], [3.2, 6.2, 16.0]),
};

// ---------------------------------------------------------------- helpers
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a, b, f) => a + (b - a) * f;
const ss = (v, a, b) => { const x = clamp01((v - a) / (b - a)); return x * x * (3 - 2 * x); };
const fract = (v) => v - Math.floor(v);
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- the loop line (mania)
const RA = 7, RR = 3, RL = 2 * RA + 2 * PI * RR, ST = 2.4, RAIL_Y = 0.8;
function railAt(s, out) {
  s = (((s + ST) % RL) + RL) % RL;
  let x, z, tx, tz;
  if (s < RA / 2) { x = -s; z = -RR; tx = -1; tz = 0; }
  else if ((s -= RA / 2) < PI * RR) { const f = s / RR; x = -RA / 2 - RR * Math.sin(f); z = -RR * Math.cos(f); tx = -Math.cos(f); tz = Math.sin(f); }
  else if ((s -= PI * RR) < RA) { x = -RA / 2 + s; z = RR; tx = 1; tz = 0; }
  else if ((s -= RA) < PI * RR) { const f = s / RR; x = RA / 2 + RR * Math.sin(f); z = RR * Math.cos(f); tx = Math.cos(f); tz = -Math.sin(f); }
  else { s -= PI * RR; x = RA / 2 - s; z = -RR; tx = -1; tz = 0; }
  out.x = x; out.z = z; out.tx = tx; out.tz = tz;
  return out;
}

const _c = new Color(), _m = new Matrix4(), _m2 = new Matrix4(), _q = new Quaternion(), _e = new Euler();
const _v = new Vector3(), _s = new Vector3();

function rrShape(w, h, r) {
  const s = new Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -PI / 2, 0, false);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, PI / 2, false);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, PI / 2, PI, false);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, PI, PI * 1.5, false);
  return s;
}

// gears share one module so that they really mesh: pitch radius = teeth * GP (as in scripts/model/town.py)
const GP = 0.06;

// ---------------------------------------------------------------- materials
// One physically based material for everything. The vertex colour is the paint; its alpha
// names the material (wood, brass, plaster, felt...) and the grain direction. Wood grain,
// brushing and fibre come from one small tile, projected along the part. Light comes from
// the baked maps (static parts) or from the occlusion map and a soft sky (moving parts);
// reflections from a small room rendered once.
const CLASSES = /* glsl */`
  float a = floor( vColor.a * 255.0 + 0.5 );
  int cls = int( a / 16.0 );
  int gax = int( mod( a, 16.0 ) / 4.0 );
  vec3 an = abs( vOn );
  vec2 duv;
  if ( an.x > an.y && an.x > an.z ) duv = gax == 1 ? vOp.yz : vOp.zy;
  else if ( an.y > an.z ) duv = gax == 2 ? vOp.zx : vOp.xz;
  else duv = gax == 1 ? vOp.yx : vOp.xy;
  // every piece is cut from a different place on the plank
  duv += fract( vec2( dot( vColor.rgb, vec3( 91.7, 47.3, 23.1 ) ), dot( vColor.rgb, vec3( 17.9, 63.1, 81.3 ) ) ) ) * 7.0;
  vec3 paint = vColor.rgb;
  float tRough = 0.6, tMetal = 0.0;
  vec3 tGlow = vec3( 0.0 );
  if ( cls == 0 || cls == 9 ) { // wood, painted wood
    vec3 d1 = texture2D( tDetail, duv / vec2( 1.7, 0.62 ) ).rgb, d2 = texture2D( tDetail, duv / vec2( 0.53, 0.19 ) + 0.37 ).rgb;
    float g = ( d1.r - 0.5 ) + ( d2.r - 0.5 ) * 0.5;
    if ( cls == 0 ) { paint *= 1.0 + g * 0.4; paint = mix( paint, paint * vec3( 1.05, 0.97, 0.9 ), clamp( -g * 2.0, 0.0, 1.0 ) ); tRough = 0.5 - g * 0.35; }
    else { paint *= 1.0 + g * 0.16; tRough = 0.46 - g * 0.2; }
  } else if ( cls == 1 ) { // brass: brushed, a little worn
    vec3 d1 = texture2D( tDetail, duv / vec2( 1.3, 0.45 ) ).rgb, d2 = texture2D( tDetail, duv / vec2( 0.31, 0.11 ) + 0.21 ).rgb;
    float g = ( d1.g - 0.5 ) + ( d2.g - 0.5 ) * 0.7;
    float worn = smoothstep( 0.5, 0.75, texture2D( tDetail, duv / 2.3 + 0.5 ).b );
    paint = paint * vec3( 1.24, 1.04, 0.74 ) * ( 1.0 + g * 0.2 - worn * 0.08 ); tRough = 0.26 + g * 0.4 + worn * 0.14; tMetal = 1.0;
  } else if ( cls == 2 ) { // blued iron
    float g = texture2D( tDetail, duv / 0.4 ).b - 0.5;
    paint *= 1.0 + g * 0.3; tRough = 0.45 + g * 0.5; tMetal = 0.8;
  } else if ( cls == 3 || cls == 12 ) { // plaster, paper and card
    vec3 d1 = texture2D( tDetail, duv / 1.1 ).rgb, d2 = texture2D( tDetail, duv / 0.27 + 0.4 ).rgb;
    paint *= 1.0 + ( d1.b - 0.5 ) * 0.2 + ( d2.b - 0.5 ) * 0.13; tRough = 0.9;
  } else if ( cls == 4 ) { // felt and baize
    vec3 d1 = texture2D( tDetail, duv / 0.33 ).rgb, d2 = texture2D( tDetail, duv / 1.4 + 0.3 ).rgb;
    paint *= 1.0 + ( d1.b - 0.5 ) * 0.5 + ( d2.b - 0.5 ) * 0.22; tRough = 1.0;
  } else if ( cls == 5 ) { tRough = 0.24; // enamel
  } else if ( cls == 6 ) { // window glass: lit from inside at night
    tRough = 0.12;
    paint = mix( paint, vec3( 0.9, 0.56, 0.17 ), uNight * 0.75 );
    tGlow = vec3( 1.0, 0.6, 0.22 ) * uNight * 1.15;
  } else if ( cls == 7 || cls == 13 ) { // copper going green, verdigris bronze
    float p = texture2D( tDetail, duv / 1.9 ).b * 0.65 + texture2D( tDetail, duv / 0.36 + 0.2 ).b * 0.35;
    float pat = smoothstep( 0.42, 0.66, p );
    if ( cls == 7 ) { paint = mix( paint * 1.05, vec3( 0.33, 0.6, 0.5 ), pat * 0.82 ); tMetal = mix( 0.9, 0.3, pat ); tRough = mix( 0.4, 0.8, pat ); }
    else { paint = mix( paint, paint * vec3( 0.62, 0.7, 0.62 ), pat * 0.7 ); tMetal = 0.45; tRough = mix( 0.5, 0.8, pat ); }
  } else if ( cls == 8 ) { // lamp bulbs
    tRough = 0.3;
    tGlow = mix( vec3( 1.0, 0.86, 0.6 ) * 0.25, vec3( 1.0, 0.72, 0.34 ) * 1.5, uNight );
  } else if ( cls == 10 ) { tRough = 0.7; // ink
  } else if ( cls == 11 ) { tRough = 0.06; } // enamel water
  diffuseColor.rgb *= paint;
`;
const LIGHT = /* glsl */`
  #ifdef MOVING
    vec3 wN = inverseTransformDirection( geometryNormal, viewMatrix );
    vec3 lmI = pow( texture2D( lightMap, vLightMapUv ).r, 1.3 ) * ( mix( uGround, uSky, wN.y * 0.5 + 0.5 ) + uSun * max( dot( wN, uSunDir ), 0.0 ) );
  #else
    vec3 lmI = mix( texture2D( lightMap, vLightMapUv ).rgb, texture2D( lightMapN, vLightMapUv ).rgb, uNight ) * 2.0;
    #ifdef BOARD
      // while the town is still rising, the bare board is not yet shaded by what will stand on it
      lmI = mix( max( lmI, mix( vec3( 0.86, 0.84, 0.8 ), vec3( 0.2, 0.14, 0.09 ), uNight ) ), lmI, uBuilt );
    #endif
  #endif
  irradiance += lmI * PI;
  #if defined( USE_ENVMAP )
    // reflections dim where the baked light says the surface is shut in
    float open = clamp( dot( lmI, vec3( 0.4 ) ) * uOpen, 0.0, 1.0 );
    radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness ) * uEnv * ( 0.25 + 0.75 * open );
  #endif
`;
function townMaterial(U, moving, board) {
  const m = new MeshStandardMaterial({ vertexColors: true, lightMap: moving ? U.ao : U.day, envMap: U.env });
  if (moving) m.defines = { ...m.defines, MOVING: '' };
  if (board) m.defines = { ...m.defines, BOARD: '' };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uNight: U.uNight, tDetail: { value: U.detail }, lightMapN: { value: U.night }, uEnv: U.uEnv, uOpen: U.uOpen, uSky: U.uSky, uGround: U.uGround, uSun: U.uSun, uSunDir: U.uSunDir, uBuilt: U.uBuilt });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vOp;\nvarying vec3 vOn;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOp = position;\nvOn = normal;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vOp;\nvarying vec3 vOn;\nuniform float uNight;\nuniform float uOpen;\nuniform vec3 uEnv;\nuniform sampler2D tDetail;\nuniform sampler2D lightMapN;\nuniform vec3 uSky;\nuniform vec3 uGround;\nuniform vec3 uSun;\nuniform vec3 uSunDir;\nuniform float uBuilt;')
      .replace('#include <color_fragment>', CLASSES)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nroughnessFactor = clamp( tRough, 0.05, 1.0 );\nmetalnessFactor = tMetal;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += tGlow;')
      .replace('#include <lights_fragment_maps>', LIGHT);
  };
  m.customProgramCacheKey = () => (moving ? 'town-moving' : board ? 'town-board' : 'town-static');
  return m;
}

// The room the brass reflects: a tall window to the upper left, cream paper below, a dark shelf to the right.
function roomEnvironment(renderer) {
  const scene = new Scene(), box = new BoxGeometry(1, 1, 1);
  const wall = (color, k, x, y, z, w, h, d) => {
    const mesh = new Mesh(box, new MeshBasicMaterial({ color: new Color(color).multiplyScalar(k), side: BackSide, toneMapped: false }));
    mesh.position.set(x, y, z); mesh.scale.set(w, h, d); scene.add(mesh);
  };
  wall(0xe9d8ba, 0.42, 0, 6, 0, 44, 30, 44);          // the room
  wall(0xf8f3e7, 0.8, 0, -8.6, 0, 43, 1, 43);         // the desk
  wall(0xfff6e4, 1.25, 0, 20.4, 0, 43, 1, 43);        // ceiling
  wall(0xfff2da, 5.2, -21.4, 10, -4, 1, 14, 20);      // window, left
  wall(0xfff2da, 3.4, -9, 12, -21.4, 16, 12, 1);      // window, back left
  wall(0xfff4e2, 2.2, 6, 20.2, 4, 14, 1, 12);         // a soft lamp overhead
  wall(0x4e3629, 0.5, 21.4, 4, 2, 1, 16, 30);         // walnut shelf, right
  wall(0xfff4e2, 1.5, -4, 14, 21.4, 22, 9, 1);        // a pale wall high behind the reader
  wall(0x6f513b, 0.5, 4, -2, 21.4, 40, 7, 1);         // and the dark edge of the bench below it
  const pmrem = new PMREMGenerator(renderer);
  const texture = pmrem.fromScene(scene, 0.035, 0.1, 100).texture;
  pmrem.dispose();
  scene.traverse((o) => { if (o.material) o.material.dispose(); });
  box.dispose();
  return texture;
}

// soft dark discs under the parts that move, in one draw call
function blobs(count) {
  const g = new PlaneGeometry(1, 1).rotateX(-PI / 2);
  const mat = new ShaderMaterial({
    uniforms: { uOpacity: { value: 1 } }, transparent: true, depthWrite: false, toneMapped: false,
    vertexShader: 'attribute float fade;\nvarying vec2 vUv;\nvarying float vFade;\nvoid main() { vUv = uv; vFade = fade; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4( position, 1.0 ); }',
    fragmentShader: 'uniform float uOpacity;\nvarying vec2 vUv;\nvarying float vFade;\nvoid main() { vec2 p = vUv * 2.0 - 1.0; float d = clamp( 1.0 - dot( p, p ), 0.0, 1.0 ); gl_FragColor = vec4( 0.13, 0.085, 0.05, d * d * uOpacity * vFade ); }',
  });
  const mesh = new InstancedMesh(g, mat, count);
  g.setAttribute('fade', new InstancedBufferAttribute(new Float32Array(count).fill(0.55), 1));
  mesh.frustumCulled = false; mesh.renderOrder = 1;
  return mesh;
}

// ---------------------------------------------------------------- createTown
const MODEL = '/workshop/model/';

export async function createTown(textures, { renderer, wide = true } = {}) {
  const loader = new TextureLoader();
  const size = wide ? 2048 : 1024;
  const image = async (file, srgb, repeat) => {
    const t = await loader.loadAsync(MODEL + file);
    t.flipY = false;
    if (srgb) t.colorSpace = SRGBColorSpace;
    if (repeat) { t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy()); }
    else { t.generateMipmaps = false; t.minFilter = LinearFilter; }
    return t;
  };
  const [gltf, day, nightMap, ao, detail] = await Promise.all([
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(MODEL + 'town.glb'),
    image(`light-day-${size}.webp`, true), image('light-night-1024.webp', true), image('ao.webp', true), image(`detail-${wide ? 1024 : 512}.webp`, false, true),
  ]);
  const geos = {};
  // positions are stored as 14-bit integers; turn them back into plain floats once
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry, p = g.attributes.position, n = g.attributes.normal;
    const P = new Float32Array(p.count * 3), N = new Float32Array(p.count * 3);
    o.updateMatrix();
    for (let i = 0; i < p.count; i++) {
      _v.fromBufferAttribute(p, i).applyMatrix4(o.matrix).toArray(P, i * 3);
      _v.fromBufferAttribute(n, i).normalize().toArray(N, i * 3);
    }
    g.setAttribute('position', new Float32BufferAttribute(P, 3)); g.setAttribute('normal', new Float32BufferAttribute(N, 3));
    g.computeBoundingSphere(); g.computeBoundingBox();
    geos[o.name] = g;
  });
  const need = (name) => { if (!geos[name]) throw new Error(`The model has no part called ${name}.`); return geos[name]; };

  const group = new Group();
  const U = {
    day, night: nightMap, ao, detail, env: roomEnvironment(renderer),
    uNight: { value: 0 }, uBuilt: { value: 1 }, uEnv: { value: new Color() }, uOpen: { value: 1.5 },
    uSky: { value: new Color() }, uGround: { value: new Color() }, uSun: { value: new Color() }, uSunDir: { value: new Vector3(-17, 30, 15).normalize() },
  };
  const mat = townMaterial(U, false), moving = townMaterial(U, true);
  const dyn = {}; // animated things
  const places = {};
  const pg = {}; // place groups
  const screens = {};
  const GROUND = -2.77;
  const still = (name) => new Mesh(need(name), mat);
  const part = (name) => new Mesh(need(name), moving);
  const cups = townMaterial(U, true); cups.side = DoubleSide; // the anemometer's cups are open shells
  const many = (name, count) => { const m = new InstancedMesh(need(name), moving, count); m.frustumCulled = false; return m; };

  // ---------------------------------------------------------- the board
  {
    group.add(new Mesh(need('board'), townMaterial(U, false, true)));
    // the going train: nine gears along the front that really mesh, driven by the key
    const R = (a) => 1 + 0.022 * Math.cos(3 * a + 0.5) + 0.014 * Math.cos(5 * a + 1.2);
    const at = (a) => ({ x: Math.cos(a) * ISL.rx * R(a), z: Math.sin(a) * ISL.rz * R(a) });
    const band = (a, s) => { const p = at(a); return [p.x * s, p.z * s, Math.atan2(Math.cos(a) * ISL.rz, Math.sin(a) * ISL.rx)]; };
    const ang = { 0: PI / 2 }, tau = { 0: 0 }, N = (j) => (j % 2 ? 8 : 12);
    const GS = 0.99, GY = -1.76, pos = (a) => { const p = at(a); return { x: p.x * GS, z: p.z * GS }; };
    const step = (a, dir) => { const p0 = pos(a); let c = a; for (let k = 0; k < 4000; k++) { c += dir * 0.0004; const p = pos(c); if (Math.hypot(p.x - p0.x, p.z - p0.z) >= 20 * GP) break; } return c; };
    for (let j = 1; j <= 4; j++) {
      ang[j] = step(ang[j - 1], -1); ang[-j] = step(ang[1 - j], 1);
      tau[j] = PI + (PI - N(j - 1) * tau[j - 1]) / N(j);
      tau[-j] = (PI - N(1 - j) * (tau[1 - j] - PI)) / N(-j);
    }
    const g12 = many('gear12', 5), g8 = many('gear8', 4);
    dyn.gears = [];
    for (let j = -4; j <= 4; j++) {
      const q = band(ang[j], GS), n2 = N(j), big = n2 === 12;
      dyn.gears.push({ mesh: big ? g12 : g8, i: big ? (j + 4) / 2 : (j + 3) / 2, x: q[0], y: GY, z: q[1], ry: q[2], s0: tau[j] - (PI * 0.5) / n2, w: 0.35 * (12 / n2) * (big ? 1 : -1) });
    }
    const key = part('key'), k0 = dyn.gears[4];
    key.position.set(k0.x, k0.y, k0.z); key.rotation.order = 'YXZ'; key.rotation.y = k0.ry;
    group.add(g12, g8, key); dyn.key = key;

    // soft contact shadow on the workbench
    const n = 64, sp = [0.9, GROUND + 0.004, -0.7], sc2 = [0.13, 0.09, 0.06, 0.5], si = [];
    [[0.84, 0.5], [1.0, 0.26], [1.22, 0]].forEach(([s, al], r) => {
      for (let i = 0; i < n; i++) {
        const p = at((i / n) * PI * 2);
        sp.push(p.x * s + 0.9, GROUND + 0.004, p.z * s - 0.7); sc2.push(0.13, 0.09, 0.06, al);
        const j = (i + 1) % n, a = 1 + r * n;
        if (r === 0) si.push(0, a + j, a + i); else si.push(a - n + i, a - n + j, a + i, a + i, a - n + j, a + j);
      }
    });
    const sg = new BufferGeometry();
    sg.setAttribute('position', new Float32BufferAttribute(sp, 3)); sg.setAttribute('color', new Float32BufferAttribute(sc2, 4)); sg.setIndex(si);
    dyn.shadowMat = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false });
    const blob = new Mesh(sg, dyn.shadowMat); blob.renderOrder = -1; group.add(blob);
  }

  // ---------------------------------------------------------- brass viewing cases
  const imgGeo = new ShapeGeometry(rrShape(3.38, 2.12, 0.105), 4);
  { const p = imgGeo.attributes.position, uv = imgGeo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 3.38 + 0.5, p.getY(i) / 2.12 + 0.5); }
  function addScreen(kind, parent, x, y, z, tilt, yaw) {
    const g = new Group(); g.rotation.order = 'YXZ'; g.position.set(x, y, z); g.rotation.set(-tilt, yaw, 0);
    const sm = new MeshBasicMaterial({ map: textures[kind], toneMapped: false });
    const im = new Mesh(imgGeo, sm); im.position.z = 0.14;
    g.add(still(`frame_${kind}`), im); parent.add(g);
    screens[kind] = { g, y, mat: sm, act: 0, dim: 1 };
  }
  function place(kind, hit, center) {
    const a = A[kind], g = new Group();
    g.position.set(a.x, 0, a.z); g.rotation.y = a.ry;
    g.add(still(kind));
    const h = new Mesh(new BoxGeometry(hit[3], hit[4], hit[5])); h.position.set(hit[0], hit[1], hit[2]); h.visible = false; g.add(h);
    group.add(g); pg[kind] = g;
    places[kind] = { hit: h, center: new Vector3(...toWorld(a, center[0], center[1], center[2])) };
    return g;
  }
  // dark discs under moving parts: [mesh, first index]
  const shade = blobs(22);
  dyn.shade = shade;
  const blobAt = (i, parent, x, y, z, ry, sx, sz) => {
    _e.set(0, ry, 0); _q.setFromEuler(_e);
    _m.compose(_v.set(x, y, z), _q, _s.set(sx, 1, sz)); _m.premultiply(parent.matrix);
    shade.setMatrixAt(i, _m);
  };

  // ---------------------------------------------------------- ssd: the cutaway workshop room
  {
    const g = place('ssd', [0, 1.9, 0, 4.4, 3.8, 3.0], [0, 1.5, -0.2]);
    addScreen('ssd', g, 0, 2.22, -1.265, 0.035, 0);
    const W = [0.3, 0.22, 0.36, 0.2, 0.3, 0.26, 0.4];
    const x0 = [], x1 = []; let c0 = 0.04, c1 = 0.04;
    for (let i = 0; i < 6; i++) { x0[i] = c0 + W[i] / 2; c0 += W[i] + 0.035; }
    for (const i of [0, 2, 4, 5, 6]) { x1[i] = c1 + W[i] / 2; c1 += W[i] + 0.035; }
    x1[1] = 0.45; x1[3] = 1.2;
    const meshes = W.map((w, i) => { const m = part(`block${i}`); g.add(m); return m; });
    dyn.blocks = { meshes, x0, x1 };
  }

  // ---------------------------------------------------------- proxy: the family office
  {
    const g = place('proxy', [0.2, 1.5, 0.2, 6.9, 3.0, 3.8], [0.25, 1.1, 0.2]);
    addScreen('proxy', g, 1.3, 2.0, -1.4, 0.2, 0);
    const pk = many('parcel', 7), mk = many('seal', 7);
    g.add(pk, mk); dyn.packets = pk; dyn.marks = mk;
  }

  // ---------------------------------------------------------- soccer: green baize in a wooden tray
  {
    const g = place('soccer', [0, 1.5, -0.4, 5.0, 3.0, 4.4], [0, 1.1, -0.5]);
    addScreen('soccer', g, 0, 1.95, -2.38, 0.2, 0);
    dyn.robots = [many('robot_blue', 5), many('robot_red', 5)];
    const ball = part('ball');
    g.add(dyn.robots[0], dyn.robots[1], ball); dyn.ball = ball;
  }

  // ---------------------------------------------------------- weather: the instrument tower
  {
    const g = place('weather', [0.4, 2.2, 0, 5.4, 4.4, 4.6], [0.4, 1.7, 0.2]);
    addScreen('weather', g, -0.4, 2.55, -2.0, 0.2, 0);
    const tx = 2.2, tz = 0.25, px = -1.15, pz = 0.55, gx = 4.0, gz = 3.3;
    const spin = new Mesh(need('dish'), cups); spin.position.set(tx, 4.26, tz); g.add(spin); dyn.dish = spin;
    const pend = part('pendulum'); pend.position.set(px, 1.62, pz); g.add(pend); dyn.pend = pend;
    // ground pulses
    dyn.rings = [0, 1].map(() => {
      const r = new Mesh(new RingGeometry(0.88, 1, 40), new MeshBasicMaterial({ color: C.green, transparent: true, depthWrite: false, toneMapped: false }));
      r.rotation.x = -PI / 2; r.position.set(px, 0.1, pz); r.renderOrder = 2; g.add(r); return r;
    });
    const TH = [[-0.36, 0.1], [-0.2, -0.12], [-0.04, 0.16], [0.12, -0.06], [0.3, 0.12], [0.42, -0.1]];
    const rain = many('drop', 12);
    g.add(rain); dyn.rain = rain; dyn.rainAt = TH.map(([x, z]) => [gx + x, gz + z]);
  }

  // ---------------------------------------------------------- mania: station, viaduct, steam train
  {
    const g = place('mania', [-2.4, 2.4, -2.9, 4.4, 4.8, 2.6], [-2.4, 2.0, -2.6]);
    addScreen('mania', g, -2.5, 4.1, -3.66, 0.2, 0.13);
    const cx = -0.92, cy = 2.3, cz = -2.05;
    const hand = part('hand'); hand.position.set(cx, cy, cz + 0.1); g.add(hand); dyn.hand = hand;
    const loco = part('loco'); g.add(loco); dyn.loco = loco;
    dyn.train = many('car', 2); dyn.wheels = many('wheel', 14); dyn.rods = many('rod', 2); dyn.smoke = many('puff', 5);
    g.add(dyn.train, dyn.wheels, dyn.rods, dyn.smoke);
    const walker = part('walker'); g.add(walker); dyn.walker = walker;
    const wp = [[-4.9, 4.4], [-4.5, 3.4], [-3.6, 1.4], [-2.4, -0.1], [-1.6, -0.9], [-1.5, -1.5]];
    dyn.walkCurve = new CatmullRomCurve3(wp.map((p) => new Vector3(p[0], 0, p[1])));
  }

  // ---------------------------------------------------------- the rest of the town
  const deco = new Group();
  {
    deco.add(still('deco'));
    // the dial's own hands
    dyn.dial = [0, 1].map((i) => { const m = part(`dial${i}`); m.position.set(YOMA.x, 0.075 + i * 0.024, YOMA.z); deco.add(m); return m; });
    group.add(deco);
  }
  group.add(shade);

  // ---------------------------------------------------------- the author
  // His own drawing, as an upright card held in a turned walnut stand. The card turns to the
  // camera; its edge is blended, not cut, so the line stays clean.
  const yomaG = new Group(); yomaG.position.set(YOMA.x, 0.06, YOMA.z);
  textures.yoma.premultiplyAlpha = false;
  textures.yoma.minFilter = LinearMipmapLinearFilter;
  const yomaMat = new MeshBasicMaterial({ map: textures.yoma, transparent: true, alphaTest: 0.03, depthWrite: false, toneMapped: false });
  const yoma = new Mesh(new PlaneGeometry(1, 1).translate(0, 0.5, 0), yomaMat);
  const YW = YOMA.h * (textures.yoma.image.width / textures.yoma.image.height);
  yoma.scale.set(YW, YOMA.h, 1); yoma.position.y = 0.2;
  yoma.frustumCulled = false; yoma.renderOrder = 3;
  const stand = part('stand');
  const turn = new Group(); turn.add(yoma, stand);
  // stretched so it reads at full height from above
  yoma.onBeforeRender = (r, s, cam) => {
    _v.setFromMatrixPosition(cam.matrixWorld); yomaG.worldToLocal(_v);
    const d = Math.hypot(_v.x, _v.z), pitch = Math.atan2(_v.y - YOMA.h * 0.45, d);
    turn.rotation.y = Math.atan2(_v.x, _v.z);
    yoma.scale.y = YOMA.h / Math.max(Math.cos(pitch), 0.74);
    turn.updateMatrixWorld();
  };
  yomaG.add(turn); group.add(yomaG);

  // ---------------------------------------------------------- state
  const order = ['ssd', 'proxy', 'soccer', 'mania', 'weather'];
  let active = null, night = 0;
  const o = {}, _qz = new Quaternion(), _Z = new Vector3(0, 0, 1);
  for (const kind of order) pg[kind].updateMatrix();

  function setInst(mesh, i, x, y, z, ry, sx, sy, sz) {
    _e.set(0, ry, 0); _q.setFromEuler(_e);
    _m.compose(_v.set(x, y, z), _q, _s.set(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz));
    mesh.setMatrixAt(i, _m);
  }

  const F = [ // robot formations: 5 blue then 5 red, [x, z]
    [[-1.88, 0], [-1.2, -0.7], [-1.2, 0.7], [-0.5, -0.3], [-0.25, 0.4], [1.88, 0], [1.2, -0.6], [1.2, 0.6], [0.5, -0.9], [0.45, 0.2]],
    [[-1.8, 0.12], [-0.6, -0.9], [-0.4, 0.8], [0.6, -0.5], [0.95, 0.62], [1.88, 0.18], [1.38, -0.35], [1.3, 0.5], [0.3, -0.95], [0.5, 0.1]],
    [[-1.86, -0.16], [-1.3, -0.5], [-1.1, 0.5], [-0.2, -0.2], [0.3, 0.9], [1.8, 0], [0.9, -0.7], [0.6, 0.4], [-0.62, -0.82], [-0.5, 0.3]],
  ];
  const BALL = [[-0.06, 0.4], [0.78, 0.5], [-0.44, -0.72]];
  const RAIN = []; { const r = rng(7); for (let i = 0; i < 12; i++) RAIN.push(r()); }
  // wheels: [x along the body, radius scale]; the three drivers of the engine, then two bogies per carriage
  const DRIVERS = [-0.36, 0.0, 0.36], BOGIES = [-0.3, 0.3], WR = 0.125;

  function update(t, dt) {
    // train: dwell 3.5..8, then one lap; smoke trails behind the funnel
    {
      const tt = ((t % 18) + 18) % 18, moving2 = !(tt >= 3.5 && tt < 8), u = moving2 ? ((tt - 8 + 18) % 18) / 13.5 : 0;
      const s = RL * (u * u * u * (u * (u * 6 - 15) + 10)), speed = moving2 ? 30 * u * u * (1 - u) * (1 - u) : 0, puff = clamp01(speed * 2.5);
      const mania = pg.mania;
      railAt(s + 1.12, o);
      const ry = Math.atan2(-o.tz, o.tx), spin = -(s + 1.12) / WR;
      dyn.loco.position.set(o.x, RAIL_Y + 0.02, o.z); dyn.loco.rotation.y = ry;
      blobAt(0, mania, o.x, RAIL_Y + 0.046, o.z, ry, 1.5, 0.62);
      // drivers and their coupling rods
      _e.set(0, ry, 0); _q.setFromEuler(_e); _m2.compose(_v.set(o.x, RAIL_Y + 0.02, o.z), _q, _s.set(1, 1, 1));
      let w = 0;
      for (const side of [1, -1]) {
        const phase = spin + (side > 0 ? 0 : PI / 2);
        for (const x of DRIVERS) {
          _q.setFromAxisAngle(_Z, phase); if (side < 0) _q.premultiply(_qz.setFromAxisAngle(_v.set(0, 1, 0), PI));
          _m.compose(_v.set(x, WR + 0.025, side * 0.215), _q, _s.set(1, 1, 1)).premultiply(_m2);
          dyn.wheels.setMatrixAt(w++, _m);
        }
        _q.identity(); if (side < 0) _q.setFromAxisAngle(_v.set(0, 1, 0), PI);
        _m.compose(_v.set(Math.cos(phase) * 0.07, WR + 0.025 + Math.sin(phase) * 0.07, side * 0.265), _q, _s.set(1, 1, 1)).premultiply(_m2);
        dyn.rods.setMatrixAt(side > 0 ? 0 : 1, _m);
      }
      const fx = o.x + o.tx * 0.44, fz = o.z + o.tz * 0.44;
      for (let i = 0; i < 5; i++) {
        const a = fract(t * 0.42 + i / 5), back = a * speed * 0.55, r = (0.06 + a * (0.04 + 0.12 * puff)) * (1 - ss(a, 0.72, 1));
        setInst(dyn.smoke, i, fx - o.tx * back + Math.sin(i * 2.4 + a * 3) * 0.06 * a, RAIL_Y + 0.98 + a * (0.34 + 0.75 * puff), fz - o.tz * back, 0, Math.max(r, 0.0001));
      }
      dyn.smoke.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < 2; i++) {
        const sc = s - 0.04 - i * 1.1;
        railAt(sc, o);
        const cry = Math.atan2(-o.tz, o.tx);
        setInst(dyn.train, i, o.x, RAIL_Y + 0.02, o.z, cry, 1);
        blobAt(1 + i, mania, o.x, RAIL_Y + 0.046, o.z, cry, 1.25, 0.6);
        _e.set(0, cry, 0); _q.setFromEuler(_e); _m2.compose(_v.set(o.x, RAIL_Y + 0.02, o.z), _q, _s.set(1, 1, 1));
        for (const side of [1, -1]) for (const x of BOGIES) {
          _q.setFromAxisAngle(_Z, -sc / (WR * 0.72)); if (side < 0) _q.premultiply(_qz.setFromAxisAngle(_v.set(0, 1, 0), PI));
          _m.compose(_v.set(x, WR * 0.72 + 0.025, side * 0.215), _q, _s.set(0.72, 0.72, 1)).premultiply(_m2);
          dyn.wheels.setMatrixAt(w++, _m);
        }
      }
      dyn.train.instanceMatrix.needsUpdate = true; dyn.wheels.instanceMatrix.needsUpdate = true; dyn.rods.instanceMatrix.needsUpdate = true;
    }
    // walker: to the platform, wait, and back
    {
      const tt = ((t % 20) + 20) % 20, back = tt >= 10, q = back ? tt - 10 : tt;
      let f = ss(q, 0, 8); f = f * 0.4 + (q < 8 ? q / 8 : 1) * 0.6; if (back) f = 1 - f;
      const w = dyn.walker, g = clamp01(f / 0.86);
      if (f < 0.86) { dyn.walkCurve.getPoint(g, _v); w.position.set(_v.x, 0.03, _v.z); }
      else { const k = (f - 0.86) / 0.14; w.position.set(-1.5, lerp(0.05, 0.95, ss(k, 0, 0.72)), lerp(-1.5, -2.25, k)); }
      blobAt(3, pg.mania, w.position.x, w.position.y + 0.012, w.position.z, 0, 0.36, 0.36);
      w.position.y += q < 8 ? Math.abs(Math.sin(t * 7)) * 0.025 : 0;
      w.rotation.z = q < 8 ? Math.sin(t * 7) * 0.07 : 0;
    }
    dyn.hand.rotation.z = -t * 0.35 - 0.6;
    dyn.dial[0].rotation.y = -t * 0.16 + 2.2; dyn.dial[1].rotation.y = -t * 0.0133 - 1.1;
    // ssd blocks
    {
      const B = dyn.blocks, tri = 1 - Math.abs(2 * fract(t / 12) - 1), u = clamp01(tri * 1.3 - 0.12);
      const a = ss(u, 0.02, 0.36), sh = ss(u, 0.32, 0.6), c = ss(u, 0.56, 0.96);
      for (let i = 0; i < 7; i++) {
        let x, y = 0.58, z = -0.45, sc = 1;
        if (i === 1 || i === 3) { const k = i === 1 ? a : ss(u, 0.1, 0.44); x = lerp(B.x0[i], B.x1[i], ss(k, 0.5, 1)); z = lerp(-0.45, 0.23, k); y = lerp(0.58, 0.36, ss(k, 0.62, 0.95)); }
        else if (i === 6) { x = B.x1[6]; y = 0.58 + (1 - c) * 0.75; sc = ss(c, 0, 0.3); }
        else x = lerp(B.x0[i], B.x1[i], sh);
        B.meshes[i].position.set(x, y, z); B.meshes[i].scale.setScalar(Math.max(sc, 0.0001));
      }
    }
    // proxy parcels: a green seal when passed, a red enamel mark when flagged
    {
      const pk = dyn.packets, mk = dyn.marks, xs = 2.75, xe = -1.5, len = xs - xe, pa = (xs - 1.0) / len, pd = (xs - 0.3) / len;
      for (let k = 0; k < 7; k++) {
        const raw = t / 10 + k / 7, p = fract(raw), lap = Math.floor(raw);
        const flagged = ((((lap * 5 + k * 3) % 7) + 7) % 7) === 0;
        let x = xs - p * len, y = 0.435, z = 0.9, sc = ss(p, 0, 0.035);
        const scanned = ss(p, pa - 0.01, pa + 0.035);
        if (flagged && p > pd) { const f = ss(p, pd, pd + 0.13); x = 0.3 + (k % 2 ? 0.18 : -0.02); z = lerp(0.9, 1.74, f); y = lerp(0.435, 0.26, ss(f, 0.35, 1)); sc *= 1 - ss(p, 0.93, 1); }
        setInst(pk, k, x, y, z, 0, Math.max(sc, 0.0001));
        setInst(mk, k, x, y + 0.2 * sc, z, 0, Math.max(sc * scanned * (flagged ? 1.25 : 0.8), 0.0001));
        mk.setColorAt(k, _c.setHex(flagged ? C.enamel : C.green));
        blobAt(4 + k, pg.proxy, x, y + 0.006, z, 0, 0.42 * sc + 0.0001, 0.42 * sc + 0.0001);
      }
      pk.instanceMatrix.needsUpdate = true; mk.instanceMatrix.needsUpdate = true; mk.instanceColor.needsUpdate = true;
    }
    // soccer
    {
      const q = t / 3, i0 = ((Math.floor(q) % 3) + 3) % 3, i1 = (i0 + 1) % 3, fr = fract(q);
      for (let k = 0; k < 10; k++) {
        const f = ss(fr, 0.12 + k * 0.022, 0.8 + k * 0.02), a = F[i0][k], b2 = F[i1][k];
        const x = lerp(a[0], b2[0], f), z = lerp(a[1], b2[1], f);
        setInst(dyn.robots[k < 5 ? 0 : 1], k % 5, x, 0.18, z, k < 5 ? 0 : PI, 1);
        blobAt(11 + k, pg.soccer, x, 0.188, z, 0, 0.56, 0.56);
      }
      dyn.robots[0].instanceMatrix.needsUpdate = true; dyn.robots[1].instanceMatrix.needsUpdate = true;
      const f = ss(fr, 0.05, 0.5), a = BALL[i0], b2 = BALL[i1];
      dyn.ball.position.set(lerp(a[0], b2[0], f), 0.255, lerp(a[1], b2[1], f));
      blobAt(21, pg.soccer, dyn.ball.position.x, 0.189, dyn.ball.position.z, 0, 0.26, 0.26);
    }
    dyn.shade.instanceMatrix.needsUpdate = true;
    // weather
    dyn.dish.rotation.y = t * 1.1 + 0.4;
    dyn.pend.rotation.z = 0.5 * Math.sin(t * 2.3 + 0.9);
    dyn.rings.forEach((r, i) => { const p = fract(t / 3.2 + i * 0.5); r.scale.setScalar(0.3 + p * 1.25); r.material.opacity = 0.7 * (1 - p) * ss(p, 0, 0.12); });
    for (let i = 0; i < 12; i++) {
      const th = dyn.rainAt[i % 6], p = fract(t * 0.5 + RAIN[i]);
      setInst(dyn.rain, i, th[0], 2.2 - p * 1.85, th[1], 0, ss(p, 0, 0.08) * (1 - ss(p, 0.92, 1)) + 0.001);
    }
    dyn.rain.instanceMatrix.needsUpdate = true;
    // gear train and key
    for (const g of dyn.gears) {
      _e.set(0, g.ry, 0, 'YXZ'); _q.setFromEuler(_e);
      _q.multiply(_qz.setFromAxisAngle(_Z, g.s0 + g.w * t));
      _m.compose(_v.set(g.x, g.y, g.z), _q, _s.set(1, 1, 1));
      g.mesh.setMatrixAt(g.i, _m); g.mesh.instanceMatrix.needsUpdate = true;
    }
    dyn.key.rotation.z = dyn.gears[4].s0 + dyn.gears[4].w * t + 0.5;
    // active emphasis
    const k = dt > 0 ? 1 - Math.exp(-dt * 7) : 1;
    for (const kind of order) {
      const s = screens[kind]; s.act += ((active === kind ? 1 : 0) - s.act) * k;
      s.g.position.y = s.y + s.act * 0.24; s.g.scale.setScalar(1 + s.act * 0.06);
      s.dim += ((active && active !== kind ? 0.8 : 1) - s.dim) * k;
      s.mat.color.setScalar(s.dim);
    }
  }

  function setActive(kind) { active = kind && screens[kind] ? kind : null; }

  // day: a tall window; night: the desk lamp and the town's own lamps
  const DAY = { sky: [1.0, 0.96, 0.88, 0.7], ground: [0.86, 0.76, 0.62, 0.42], sun: [1.0, 0.93, 0.82, 0.62], env: [1, 1, 1, 1.0] };
  const NIGHT = { sky: [1.0, 0.66, 0.36, 0.2], ground: [0.6, 0.4, 0.26, 0.07], sun: [1.0, 0.62, 0.3, 0.3], env: [1.0, 0.68, 0.4, 0.26] };
  function setNight(v) {
    night = clamp01(v); U.uNight.value = night;
    for (const [key, uniform] of [['sky', U.uSky], ['ground', U.uGround], ['sun', U.uSun], ['env', U.uEnv]]) {
      const a = DAY[key], b = NIGHT[key];
      uniform.value.setRGB(lerp(a[0] * a[3], b[0] * b[3], night), lerp(a[1] * a[3], b[1] * b[3], night), lerp(a[2] * a[3], b[2] * b[3], night));
    }
    U.uOpen.value = lerp(1.5, 4.0, night);
    yomaMat.color.setRGB(lerp(1, 0.74, night), lerp(1, 0.68, night), lerp(1, 0.6, night));
    dyn.shadowMat.opacity = lerp(1, 0.7, night);
    dyn.shade.material.uniforms.uOpacity.value = lerp(1, 0.6, night);
  }

  function setIntro(v) {
    v = clamp01(v);
    const ease = (i) => { const x = clamp01((v - i * 0.105) / 0.37), y = 1 - x; return 1 - y * y * y; };
    order.forEach((kind, i) => {
      const e = ease(i), g = pg[kind];
      g.visible = e > 0.001; g.position.y = -(1 - e) * 1.4; g.scale.set(0.9 + 0.1 * e, Math.max(e, 0.001), 0.9 + 0.1 * e);
      g.updateMatrix();
    });
    const ey = ease(5), ed = ease(6);
    yomaG.visible = ey > 0.001; yomaG.scale.setScalar(Math.max(ey, 0.001)); yomaG.position.y = 0.06 - (1 - ey) * 0.6;
    deco.visible = ed > 0.001; deco.scale.y = Math.max(ed, 0.001);
    dyn.shade.visible = v > 0.999;
    U.uBuilt.value = ease(6);
  }

  setNight(0); setIntro(1); update(6, 0);
  return { group, places, update, setActive, setNight, setIntro };
}
