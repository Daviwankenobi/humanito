// Módulo 2, entrega 3: la bolsa de basura. Es el mismo trabajo del canasto (canasto.js) con otra herramienta y otra lista; aquí solo está lo que cambia.
// Fases: bolsa (la pide), basura (recoge), amarra (la cierra, se van las moscas y la nube) y pregunta («¿Qué hacemos ahora?»).
import { Canasto, estorba } from './canasto.js';
import { V } from './pieza.js';

const suave = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
const BORDE_X = -.58, BORDE_Z = -.2, ESPERA = 3, MEDIO = { x: -.02, z: .42 }; // dónde se sienta en la cama y cuánto espera antes de volver a ella; dónde se para al final, sobre la alfombra
const LLENO = [-1.42, -.02, .34]; // el canasto con la ropa, que quedó junto a la cama
export const MODO = {
  mango: { x: .175, y: .32 }, alto: .17, lleva: { y: .16, z: .25 }, boca: .27, hondo: -.07, donde: { x: 1.17, z: .9 }, final: { x: -.95, z: .12 },
  vel: .56, animo: [.7, .5], seguido: true, pide: 'bolsa', recoge: 'basura', pasos: { basura: 'recoge', amarra: 'amarra', pregunta: 'pregunta', siguiente: 'pregunta' }, globo: 'saca2', dormida: false };

