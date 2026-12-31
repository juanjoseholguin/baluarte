// Postprocessing (pmndrs) encima del posproceso propio: el brillo, el color y la viñeta siguen en gfx.js;
// aquí van el antialias SMAA para bordes finos (rejas, cables, hojas) y una aberración cromática
// que solo aparece con la velocidad, los golpes y la vida baja. En calidad Ligera no se usa.
import * as T from 'three';
import { Pass, EffectComposer, EffectPass, SMAAEffect, SMAAPreset, EdgeDetectionMode, ChromaticAberrationEffect } from 'postprocessing';

class Base extends Pass {
  constructor(post) { super('Baluarte'); this.post = post; this.needsSwap = true; }
  render(r, inp, out) { r.autoClear = true; this.post.render(this.scene, null, this.cam, this.renderToScreen ? null : out); }
}
export class PP {
  constructor(r, post, cam) {
    this.c = new EffectComposer(r, { depthBuffer: false, stencilBuffer: false, multisampling: 0 }); r.autoClear = true; this.base = new Base(post); this.base.cam = cam; this.c.addPass(this.base);
    this.ca = new ChromaticAberrationEffect({ offset: new T.Vector2(), radialModulation: true, modulationOffset: 0.3 }); this.caP = new EffectPass(cam, this.ca); this.c.addPass(this.caP);
    this.aa = new EffectPass(cam, new SMAAEffect({ preset: SMAAPreset.HIGH, edgeDetectionMode: EdgeDetectionMode.COLOR })); this.c.addPass(this.aa); this.k = 0;
  }
  size(w, h) { this.c.setSize(w, h, false); }
  // k: 0 nada, 1 golpe fuerte o a fondo
  render(scene, cam, k) { this.k += (k - this.k) * (k > this.k ? 0.5 : 0.12); this.base.scene = scene; this.base.cam = cam; const o = this.k * 0.0026; this.ca.offset.set(o, o * 0.6); this.caP.enabled = this.k > 0.03; this.c.render(); }
}
