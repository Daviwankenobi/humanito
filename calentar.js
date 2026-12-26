// Deja listo cómo se dibuja todo lo que todavía no aparece (la mesa, los útiles, los letreros y los botones), de a una cosa por cuadro, apenas entras al cuarto.
// Existe por esto (26/12): el visor lo preparaba todo de golpe al apretar «Comenzar» y el juego se pegaba unas 2 décimas de segundo.
export class Calentar {
  constructor({ r, esc, cam, lotes = [] }) { Object.assign(this, { r, esc, cam, lotes, cola: [], espera: 0 }); } // lotes: mallas de muchas cosas juntas; además hay que dibujarlas una vez, vacías, para que quede lista su sombra
  partir() { // hay que hacerlo dentro del visor: la página plana se dibuja con otra luz y no sirve lo preparado
    const vistos = new Set(), telas = new Set(), cola = this.cola = []; this.espera = 30; this.esc.traverse(o => {
      if (!(o.isMesh || o.isSprite) || !o.material) return; for (const m of [o.material].flat()) { const g = o.geometry?.attributes ?? {}, k = [m.uuid, o.isSprite, o.isInstancedMesh, o.isBatchedMesh, o.isSkinnedMesh, o.receiveShadow, 'color' in g, 'uv' in g, 'normal' in g].join(); if (vistos.has(k)) continue; vistos.add(k); cola.push(() => this.material(o)); const t = m.map; if (t?.image && t.version > 0 && !telas.has(t)) { telas.add(t); cola.push(() => this.r.initTexture(t)); } }
    });
    for (const l of this.lotes) cola.push(() => { if (l.visible) return; l.visible = true; this.prestado = l; });
  }
  material(o) { const h = o.children; o.children = []; try { this.r.compile(o, this.cam, this.esc); } finally { o.children = h; } } // solo esta malla, sin lo que cuelga de ella
  antes() { if (this.espera > 0) { this.espera--; return; } this.cola.shift()?.(); } // justo antes de dibujar
  despues() { const p = this.prestado; if (!p) return; this.prestado = null; if (typeof p === 'function') p(); else p.visible = false; } // prestado: algo que se mostró solo para este cuadro
}
