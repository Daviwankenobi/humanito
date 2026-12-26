// Sonidos grabados: la música y la energía del choque. Se cargan al entrar al cuarto. Si falta un archivo, «hay» dice que no y el juego usa sus sonidos de siempre.
export class Sonidos {
  constructor({ carpeta, archivos }) { Object.assign(this, { carpeta, archivos, listos: {}, ac: null, suenan: new Set() }); }
  cargar(ac) { if (this.ac || !ac) return; this.ac = ac; for (const n in this.archivos) fetch(this.carpeta + this.archivos[n].f).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => ac.decodeAudioData(b)).then(b => { this.listos[n] = b; }).catch(() => { }); }
  hay(n) { return !!this.listos[n]; }
  toca(n) { // devuelve cómo pararlo: para(segundos) lo apaga de a poco. null: no está
    const b = this.listos[n], { ac } = this; if (!b) return null; const A = this.archivos[n], s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = A.vol; if (A.vuelta) { s.loop = true; [s.loopStart, s.loopEnd] = A.vuelta; } s.connect(g).connect(ac.destination); s.start();
    const q = { n, fin: false, para: (seg = .3) => { if (q.fin) return; q.fin = true; const t = ac.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(A.vol, t); g.gain.linearRampToValueAtTime(0, t + seg); s.stop(t + seg + .05); } }; s.onended = () => { q.fin = true; this.suenan.delete(q); g.disconnect(); }; this.suenan.add(q); return q;
  }
  callar(seg = .3) { for (const q of this.suenan) q.para(seg); }
}