export class Bolsa extends Canasto {
  constructor(m, { abierta, cerrada, lista, regadas }) {
    abierta.userData.llenar = k => abierta.scale.set(.84 + .16 * k, .94 + .06 * k, .84 + .16 * k); // se va inflando
    super(m, { herramienta: abierta, lista, regadas, modo: MODO }); this.abierta = abierta; this.cerrada = cerrada; cerrada.position.y = -this.alto; this.cuna.add(cerrada); this.caen = [];
  }
  get sinGanas() { const f = this.m.fase; return f === 'pregunta' || f === 'siguiente' ? .15 : super.sinGanas; } // en cada fase, un poco más normal
  estorbos() { const L = [LLENO]; for (const [id, r] of [['pizza', .37], ['papas', .24]]) { const x = this.items.get(id); if (x?.en === 'mundo' && x.l.y < .2) L.push([x.l.x, x.l.z, r]); } return L; } // cuando recoge la pizza y las papas, ese piso queda libre
  partir() { this.nudo(false); this.pregunto = 0; this.caen.length = 0; super.partir(); this.sinCapucha = true; }
  cerrar() { if (this.activo || this.guardado) { this.caen.length = 0; super.cerrar(); this.nudo(false); } }
  nudo(si) { this.abierta.visible = !si; this.cerrada.visible = si; this.cerrada.scale.setScalar(1); }
  echada(x) { // la que echó la persona: se ve caer adentro
    const id = x.d.id, h = this.medios.get(id), c = this.cosa; this.dibujar(x); this.caen.push({ id, h, k: 0, de: this.m.aLocal(x.pos, V()), rot: x.rot.clone(), cabe: Math.min(1, .055 / Math.max(...h)) }); this.juntadas.add(id); this.quitarItem(id); this.herramienta.userData.llenar(this.juntadas.size / this.lista.length); this.m.suena('agarrar');
  }
  cuadro(dt) {
    super.cuadro(dt); if (!this.activo) return; const antes = this.mano, c = this.cosa;
    for (let i = this.caen.length - 1; i >= 0; i--) { const o = this.caen[i]; o.k = Math.min(1, o.k + dt / .3); if (o.k >= 1) { this.regadas.ver(o.id, false); this.caen.splice(i, 1); continue; } const u = suave(o.k); this.mano = { d: { id: o.id }, rot: o.rot, s: 1 + (o.cabe - 1) * u, p: V(o.de.x + (c.l.x - o.de.x) * u, o.de.y + (c.l.y + this.hondo - o.de.y) * u, o.de.z + (c.l.z - o.de.z) * u) }; this.enMano(); } this.mano = antes;
    if (this.m.fase === 'pregunta' && this.pregunto > 0) this.vida.decir('ahora', .3);
  }
  *vuelve() { // si no le pasan la bolsa, vuelve a sentarse en la cama
    const { yo } = this; let t = 0; yo.mira = null; while (t < ESPERA) { t += yield; yo.mira = null; }
    estorba(this.estorbos()); if (!(yield* this.camina(BORDE_X, BORDE_Z, 0, .45))) return; yo.alLecho(this.m.lecho, false, BORDE_X);
  }
  completa() { this.m.fase = 'amarra'; this.m.cosas.moscas.irse(); } // sin basura, las moscas se van
  *amarra() { // la deja junto a la cama, la cierra y la nube se va
    const { yo, m } = this, { pieza, nube } = m.cosas;
    try {
      if (!this.dejado) { if (!this.cargada) yield* this.levanta(); estorba(this.estorbos()); yield* this.camina(this.final.x + .42, this.final.z, -Math.PI / 2); yield* this.deja(this.final.x, this.final.z); this.dejado = true; }
      if (!this.cerrada.visible) {
        const c = this.cosa, manos = (w, y) => { for (const [s, k] of [['I', 1], ['D', -1]]) { yo.alcanzar(s, V(Math.cos(yo.giro) * k * w, y - this.alto, -Math.sin(yo.giro) * k * w).add(c.pos)); yo.cierra[s] = .8; } }; let t = 0; yo.mira = c.pos;
        while (t < .5) { t += yield; manos(.17, .33); } t = 0;
        while (t < .55) { t += yield; const u = suave(t / .55); manos(.17 - .13 * u, .33 + .06 * u); this.abierta.scale.set(1 - .3 * u, 1 + .16 * u, 1 - .3 * u); } // junta la boca
        this.nudo(true); m.suena('agarrar'); t = 0; while (t < .4) { t += yield; const u = suave(t / .3); manos(.04 + .05 * u, .4); this.cerrada.scale.set(.66 + .34 * u, 1.1 - .1 * u, .66 + .34 * u); } this.cerrada.scale.setScalar(1);
        this.soltarBrazos();
      }
      if (!nube.va) { nube.irse(); pieza.ir({ sucio: .42, cortina: .45 }); m.alivia = 1; m.suena('comenzar'); } // lo mismo que en la imagen aprobada
      let t = 0; const arriba = V(); while (t < 1.6) { m.punto(nube.g.position.x, nube.g.position.y, nube.g.position.z, arriba); yo.mira = arriba; if (t > .5) m.cara = 'media'; t += yield; } // la mira irse
      m.fase = 'pregunta';
    } finally { yo.meta = null; this.soltarBrazos(); if (this.cargada) this.carga(); }
  }
  *pregunta() { // al medio, mirando a la persona, espera
    const { yo, vida, m } = this, hacia = () => Math.atan2(vida.ojos.x - yo.raiz.x, vida.ojos.z - yo.raiz.z), v = V();
    m.cara = 'media'; estorba(this.estorbos()); if (!this.pregunto) { m.punto(MEDIO.x, 0, MEDIO.z, v); yield* this.camina(MEDIO.x, MEDIO.z, Math.atan2(vida.ojos.x - v.x, vida.ojos.z - v.z) - m.giro, .5); this.pregunto = .001; m.suena('tomar'); }
    try {
      for (;;) {
        yo.mira = vida.ojos; const d = Math.atan2(Math.sin(hacia() - yo.giro), Math.cos(hacia() - yo.giro)); m.punto(MEDIO.x, 0, MEDIO.z, v); const lejos = Math.hypot(v.x - yo.raiz.x, v.z - yo.raiz.z); if (Math.abs(d) > .6 || lejos > .14 || (yo.meta && (Math.abs(d) > .1 || lejos > .06))) yo.meta = { x: v.x, z: v.z, giro: hacia(), vel: .5 }; else yo.meta = null; // si la pieza saltó de lugar o de tamaño, vuelve al medio
        const g = this.pregunto; if (g < 1.7) for (const [s, k] of [['I', 1], ['D', -1]]) { yo.alcanzar(s, V(Math.cos(yo.giro) * k * .25 + Math.sin(yo.giro) * .17, .43, -Math.sin(yo.giro) * k * .25 + Math.cos(yo.giro) * .17).add(yo.raiz)); } else this.soltarBrazos(); // abre las manos al preguntar
        this.pregunto += yield;
      }
    } finally { yo.meta = null; this.soltarBrazos(); }
  }
}
