// Registro técnico de cada partida: qué hicieron las manos, qué pasó con él y cómo rindió el visor. Queda solo en este PC (diario/partidas) y sirve para afinar el juego. Nada de voz, imágenes ni datos de personas.
// No decide nada: mira lo que ya pasó en cada cuadro y lo anota. Si algo falla aquí, el juego sigue igual.
import * as THREE from 'three';
const v = new THREE.Vector3(), n2 = x => x == null || !isFinite(x) ? null : Math.round(x * 100) / 100, n3 = x => x == null || !isFinite(x) ? null : Math.round(x * 1000) / 1000;
const CADA = 1 / 30, LARGO = 24; // el rastro de cada mano: 30 veces por segundo, los últimos 0,8 segundos

export class Registro {
  // mira(): { S, manos, gente, vida, fases() → { nombre: valor }, distancia(p en metros) → { el, cosa } en metros }
  constructor({ mira, enviar }) { Object.assign(this, { mira, enviar, id: null, cola: [], t: 0, manda: 0, antes: {}, m: [{}, {}], cuerpos: [], errores: 0 }); }
  partir(datos) { // al entrar al cuarto: una partida nueva, con su propio archivo
    const d = new Date(), dos = x => String(x).padStart(2, '0'); this.id = `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}_${dos(d.getHours())}-${dos(d.getMinutes())}-${dos(d.getSeconds())}`; this.t = 0; this.manda = 0; this.cola.length = 0; this.antes = {}; this.m = [{}, {}]; this.cuerpos = []; this.errores = 0; this.anota('parte', datos);
  }
  terminar(datos) { if (!this.id) return; this.anota('termina', datos); this.vaciar(true); this.id = null; }
  anota(e, datos) { if (this.id) this.cola.push({ t: n2(this.t), e, ...datos }); }
  fila(datos) { if (!this.id) return; const { manos } = this.mira(); this.anota('segundo', { ...datos, manos: manos.map(m => m.ok ? [m.src?.handedness === 'left' ? 'izq' : 'der', n2(m.abre), n3(m.junta), n2(m.vel), m.tiene ? m.modo : m.puno ? 'puño' : m.pinza ? 'dedos' : 'libre'] : null) }); }
  error(x) { if (this.errores++ < 20) this.anota('error', { que: String(x?.stack ?? x?.message ?? x).slice(0, 400) }); }
  vaciar(ya = false) { if (!this.id || !this.cola.length) return; const id = this.id; do { const filas = this.cola.splice(0, 40); this.enviar({ partida: id, filas }, ya).catch(() => { if (this.id === id && this.cola.length < 3000) this.cola.unshift(...filas); }); } while (ya && this.cola.length); } // si el PC no contesta, lo guarda y prueba después
  cuadro(dt) {
    if (!this.id) return; this.t += dt; if ((this.manda += dt) > 4 || this.cola.length > 60) { this.manda = 0; this.vaciar(); }
    const x = this.mira(), { manos, gente } = x;
    if ((this.lee = (this.lee ?? 0) - dt) <= 0) { this.lee = .1; const fases = x.fases(); for (const k in fases) if (fases[k] !== this.antes[k]) { if (k in this.antes) this.anota('cambia', { que: k, de: this.antes[k], a: fases[k] }); this.antes[k] = fases[k]; } } // diez veces por segundo: cada etapa, enojo, tablet, menú, apariencia…
    manos.forEach((m, i) => this.mano(m, this.m[i], dt, x)); gente.forEach((h, i) => this.cuerpo(h, this.cuerpos[i] ??= {}, dt, x));
  }
  que(m, { gente }) { return m.quien ? gente.indexOf(m.quien) > 0 ? 'otro' : 'el' : m.cosa ? m.cosa.id ?? m.cosa.tipo ?? 'cosa' : m.mueble ? m.mueble.q : null; }
  mano(m, a, dt, x) {
    const lado = a.lado = m.src?.handedness === 'left' ? 'izq' : m.src?.handedness === 'right' ? 'der' : a.lado ?? '?', S = x.S;
    // ---- el visor deja de ver la mano
    if (!m.ok) { a.ciega = (a.ciega ?? 0) + dt; a.rastro = []; a.intento = null; } else { if (a.ciega > .25 && a.vio) this.anota('mano perdida', { mano: lado, dura: n2(a.ciega), tenia: a.tenia }); a.ciega = 0; a.vio = true; }
    if (m.ok) { a.tenia = m.tiene ? this.que(m, x) : null; if ((a.reloj = (a.reloj ?? 0) + dt) >= CADA) { a.reloj = 0; const d = x.distancia(m.palma); (a.rastro ??= []).push([n2(m.abre), n3(m.junta), n2(m.vel), n3(Math.min(d.el, d.cosa, 1))]); if (a.rastro.length > LARGO) a.rastro.shift(); a.d = d; a.pico = Math.max(m.vel, (a.pico ?? 0) * .93); } }
    // ---- toma, suelta y lo que intentó sin lograrlo
    if (m.tiene && !a.tiene) { a.lleva = 0; a.q = this.que(m, x); a.modo = m.modo; a.cambios = 0; a.de = m.tiene; a.intento = null; this.anota('toma', { mano: lado, que: a.q, modo: m.modo, de: m.tiene, abre: n2(m.abre), junta: n3(m.junta), vel: n2(m.vel), rastro: a.rastro }); }
    if (m.tiene) { a.lleva += dt; if (m.modo !== a.modo) { a.modo = m.modo; a.cambios++; } a.cuerpo = m.quien ?? a.cuerpo; }
    if (!m.tiene && a.tiene) this.anota('suelta', { mano: lado, que: a.q, modo: a.modo, cambios: a.cambios, lleva: n2(a.lleva), perdida: !m.ok, sale: a.q === 'el' || a.q === 'otro' ? n2(this.rapidez(a.cuerpo) * S) : null, palma: !!a.cuerpo?.flota && (a.q === 'el' || a.q === 'otro'), rastro: a.rastro });
    if (m.ok && !m.tiene) { const p = !!m.pinza, u = !!m.puno; if ((p && !a.pinza) || (u && !a.puno)) { const d = a.d ?? x.distancia(m.palma); if (!m.menu && !m.da && Math.min(d.el, d.cosa) < .14) a.intento = { en: .35, modo: u && !a.puno ? 'puno' : 'pinza', vel: n2(m.vel), el: n3(d.el), cosa: n3(Math.min(d.cosa, 1)), abre: n2(m.abre), junta: n3(m.junta) }; }
      if (a.intento && (a.intento.en -= dt) <= 0) { const { en, ...i } = a.intento; a.intento = null; if (p || u) this.anota('no tomó', { mano: lado, ...i, rastro: a.rastro }); } } // cerró la mano o los dedos cerca de algo, los dejó cerrados y no lo tomó
    a.tiene = m.tiene; a.pinza = !!m.pinza; a.puno = !!m.puno;
  }
  rapidez(h) { if (!h) return 0; return v.copy(h.p.cadera.b.linvel()).length(); }
  cuerpo(h, a, dt, x) { // de pie a volando sin que nadie lo tomara: aquí se ven los golpes falsos
    const vuela = this.rapidez(h) * x.S, c = h.cadera, salto = a.p && a.p.distanceTo(c) > .3; (a.p ??= c.clone()).copy(c); if (salto) { a.cae = null; this.anota('aparece', { quien: h === x.gente[0] ? 'el' : 'otro' }); } else /* el juego lo cambió de lugar: no es un golpe */ if (a.e && h.estado === 'suelto' && a.e !== 'suelto') { const m = x.manos.filter(m => m.ok).map((m, i) => ({ mano: this.m[x.manos.indexOf(m)].lado, vel: n2(m.vel), pico: n2(this.m[x.manos.indexOf(m)].pico), d: n3(x.distancia(m.palma).el), dedos: m.bolas.filter((b, i) => b.on && (h.masCercano(b.a)?.d ?? 9) * x.S < .042).length, rastro: this.m[x.manos.indexOf(m)].rastro })).sort((p, q) => p.d - q.d)[0] ?? null; a.cae = { en: .7, de: a.e, max: 0, cerca: m }; }
    if (a.cae) { a.cae.max = Math.max(a.cae.max, vuela); if ((a.cae.en -= dt) <= 0) { const { en, max, ...c } = a.cae; this.anota('suelto', { quien: h === x.gente[0] ? 'el' : 'otro', max: n2(max), ...c }); a.cae = null; } } if (!!h.flota !== !!a.flota) this.anota('palma', { flota: !!h.flota, dura: a.flota ? n2(a.enPalma) : undefined }); a.enPalma = h.flota ? (a.flota ? a.enPalma + dt : 0) : 0; a.flota = !!h.flota; a.e = h.estado;
  }
}
