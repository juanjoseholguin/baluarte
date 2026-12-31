// La calle reacciona: piezas que se caen, carros que se queman, marcas de llanta, casi-choques,
// cámara lenta en los saltos, moto que patina en mojado y gente que graba o reclama.
import * as T from 'three';
import { GU } from './gfx.js';
import { ground } from './city.js';
const S = Math.sin, K = Math.cos, R = Math.random, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const LINES = {
  bump: [['Hey, watch where you go!', '¡Eh, mire por dónde va!'], ['Easy, man!', '¡Despacio, hermano!'], ['What is wrong with you?', '¿A usted qué le pasa?']],
  miss: [['You almost killed me!', '¡Casi me mata!'], ['Learn to drive!', '¡Aprenda a manejar!'], ['Crazy biker!', '¡Motociclista loco!']],
  hi: [['Hey Teo! Any parcels for me?', '¡Quiubo, Teo! ¿Hay paquete pa mí?'], ['Teo, good to see you!', '¡Teo, qué gusto verte!'], ['Nice day, right?', 'Bonito día, ¿no?']],
  car: [['Hey, you are on my foot!', '¡Ey, que me pisa!'], ['Back off with that car!', '¡Échese pa atrás con ese carro!']],
  fire: [['Your car is on fire, get out!', '¡Tu carro se está quemando, bájate!']],
};
export class Dyn {
  constructor(L) { this.L = L; this.t = 0; this.ctx = { crash: -99, run: -99, boom: -99 }; this.sayT = 0; this.nm = 0; this.jumpT = 0; this.slowed = false; this.fires = new Set();
    // marcas de llanta en el piso: cuadritos oscuros que se van borrando
    const n = (this.nk = L.low ? 160 : 420), g = new T.PlaneGeometry(0.22, 0.55); g.rotateX(-Math.PI / 2); const m = new T.MeshBasicMaterial({ color: 0x0b0a09, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    this.sk = new T.InstancedMesh(g, m, n); this.sk.frustumCulled = false; this.sk.renderOrder = 2; this.ki = 0; this.kM = new T.Matrix4(); this.kQ = new T.Quaternion(); this.kE = new T.Euler(); const Z = new T.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < n; i++) this.sk.setMatrixAt(i, Z); L.scene.add(this.sk);
  }
  say(k) { const L = this.L; if (L.ui.who && L.ui.who !== 'vec') return; if (this.t - this.sayT < 2.5) return; this.sayT = this.t; const a = LINES[k]; L.ui.sub('vec', a[(R() * a.length) | 0]); clearTimeout(this.sT); this.sT = setTimeout(() => { if (L.ui.who === 'vec') L.ui.sub(null); }, 2600); }
  mark(c, s, k) { const off = c.D.bike ? [0] : [-c.D.wh[2], c.D.wh[2]], zr = c.D.wh[1]; for (const o of off) { const x = c.p.x + s * zr + k * o, z = c.p.z + k * zr - s * o, y = ground(x, z, c.p.y + 0.5) + 0.02; this.kE.set(0, c.yaw, 0); this.kQ.setFromEuler(this.kE); this.kM.compose(new T.Vector3(x, y, z), this.kQ, new T.Vector3(1, 1, 1)); this.sk.setMatrixAt(this.ki, this.kM); this.ki = (this.ki + 1) % this.nk; } this.sk.instanceMatrix.needsUpdate = true; }
  // a cada choque: la gente se asusta, algunos sacan el celular
  crash(a, v, b) { const L = this.L, G = L.game; if (!a?.p) return; this.ctx.crash = G.t; if (v > 5) L.life.scare(a.p.x, a.p.z, 10); if (v > 7) for (const q of L.life.near(a.p.x, a.p.z)) if (q.st === 'walk' && !(q.fear > 0) && R() < 0.22 && Math.hypot(q.p.x - a.p.x, q.p.z - a.p.z) < 26) { q.st = 'film'; q.t = 0; q.fx = a.p.x; q.fz = a.p.z; } if (v > 10 && b?.ai && R() < 0.6) L.snd.horn(b.p, b.kind); }
  // explota un carro: fuego, empujón a todo lo cercano, Teo y la gente salen volando
  boom(c) { const L = this.L, G = L.game, p = c.p; this.ctx.boom = G.t; c.wreck = 1; c.fire = 0; c.ai = false; c.v.set(0, 0, 0); c.thr = 0; c.hand = 1; c.on = 0; L.fleet.tint(c, '#2a2622'); for (let i = 0; i < 4; i++) L.fx.spark(p.x, p.y + 1, p.z, 30); for (let i = 0; i < 26; i++) L.fx.put(p.x + (R() - 0.5) * 2, p.y + 0.8, p.z + (R() - 0.5) * 2, (R() - 0.5) * 9, 2 + R() * 7, (R() - 0.5) * 9, 0.5 + R() * 0.5, 0.6, 2.6, 6, 2.4, 0.5, -1, 2); for (let i = 0; i < 12; i++) L.fx.smoke(p.x + (R() - 0.5) * 3, p.y + 1.5, p.z + (R() - 0.5) * 3, 1, 2.4);
    L.snd.crash(p, 30); L.snd.crash(p, 18); L.post.uf.uFlash.value.setRGB(0.7, 0.45, 0.2); L.phys?.blast(p, 10, 9); for (let i = 0; i < 3; i++) L.phys?.part(c); L.life.scare(p.x, p.z, 30);
    for (const q of L.life.near(p.x, p.z)) { const d = Math.hypot(q.p.x - p.x, q.p.z - p.z); if (d < 7 && q.st !== 'off') L.life.hit(q, ((q.p.x - p.x) / (d || 1)) * 9, ((q.p.z - p.z) / (d || 1)) * 9, 12); }
    const d = Math.hypot(G.p.x - p.x, G.p.z - p.z); if (d < 26) G.shake = Math.max(G.shake, cl(1.2 - d / 26)); if (G.car === c) { G.out(true); G.hurt(55); if (!G.dead) G.tumble({ x: (R() - 0.5) * 6, y: 7, z: (R() - 0.5) * 6 }); } else if (!G.car && d < 6) { G.hurt(40 * (1 - d / 6)); if (!G.dead) G.tumble({ x: ((G.p.x - p.x) / (d || 1)) * 9, y: 6, z: ((G.p.z - p.z) / (d || 1)) * 9 }); } }
  update(dt) {
    const L = this.L, G = L.game, me = G.car; this.t += dt; if (G.mode !== 'play') return; const wet = GU.uWet.value;
    // daño: piezas que se sueltan y fuego
    for (const c of [...L.fleet.list]) { if (c.D.boat || c.gone) continue; if (c.wreck && c !== me && Math.hypot(c.p.x - G.p.x, c.p.z - G.p.z) > 150) { L.fleet.remove(c); continue; } const lvl = c.dmg > 0.85 ? 3 : c.dmg > 0.6 ? 2 : c.dmg > 0.35 ? 1 : 0; if (lvl > (c.dk || 0)) { if (Math.hypot(c.p.x - G.p.x, c.p.z - G.p.z) < 60) L.phys?.part(c); c.dk = lvl; }
      if (!c.wreck && c.dmg > 0.94 && !c.fire) { c.fire = c === me ? 7 : 4.5; if (c === me) this.say('fire'); }
      if (c.fire > 0 && !c.wreck) { const s = S(c.yaw), k = K(c.yaw), x = c.p.x + s * (c.D.L - 0.5), z = c.p.z + k * (c.D.L - 0.5); if (R() < 0.6) L.fx.put(x + (R() - 0.5) * 0.6, c.p.y + 0.9, z + (R() - 0.5) * 0.6, (R() - 0.5) * 0.6, 1.4 + R(), (R() - 0.5) * 0.6, 0.45 + R() * 0.3, 0.3, 0.9, 5, 1.8, 0.3, -1, -1); if (R() < 0.3) L.fx.smoke(x, c.p.y + 1.4, z, 1, 1.4); const mission = !!G.m && (c === me || c === G.mine || c.own); if (!mission) { c.fire -= dt; if (c.fire <= 0) this.boom(c); } } }
    if (!me) { this.jumpT = 0; return; }
    const c = me, s = S(c.yaw), k = K(c.yaw), v = Math.hypot(c.v.x, c.v.z), sl = Math.abs(c.vl || 0);
    // agarre en mojado: la moto patina, el carro un poco menos
    c.wetG = 1 - wet * (c.D.bike ? 0.42 : 0.22);
    if (c.D.bike && !c.D.boat && c.brk && c.vf > 21 && wet > 0.35 && R() < dt * 1.6 && L.phys) { G.bail(10); return; }
    if (!c.D.boat) {
      if (!c.air && (sl > 2.4 || (c.brk && c.vf > 12) || (c.thr > 0.9 && Math.abs(c.vf) < 5 && !c.D.bike))) { this.mt = (this.mt || 0) - dt; if (this.mt <= 0) { this.mt = 0.045; this.mark(c, s, k); if (c.thr > 0.9 && Math.abs(c.vf) < 5) for (const o of c.D.bike ? [0] : [-c.D.wh[2], c.D.wh[2]]) L.fx.smoke(c.p.x + s * c.D.wh[1] + k * o, c.p.y + 0.15, c.p.z + k * c.D.wh[1] - s * o, 0, 1.1); } }
      // cámara lenta en un salto grande
      if (c.air) { this.jumpT += dt; if (this.jumpT > 0.45 && v > 15 && !this.slowed && !G.m) { G.slow = 0.6; this.slowed = true; } } else { this.jumpT = 0; this.slowed = false; }
      // casi-choques con el tráfico
      this.nm -= dt; if (v > 17 && this.nm <= 0) for (const o of L.fleet.list) { if (o === c || !o.ai) continue; const dx = o.p.x - c.p.x, dz = o.p.z - c.p.z, d = Math.hypot(dx, dz); if (d > 4.2) continue; const lat = Math.abs(dx * k - dz * s), rel = Math.hypot(c.v.x - o.v.x, c.v.z - o.v.z); if (lat > o.D.W + c.D.W + 0.15 && lat < o.D.W + c.D.W + 0.9 && rel > 16) { this.nm = 3; L.ui.toast(['Close one!', '¡Uf, por poquito!'], true); G.shake = Math.max(G.shake, 0.15); L.snd.horn(o.p, o.kind); break; } }
    }
  }
}
