// The town: a clockwork miniature he built himself, standing on the workbench while he
// winds and repairs it. Brass, walnut, maple, cream paper, verdigris. Five works stand
// where someone needs them, each with a brass viewing case showing the real screen.
// Designed for: NoToneMapping, exposure 1, sRGB output, PCFShadowMap.
import {
  Group, Mesh, InstancedMesh, BufferGeometry, Float32BufferAttribute,
  MeshPhongMaterial, MeshBasicMaterial, MeshDepthMaterial, RGBADepthPacking,
  DirectionalLight, HemisphereLight, Color, Vector3, Matrix4, Quaternion, Euler,
  BoxGeometry, CylinderGeometry, SphereGeometry, IcosahedronGeometry, TorusGeometry,
  RingGeometry, CircleGeometry, PlaneGeometry,
  CatmullRomCurve3, Shape, Path, ShapeGeometry, ExtrudeGeometry,
  AdditiveBlending, DoubleSide,
} from 'three';

const PI = Math.PI;
// site tokens first, then the woods and paints that go with them
const C = {
  paper: 0xf8f3e7, ink: 0x3d3433, green: 0x405a50, rust: 0x985333, plum: 0x654e60,
  brass: 0xcba569, brassL: 0xecd6a2, brassD: 0x6f513b, iron: 0x3a322c, ivory: 0xefe6cf,
  enamel: 0xb0352a, lamp: 0xf3c46b, cloth: 0xe2894d,
  maple: 0xe6cfa2, mapleD: 0xcdb181, oak: 0xc7a273, walnut: 0x74503a, walnutD: 0x4e3629,
  verd: 0x6c9384, sage: 0xa9b792, sageD: 0x8ba07f, moss: 0x64836a, mossD: 0x4f6c58,
  copper: 0xb4714c, blueE: 0x3f6a8e, glass: 0xd3e2d6, kraft: 0xc9a878, baize: 0x4d745b, baize2: 0x567e64,
  wood: 0xe9d3ab, seat: 0x4f3720,
};
// how strongly each paint catches the lamp (0 = matte paper/wood)
const SHINE = new Map([[C.brass, 1], [C.brassL, 1], [C.brassD, 0.7], [C.iron, 0.45], [C.copper, 0.8], [C.enamel, 0.5], [C.blueE, 0.5], [C.verd, 0.3], [C.glass, 0.6]]);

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

const _c = new Color(), _m = new Matrix4(), _q = new Quaternion(), _e = new Euler();
const _v = new Vector3(), _s = new Vector3(), _n = new Vector3();

function geo(P, N, I) {
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new Float32BufferAttribute(N, 3));
  if (I) g.setIndex(I);
  return g;
}

// closed perimeter (x,z + outward normal) stacked into rings: rounded boxes, the island, etc.
function loft(pts, rings, capTop = true, capBot = false) {
  const n = pts.length, P = [], N = [], I = [];
  rings.forEach((r, k) => {
    const s = r.s === undefined ? 1 : r.s, ins = r.inset || 0, ny = r.ny || 0, c = Math.sqrt(1 - ny * ny);
    for (const p of pts) {
      P.push(p.x * s - p.nx * ins, r.y, p.z * s - p.nz * ins);
      N.push(p.nx * c, ny, p.nz * c);
    }
    if (k > 0 && !r.skip) {
      const a = (k - 1) * n, b = k * n;
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; I.push(a + i, b + i, a + j, a + j, b + i, b + j); }
    }
  });
  const cap = (k, up) => {
    const o = k * n * 3, base = P.length / 3;
    let cx = 0, cz = 0;
    for (let i = 0; i < n; i++) {
      P.push(P[o + i * 3], P[o + i * 3 + 1], P[o + i * 3 + 2]); N.push(0, up, 0);
      cx += P[o + i * 3]; cz += P[o + i * 3 + 2];
    }
    P.push(cx / n, P[o + 1], cz / n); N.push(0, up, 0);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (up > 0) I.push(base + n, base + j, base + i); else I.push(base + n, base + i, base + j); }
  };
  if (capTop) cap(rings.length - 1, 1);
  if (capBot) cap(0, -1);
  return geo(P, N, I);
}
function rrPts(w, d, R, seg) {
  const pts = [], hx = w / 2 - R, hz = d / 2 - R, cs = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  for (let q = 0; q < 4; q++) for (let j = 0; j <= seg; j++) {
    const a = q * PI / 2 + (j / seg) * PI / 2, nx = Math.cos(a), nz = Math.sin(a);
    pts.push({ x: cs[q][0] * hx + R * nx, z: cs[q][1] * hz + R * nz, nx, nz });
  }
  return pts;
}
// rounded box, origin at the centre of its base
function rbox(w, h, d, R = 0.08, r = 0.05, seg = 0, bot = false) {
  if (!seg) seg = Math.max(w, d) < 0.7 ? 1 : 2;
  R = Math.min(R, w / 2 - 0.001, d / 2 - 0.001); r = Math.min(r, R, h / 2);
  return loft(rrPts(w, d, R, seg), [
    { y: 0 }, { y: h - r }, { y: h - r * 0.29, inset: r * 0.29, ny: 0.707 }, { y: h, inset: r, ny: 1 },
  ], true, bot);
}
function quad(P, I, a, b, c, d, nx, ny, nz) {
  const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2];
  const ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az;
  const vx = P[c * 3] - ax, vy = P[c * 3 + 1] - ay, vz = P[c * 3 + 2] - az;
  const dot = (uy * vz - uz * vy) * nx + (uz * vx - ux * vz) * ny + (ux * vy - uy * vx) * nz;
  if (dot >= 0) I.push(a, b, c, a, c, d); else I.push(a, c, b, a, d, c);
}
// flat strip along a path (track beam, footpaths)
function ribbon(pts, hw, y0, y1, closed) {
  const n = pts.length, P = [], N = [], I = [];
  for (let i = 0; i < n; i++) {
    const a = pts[closed ? (i + n - 1) % n : Math.max(i - 1, 0)], b = pts[closed ? (i + 1) % n : Math.min(i + 1, n - 1)];
    let tx = b.x - a.x, tz = b.z - a.z; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    const nx = tz, nz = -tx, p = pts[i];
    const xa = p.x + nx * hw, za = p.z + nz * hw, xb = p.x - nx * hw, zb = p.z - nz * hw;
    P.push(xa, y1, za, xb, y1, zb, xa, y1, za, xa, y0, za, xb, y1, zb, xb, y0, zb);
    N.push(0, 1, 0, 0, 1, 0, nx, 0, nz, nx, 0, nz, -nx, 0, -nz, -nx, 0, -nz);
  }
  const m = closed ? n : n - 1;
  for (let i = 0; i < m; i++) {
    const a = i * 6, b = ((i + 1) % n) * 6;
    quad(P, I, a, b, b + 1, a + 1, 0, 1, 0);
    quad(P, I, a + 2, b + 2, b + 3, a + 3, N[(a + 2) * 3], 0, N[(a + 2) * 3 + 2]);
    quad(P, I, a + 4, b + 4, b + 5, a + 5, N[(a + 4) * 3], 0, N[(a + 4) * 3 + 2]);
  }
  return geo(P, N, I);
}
function rrShape(w, h, r) {
  const s = new Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -PI / 2, 0, false);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, PI / 2, false);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, PI / 2, PI, false);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, PI, PI * 1.5, false);
  return s;
}
// gears share one module so that they really mesh: pitch radius = teeth * GP
const GP = 0.06, GA = 0.085;
function gearGeo(teeth, depth, lighten) {
  const sh = new Shape(), rp = teeth * GP;
  for (let i = 0; i < teeth; i++) {
    [[0, rp - GA], [0.15, rp + GA], [0.35, rp + GA], [0.5, rp - GA]].forEach(([f, r], k) => {
      const a = ((i + f) / teeth) * PI * 2, x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (i === 0 && k === 0) sh.moveTo(x, y); else sh.lineTo(x, y);
    });
  }
  sh.closePath();
  const hole = new Path(); hole.absarc(0, 0, 0.09, 0, PI * 2, true); sh.holes.push(hole);
  for (let i = 0; i < lighten; i++) {
    const a = (i / lighten) * PI * 2 + 0.3, h = new Path();
    h.absarc(Math.cos(a) * rp * 0.52, Math.sin(a) * rp * 0.52, rp * 0.2, 0, PI * 2, true); sh.holes.push(h);
  }
  const g = new ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 4 });
  g.translate(0, 0, -depth / 2);
  return g;
}
// butterfly winding key, shaft along +z, wings in the xy plane
function keyGeo(b, hex) {
  const ring = (cx) => {
    const s = new Shape(); s.absarc(cx, 0, 0.5, 0, PI * 2, false);
    const h = new Path(); h.absarc(cx, 0, 0.26, 0, PI * 2, true); s.holes.push(h);
    return new ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: false, curveSegments: 9 });
  };
  b.add(ring(-0.62), hex, 0, 0, 1.1); b.add(ring(0.62), hex, 0, 0, 1.1);
  b.rb(hex, 0.42, 0.14, 0.34, 0, 0, 1.1, { rx: PI / 2, R: 0.1, r: 0.03, bot: true });
  b.cyl(hex, 0.085, 0.085, 1.05, 0, 0, 0.1, { rx: PI / 2, seg: 10 });
  b.cyl(C.brassD, 0.15, 0.15, 0.12, 0, 0, 0.1, { rx: PI / 2, seg: 12 });
  b.cyl(C.brassD, 0.13, 0.13, 0.1, 0, 0, 1.0, { rx: PI / 2, seg: 12 });
}

