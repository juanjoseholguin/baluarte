// Aguaceros caribeños: llegan, empapan y se van. La lluvia se mueve en la GPU, así que casi no cuesta.
import * as T from 'three';
import { GU } from './gfx.js';
const R = Math.random, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export class Weather {
  constructor(L) { this.L = L; this.k = 0; this.want = 0; this.t = 70 + R() * 90; this.base = GU.uCloud.value; const n = L.low ? 0 : L.S.q === 2 ? 0 : 1400; this.n = n; if (!n) return;
    const p = new Float32Array(n * 6), s = 36, h = 22; for (let i = 0; i < n; i++) { const x = R() * s, y = R() * h, z = R() * s; p.set([x, y, z, x, y, z], i * 6); } const g = new T.BufferGeometry(), e = new Float32Array(n * 2); for (let i = 0; i < n; i++) e[i * 2 + 1] = 1; g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('e', new T.BufferAttribute(e, 1)); g.boundingSphere = new T.Sphere(new T.Vector3(), 1e5);
    this.u = { uT: { value: 0 }, uC: { value: new T.Vector3() }, uK: { value: 0 } };
    const m = new T.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, fog: false, vertexShader: `attribute float e;uniform float uT;uniform vec3 uC;varying float v;void main(){vec3 q=position;q.y=mod(q.y-uT*17.,22.);q.xz=mod(q.xz-uC.xz+vec2(uT*1.2,uT*.4),36.)-18.+uC.xz;q.y+=uC.y-9.;q.x+=e*.12;q.y+=e*.9;v=e;gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`, fragmentShader: `uniform float uK;varying float v;void main(){gl_FragColor=vec4(.78,.84,.9,uK*.38*(1.-v*.6));}` });
    this.mesh = new T.LineSegments(g, m); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 9; L.scene.add(this.mesh); }
  get raining() { return this.k > 0.3; }
  update(dt, cam, inside) { const L = this.L; this.t -= dt; if (this.t < 0) { if (this.want) { this.want = 0; this.t = 150 + R() * 200; } else { this.want = 0.6 + R() * 0.4; this.t = 50 + R() * 70; L.ui.toast(['Here comes the rain', 'Se vino el aguacero']); } }
    const w = inside ? 0 : this.want; this.k += (w - this.k) * Math.min(1, dt * 0.25); GU.uCloud.value = this.base + this.k * 0.6; GU.uWet.value = this.k; L.snd.wet?.(this.k);
    if (!this.mesh) return; this.mesh.visible = this.k > 0.02; if (this.mesh.visible) { this.u.uT.value += dt; this.u.uC.value.copy(cam); this.u.uK.value = this.k; } }
}
