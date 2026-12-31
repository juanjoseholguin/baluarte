// Física con Rapier: cosas sueltas en la calle (sillas, canastas, conos, canecas, neveras) que salen volando
// cuando las choca un carro o Teo, y pedazos de vidrio y plástico en los choques fuertes.
// Teo y los carros siguen con su física propia; aquí entran como cuerpos cinemáticos que empujan.
import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import { SOL, near, inside, topY, ground, coast, SEA } from './city.js';
import { NODES } from './cars.js';
import { Build, LY, hex, lit } from './mat.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
let sd = 7; const rn = (a = 0, b = 1) => { sd = (sd * 16807) % 2147483647; return a + (sd / 2147483647) * (b - a); };
// grupos de choque: 16 bits de pertenencia, 16 de filtro
const G = (m, f) => (m << 16) | f, FIX = 1, PROP = 2, KIN = 4, BIT = 8, RAG = 16;

// constructor con matriz (igual que en la flora) para armar cada objeto en su propio origen
class XB extends Build { constructor() { super(); this.m = new T.Matrix4(); this.w = V(); this.o = V(); } v(x, y, z, nx, ny, nz, c, l) { const w = this.w.set(x, y, z).applyMatrix4(this.m), o = this.o.set(nx, ny, nz).transformDirection(this.m); super.v(w.x, w.y, w.z, o.x, o.y, o.z, c, l); } at(x, y, z, a = 0, rx = 0, rz = 0) { this.m.makeRotationFromEuler(new T.Euler(rx, a, rz, 'YXZ')).setPosition(x, y, z); return this; } }
const geo = (f) => { const B = new XB(); B.at(0, 0, 0); f(B); const n = B.n, g = new T.BufferGeometry(), c = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) c[i * 3 + k] = (B.a[i * 4 + k] / 255) ** 2; g.setAttribute('position', new T.BufferAttribute(B.p.slice(0, n * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(B.nr.slice(0, n * 4), 4, true)); g.setAttribute('color', new T.BufferAttribute(c, 3)); g.computeBoundingSphere(); return g; };
const P = LY.paint, WH = hex('#f2efe6'), RD = hex('#c8281e'), YE = hex('#f2b51c'), OR = hex('#f0641e'), GN = hex('#2f7a44'), BL = hex('#2c6fb8'), DK = hex('#2a2a2a');
// cada tipo: medio tamaño del colisionador, masa, centro del colisionador sobre el piso, malla
const KINDS = {
  silla: { h: [0.24, 0.42, 0.25], m: 2.2, cols: [WH, RD, BL, GN], g: (B, c) => { for (const [x, z] of [[-0.2, -0.2], [0.2, -0.2], [-0.21, 0.22], [0.21, 0.22]]) B.lathe(x, z, [[0.022, 0], [0.026, 0.44]], 6, c, P); B.box(-0.24, 0.42, -0.24, 0.24, 0.46, 0.24, c, P); B.box(-0.23, 0.46, 0.2, 0.23, 0.84, 0.24, c, P); B.box(-0.25, 0.8, 0.19, 0.25, 0.85, 0.25, c, P); for (let i = 0; i < 3; i++) B.box(-0.16 + i * 0.12 - 0.02, 0.56, 0.185, -0.16 + i * 0.12 + 0.02, 0.74, 0.2, DK, P); } },
  canasta: { h: [0.2, 0.15, 0.15], m: 3.5, cols: [RD, YE, BL], g: (B, c) => { B.box(-0.2, 0, -0.15, 0.2, 0.03, 0.15, c, P); for (const s of [-1, 1]) { B.box(-0.2, 0, s * 0.15 - 0.012, 0.2, 0.3, s * 0.15 + 0.012, c, P); B.box(s * 0.2 - 0.012, 0, -0.15, s * 0.2 + 0.012, 0.3, 0.15, c, P); } for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) B.lathe(-0.14 + i * 0.093, -0.09 + j * 0.09, [[0.034, 0.2], [0.014, 0.29], [0.014, 0.32]], 5, hex('#3a2a12'), LY.glass); } },
  cono: { h: [0.17, 0.36, 0.17], m: 1.6, cols: [OR], g: (B, c) => { B.box(-0.2, 0, -0.2, 0.2, 0.04, 0.2, DK, P); B.lathe(0, 0, [[0.16, 0.04], [0.12, 0.25]], 10, c, P); B.lathe(0, 0, [[0.12, 0.25], [0.09, 0.42]], 10, WH, P); B.lathe(0, 0, [[0.09, 0.42], [0.03, 0.7], [0, 0.72]], 10, c, P); } },
  caneca: { h: [0.26, 0.45, 0.26], m: 5.5, cols: [GN, BL, DK], g: (B, c) => { B.lathe(0, 0, [[0, 0], [0.24, 0], [0.27, 0.86], [0.29, 0.88]], 12, c, P); B.lathe(0, 0, [[0.3, 0.88], [0.3, 0.92], [0.16, 0.95], [0, 0.96]], 12, c, P); } },
  valla: { h: [0.6, 0.45, 0.2], m: 9, cols: [OR], g: (B, c) => { for (const s of [-1, 1]) { B.box(s * 0.55 - 0.03, 0, -0.2, s * 0.55 + 0.03, 0.06, 0.2, DK, P); B.box(s * 0.55 - 0.025, 0.06, -0.025, s * 0.55 + 0.025, 0.88, 0.025, WH, P); } for (let i = 0; i < 4; i++) B.box(-0.6 + i * 0.3, 0.5, -0.02, -0.3 + i * 0.3, 0.8, 0.02, i % 2 ? WH : c, P); } },
  bolsa: { h: [0.24, 0.26, 0.22], m: 3, soft: 1, cols: [DK, hex('#1f2a22')], g: (B, c) => { B.lathe(0, 0, [[0, 0], [0.2, 0.02], [0.26, 0.18], [0.22, 0.38], [0.1, 0.48], [0.05, 0.56], [0, 0.57]], 7, c, P); } },
  mesa: { h: [0.4, 0.37, 0.4], m: 4, cols: [WH, RD], g: (B, c) => { B.box(-0.4, 0.7, -0.4, 0.4, 0.74, 0.4, c, P); for (const [x, z] of [[-0.34, -0.34], [0.34, -0.34], [-0.34, 0.34], [0.34, 0.34]]) B.box(x - 0.025, 0, z - 0.025, x + 0.025, 0.7, z + 0.025, c, P); } },
  llanta: { h: [0.3, 0.11, 0.3], m: 9, cols: [DK], g: (B, c) => { B.lathe(0, 0, [[0.17, 0], [0.3, 0.01], [0.31, 0.11], [0.3, 0.21], [0.17, 0.22], [0.17, 0]], 12, c, P); } },
  fruta: { h: [0.25, 0.14, 0.18], m: 5, cols: [hex('#a87a4a')], g: (B, c) => { B.box(-0.25, 0, -0.18, 0.25, 0.03, 0.18, c, LY.wood); for (const s of [-1, 1]) { B.box(-0.25, 0, s * 0.18 - 0.015, 0.25, 0.2, s * 0.18, c, LY.wood); B.box(s * 0.25 - 0.015, 0, -0.18, s * 0.25, 0.22, 0.18, c, LY.wood); } for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) B.box(-0.2 + i * 0.1 - 0.04, 0.17, -0.11 + j * 0.11 - 0.04, -0.2 + i * 0.1 + 0.04, 0.27, -0.11 + j * 0.11 + 0.04, (i + j) % 3 ? YE : OR, P); } },
  hidrante: { h: [0.17, 0.42, 0.17], m: 260, cols: [hex('#d8b22a')], g: (B, c) => { B.lathe(0, 0, [[0.2, 0], [0.2, 0.06], [0.13, 0.08], [0.13, 0.62], [0.16, 0.66], [0.15, 0.72], [0.08, 0.82], [0, 0.84]], 10, c, P); B.box(-0.22, 0.42, -0.05, 0.22, 0.52, 0.05, RD, P); } },
  nevera: { h: [0.3, 0.2, 0.2], m: 2.6, cols: [WH], g: (B, c) => { B.box(-0.3, 0, -0.2, 0.3, 0.34, 0.2, c, LY.conc); B.box(-0.31, 0.34, -0.21, 0.31, 0.4, 0.21, c, LY.conc); B.box(-0.12, 0.4, -0.03, 0.12, 0.43, 0.03, BL, P); } },
};
const BITS = [hex('#9fc6d4'), hex('#2a2a2a'), hex('#c8281e'), hex('#d9d2c2')];

