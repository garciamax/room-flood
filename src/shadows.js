// Shadow maps are drawn again only when something that throws a shadow, or a light that makes one, has moved, come or
// gone. Most of the time everything in a dry room stands still, and then the maps of the frame before are still right.
export class Shadows {
  constructor(scene) { this.scene = scene; this.was = new Float64Array(0); this.n = -1; this.look = (o) => this.note(o); }

  put(v) {
    if (this.i >= this.was.length) { const a = new Float64Array(this.was.length * 2 + 1024); a.set(this.was); this.was = a; }
    if (this.was[this.i] !== v) { this.was[this.i] = v; this.moved = true; } this.i++;
  }

  place(o) { const e = o.matrixWorld.elements; for (let k = 0; k < 16; k++) this.put(e[k]); }

  note(o) {
    if (!o.castShadow) return;
    this.put(o.id); this.place(o);
    if (o.isLight) { if (o.target) this.place(o.target); return; }
    this.put(o.geometry?.id ?? 0); if (o.isInstancedMesh) { this.put(o.count); this.put(o.instanceMatrix.version); }
  }

  // state: a number for whatever else decides what is drawn into them. The matrices have to be up to date.
  changed(state) {
    this.i = 0; this.moved = false; this.put(state); this.scene.traverseVisible(this.look);
    if (this.i !== this.n) { this.n = this.i; this.moved = true; }
    return this.moved;
  }
}