const G = {};
function shared() {
  if (G.box) return G;
  G.box = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  G.sph = new SphereGeometry(1, 8, 5);
  G.ball = new SphereGeometry(1, 12, 8);
  G.bud = new SphereGeometry(1, 6, 2, 0, PI * 2, 0, PI / 2);
  G.ico = new IcosahedronGeometry(1, 1);
  G.dome = new SphereGeometry(1, 14, 5, 0, PI * 2, 0, PI / 2);
  G.cup = new SphereGeometry(1, 8, 3, 0, PI * 2, 0, PI / 2);
  G.drop = new SphereGeometry(1, 6, 3);
  G.barrel = new CylinderGeometry(1, 1, 1, 10, 1, false, 0, PI).rotateZ(PI / 2).rotateY(PI / 2); // axis z, arc up
  return G;
}

// collects painted geometry and merges it into one mesh
class Bucket {
  constructor() { this.p = []; this.n = []; this.c = []; this.g = []; this.h = []; this.i = []; }
  add(g, hex, x = 0, y = 0, z = 0, o = {}) {
    _e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'); _q.setFromEuler(_e);
    const s = o.s;
    if (s === undefined) _s.set(1, 1, 1); else if (typeof s === 'number') _s.set(s, s, s); else _s.set(s[0], s[1], s[2]);
    _m.compose(_v.set(x, y, z), _q, _s);
    const pos = g.attributes.position, nor = g.attributes.normal, base = this.p.length / 3, glow = o.glow || 0;
    const shine = o.m !== undefined ? o.m : SHINE.get(hex) || 0;
    _c.setHex(hex);
    for (let i = 0; i < pos.count; i++) {
      _v.fromBufferAttribute(pos, i).applyMatrix4(_m); this.p.push(_v.x, _v.y, _v.z);
      _n.fromBufferAttribute(nor, i); _n.set(_n.x / _s.x, _n.y / _s.y, _n.z / _s.z).applyQuaternion(_q).normalize();
      this.n.push(_n.x, _n.y, _n.z); this.c.push(_c.r, _c.g, _c.b); this.g.push(glow); this.h.push(shine);
    }
    if (g.index) { const a = g.index.array; for (let i = 0; i < a.length; i++) this.i.push(base + a[i]); }
    else for (let i = 0; i < pos.count; i++) this.i.push(base + i);
    return this;
  }
  box(hex, w, h, d, x, y, z, o = {}) { return this.add(shared().box, hex, x, y, z, { ...o, s: [w, h, d] }); }
  rb(hex, w, h, d, x, y, z, o = {}) { return this.add(rbox(w, h, d, o.R, o.r, o.seg, o.bot), hex, x, y, z, o); }
  cyl(hex, rt, rb, h, x, y, z, o = {}) { return this.add(new CylinderGeometry(rt, rb, h, o.seg || 12).translate(0, h / 2, 0), hex, x, y, z, o); }
  sph(hex, r, x, y, z, o = {}) { return this.add(o.hi ? shared().ball : shared().sph, hex, x, y, z, { ...o, s: o.s || r }); }
  ico(hex, r, x, y, z, o = {}) { return this.add(shared().ico, hex, x, y, z, { ...o, s: o.s || r }); }
  geometry() {
    const g = geo(this.p, this.n, this.i);
    g.setAttribute('color', new Float32BufferAttribute(this.c, 3));
    g.setAttribute('glow', new Float32BufferAttribute(this.g, 1));
    g.setAttribute('shine', new Float32BufferAttribute(this.h, 1));
    return g;
  }
  mesh(mat, cast = true, receive = true) {
    const m = new Mesh(this.geometry(), mat); m.castShadow = cast; m.receiveShadow = receive; return m;
  }
}

// wooden peg doll: painted body, bare wooden head
function person(b, x, y, z, hex) {
  b.cyl(hex, 0.055, 0.085, 0.27, x, y, z, { seg: 8 });
  b.sph(C.wood, 0.08, x, y + 0.33, z);
}
// turned wooden trees on a little felt disc
const GREENS = [0x7d9a78, 0x5f7c62, C.green];
function tree(b, x, z, s = 1, kind = 0, y = 0, flat = b) {
  flat.cyl(C.sageD, 0.34 * s, 0.34 * s, 0.014, x, y + 0.004, z, { seg: 8 });
  b.cyl(C.walnut, 0.045 * s, 0.065 * s, 0.5 * s, x, y, z, { seg: 6 });
  if (kind === 2) {
    b.cyl(GREENS[2], 0.03 * s, 0.33 * s, 0.6 * s, x, y + 0.32 * s, z, { seg: 10 });
    b.cyl(GREENS[1], 0.02 * s, 0.25 * s, 0.5 * s, x, y + 0.7 * s, z, { seg: 10 });
    b.add(shared().bud, C.brass, x, y + 1.2 * s, z, { s: 0.045 * s });
  } else {
    b.ico(GREENS[kind], 0.4 * s, x, y + 0.74 * s, z, { s: [0.4 * s, 0.36 * s, 0.4 * s] });
    b.sph(GREENS[kind ? 0 : 1], 0.26 * s, x, y + 1.12 * s, z, { s: [0.25 * s, 0.22 * s, 0.25 * s] });
  }
}
function lamp(b, x, z, y = 0, h = 0.95) {
  b.cyl(C.brassD, 0.06, 0.08, 0.05, x, y, z, { seg: 6 });
  b.cyl(C.brass, 0.022, 0.03, h, x, y, z, { seg: 5 });
  b.sph(C.lamp, 0.1, x, y + h + 0.06, z, { glow: 1 });
  b.add(shared().cup, C.brassD, x, y + h + 0.1, z, { s: [0.115, 0.07, 0.115] });
}
function house(b, x, z, ry, w, d, h, roof, y = 0) {
  b.rb(C.ivory, w, h, d, x, y, z, { ry, R: 0.07, r: 0.04 });
  b.add(shared().barrel, roof, x, y + h - 0.02, z, { ry, s: [w * 0.56, w * 0.36, d * 1.08] });
  const c = Math.cos(ry), s = Math.sin(ry), f = d / 2 + 0.005;
  const at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  let p = at(-w * 0.2, f); b.box(C.walnut, w * 0.22, h * 0.52, 0.03, p[0], y, p[1], { ry });
  p = at(w * 0.2, f); b.box(C.glass, w * 0.26, h * 0.3, 0.03, p[0], y + h * 0.38, p[1], { ry, glow: 1 });
  p = at(w / 2 + 0.005, 0); b.box(C.glass, 0.03, h * 0.3, d * 0.34, p[0], y + h * 0.38, p[1], { ry, glow: 1 });
  p = at(w * 0.24, -d * 0.2); b.cyl(C.brass, 0.045, 0.045, 0.26, p[0], y + h + w * 0.2, p[1], { seg: 6 });
}
function posts(b, x, z, y0, y1, half) {
  for (const s of [-1, 1]) {
    b.cyl(C.brass, 0.065, 0.065, y1 - y0, x + s * half, y0, z, { seg: 8 });
    b.rb(C.walnut, 0.34, 0.09, 0.34, x + s * half, y0, z, { R: 0.1, r: 0.03 });
    b.cyl(C.brassD, 0.09, 0.09, 0.06, x + s * half, y0 + 0.09, z, { seg: 8 });
  }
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

// ---------------------------------------------------------------- materials
// One Phong material for everything. Per-vertex `shine` gates the highlight (brass, enamel,
// glass) and `glow` lights windows and lamps as uNight rises.
function townMaterial(uNight) {
  const m = new MeshPhongMaterial({ vertexColors: true, specular: 0xb89858, shininess: 22 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uNight = uNight;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float glow;\nattribute float shine;\nvarying float vGlow;\nvarying float vShine;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;\nvShine = shine;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vGlow;\nvarying float vShine;\nuniform float uNight;')
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat gl = vGlow * uNight;\ndiffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.9, 0.56, 0.17 ), gl * 0.75 );')
      .replace('#include <specularmap_fragment>', '#include <specularmap_fragment>\nspecularStrength *= vShine;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * gl * 1.25;');
  };
  return m;
}