// sitios en la acera: junto a una fachada, fuera de las calles y sobre piso plano
function spots(n) {
  const S = [], roads = []; for (const a of NODES) for (const e of a.e) if (a.i < e.n.i) roads.push([Math.min(a.x, e.n.x), Math.min(a.z, e.n.z), Math.max(a.x, e.n.x), Math.max(a.z, e.n.z), e.w / 2 + 0.6]);
  const onRoad = (x, z) => roads.some(([x0, z0, x1, z1, r]) => x > x0 - r && x < x1 + r && z > z0 - r && z < z1 + r);
  const free = (x, z, r) => !near(x, z).some((o) => o.y1 > 0.2 && inside(o, x, z, r));
  const flat = (x, z) => { const g = ground(x, z, 3); return Math.abs(g) < 2.5 && [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].every(([a, b]) => Math.abs(ground(x + a, z + b, g + 0.6) - g) < 0.04) ? g : null; };
  const W = SOL.filter((o) => o.y1 > 2.5 && o.P.length === 4 && o.w); let tries = 0;
  while (S.length < n && tries++ < n * 60) {
    const o = W[(rn() * W.length) | 0], i = (rn() * 4) | 0, a = o.P[i], b = o.P[(i + 1) % 4], ex = b[0] - a[0], ez = b[1] - a[1], l = Math.hypot(ex, ez); if (l < 3) continue;
    const nx = (ez * o.w) / l, nz = (-ex * o.w) / l, t = rn(0.15, 0.85), d = rn(0.7, 1.3), x = a[0] + ex * t + nx * d, z = a[1] + ez * t + nz * d;
    if (coast(x, z) > -2 || onRoad(x, z) || !free(x, z, 0.6) || S.some((s) => Math.hypot(s.x - x, s.z - z) < 3.5)) continue; const g = flat(x, z); if (g === null) continue;
    S.push({ x, z, y: g, a: Math.atan2(nx, nz), tx: ex / l, tz: ez / l });
  }
  return S;
}
// grupos de cosas como las deja la gente: sillas de tienda, canastas apiladas, conos de obra, la caneca, la nevera
function layout(S) {
  const out = []; const put = (k, x, y, z, a) => out.push({ k, x, y, z, a, c: (rn() * KINDS[k].cols.length) | 0 });
  for (const s of S) { const r = rn(), side = (u, v = 0) => [s.x + s.tx * u - Math.sin(s.a) * v, s.z + s.tz * u - Math.cos(s.a) * v];
    if (r < 0.32) { const m = 2 + ((rn() * 3) | 0); for (let i = 0; i < m; i++) { const [x, z] = side((i - (m - 1) / 2) * 0.62 + rn(-0.08, 0.08)); put('silla', x, s.y, z, s.a + Math.PI + rn(-0.5, 0.5)); } if (rn() < 0.5) { const [x, z] = side(m * 0.4 + 0.3, 0.15); put('canasta', x, s.y, z, s.a + rn(-0.2, 0.2)); } }
    else if (r < 0.55) { const [x, z] = side(0, 0.1), h = 2 + ((rn() * 3) | 0), a = s.a + rn(-0.15, 0.15); for (let j = 0; j < h; j++) put('canasta', x, s.y + j * 0.305, z, a + rn(-0.04, 0.04)); if (rn() < 0.6) { const [x2, z2] = side(0.46, 0.1); for (let j = 0; j < h - 1; j++) put('canasta', x2, s.y + j * 0.305, z2, a); } }
    else if (r < 0.7) { for (let i = 0; i < 4; i++) { const [x, z] = side((i - 1.5) * 1.1, -0.35); put('cono', x, s.y, z, rn(0, 6)); } }
    else if (r < 0.8) { const [x, z] = side(0, 0.05); put('caneca', x, s.y, z, rn(0, 6)); for (let i = 0, m = (rn() * 4) | 0; i < m; i++) { const [x2, z2] = side(0.5 + i * 0.42 + rn(-0.1, 0.1), rn(-0.1, 0.2)); put('bolsa', x2, s.y, z2, rn(0, 6)); } }
    else if (r < 0.86) { const a = s.a + Math.PI / 2; for (let i = 0; i < 2; i++) { const [x, z] = side(i * 1.3 - 0.65, -0.6); put('valla', x, s.y, z, a + Math.PI / 2); } const [x, z] = side(1.6, -0.5); put('cono', x, s.y, z, 0); }
    else if (r < 0.91) { const [x, z] = side(0, 0.3); put('mesa', x, s.y, z, s.a); for (let i = 0; i < 2; i++) { const [x2, z2] = side(i ? 0.75 : -0.75, 0.3); put('silla', x2, s.y, z2, s.a + (i ? -1.57 : 1.57)); } const [x3, z3] = side(0, 0.3); put('fruta', x3, s.y + 0.745, z3, s.a); }
    else if (r < 0.94) { const [x, z] = side(0, 0.1), h = 2 + ((rn() * 3) | 0); for (let j = 0; j < h; j++) put('llanta', x, s.y + j * 0.225, z, rn(0, 6)); }
    else if (r < 0.965) { const [x, z] = side(0, -0.4); put('hidrante', x, s.y, z, s.a); }
    else { const [x, z] = side(0, 0.1); put('nevera', x, s.y, z, s.a + rn(-0.3, 0.3)); if (rn() < 0.5) { const [x2, z2] = side(0.7); put('silla', x2, s.y, z2, s.a + Math.PI); } } }
  return out;
}

export class Phys {
  static async create(L) { await R.init(); const p = new Phys(L); p.build(); return p; }
  constructor(L) { this.L = L; this.low = L.low; this.acc = 0; this.t = 0; this.cars = new Map(); this.free = []; this.bits = []; this.bt = 0; this.hitT = 0; this.jets = []; }
  build() {
    const L = this.L, w = (this.w = new R.World({ x: 0, y: -14, z: 0 })); w.timestep = 1 / 60; w.integrationParameters.numSolverIterations = 4;
    // suelo: un mapa de alturas (solo terreno; las casas van aparte como prismas)
    const X0 = -240, X1 = 660, Z0 = -230, Z1 = 470, C = 4, nx = (X1 - X0) / C, nz = (Z1 - Z0) / C, h = new Float32Array((nx + 1) * (nz + 1));
    for (let j = 0; j <= nx; j++) for (let i = 0; i <= nz; i++) h[j * (nz + 1) + i] = Math.max(ground(X0 + j * C, Z0 + i * C, -1e8), SEA - 30);
    const hb = w.createRigidBody(R.RigidBodyDesc.fixed().setTranslation((X0 + X1) / 2, 0, (Z0 + Z1) / 2)); w.createCollider(R.ColliderDesc.heightfield(nz, nx, h, { x: X1 - X0, y: 1, z: Z1 - Z0 }).setFriction(0.8).setCollisionGroups(G(FIX, PROP | BIT | RAG)), hb);
    // casas, muros, bancas: prismas convexos con su techo
    for (const o of SOL) { const top = o.y1 + (o.gab ? o.rh || 0 : 0), lo = Math.max(o.y0, -12); if (o.ramp || top - lo < 0.15) continue; const v = []; for (const [x, z] of o.P) v.push(x, lo, z, x, o.gab ? o.y1 : top, z); if (o.gab) { const cx = (o.x0 + o.x1) / 2, cz = (o.z0 + o.z1) / 2; o.gab === 'x' ? v.push(cx, top, o.z0, cx, top, o.z1) : v.push(o.x0, top, cz, o.x1, top, cz); } const d = R.ColliderDesc.convexHull(new Float32Array(v)); if (d) w.createCollider(d.setFriction(0.7).setCollisionGroups(G(FIX, PROP | BIT | RAG))); }
    // las cosas sueltas
    const items = layout(spots(this.low ? 80 : 175)); this.items = []; const mat = lit(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, envMapIntensity: 0.8 })); this.mesh = {};
    for (const k in KINDS) { const K = KINDS[k], list = items.filter((q) => q.k === k); if (!list.length) continue; const ms = K.cols.map((c) => { const m = new T.InstancedMesh(geo((B) => K.g(B, c)), mat, Math.max(1, list.filter((q) => K.cols[q.c] === c).length)); m.castShadow = m.receiveShadow = true; m.count = 0; m.frustumCulled = false; L.scene.add(m); return m; }); this.mesh[k] = ms;
      for (const q of list) { const m = ms[q.c], b = w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(q.x, q.y + K.h[1] + 0.005, q.z).setRotation(quat(q.a)).setLinearDamping(K.soft ? 1.6 : 0.15).setAngularDamping(K.soft ? 3 : 0.4).setCcdEnabled(true).setSleeping(true)), cd = R.ColliderDesc.cuboid(...K.h).setMass(K.m).setFriction(K.soft ? 1 : 0.55).setRestitution(K.soft ? 0 : K.m > 100 ? 0.05 : 0.18).setCollisionGroups(G(PROP, FIX | PROP | KIN | RAG)); w.createCollider(cd, b); const it = { k, K, b, m, i: m.count++, home: [q.x, q.y + K.h[1] + 0.005, q.z, q.a], v0: 0, moved: false }; this.items.push(it); this.draw(it); } }
    // se asientan antes de que nadie las vea; ese reposo es su sitio
    for (const q of this.items) q.b.wakeUp(); for (let i = 0; i < 200 && (i < 40 || this.items.some((q) => !q.b.isSleeping())); i++) w.step();
    for (const it of this.items) { const t = it.b.translation(), q = it.b.rotation(); it.home = [t.x, t.y, t.z, { x: q.x, y: q.y, z: q.z, w: q.w }]; it.b.sleep(); this.draw(it); }
    for (const k in this.mesh) for (const m of this.mesh[k]) m.instanceMatrix.needsUpdate = true;
    // pedacitos de vidrio y plástico para los choques fuertes
    const bg = geo((B) => B.box(-0.06, -0.012, -0.045, 0.06, 0.012, 0.045, WH, P)); this.bm = new T.InstancedMesh(bg, mat, 48); this.bm.instanceColor = new T.InstancedBufferAttribute(new Float32Array(48 * 3), 3); this.bm.castShadow = true; this.bm.frustumCulled = false; this.bm.count = 0; L.scene.add(this.bm);
    for (let i = 0; i < 48; i++) { const b = w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(0, -200, 0).setEnabled(false).setAngularDamping(0.8)); w.createCollider(R.ColliderDesc.cuboid(0.06, 0.012, 0.045).setDensity(400).setFriction(0.9).setRestitution(0.25).setCollisionGroups(G(BIT, FIX)), b); this.bits.push({ b, t: 0, i }); const c = BITS[i % BITS.length]; this.bm.setColorAt(i, new T.Color(...c.map((x) => (x / 255) ** 2))); }
    // cuerpos que vuelan cuando los atropellan (gente y Teo al caerse de la moto)
    this.rags = []; for (let i = 0; i < 8; i++) { const b = w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(0, -260 - i * 4, 0).setEnabled(false).setLinearDamping(0.05).setAngularDamping(1.2).setCcdEnabled(true)); w.createCollider(R.ColliderDesc.cuboid(0.24, 0.82, 0.15).setMass(70).setFriction(0.9).setRestitution(0.12).setCollisionGroups(G(RAG, FIX | PROP | RAG)), b); this.rags.push({ b, use: false, i }); }
    // Teo a pie: una cápsula que empuja
    this.me = w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -300, 0)); w.createCollider(R.ColliderDesc.capsule(0.5, 0.32).setCollisionGroups(G(KIN, PROP)), this.me); this.meOn = false;
  }
  draw(it) { const t = it.b.translation(), q = it.b.rotation(); it.far = false; M.compose(V0.set(t.x, t.y - it.K.h[1], t.z), Q.set(q.x, q.y, q.z, q.w), ONE); it.m.setMatrixAt(it.i, M); }
  // lo lejano no se dibuja: escala cero (cada medio segundo, solo si la cámara se movió)
  lod(cam) { if (this.lc && this.lc.distanceToSquared(cam) < 64) return; (this.lc ??= V()).copy(cam); const D2 = (this.low ? 55 : 85) ** 2, touched = new Set(); for (const it of this.items) { const t = it.b.translation(), far = (t.x - cam.x) ** 2 + (t.z - cam.z) ** 2 > D2; if (far === !!it.far) continue; if (far) { M.makeScale(0, 0, 0); it.m.setMatrixAt(it.i, M); it.far = true; } else this.draw(it); touched.add(it.m); } for (const m of touched) m.instanceMatrix.needsUpdate = true; }
  // un cuerpo cinemático por carro cercano; se reparten entre los carros que estén cerca de la cámara
  proxy(c) { let k = this.cars.get(c); if (!k) { k = this.free.pop(); if (!k) { const b = this.w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -300, 0)); k = { b, col: null }; } const D = c.D, hx = D.bike ? 0.3 : D.W, hz = D.bike ? 0.95 : D.L, hy = D.bike ? 0.55 : c.kind === 'chiva' ? 1.3 : c.kind === 'pickup' ? 0.85 : 0.72; if (k.col) this.w.removeCollider(k.col, false); k.col = this.w.createCollider(R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(0, hy + 0.12, 0).setCollisionGroups(G(KIN, PROP)), k.b); k.b.setTranslation(c.p, true); k.b.setRotation(quat(c.yaw), true); this.cars.set(c, k); } return k; }
  update(dt) {
    if (!dt) return; const L = this.L, G_ = L.game, cam = L.cam.position, R2 = (this.low ? 45 : 70) ** 2, w = this.w;
    // carros cercanos
    const seen = new Set(); for (const c of L.fleet.list) { if (c.D.boat || c.gone) continue; const d = (c.p.x - cam.x) ** 2 + (c.p.z - cam.z) ** 2; if (d > R2) continue; const k = this.proxy(c); seen.add(c); if (k.b.translation().x - c.p.x > 6 || c.p.x - k.b.translation().x > 6 || Math.abs(k.b.translation().z - c.p.z) > 6) { k.b.setTranslation(c.p, false); k.b.setRotation(quatE(c), false); } else { k.b.setNextKinematicTranslation(c.p); k.b.setNextKinematicRotation(quatE(c)); } }
    for (const [c, k] of this.cars) if (!seen.has(c)) { k.b.setTranslation({ x: 0, y: -300, z: 0 }, false); this.cars.delete(c); this.free.push(k); }
    // Teo a pie
    const on = !G_.car && G_.mode === 'play'; if (on) { const p = { x: G_.p.x, y: G_.p.y + 0.82, z: G_.p.z }; if (!this.meOn || Math.hypot(this.me.translation().x - p.x, this.me.translation().z - p.z) > 6) this.me.setTranslation(p, true); else this.me.setNextKinematicTranslation(p); } else if (this.meOn) this.me.setTranslation({ x: 0, y: -300, z: 0 }, false); this.meOn = on;
    this.acc = Math.min(this.acc + dt, 3 / 60); let n = 0; while (this.acc >= 1 / 60 - 1e-6 && n < 3) { w.step(); this.acc -= 1 / 60; n++; this.hits(); }
    // dibuja lo que se mueve; lo que se fue lejos y nadie ve vuelve a su sitio
    this.t += dt; const due = this.t > 2; if (due) this.t = 0; const touched = new Set();
    for (const it of this.items) { const b = it.b; if (!b.isSleeping()) { if (!it.far) { this.draw(it); touched.add(it.m); } const t = b.translation(); if (!it.moved && Math.hypot(t.x - it.home[0], t.y - it.home[1], t.z - it.home[2]) > 0.15) it.moved = true; if (t.y < -40) { b.setTranslation({ x: t.x, y: -40, z: t.z }, false); b.sleep(); } } else if (due && it.moved && (it.home[0] - cam.x) ** 2 + (it.home[2] - cam.z) ** 2 > 140 * 140) { const [x, y, z, q] = it.home; b.setTranslation({ x, y, z }, false); b.setRotation(q, false); b.setLinvel({ x: 0, y: 0, z: 0 }, false); b.setAngvel({ x: 0, y: 0, z: 0 }, false); b.sleep(); this.draw(it); touched.add(it.m); it.moved = false; it.jet = 0; this.lc = null; } }
    for (const m of touched) m.instanceMatrix.needsUpdate = true;
    if (this.bt > 0) { this.bt -= dt; let live = 0; for (const s of this.bits) { if (s.t <= 0) { M.makeScale(0, 0, 0); this.bm.setMatrixAt(s.i, M); continue; } s.t -= dt; live = Math.max(live, s.i + 1); if (s.t <= 0) { s.b.setEnabled(false); continue; } const t = s.b.translation(), q = s.b.rotation(), k = cl(s.t / 0.8); M.compose(V0.set(t.x, t.y, t.z), Q.set(q.x, q.y, q.z, q.w), V1.set(k, k, k)); this.bm.setMatrixAt(s.i, M); } this.bm.count = live; this.bm.instanceMatrix.needsUpdate = true; }
    if (this.parts) { let ch = false; for (const it of this.parts) { if (it.t <= 0) continue; it.t -= dt; const t = it.b.translation(), q = it.b.rotation(), k = it.t < 1 ? Math.max(0, it.t) : 1; M.compose(V0.set(t.x, t.y, t.z), Q.set(q.x, q.y, q.z, q.w), V1.set(k, k, k)); this.pm.setMatrixAt(it.i, M); ch = true; if (it.t <= 0) it.b.setEnabled(false); } if (ch) this.pm.instanceMatrix.needsUpdate = true; }
    // hidrantes tumbados: chorro de agua un rato
    for (const it of this.items) if (it.k === 'hidrante' && it.moved && !it.jet) { it.jet = 14; this.jets.push(it); }
    this.jets = this.jets.filter((it) => { it.jet -= dt; const [x, y, z] = it.home; if (it.jet > 0) { const fx = this.L.fx; for (let i = 0; i < 3; i++) fx.put(x + (rn() - 0.5) * 0.2, y + 0.2, z + (rn() - 0.5) * 0.2, (rn() - 0.5) * 1.6, 7 + rn() * 3, (rn() - 0.5) * 1.6, 1.2, 0.12, 0.45, 0.92, 0.96, 1, 0.45, 9); return true; } return false; });
    this.hitT = Math.max(0, this.hitT - dt); this.lod(cam);
  }
  // cuando algo sale disparado: golpe, el carro pierde un poco de vuelo y la cámara tiembla
  hits() {
    const L = this.L, G_ = L.game; for (const it of this.items) { const b = it.b; if (b.isSleeping()) { it.v0 = 0; continue; } const v = b.linvel(), s = Math.hypot(v.x, v.y, v.z); if (s - it.v0 > 2.2 && s > 2.5) { const t = b.translation(); let best = null, bd = 9; for (const c of this.cars.keys()) { const d = (c.p.x - t.x) ** 2 + (c.p.z - t.z) ** 2; if (d < bd) { bd = d; best = c; } }
        if (this.hitT <= 0 || s > 7) { L.snd.hit(t, cl(s / 12, 0.25, 0.9)); this.hitT = 0.06; }
        if (best) { const k = 1 - Math.min(0.012, it.K.m / (best.D.m * 900)); best.v.x *= k; best.v.z *= k; if (best === G_.car) G_.shake = Math.max(G_.shake, cl(s / 40, 0.05, 0.28)); } }
      it.v0 = s; }
  }
  // choque fuerte: vuelan pedacitos desde la trompa del carro
  burst(c, v) { if (!c?.p || v < 6) return; const cam = this.L.cam.position; if ((c.p.x - cam.x) ** 2 + (c.p.z - cam.z) ** 2 > 50 * 50) return; const n = Math.min(this.low ? 6 : 14, 4 + (v / 2) | 0), s = Math.sin(c.yaw), k = Math.cos(c.yaw), f = c.vf < 0 ? -1 : 1;
    for (let j = 0; j < n; j++) { const it = this.bits.reduce((a, b) => (b.t < a.t ? b : a)), b = it.b, sp = rn(0.3, 1) * Math.min(v, 22) * 0.45; b.setEnabled(true); b.setTranslation({ x: c.p.x + s * c.D.L * f * 0.9 + rn(-0.5, 0.5), y: c.p.y + rn(0.5, 1.1), z: c.p.z + k * c.D.L * f * 0.9 + rn(-0.5, 0.5) }, true); b.setRotation(quat(rn(0, 6)), true); b.setLinvel({ x: c.v.x * 0.35 + rn(-1, 1) * sp, y: rn(1.5, 5), z: c.v.z * 0.35 + rn(-1, 1) * sp }, true); b.setAngvel({ x: rn(-20, 20), y: rn(-20, 20), z: rn(-20, 20) }, true); it.t = rn(3.5, 6); }
    this.bt = 7; }
  // lanza un cuerpo: p son los pies, v la velocidad, s el giro; devuelve el cuerpo o null
  ragdoll(p, yaw, v, s) { const r = this.rags.find((q) => !q.use) || this.rags.reduce((a, b) => (b.t0 < a.t0 ? b : a)); if (r.use) r.owner?.(); r.use = true; r.t0 = performance.now(); r.rest = 0; r.t = 0; const b = r.b; b.setEnabled(true); b.setTranslation({ x: p.x, y: p.y + 0.86, z: p.z }, true); b.setRotation(quat(yaw), true); b.setLinvel(v, true); b.setAngvel(s, true); return r; }
  // pone al personaje donde está su cuerpo; true cuando ya quedó quieto en el piso
  follow(r, c, dt) { const b = r.b, t = b.translation(), q = b.rotation(); Q.set(q.x, q.y, q.z, q.w); V0.set(0, -0.82, 0).applyQuaternion(Q); c.p.set(t.x + V0.x, t.y + V0.y, t.z + V0.z); E.setFromQuaternion(Q, 'YXZ'); c.tilt = E.x; c.yaw = E.y; c.roll = E.z; r.t += dt; const lv = b.linvel(), av = b.angvel(); if ((r.vy ?? 0) < -3 && lv.y > -0.8) { this.L.fx?.dust(t.x, t.y - 0.4, t.z, 6, 1.2); this.L.snd?.hit?.(t, 0.5); } r.vy = lv.y; r.rest = Math.hypot(lv.x, lv.y, lv.z) < 0.7 && Math.hypot(av.x, av.y, av.z) < 1.5 ? r.rest + dt : 0; if (t.y < -30) r.rest = 9; return r.rest > 0.45 || r.t > 6; }
  release(r) { if (!r) return; r.use = false; r.owner = null; r.b.setEnabled(false); r.b.setTranslation({ x: 0, y: -260 - r.i * 4, z: 0 }, false); }
  // empujón directo (patadas, explosiones)
  kick(p, dx, dz, k, r = 1.4) { for (const it of this.items) { const t = it.b.translation(), x = t.x - p.x, z = t.z - p.z, d = Math.hypot(x, z); if (d > r || Math.abs(t.y - p.y) > 1.6) continue; const m = it.K.m, f = (k * Math.min(m, 30)) * (1 - d / r); it.b.applyImpulse({ x: dx * f, y: f * 0.35, z: dz * f }, true); it.b.applyTorqueImpulse({ x: (rn() - 0.5) * f * 0.2, y: (rn() - 0.5) * f * 0.2, z: (rn() - 0.5) * f * 0.2 }, true); } }
  blast(p, r, k) { for (const it of this.items) { const t = it.b.translation(), x = t.x - p.x, z = t.z - p.z, d = Math.hypot(x, z) || 1; if (d > r) continue; const f = k * Math.min(it.K.m, 40) * (1 - d / r); it.b.applyImpulse({ x: (x / d) * f, y: f * 0.8, z: (z / d) * f }, true); it.b.applyTorqueImpulse({ x: (rn() - 0.5) * f * 0.3, y: (rn() - 0.5) * f * 0.3, z: (rn() - 0.5) * f * 0.3 }, true); } for (const r2 of this.rags) if (r2.use) { const t = r2.b.translation(), d = Math.hypot(t.x - p.x, t.z - p.z) || 1; if (d < r) r2.b.applyImpulse({ x: ((t.x - p.x) / d) * 300, y: 400, z: ((t.z - p.z) / d) * 300 }, true); } }
  // un pedazo grande del carro (parachoques, puerta) que se suelta con su color
  part(c) { if (!this.pm) { const g = geo((B) => B.box(-0.45, -0.05, -0.18, 0.45, 0.05, 0.18, WH, P)), mat = this.mesh.silla?.[0]?.material; this.pm = new T.InstancedMesh(g, mat, 10); this.pm.instanceColor = new T.InstancedBufferAttribute(new Float32Array(30), 3); this.pm.castShadow = true; this.pm.frustumCulled = false; this.pm.count = 10; this.L.scene.add(this.pm); this.parts = []; for (let i = 0; i < 10; i++) { const b = this.w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(0, -220 - i * 3, 0).setEnabled(false).setAngularDamping(0.6)); this.w.createCollider(R.ColliderDesc.cuboid(0.45, 0.05, 0.18).setMass(8).setFriction(0.8).setRestitution(0.2).setCollisionGroups(G(PROP, FIX | PROP | RAG)), b); this.parts.push({ b, i, t: 0 }); M.makeScale(0, 0, 0); this.pm.setMatrixAt(i, M); } }
    const it = this.parts.reduce((a, b) => (b.t < a.t ? b : a)), s = Math.sin(c.yaw), k = Math.cos(c.yaw), f = rn() < 0.5 ? 1 : -1, side = rn() < 0.5, b = it.b; b.setEnabled(true); b.setTranslation(side ? { x: c.p.x + k * f * c.D.W, y: c.p.y + 0.6, z: c.p.z - s * f * c.D.W } : { x: c.p.x + s * f * c.D.L, y: c.p.y + 0.5, z: c.p.z + k * f * c.D.L }, true); b.setRotation(quat(c.yaw + (side ? Math.PI / 2 : 0)), true); b.setLinvel({ x: c.v.x * 0.6 + (rn() - 0.5) * 3, y: rn(2, 4), z: c.v.z * 0.6 + (rn() - 0.5) * 3 }, true); b.setAngvel({ x: rn(-6, 6), y: rn(-6, 6), z: rn(-6, 6) }, true); it.t = 25; const h = parseInt((c.col || '#888888').slice(1), 16); this.pm.setColorAt(it.i, new T.Color(((h >> 16) / 255) ** 2.2, (((h >> 8) & 255) / 255) ** 2.2, ((h & 255) / 255) ** 2.2)); this.pm.instanceColor.needsUpdate = true; }
  stat() { return { props: this.items.length, awake: this.items.filter((i) => !i.b.isSleeping()).length, bodies: this.w.bodies.len(), colliders: this.w.colliders.len() }; }
}
const M = new T.Matrix4(), Q = new T.Quaternion(), V0 = V(), V1 = V(), ONE = V(1, 1, 1), E = new T.Euler();
function quat(a) { return { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) }; }
function quatE(c) { E.set(c.pitch || 0, c.yaw, (c.roll || 0) + (c.lean || 0), 'YXZ'); Q.setFromEuler(E); return { x: Q.x, y: Q.y, z: Q.z, w: Q.w }; }
export { spots, layout };