// ---------------------------------------------------------------- createTown
export function createTown(textures) {
  shared();
  const group = new Group();
  const uNight = { value: 0 };
  const mat = townMaterial(uNight);
  const dyn = {}; // animated things
  const places = {};
  const pg = {}; // place groups
  const screens = {};
  const GROUND = -2.77;

  // lights: a warm window by day, the desk lamp at night
  const hemi = new HemisphereLight(0xfff6e8, 0xcbb696, 1.5);
  const sun = new DirectionalLight(0xfff0da, 2.0);
  sun.position.set(-11, 19, 9.5); sun.target.position.set(0, -1, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  const sc = sun.shadow.camera; sc.left = -14; sc.right = 14; sc.top = 13; sc.bottom = -13; sc.near = 6; sc.far = 46;
  sun.shadow.bias = -0.0012; sun.shadow.normalBias = 0.035;
  group.add(hemi, sun, sun.target);
  const dayCol = { sky: new Color(0xfff6e8), gnd: new Color(0xcbb696), sun: new Color(0xfff0da) };
  const nightCol = { sky: new Color(0x8a6a48), gnd: new Color(0x33271e), sun: new Color(0xf3c46b) };

  // ---------------------------------------------------------- the board
  {
    const b = new Bucket(), n = 64, pts = [];
    const R = (a) => 1 + 0.022 * Math.cos(3 * a + 0.5) + 0.014 * Math.cos(5 * a + 1.2);
    const at = (a) => ({ x: Math.cos(a) * ISL.rx * R(a), z: Math.sin(a) * ISL.rz * R(a) });
    for (let i = 0; i < n; i++) {
      const a = (i / n) * PI * 2, p = at(a), p0 = at(a - 0.01), p1 = at(a + 0.01);
      let tx = p1.x - p0.x, tz = p1.z - p0.z; const l = Math.hypot(tx, tz);
      pts.push({ x: p.x, z: p.z, nx: tz / l, nz: -tx / l });
    }
    // feet, bottom plate, skirt, brass band, walnut rim, maple top
    for (let k = 0; k < 6; k++) {
      const p = at(PI / 6 + (k * PI) / 3);
      b.cyl(C.brassD, 0.54, 0.54, 0.06, p.x * 0.9, GROUND, p.z * 0.9, { seg: 14 });
      b.cyl(C.brass, 0.44, 0.5, 0.32, p.x * 0.9, GROUND + 0.06, p.z * 0.9, { seg: 14 });
    }
    b.add(loft(pts, [{ y: -2.42, s: 0.955 }, { y: -2.2, s: 0.955 }, { y: -2.2, s: 0.93, ny: 1 }], false, true), C.walnut);
    b.add(loft(pts, [{ y: -2.2, s: 0.93 }, { y: -1.06, s: 0.93 }], false), 0x5d4031);
    b.add(loft(pts, [{ y: -1.06, s: 0.93, ny: -1 }, { y: -1.06, s: 1.024, ny: -1 }, { y: -1.06, s: 1.024, skip: true }, { y: -0.7, s: 1.024 }, { y: -0.7, s: 1.0, ny: 1 }], false), C.brass);
    b.add(loft(pts, [{ y: -0.78, s: 0.99, ny: -1 }, { y: -0.78, s: 1.014, ny: -1 }, { y: -0.78, s: 1.014, skip: true }, { y: -0.34, s: 1.014 }, { y: -0.3, s: 1.014, inset: 0.04, ny: 0.707 }, { y: -0.3, s: 0.99, ny: 1 }], false), C.walnut);
    b.add(loft(pts, [{ y: -0.3 }, { y: -0.1 }, { y: -0.03, inset: 0.03, ny: 0.707 }, { y: 0, inset: 0.1, ny: 1 }], true), C.maple);
    // planks and inlaid rings
    const rnd = rng(31);
    for (let k = 0; k < 12; k++) {
      const z = -8.25 + k * 1.5, half = ISL.rx * 0.9 * Math.sqrt(1 - (z / (ISL.rz * 0.9)) ** 2) - 0.1;
      b.box(C.mapleD, half * 2, 0.004, 0.035, 0, 0, z);
      const zm = z + 0.75, hm = k < 11 ? ISL.rx * 0.88 * Math.sqrt(Math.max(0, 1 - ((Math.abs(zm) + 0.75) / (ISL.rz * 0.9)) ** 2)) : 0;
      for (let j = 0; j < 3 && hm > 1; j++) b.box(C.mapleD, 0.035, 0.004, 1.5, (rnd() * 2 - 1) * hm, 0, zm);
    }
    b.add(loft(pts, [{ y: 0.006, s: 0.928, ny: 1 }, { y: 0.006, s: 0.906, ny: 1 }], false), C.walnut);
    b.add(loft(pts, [{ y: 0.007, s: 0.902, ny: 1 }, { y: 0.007, s: 0.894, ny: 1 }], false), C.brass);
    // felt where the plants stand
    for (const [x, z, rx2, rz2, hex] of [[-6.6, -0.6, 2.7, 1.4, C.sage], [5.6, 1.3, 2.3, 1.2, C.sage], [-1.6, 8.0, 3.0, 0.8, C.sage], [7.2, -6.8, 2.6, 1.1, C.sage], [-8.6, 3.2, 1.3, 1.3, C.sage], [1.2, -8.0, 3.4, 1.0, C.sage], [9.4, -1.0, 1.1, 1.9, C.sage], [-5.6, -7.4, 2.4, 0.9, C.sage]]) b.add(new CylinderGeometry(1, 1, 0.012, 24).translate(0, 0.006, 0), hex, x, 0.002, z, { s: [rx2, 1, rz2] });
    // rivets, and a brass plate with warm portholes
    const band = (a, s) => { const p = at(a); return [p.x * s, p.z * s, Math.atan2(Math.cos(a) * ISL.rz, Math.sin(a) * ISL.rx)]; };
    for (let i = 0; i < 26; i++) { const q = band(PI * (-0.04 + 1.08 * (i / 25)), 1.024); b.add(shared().bud, C.brassD, q[0], -0.88, q[1], { rx: PI / 2, ry: q[2], s: 0.065 }); }
    for (const f of [0.11, 0.19, 0.81, 0.89]) { const q = band(PI * f, 0.931); b.rb(C.lamp, 0.5, 0.3, 0.05, q[0], -1.72, q[1], { ry: q[2], glow: 1, R: 0.12, r: 0.02 }); b.rb(C.brass, 0.62, 0.42, 0.03, q[0], -1.78, q[1], { ry: q[2], R: 0.14, r: 0.01 }); }
    group.add(b.mesh(mat, false, true));

    // the going train: nine gears along the front that really mesh, driven by the key
    const ang = { 0: PI / 2 }, tau = { 0: 0 }, N = (j) => (j % 2 ? 8 : 12);
    const GS = 0.99, GY = -1.76, pos = (a) => { const p = at(a); return { x: p.x * GS, z: p.z * GS }; };
    const step = (a, dir) => { const p0 = pos(a); let c = a; for (let k = 0; k < 4000; k++) { c += dir * 0.0004; const p = pos(c); if (Math.hypot(p.x - p0.x, p.z - p0.z) >= 20 * GP) break; } return c; };
    for (let j = 1; j <= 4; j++) {
      ang[j] = step(ang[j - 1], -1); ang[-j] = step(ang[1 - j], 1);
      tau[j] = PI + (PI - N(j - 1) * tau[j - 1]) / N(j);
      tau[-j] = (PI - N(1 - j) * (tau[1 - j] - PI)) / N(-j);
    }
    const g12 = new InstancedMesh(new Bucket().add(gearGeo(12, 0.15, 5), C.brass).geometry(), mat, 5);
    const g8 = new InstancedMesh(new Bucket().add(gearGeo(8, 0.15, 0), C.verd, 0, 0, 0, { m: 0.5 }).geometry(), mat, 4);
    const ab = new Bucket();
    dyn.gears = [];
    for (let j = -4; j <= 4; j++) {
      const q = band(ang[j], GS), n2 = N(j), big = n2 === 12;
      dyn.gears.push({ mesh: big ? g12 : g8, i: big ? (j + 4) / 2 : (j + 3) / 2, x: q[0], y: GY, z: q[1], ry: q[2], s0: tau[j] - (PI * 0.5) / n2, w: 0.35 * (12 / n2) * (big ? 1 : -1) });
      ab.cyl(C.brassD, 0.07, 0.07, 0.82, q[0] - Math.sin(q[2]) * 0.72, GY, q[1] - Math.cos(q[2]) * 0.72, { rx: PI / 2, ry: q[2], seg: 8 });
    }
    group.add(g12, g8, ab.mesh(mat, false, false));
    const kb = new Bucket(); keyGeo(kb, C.brassL);
    const key = kb.mesh(mat, true, false), k0 = dyn.gears[4];
    key.position.set(k0.x, k0.y, k0.z); key.rotation.order = 'YXZ'; key.rotation.y = k0.ry;
    group.add(key); dyn.key = key;

    // soft contact shadow on the workbench
    const sp = [0.9, GROUND + 0.004, -0.7], sc2 = [0.13, 0.09, 0.06, 0.5], si = [];
    [[0.84, 0.5], [1.0, 0.26], [1.22, 0]].forEach(([s, al], r) => {
      for (let i = 0; i < n; i++) {
        sp.push(pts[i].x * s + 0.9, GROUND + 0.004, pts[i].z * s - 0.7); sc2.push(0.13, 0.09, 0.06, al);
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
  const fb = new Bucket().add(rbox(3.86, 0.18, 2.6, 0.28, 0.06, 3, true), C.brass, 0, 0, 0, { rx: PI / 2 });
  fb.add(new ShapeGeometry(rrShape(3.5, 2.24, 0.15), 3), C.seat, 0, 0, 0.182);
  fb.add(new ShapeGeometry(rrShape(3.43, 2.17, 0.12), 3), C.brassL, 0, 0, 0.186, { m: 0 });
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    fb.cyl(C.brassD, 0.05, 0.05, 0.03, sx * 1.815, sy * 1.185, 0.17, { rx: PI / 2, seg: 8 });
    fb.box(C.ink, 0.086, 0.014, 0.012, sx * 1.815, sy * 1.185 - 0.007, 0.2);
  }
  const frameGeo = fb.geometry();
  const imgGeo = new ShapeGeometry(rrShape(3.36, 2.1, 0.1), 3);
  { const p = imgGeo.attributes.position, uv = imgGeo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 3.36 + 0.5, p.getY(i) / 2.1 + 0.5); }
  function addScreen(kind, parent, x, y, z, tilt, yaw) {
    const g = new Group(); g.rotation.order = 'YXZ'; g.position.set(x, y, z); g.rotation.set(-tilt, yaw, 0);
    const f = new Mesh(frameGeo, mat); f.castShadow = true;
    const sm = new MeshBasicMaterial({ map: textures[kind], toneMapped: false });
    const im = new Mesh(imgGeo, sm); im.position.z = 0.19;
    g.add(f, im); parent.add(g);
    screens[kind] = { g, y, mat: sm, act: 0, dim: 1 };
  }
  function place(kind, b, hit, center) {
    const a = A[kind], g = new Group();
    g.position.set(a.x, 0, a.z); g.rotation.y = a.ry;
    g.add(b.mesh(mat));
    const h = new Mesh(new BoxGeometry(hit[3], hit[4], hit[5])); h.position.set(hit[0], hit[1], hit[2]); h.visible = false; g.add(h);
    group.add(g); pg[kind] = g;
    places[kind] = { hit: h, center: new Vector3(...toWorld(a, center[0], center[1], center[2])) };
    return g;
  }

  // ---------------------------------------------------------- ssd: the cutaway workshop room
  {
    const b = new Bucket();
    b.rb(C.oak, 4.3, 0.16, 2.95, 0, 0, 0.03, { R: 0.22 });
    for (let k = 0; k < 6; k++) b.box(C.walnut, 4.0, 0.004, 0.022, 0, 0.16, -0.95 + k * 0.42, { m: 0 });
    b.rb(C.ivory, 4.3, 3.66, 0.24, 0, 0, -1.42, { R: 0.1, r: 0.06 });
    b.rb(C.walnut, 4.42, 0.16, 0.36, 0, 3.66, -1.42, { R: 0.12, r: 0.06 });
    b.box(C.walnut, 4.06, 0.5, 0.03, 0, 0.16, -1.3);
    b.rb(C.ivory, 0.24, 1.55, 2.6, -2.03, 0, 0.05, { R: 0.1, r: 0.06 });
    b.rb(C.walnut, 0.34, 0.12, 2.7, -2.03, 1.55, 0.05, { R: 0.1, r: 0.05 });
    b.box(C.walnut, 0.03, 0.7, 1.18, -1.905, 0.58, 0.35); b.box(C.glass, 0.03, 0.6, 1.08, -1.895, 0.63, 0.35, { glow: 1 });
    b.cyl(C.rust, 0.85, 0.85, 0.025, -1.0, 0.16, 0.4, { seg: 22 });
    b.cyl(C.cloth, 0.62, 0.62, 0.03, -1.0, 0.16, 0.4, { seg: 22 });
    // bench, brass-cased display, keys
    b.rb(C.walnut, 1.45, 0.08, 0.68, -1.05, 0.58, -0.5, { R: 0.08, r: 0.03 });
    b.box(C.walnutD, 0.08, 0.42, 0.56, -1.67, 0.16, -0.5); b.box(C.walnutD, 0.08, 0.42, 0.56, -0.43, 0.16, -0.5);
    b.cyl(C.brassD, 0.035, 0.06, 0.14, -1.05, 0.66, -0.66, { seg: 6 });
    b.rb(C.brass, 0.84, 0.54, 0.09, -1.05, 0.77, -0.66, { R: 0.05, r: 0.04 });
    b.box(C.glass, 0.72, 0.42, 0.012, -1.05, 0.83, -0.612, { glow: 1 });
    b.box(C.rust, 0.3, 0.05, 0.014, -1.2, 1.08, -0.611); b.box(C.green, 0.42, 0.05, 0.014, -1.14, 0.98, -0.611); b.box(C.ink, 0.2, 0.05, 0.014, -1.25, 0.88, -0.611);
    b.rb(C.ivory, 0.46, 0.04, 0.16, -1.05, 0.66, -0.3, { R: 0.03, r: 0.02 });
    // the machine: a walnut cabinet with a brass dial
    b.rb(C.walnut, 0.32, 0.66, 0.6, -0.13, 0.16, -0.5, { R: 0.06, r: 0.04 });
    b.cyl(C.brass, 0.1, 0.1, 0.03, -0.13, 0.6, -0.2, { rx: PI / 2, seg: 10 }); b.box(C.enamel, 0.016, 0.08, 0.012, -0.13, 0.6, -0.166, { rz: 0.7 });
    b.box(C.brass, 0.2, 0.03, 0.02, -0.13, 0.36, -0.195); b.box(C.brass, 0.2, 0.03, 0.02, -0.13, 0.28, -0.195);
    b.sph(C.lamp, 0.04, -0.13, 0.85, -0.3, { glow: 1 });
    // stool + peg doll at the bench
    b.cyl(C.walnutD, 0.03, 0.03, 0.26, -1.05, 0.16, 0.12, { seg: 6 });
    b.cyl(C.walnut, 0.22, 0.2, 0.07, -1.05, 0.4, 0.12, { seg: 12 });
    person(b, -1.05, 0.47, 0.12, C.green);
    // the shelf
    b.rb(C.walnut, 2.1, 0.42, 0.74, 0.95, 0.16, -0.45, { R: 0.08, r: 0.04 });
    b.rb(C.walnutD, 0.1, 1.0, 0.74, -0.05, 0.58, -0.45, { R: 0.04, r: 0.04 });
    b.rb(C.walnutD, 0.1, 1.0, 0.74, 1.95, 0.58, -0.45, { R: 0.04, r: 0.04 });
    b.box(C.brass, 1.86, 0.11, 0.015, 0.95, 0.31, -0.078);
    for (let i = 0; i < 7; i++) b.box(i < 6 ? C.enamel : C.ivory, 0.2, 0.06, 0.02, 0.2 + i * 0.25, 0.335, -0.072, { m: 0 });
    b.rb(C.maple, 2.1, 0.2, 0.62, 0.95, 0.16, 0.23, { R: 0.08, r: 0.04 });
    const g = place('ssd', b, [0, 1.9, 0, 4.4, 3.8, 3.0], [0, 1.5, -0.2]);
    addScreen('ssd', g, 0, 2.22, -1.265, 0.035, 0);
    const ub = new Bucket().add(rbox(1, 1, 1, 0.14, 0.07, 2, true), 0xffffff);
    const blocks = new InstancedMesh(ub.geometry(), mat, 7); blocks.castShadow = true; blocks.receiveShadow = true;
    const W = [0.3, 0.22, 0.36, 0.2, 0.3, 0.26, 0.4], H = [0.8, 0.6, 0.92, 0.55, 0.74, 0.66, 0.86];
    const col = [C.green, C.rust, C.sageD, C.plum, C.oak, C.blueE, C.lamp];
    col.forEach((h, i) => blocks.setColorAt(i, _c.setHex(h)));
    const x0 = [], x1 = []; let c0 = 0.04, c1 = 0.04;
    for (let i = 0; i < 6; i++) { x0[i] = c0 + W[i] / 2; c0 += W[i] + 0.035; }
    for (const i of [0, 2, 4, 5, 6]) { x1[i] = c1 + W[i] / 2; c1 += W[i] + 0.035; }
    x1[1] = 0.45; x1[3] = 1.2;
    g.add(blocks); dyn.blocks = { mesh: blocks, W, H, x0, x1 };
  }

  // ---------------------------------------------------------- proxy: the family office
  {
    const b = new Bucket();
    b.rb(C.ivory, 6.9, 0.1, 3.5, 0.2, 0, 0.35, { R: 0.5, r: 0.04, seg: 3 });
    // office
    b.rb(C.paper, 1.9, 1.75, 1.5, -2.2, 0.1, 0.7, { R: 0.14, r: 0.06 });
    b.box(C.walnut, 1.92, 0.16, 1.52, -2.2, 0.1, 0.7);
    b.rb(C.green, 2.12, 0.2, 1.72, -2.2, 1.85, 0.7, { R: 0.2, r: 0.1 });
    b.box(C.brass, 1.94, 0.05, 1.54, -2.2, 1.8, 0.7);
    b.rb(C.ivory, 0.4, 0.34, 0.34, -2.62, 2.05, 0.5, { R: 0.06 }); b.rb(C.copper, 0.46, 0.06, 0.4, -2.62, 2.39, 0.5, { R: 0.06, r: 0.02 });
    b.cyl(C.brass, 0.02, 0.02, 0.6, -1.7, 2.05, 0.4, { seg: 5 }); b.sph(C.enamel, 0.07, -1.7, 2.68, 0.4);
    b.rb(C.green, 0.44, 0.74, 0.06, -2.75, 0.1, 1.455, { R: 0.05, r: 0.02 }); b.sph(C.brass, 0.035, -2.62, 0.46, 1.5);
    b.rb(C.rust, 0.66, 0.08, 0.34, -2.75, 0.88, 1.56, { R: 0.08, r: 0.03 });
    for (const x of [-2.12, -1.62]) { b.box(C.walnut, 0.4, 0.42, 0.02, x, 0.39, 1.45); b.box(C.glass, 0.32, 0.34, 0.03, x, 0.43, 1.452, { glow: 1 }); }
    for (const x of [-2.75, -2.2, -1.65]) { b.box(C.walnut, 0.4, 0.4, 0.02, x, 1.17, 1.45); b.box(C.glass, 0.32, 0.32, 0.03, x, 1.21, 1.452, { glow: 1 }); }
    b.box(C.iron, 0.04, 0.4, 0.5, -1.245, 0.42, 0.9, { m: 0 });
    // wooden conveyor
    b.rb(C.walnut, 4.2, 0.14, 0.52, 0.85, 0.28, 0.9, { R: 0.06, r: 0.03 });
    b.box(C.maple, 4.1, 0.02, 0.36, 0.85, 0.415, 0.9);
    for (let k = 0; k < 14; k++) b.box(C.oak, 0.03, 0.006, 0.36, -1.1 + k * 0.3, 0.432, 0.9);
    for (const x of [-0.6, 0.85, 2.3]) b.rb(C.walnutD, 0.12, 0.2, 0.42, x, 0.1, 0.9, { R: 0.05, r: 0.02 });
    for (const x of [-1.1, 2.82]) b.cyl(C.brass, 0.1, 0.1, 0.56, x, 0.35, 0.62, { rx: PI / 2, seg: 10 });
    // brass inspection arch with a lens
    b.add(new TorusGeometry(0.54, 0.09, 6, 14, PI), C.brass, 1.0, 0.24, 0.9, { ry: PI / 2 });
    b.add(new TorusGeometry(0.455, 0.03, 4, 14, PI), C.lamp, 1.0, 0.24, 0.9, { ry: PI / 2, glow: 1 });
    b.rb(C.brassD, 0.26, 0.18, 0.26, 1.0, 0.1, 0.36, { R: 0.08, r: 0.03 }); b.rb(C.brassD, 0.26, 0.18, 0.26, 1.0, 0.1, 1.44, { R: 0.08, r: 0.03 });
    b.sph(C.enamel, 0.085, 1.0, 0.89, 0.9, { glow: 0.6 });
    // tray for flagged parcels
    b.rb(C.walnut, 0.86, 0.16, 0.66, 0.3, 0.1, 1.82, { R: 0.1, r: 0.03 });
    b.box(C.walnutD, 0.68, 0.02, 0.48, 0.3, 0.245, 1.82);
    b.box(C.maple, 0.36, 0.035, 0.52, 0.3, 0.31, 1.36, { rx: 0.33 });
    b.rb(C.kraft, 0.22, 0.22, 0.22, 0.1, 0.26, 1.9, { R: 0.03, r: 0.02, ry: 0.3 }); b.cyl(C.enamel, 0.08, 0.08, 0.02, 0.1, 0.48, 1.9, { seg: 8 });
    // the outside world: a little armillary globe
    b.cyl(C.walnut, 0.16, 0.2, 0.08, 3.2, 0.1, 0.9, { seg: 10 }); b.cyl(C.brass, 0.035, 0.05, 0.5, 3.2, 0.18, 0.9, { seg: 6 });
    b.sph(C.verd, 0.3, 3.2, 0.95, 0.9, { hi: 1, m: 0.15 });
    b.add(new TorusGeometry(0.42, 0.026, 3, 14), C.brass, 3.2, 0.95, 0.9, { rx: 1.25, rz: 0.3 });
    b.add(new TorusGeometry(0.42, 0.026, 3, 14), C.brass, 3.2, 0.95, 0.9, { ry: 0.5 });
    posts(b, 1.3, -1.52, 0.1, 1.5, 1.2);
    person(b, -2.2, 0.1, 1.85, C.rust); person(b, 1.35, 0.1, 1.95, C.blueE);
    lamp(b, -0.75, 1.9, 0.1);
    const g = place('proxy', b, [0.2, 1.5, 0.2, 6.9, 3.0, 3.8], [0.25, 1.1, 0.2]);
    addScreen('proxy', g, 1.3, 2.0, -1.4, 0.2, 0);
    const pb = new Bucket().add(rbox(0.22, 0.2, 0.22, 0.03, 0.02, 2, true), C.kraft);
    pb.box(0x8f6f48, 0.226, 0.204, 0.03, 0, 0, 0); pb.box(0x8f6f48, 0.03, 0.204, 0.226, 0, 0, 0);
    const pk = new InstancedMesh(pb.geometry(), mat, 7); pk.castShadow = true;
    const mk = new InstancedMesh(new Bucket().cyl(0xffffff, 0.075, 0.075, 0.02, 0, 0, 0, { seg: 10, m: 0.5 }).geometry(), mat, 7);
    g.add(pk, mk); dyn.packets = pk; dyn.marks = mk;
  }

  // ---------------------------------------------------------- soccer: green baize in a wooden tray
  {
    const b = new Bucket();
    b.rb(C.walnut, 4.9, 0.16, 3.4, 0, 0, 0, { R: 0.3, r: 0.03, seg: 3 });
    for (const s of [-1, 1]) { b.rb(C.walnut, 4.9, 0.1, 0.2, 0, 0.14, s * 1.6, { R: 0.09, r: 0.04 }); b.rb(C.walnut, 0.2, 0.1, 3.4, s * 2.35, 0.14, 0, { R: 0.09, r: 0.04 }); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.cyl(C.brass, 0.07, 0.07, 0.03, sx * 2.35, 0.235, sz * 1.6, { seg: 8 });
    b.box(C.baize, 4.5, 0.03, 3.0, 0, 0.15, 0);
    for (let i = 0; i < 5; i++) b.box(C.baize2, 0.45, 0.004, 3.0, -1.8 + i * 0.9, 0.18, 0);
    const L = (w, d, x, z) => b.box(C.ivory, w, 0.006, d, x, 0.183, z);
    L(4.04, 0.04, 0, -1.25); L(4.04, 0.04, 0, 1.25); L(0.04, 2.5, -2, 0); L(0.04, 2.5, 2, 0); L(0.04, 2.5, 0, 0);
    for (const s of [-1, 1]) { L(0.04, 1.2, s * 1.5, 0); L(0.5, 0.04, s * 1.75, -0.6); L(0.5, 0.04, s * 1.75, 0.6); }
    b.add(new RingGeometry(0.34, 0.38, 28), C.ivory, 0, 0.19, 0, { rx: -PI / 2 });
    for (const s of [-1, 1]) {
      b.rb(C.brass, 0.16, 0.22, 0.7, s * 2.1, 0.18, 0, { R: 0.05, r: 0.03 });
      b.box(C.iron, 0.02, 0.15, 0.56, s * 2.015, 0.19, 0, { m: 0 });
    }
    // brass camera on a mast
    b.cyl(C.brass, 0.035, 0.05, 1.75, 2.3, 0.24, -1.56, { seg: 6 });
    b.rb(C.walnut, 0.3, 0.2, 0.24, 2.24, 1.92, -1.48, { R: 0.06, r: 0.03, ry: -0.7, rx: 0.5 });
    b.sph(C.glass, 0.07, 2.13, 1.96, -1.32, { glow: 1 });
    person(b, -1.45, 0.24, -1.6, C.blueE); person(b, -0.95, 0.24, -1.6, C.enamel);
    posts(b, 0, -2.5, 0, 1.4, 1.2);
    const g = place('soccer', b, [0, 1.5, -0.4, 5.0, 3.0, 4.4], [0, 1.1, -0.5]);
    addScreen('soccer', g, 0, 1.95, -2.38, 0.2, 0);
    const robot = (hex) => {
      const rb = new Bucket();
      rb.cyl(hex, 0.15, 0.16, 0.13, 0, 0, 0, { seg: 14 });
      rb.cyl(C.brass, 0.155, 0.155, 0.045, 0, 0.13, 0, { seg: 14 });
      rb.cyl(hex, 0.06, 0.06, 0.012, 0, 0.175, 0, { seg: 8 });
      const m = new InstancedMesh(rb.geometry(), mat, 5); m.castShadow = true; g.add(m); return m;
    };
    dyn.robots = [robot(C.blueE), robot(C.enamel)];
    const ball = new Bucket().sph(C.cloth, 0.075, 0, 0, 0, { hi: 1 }).mesh(mat, true, false);
    g.add(ball); dyn.ball = ball;
  }

  // ---------------------------------------------------------- weather: the instrument tower
  {
    const b = new Bucket();
    b.cyl(C.ivory, 2.55, 2.55, 0.08, 0.35, 0, 0.45, { seg: 36 });
    b.add(new RingGeometry(2.25, 2.33, 40), C.brass, 0.35, 0.086, 0.45, { rx: -PI / 2 });
    // tower: walnut foot, brass column, ivory lantern, copper cap
    const tx = 2.2, tz = 0.25;
    b.cyl(C.walnut, 0.62, 0.76, 0.45, tx, 0.08, tz, { seg: 8 });
    b.cyl(C.brassD, 0.5, 0.5, 0.06, tx, 0.53, tz, { seg: 14 });
    b.cyl(C.brass, 0.3, 0.42, 2.2, tx, 0.53, tz, { seg: 14 });
    for (const y of [1.2, 1.9]) b.cyl(C.brassD, 0.39 - (y - 1.2) * 0.04, 0.4 - (y - 1.2) * 0.04, 0.09, tx, y, tz, { seg: 14 });
    b.cyl(C.walnut, 0.8, 0.5, 0.2, tx, 2.73, tz, { seg: 16 });
    b.cyl(C.ivory, 0.76, 0.76, 0.26, tx, 2.93, tz, { seg: 16 });
    for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2; b.box(C.glass, 0.3, 0.16, 0.03, tx + Math.sin(a) * 0.75, 2.98, tz + Math.cos(a) * 0.75, { ry: a, glow: 1 }); }
    b.cyl(C.brass, 0.84, 0.84, 0.08, tx, 3.19, tz, { seg: 16 });
    b.add(shared().dome, C.copper, tx, 3.27, tz, { s: [0.66, 0.5, 0.66] });
    b.cyl(C.brass, 0.03, 0.035, 0.5, tx, 3.74, tz, { seg: 5 });
    b.rb(C.green, 0.3, 0.5, 0.04, tx, 0.53, tz + 0.4, { R: 0.1, r: 0.02 });
    // seismograph: paper drum, pen, weight
    b.rb(C.walnut, 1.5, 0.4, 0.8, 0.45, 0.08, 1.35, { R: 0.12, r: 0.05 });
    b.cyl(C.paper, 0.27, 0.27, 0.9, 0.8, 0.76, 1.35, { rz: PI / 2, seg: 14 });
    for (const x of [0.13, 0.38, 0.6]) b.cyl(x === 0.38 ? C.enamel : C.ink, 0.274, 0.274, 0.018, 0.8 - x, 0.76, 1.35, { rz: PI / 2, seg: 14, m: 0 });
    b.rb(C.brass, 0.08, 0.42, 0.3, -0.16, 0.48, 1.35, { R: 0.03, r: 0.03 }); b.rb(C.brass, 0.08, 0.42, 0.3, 0.85, 0.48, 1.35, { R: 0.03, r: 0.03 });
    b.rb(C.brassD, 0.26, 0.34, 0.3, 1.02, 0.48, 1.35, { R: 0.06, r: 0.04 });
    b.box(C.iron, 0.5, 0.035, 0.035, 0.72, 1.04, 1.5);
    // pendulum frame
    const px = -1.15, pz = 0.55;
    b.cyl(C.walnut, 0.05, 0.065, 1.55, px, 0.08, pz - 0.42, { seg: 6 }); b.cyl(C.walnut, 0.05, 0.065, 1.55, px, 0.08, pz + 0.42, { seg: 6 });
    b.rb(C.walnut, 0.14, 0.12, 1.06, px, 1.6, pz, { R: 0.05, r: 0.04 });
    b.sph(C.brass, 0.06, px, 1.66, pz - 0.42); b.sph(C.brass, 0.06, px, 1.66, pz + 0.42);
    // cloud on a wire, rain on threads, over a felt garden
    const gx = 4.0, gz = 3.3;
    b.cyl(C.sageD, 0.72, 0.78, 0.07, gx, 0, gz, { seg: 16 });
    tree(b, gx - 0.3, gz - 0.12, 0.6, 0, 0.06);
    [[0.3, 0.2, C.cloth], [0.1, 0.42, C.lamp], [0.42, -0.2, C.ivory], [-0.1, 0.36, C.enamel], [0.25, -0.42, C.lamp]].forEach(([x, z, h]) => b.add(shared().bud, h, gx + x, 0.07, gz + z, { s: 0.07, m: 0 }));
    b.cyl(C.brass, 0.022, 0.03, 2.3, gx + 0.25, 0.05, gz - 0.3, { seg: 5 });
    const TH = [[-0.36, 0.1], [-0.2, -0.12], [-0.04, 0.16], [0.12, -0.06], [0.3, 0.12], [0.42, -0.1]];
    TH.forEach(([x, z]) => b.box(0xd9cfb6, 0.012, 1.95, 0.012, gx + x, 0.3, gz + z));
    posts(b, -0.4, -2.12, 0, 2.0, 1.2);
    person(b, 0.1, 0.08, 2.15, C.plum); lamp(b, 1.6, 2.35, 0.08);
    const g = place('weather', b, [0.4, 2.2, 0, 5.4, 4.4, 4.6], [0.4, 1.7, 0.2]);
    addScreen('weather', g, -0.4, 2.55, -2.0, 0.2, 0);
    // cup anemometer
    const db = new Bucket();
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * PI * 2, c = Math.cos(a), s = Math.sin(a);
      db.box(C.iron, 0.52, 0.03, 0.03, c * 0.26, -0.015, -s * 0.26, { ry: a });
      db.sph(C.brass, 0.13, c * 0.56, 0, -s * 0.56, { s: [0.13, 0.13, 0.13] });
    }
    db.cyl(C.brassD, 0.06, 0.06, 0.1, 0, -0.05, 0, { seg: 8 }); db.sph(C.brass, 0.05, 0, 0.09, 0);
    const spin = db.mesh(mat, true, false); spin.position.set(tx, 4.26, tz); g.add(spin); dyn.dish = spin;
    // pendulum
    const pb = new Bucket();
    pb.cyl(C.iron, 0.018, 0.018, 0.95, 0, -0.95, 0, { seg: 5 }); pb.sph(C.brass, 0.17, 0, -1.02, 0, { hi: 1 });
    const pend = pb.mesh(mat, true, false); pend.position.set(px, 1.62, pz); g.add(pend); dyn.pend = pend;
    // ground pulses
    dyn.rings = [0, 1].map(() => {
      const r = new Mesh(new RingGeometry(0.88, 1, 40), new MeshBasicMaterial({ color: C.green, transparent: true, depthWrite: false, toneMapped: false }));
      r.rotation.x = -PI / 2; r.position.set(px, 0.1, pz); r.renderOrder = 2; g.add(r); return r;
    });
    // paper cloud + enamel drops sliding down the threads
    const cb = new Bucket();
    cb.sph(C.paper, 0.42, 0, 0, 0, { hi: 1, s: [0.5, 0.36, 0.42] }); cb.sph(C.paper, 0.34, -0.42, -0.06, 0.04, { hi: 1, s: [0.36, 0.27, 0.32] });
    cb.sph(C.paper, 0.3, 0.44, -0.08, -0.03, { hi: 1, s: [0.34, 0.25, 0.3] }); cb.sph(C.ivory, 0.3, 0.1, -0.16, 0.12, { hi: 1, s: [0.62, 0.16, 0.34] });
    const cloud = cb.mesh(mat, true, false); cloud.position.set(gx, 2.5, gz); g.add(cloud);
    const rain = new InstancedMesh(new Bucket().add(shared().drop, C.blueE, 0, 0, 0, { s: [0.035, 0.07, 0.035] }).geometry(), mat, 12);
    g.add(rain); dyn.rain = rain; dyn.rainAt = TH.map(([x, z]) => [gx + x, gz + z]);
  }

  // ---------------------------------------------------------- mania: station, viaduct, steam train
  {
    const b = new Bucket(), o = {};
    const NP = 60, pts = []; for (let i = 0; i < NP; i++) { railAt((i / NP) * RL, o); pts.push({ x: o.x, z: o.z }); }
    b.add(ribbon(pts, 0.19, RAIL_Y - 0.15, RAIL_Y, true), C.walnut);
    b.add(ribbon(pts, 0.14, RAIL_Y, RAIL_Y + 0.012, true), C.oak);
    for (const off of [-0.11, 0.11]) b.add(ribbon(pts.map((p, i) => { const q = pts[(i + 1) % NP], r = pts[(i + NP - 1) % NP]; let tx = q.x - r.x, tz = q.z - r.z; const l = Math.hypot(tx, tz); return { x: p.x + (tz / l) * off, z: p.z - (tx / l) * off }; }), 0.018, RAIL_Y, RAIL_Y + 0.04, true), C.brass);
    for (let i = 0; i < 14; i++) {
      railAt(((i + 0.5) / 14) * RL, o);
      const ry = Math.atan2(-o.tz, o.tx);
      b.box(C.oak, 0.16, RAIL_Y - 0.14, 0.34, o.x, 0, o.z, { ry });
      b.box(C.walnut, 0.26, 0.07, 0.46, o.x, 0, o.z, { ry });
    }
    // wooden platform (inside the loop), stairs
    b.rb(C.walnut, 3.68, 0.3, 0.98, -2.4, 0, -2.3, { R: 0.12, r: 0.03 });
    b.rb(C.maple, 3.6, 0.95, 0.9, -2.4, 0, -2.3, { R: 0.12, r: 0.05 });
    b.box(C.brass, 3.4, 0.012, 0.07, -2.4, 0.95, -2.66);
    for (let k = 0; k < 3; k++) b.rb(C.maple, 0.72, 0.71 - k * 0.235, 0.26, -1.5, 0, -1.74 + k * 0.24, { R: 0.05, r: 0.03 });
    // brass posts carry roof and case
    for (const x of [-3.7, -1.3]) { b.cyl(C.brass, 0.08, 0.08, 2.95, x, 0, -3.72, { seg: 8 }); b.rb(C.walnut, 0.36, 0.09, 0.36, x, 0, -3.72, { R: 0.1, r: 0.03 }); }
    b.rb(C.ivory, 3.96, 0.09, 1.26, -2.4, 2.2, -3.1, { R: 0.2, r: 0.04 });
    b.add(shared().barrel, C.verd, -2.4, 2.28, -3.1, { ry: PI / 2, s: [0.6, 0.3, 3.9], m: 0.25 });
    b.box(C.brass, 3.7, 0.05, 0.05, -2.4, 2.2, -2.49);
    // departure board: a flap display
    b.rb(C.iron, 1.3, 0.46, 0.08, -3.25, 1.72, -2.52, { R: 0.03, r: 0.03, bot: true, m: 0 });
    for (let r = 0; r < 3; r++) {
      const y = 2.05 - r * 0.125;
      b.box(C.lamp, 0.2, 0.06, 0.012, -3.72, y, -2.478, { glow: 1 });
      b.box(C.ivory, 0.5 - r * 0.1, 0.06, 0.012, -3.3 - r * 0.05, y, -2.478, { glow: 0.4 });
      b.box(r === 1 ? C.enamel : C.sage, 0.16, 0.06, 0.012, -2.78, y, -2.478, { glow: 0.5, m: 0 });
    }
    // station clock
    const cx = -0.92, cy = 2.3, cz = -2.05;
    b.cyl(C.brass, 0.045, 0.06, 0.95, cx, 0.95, cz, { seg: 6 });
    b.cyl(C.brass, 0.48, 0.48, 0.16, cx, cy, cz - 0.08, { rx: PI / 2, seg: 22 });
    b.cyl(C.paper, 0.4, 0.4, 0.17, cx, cy, cz - 0.08, { rx: PI / 2, seg: 22, glow: 0.35 });
    for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; b.box(C.ink, i % 3 ? 0.025 : 0.045, i % 3 ? 0.05 : 0.09, 0.01, cx + Math.sin(a) * 0.33, cy + Math.cos(a) * 0.33, cz + 0.092, { rz: -a }); }
    b.box(C.ink, 0.05, 0.2, 0.012, cx, cy, cz + 0.094, { rz: 1.0 });
    b.cyl(C.brassD, 0.04, 0.04, 0.03, cx, cy, cz + 0.09, { rx: PI / 2, seg: 8 });
    person(b, -3.35, 0.95, -2.2, C.blueE); person(b, -2.75, 0.95, -2.38, C.rust); person(b, -2.0, 0.95, -2.2, C.green);
    lamp(b, -0.4, -1.2); lamp(b, -4.6, -1.3);
    // inlaid footpath to the stairs
    const wp = [[-4.9, 4.4], [-4.5, 3.4], [-3.6, 1.4], [-2.4, -0.1], [-1.6, -0.9], [-1.5, -1.5]];
    const cur = new CatmullRomCurve3(wp.map((p) => new Vector3(p[0], 0, p[1])));
    b.add(ribbon(cur.getPoints(24).map((p) => ({ x: p.x, z: p.z })), 0.24, 0, 0.03, false), C.oak);
    const g = place('mania', b, [-2.4, 2.4, -2.9, 4.4, 4.8, 2.6], [-2.4, 2.0, -2.6]);
    addScreen('mania', g, -2.5, 4.1, -3.66, 0.2, 0.13);
    // minute hand
    const hb = new Bucket().box(C.enamel, 0.035, 0.34, 0.012, 0, -0.03, 0, { m: 0 });
    const hand = hb.mesh(mat, false, false); hand.position.set(cx, cy, cz + 0.1); g.add(hand); dyn.hand = hand;
    // locomotive (x forward)
    const lb = new Bucket();
    lb.box(C.iron, 1.2, 0.09, 0.4, 0, 0.1, 0);
    lb.cyl(C.brass, 0.2, 0.2, 0.7, -0.15, 0.4, 0, { rz: -PI / 2, seg: 14 });
    lb.cyl(C.iron, 0.215, 0.215, 0.1, 0.5, 0.4, 0, { rz: -PI / 2, seg: 14 });
    for (const x of [0.05, 0.3]) lb.cyl(C.brassD, 0.207, 0.207, 0.035, x, 0.4, 0, { rz: -PI / 2, seg: 14 });
    lb.cyl(C.iron, 0.085, 0.06, 0.24, 0.42, 0.58, 0, { seg: 8 }); lb.cyl(C.brass, 0.1, 0.1, 0.04, 0.42, 0.8, 0, { seg: 8 });
    lb.add(shared().dome, C.brassL, 0.12, 0.58, 0, { s: 0.085 });
    lb.rb(C.green, 0.42, 0.52, 0.46, -0.38, 0.17, 0, { R: 0.06, r: 0.03 });
    lb.rb(C.walnutD, 0.52, 0.06, 0.54, -0.38, 0.69, 0, { R: 0.1, r: 0.03 });
    lb.box(C.glass, 0.22, 0.16, 0.47, -0.38, 0.44, 0, { glow: 1 });
    for (const x of [-0.38, 0.02, 0.4]) for (const s of [-1, 1]) lb.cyl(C.enamel, 0.125, 0.125, 0.05, x, 0.125, s * 0.215 - 0.025, { rx: PI / 2, seg: 12 });
    lb.box(C.brass, 0.1, 0.1, 0.36, 0.63, 0.06, 0, { rz: -0.5 });
    const loco = lb.mesh(mat, true, false); g.add(loco); dyn.loco = loco;
    // carriages
    const tb = new Bucket();
    tb.rb(C.green, 1.0, 0.42, 0.46, 0, 0.12, 0, { R: 0.08, r: 0.04, bot: true });
    tb.box(C.ivory, 0.8, 0.16, 0.47, 0, 0.3, 0, { glow: 1 });
    tb.box(C.brass, 0.96, 0.03, 0.468, 0, 0.22, 0);
    tb.rb(C.walnutD, 1.04, 0.06, 0.52, 0, 0.54, 0, { R: 0.1, r: 0.03 });
    for (const x of [-0.3, 0.3]) for (const s of [-1, 1]) tb.cyl(C.enamel, 0.09, 0.09, 0.05, x, 0.09, s * 0.215 - 0.025, { rx: PI / 2, seg: 10 });
    const train = new InstancedMesh(tb.geometry(), mat, 2); train.castShadow = true; g.add(train); dyn.train = train;
    const smoke = new InstancedMesh(new Bucket().sph(C.paper, 1, 0, 0, 0).geometry(), mat, 5); g.add(smoke); dyn.smoke = smoke;
    // walker
    const wb = new Bucket(); person(wb, 0, 0, 0, C.cloth);
    const walker = wb.mesh(mat, true, false); g.add(walker); dyn.walker = walker; dyn.walkCurve = cur;
  }

  // ---------------------------------------------------------- the rest of the town
  const deco = new Group();
  {
    const b = new Bucket(), fl = new Bucket(), rnd = rng(2112); // fl: flat things that cast no shadow
    // plaza under the author: an ivory clock dial with a brass ring
    fl.cyl(C.ivory, 2.5, 2.5, 0.06, YOMA.x, 0, YOMA.z, { seg: 36 });
    fl.add(new RingGeometry(2.3, 2.5, 36), C.brass, YOMA.x, 0.064, YOMA.z, { rx: -PI / 2 });
    fl.add(new RingGeometry(2.08, 2.12, 36), C.brassD, YOMA.x, 0.064, YOMA.z, { rx: -PI / 2 });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * PI * 2;
      fl.box(i % 3 ? C.ink : C.enamel, i % 3 ? 0.06 : 0.11, 0.012, i % 3 ? 0.22 : 0.34, YOMA.x + Math.sin(a) * 1.82, 0.06, YOMA.z + Math.cos(a) * 1.82, { ry: a, m: 0 });
    }
    b.cyl(C.brass, 0.16, 0.16, 0.05, YOMA.x, 0.06, YOMA.z, { seg: 12 });
    const road = (p, hw = 0.26) => {
      const cur = new CatmullRomCurve3(p.map((q) => new Vector3(q[0], 0, q[1])));
      fl.add(ribbon(cur.getPoints(Math.max(8, p.length * 5)).map((q) => ({ x: q.x, z: q.z })), hw, 0, 0.03, false), C.oak);
    };
    road([[-4.3, 2.3], [-2.2, 1.75], [0.3, 1.6], [2.6, 1.7], [4.3, 2.3]], 0.3);
    road([[0.3, -0.6], [0.3, 1.6]], 0.3);
    road([[0.3, 1.6], [-1.0, 2.9], [-1.4, 4.1]], 0.24);
    road([[2.75, -3.0], [3.7, -3.3], [4.6, -3.6]], 0.24);
    road([[4.3, 2.3], [5.0, 0.6], [5.6, -1.2], [5.9, -2.2]], 0.24);
    road([[-4.3, 2.3], [-6.4, 1.9], [-8.6, 1.5]], 0.24);
    // houses
    house(b, -9.5, 1.3, 0.5, 0.95, 0.85, 0.72, C.copper);
    house(b, -8.9, -0.1, 0.9, 0.8, 0.8, 0.9, C.green);
    house(b, -3.0, 2.9, 0.25, 0.9, 0.8, 0.7, C.verd);
    house(b, 3.1, 2.75, -0.2, 0.95, 0.85, 0.78, C.copper);
    house(b, 4.2, 0.55, -0.5, 0.8, 0.75, 0.62, C.green);
    house(b, 10.5, 1.9, -0.9, 0.95, 0.85, 0.76, C.verd);
    house(b, 8.0, -0.9, -0.5, 0.8, 0.8, 0.95, C.copper);
    house(b, 3.2, -7.6, -0.15, 1.0, 0.9, 0.8, C.green);
    house(b, -9.3, -5.6, 0.6, 0.9, 0.85, 0.74, C.verd);
    house(b, -0.6, -8.2, 0, 0.9, 0.8, 0.7, C.copper);
    // trees
    [[-10.4, -0.9, 1.1, 0], [-10.2, -2.6, 0.9, 2], [-9.9, 2.9, 1.0, 1], [-8.0, 2.3, 0.8, 0], [-7.6, -6.6, 1.0, 2], [-8.6, -6.2, 0.8, 0],
      [-5.0, -8.1, 1.0, 1], [-2.6, -8.4, 0.9, 2], [1.6, -8.7, 1.0, 0], [4.4, -8.3, 0.85, 2], [9.6, -6.0, 0.9, 1], [10.6, -2.6, 1.0, 0],
      [10.9, -1.4, 0.85, 2], [9.9, 3.2, 1.0, 1], [3.9, 7.9, 0.9, 0], [4.4, 3.4, 0.8, 1], [-4.1, 8.3, 0.9, 2], [-3.9, 3.7, 0.75, 0],
      [-5.2, 0.9, 0.9, 1], [2.2, 0.75, 0.8, 0], [-1.6, 1.0, 0.7, 2], [5.2, -1.0, 0.8, 0], [-6.9, -2.3, 0.85, 0], [-5.9, -3.4, 0.7, 2], [6.4, 0.3, 0.9, 1],
      [8.9, 0.9, 0.8, 2], [-7.4, 0.6, 0.8, 2]].forEach(([x, z, s, k]) => tree(b, x + (rnd() - 0.5) * 0.2, z + (rnd() - 0.5) * 0.2, s * (0.92 + rnd() * 0.16), k, 0, fl));
    // lamps (remember them for night pools)
    dyn.lamps = [[-2.2, 2.2], [2.6, 2.2], [0.75, 0.2], [5.3, 0.6], [-6.4, 2.35], [3.9, -2.9], [-8.4, -3.0], [7.2, -0.3], [1.9, -7.4]];
    dyn.lamps.forEach(([x, z]) => lamp(b, x, z));
    // enamel pond, benches, felt flowers
    fl.cyl(C.brass, 0.92, 0.96, 0.05, -5.0, 0, 8.0, { seg: 20, s: [1.25, 1, 0.8] });
    fl.cyl(0x86a9ae, 0.8, 0.8, 0.02, -5.0, 0.04, 8.0, { seg: 20, s: [1.25, 1, 0.8], m: 0.6 });
    b.rb(C.walnut, 0.7, 0.12, 0.2, -6.6, 0, 7.9, { R: 0.06, r: 0.03, ry: 0.3 });
    b.rb(C.walnut, 0.7, 0.12, 0.2, 5.6, 0, 7.4, { R: 0.06, r: 0.03, ry: -0.3 });
    [[-3.0, 8.7], [6.4, 7.3], [-10.4, 1.0], [8.3, -1.9], [-6.2, 0.9], [2.9, 4.2], [-7.6, -4.6], [5.2, -8.0], [10.2, 3.4], [-2.2, 0.9]].forEach(([x, z], i) => {
      for (let k = 0; k < 4; k++) fl.add(shared().bud, [C.ivory, C.lamp, C.cloth, 0xc98f86][(i + k) % 4], x + (rnd() - 0.5) * 0.7, 0, z + (rnd() - 0.5) * 0.5, { s: 0.075 });
    });
    // little moss hedges at the author's feet
    for (const [x, z, s] of [[-1.75, -1.5, 0.3], [-1.4, -1.25, 0.24], [2.35, -1.4, 0.3], [2.0, -1.15, 0.22]]) b.ico(C.moss, s, YOMA.x + x - 0.35, 0.22, z, { s: [s * 1.25, s, s * 1.1] });
    deco.add(b.mesh(mat), fl.mesh(mat, false, true));
    // the dial's own hands
    dyn.dial = [[1.75, 0.07], [1.2, 0.1]].map(([len, w], i) => {
      const hb = new Bucket().box(C.iron, w, 0.02, len, 0, 0, len / 2 - 0.2, { m: 0.2 });
      hb.cyl(C.iron, w * 1.3, w * 1.3, 0.02, 0, 0, len - 0.32, { seg: 8, m: 0.2 });
      const m = hb.mesh(mat, false, true); m.position.set(YOMA.x, 0.072 + i * 0.022, YOMA.z); deco.add(m); return m;
    });
    // warm pools under the lamps at night
    const pb = new Bucket();
    dyn.lamps.forEach(([x, z]) => pb.add(new CircleGeometry(1.25, 18), 0x000000, x, 0.075, z, { rx: -PI / 2 }));
    const pg2 = pb.geometry(), col = pg2.attributes.color;
    _c.setHex(C.lamp);
    for (let i = 0; i < col.count; i += 20) col.setXYZ(i, _c.r * 0.5, _c.g * 0.5, _c.b * 0.5);
    dyn.poolMat = new MeshBasicMaterial({ vertexColors: true, blending: AdditiveBlending, transparent: true, depthWrite: false, opacity: 0, toneMapped: false });
    const pools = new Mesh(pg2, dyn.poolMat); pools.visible = false; pools.renderOrder = 1; deco.add(pools); dyn.pools = pools;
    group.add(deco);
  }

  // ---------------------------------------------------------- the author
  const yomaG = new Group(); yomaG.position.set(YOMA.x, 0.06, YOMA.z);
  const yomaMat = new MeshBasicMaterial({ map: textures.yoma, alphaTest: 0.5, toneMapped: false });
  yomaMat.shadowSide = DoubleSide;
  const yoma = new Mesh(new PlaneGeometry(1, 1).translate(0, 0.5, 0), yomaMat);
  const YW = YOMA.h * (399 / 600);
  yoma.scale.set(YW, YOMA.h, 1);
  yoma.castShadow = true; yoma.frustumCulled = false;
  yoma.customDepthMaterial = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, map: textures.yoma, alphaTest: 0.5 });
  // an upright standee that turns to the camera; stretched so it reads at full height from above
  yoma.onBeforeRender = (r, s, cam) => {
    _v.setFromMatrixPosition(cam.matrixWorld); yomaG.worldToLocal(_v);
    const d = Math.hypot(_v.x, _v.z), pitch = Math.atan2(_v.y - YOMA.h * 0.45, d);
    yoma.rotation.y = Math.atan2(_v.x, _v.z);
    yoma.scale.y = YOMA.h / Math.max(Math.cos(pitch), 0.74);
    yoma.updateMatrixWorld();
  };
  yomaG.add(yoma); group.add(yomaG);

  // ---------------------------------------------------------- state
  const order = ['ssd', 'proxy', 'soccer', 'mania', 'weather'];
  let active = null, night = 0;
  const o = {}, _qz = new Quaternion(), _Z = new Vector3(0, 0, 1);
  for (const m of [dyn.train, dyn.smoke, dyn.packets, dyn.marks, dyn.robots[0], dyn.robots[1], dyn.blocks.mesh, dyn.rain, dyn.gears[0].mesh, dyn.gears[1].mesh]) m.frustumCulled = false;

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

  function update(t, dt) {
    // train: dwell 3.5..8, then one lap; smoke trails behind the funnel
    {
      const tt = ((t % 18) + 18) % 18, moving = !(tt >= 3.5 && tt < 8), u = moving ? ((tt - 8 + 18) % 18) / 13.5 : 0;
      const s = RL * (u * u * u * (u * (u * 6 - 15) + 10)), speed = moving ? 30 * u * u * (1 - u) * (1 - u) : 0, puff = clamp01(speed * 2.5);
      railAt(s + 1.12, o);
      dyn.loco.position.set(o.x, RAIL_Y + 0.02, o.z); dyn.loco.rotation.y = Math.atan2(-o.tz, o.tx);
      const fx = o.x + o.tx * 0.42, fz = o.z + o.tz * 0.42;
      for (let i = 0; i < 5; i++) {
        const a = fract(t * 0.42 + i / 5), back = a * speed * 0.55, r = (0.06 + a * (0.04 + 0.12 * puff)) * (1 - ss(a, 0.72, 1));
        setInst(dyn.smoke, i, fx - o.tx * back + Math.sin(i * 2.4 + a * 3) * 0.06 * a, RAIL_Y + 0.9 + a * (0.34 + 0.75 * puff), fz - o.tz * back, 0, Math.max(r, 0.0001));
      }
      dyn.smoke.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < 2; i++) {
        railAt(s - 0.04 - i * 1.1, o);
        setInst(dyn.train, i, o.x, RAIL_Y + 0.02, o.z, Math.atan2(-o.tz, o.tx), 1);
      }
      dyn.train.instanceMatrix.needsUpdate = true;
    }
    // walker: to the platform, wait, and back
    {
      const tt = ((t % 20) + 20) % 20, back = tt >= 10, q = back ? tt - 10 : tt;
      let f = ss(q, 0, 8); f = f * 0.4 + (q < 8 ? q / 8 : 1) * 0.6; if (back) f = 1 - f;
      const w = dyn.walker, g = clamp01(f / 0.86);
      if (f < 0.86) { dyn.walkCurve.getPoint(g, _v); w.position.set(_v.x, 0.03, _v.z); }
      else { const k = (f - 0.86) / 0.14; w.position.set(-1.5, lerp(0.05, 0.95, ss(k, 0, 0.72)), lerp(-1.5, -2.25, k)); }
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
        sc = Math.max(sc, 0.0001);
        setInst(B.mesh, i, x, y, z, 0, B.W[i] * sc, B.H[i] * sc, 0.52 * sc);
      }
      B.mesh.instanceMatrix.needsUpdate = true;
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
      }
      pk.instanceMatrix.needsUpdate = true; mk.instanceMatrix.needsUpdate = true; mk.instanceColor.needsUpdate = true;
    }
    // soccer
    {
      const q = t / 3, i0 = ((Math.floor(q) % 3) + 3) % 3, i1 = (i0 + 1) % 3, fr = fract(q);
      for (let k = 0; k < 10; k++) {
        const f = ss(fr, 0.12 + k * 0.022, 0.8 + k * 0.02), a = F[i0][k], b2 = F[i1][k];
        setInst(dyn.robots[k < 5 ? 0 : 1], k % 5, lerp(a[0], b2[0], f), 0.18, lerp(a[1], b2[1], f), 0, 1);
      }
      dyn.robots[0].instanceMatrix.needsUpdate = true; dyn.robots[1].instanceMatrix.needsUpdate = true;
      const f = ss(fr, 0.05, 0.5), a = BALL[i0], b2 = BALL[i1];
      dyn.ball.position.set(lerp(a[0], b2[0], f), 0.255, lerp(a[1], b2[1], f));
    }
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

  function setNight(v) {
    night = clamp01(v); uNight.value = night;
    hemi.color.copy(dayCol.sky).lerp(nightCol.sky, night); hemi.groundColor.copy(dayCol.gnd).lerp(nightCol.gnd, night);
    hemi.intensity = lerp(1.5, 0.85, night);
    sun.color.copy(dayCol.sun).lerp(nightCol.sun, night); sun.intensity = lerp(2.0, 0.6, night);
    yomaMat.color.setRGB(lerp(1, 0.74, night), lerp(1, 0.68, night), lerp(1, 0.6, night));
    dyn.poolMat.opacity = night; dyn.pools.visible = night > 0.01;
    dyn.shadowMat.opacity = lerp(1, 0.7, night);
  }

  function setIntro(v) {
    v = clamp01(v);
    const ease = (i) => { const x = clamp01((v - i * 0.105) / 0.37), y = 1 - x; return 1 - y * y * y; };
    order.forEach((kind, i) => {
      const e = ease(i), g = pg[kind];
      g.visible = e > 0.001; g.position.y = -(1 - e) * 1.4; g.scale.set(0.9 + 0.1 * e, Math.max(e, 0.001), 0.9 + 0.1 * e);
    });
    const ey = ease(5), ed = ease(6);
    yomaG.visible = ey > 0.001; yomaG.scale.setScalar(Math.max(ey, 0.001)); yomaG.position.y = 0.06 - (1 - ey) * 0.6;
    deco.visible = ed > 0.001; deco.scale.y = Math.max(ed, 0.001);
  }

  setNight(0); setIntro(1); update(6, 0);
  return { group, places, update, setActive, setNight, setIntro };
}
