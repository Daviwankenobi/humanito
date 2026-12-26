// Mover cosas grandes con la mano durante el juego: la caja y la mochila siempre (con lo que tienen adentro) y la mesa solo después de apretar «Mover mesa» en el menú. Todo en "alturas de humanito".
import * as THREE from 'three';
import { G } from './cuerpo.js'; import { MESA, LETRERO } from './escuela.js'; import { PUESTO } from './utiles.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), HX = MESA.ancho / 2, HZ = MESA.fondo / 2, corto = a => Math.atan2(Math.sin(a), Math.cos(a));
const guino = (q, q0) => { const r = q.clone().multiply(q0.clone().invert()); return corto(2 * Math.atan2(r.y, r.w)); }; // cuánto giró la mano hacia los lados; inclinarla no cuenta
const SUELTA = 4, ESPERA = 25; // segundos que sigue lista para moverse: después de soltarla, y si nadie la toma

export class Mover {
  constructor({ R, mundo, mesa, utiles, suena, avisar }) {
    Object.assign(this, { R, mundo, mesa, utiles, suena, avisar, activo: false, queda: 0, t: 0, mangos: new Set() });
    const luz = (a, f) => { const c = document.createElement('canvas'); c.width = 256; c.height = 160; const x = c.getContext('2d'); x.strokeStyle = '#fff'; x.shadowColor = '#fff'; x.shadowBlur = 14; x.lineWidth = 9; x.beginPath(); x.roundRect(20, 20, 216, 120, 26); x.stroke(); const m = new THREE.Mesh(new THREE.PlaneGeometry(a, f).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false })); m.visible = false; m.position.y = .008; return m; };
    this.luz = luz(MESA.ancho + .42, MESA.fondo + .36); mesa.m.add(this.luz); // el borde de luz en el piso: amarillo si puede quedar ahí, rojo si algo estorba
  }
  // ---- «Mover mesa»
  empezar() { if (!this.mesa.hay) return; this.activo = true; this.queda = ESPERA; this.avisar('mover'); }
  terminar() { this.activo = false; this.luz.visible = false; for (const m of [...this.mangos]) m.soltar(true); }
  // ---- qué hay al alcance de la mano: { q, d } con q 'mesa', 'mochila' o 'caja', y d la distancia
  asir(p) {
    const { mesa, utiles } = this; if (!mesa.hay || mesa.g < 1) return null; const [a, b] = mesa.local(p.x, p.z), y = p.y - mesa.y; let k = null;
    if (this.activo && !mesa.llevada) { const d = Math.hypot(Math.max(0, Math.abs(a) - HX), Math.max(0, Math.abs(b) - HZ), Math.max(0, y - MESA.alto - .06, MESA.alto - .12 - y)); if (d < .12) return { q: 'mesa', d: Math.max(0, d) }; }
    for (const n in utiles.guarda) { const g = utiles.guarda[n]; if (g.llevada || g.ocupada) continue; const [x, z0] = utiles.en(g, a, b), z = z0 - g.dz, h = y - g.y, asa = n === 'mochila' && Math.abs(x) < .08 && z < -.05 ? .05 : 0, fx = Math.abs(x) - g.hx, fz = Math.abs(z) - g.hz, fy = Math.max(0, h - g.alto - asa, -h), d = fx > 0 || fz > 0 ? Math.hypot(Math.max(0, fx), Math.max(0, fz), fy) : Math.hypot(Math.min(-fx, -fz), fy); if (!k || d < k.d) k = { q: n, d }; } // adentro cuenta la distancia a la pared más cercana
    return k;
  }
  rayo(o, d, max) { // lo primero que toca el rayo: { q, t, arriba }; arriba: entra por la boca, así que lo de adentro va primero
    const { mesa, utiles } = this; if (!mesa.hay || mesa.g < 1) return null; let k = null; const prueba = (q, x, z, giro, y, [x0, x1], [y0, y1], [z0, z1]) => {
      const c = Math.cos(giro), s = Math.sin(giro), px = o.x - x, pz = o.z - z, O = [px * c - pz * s, o.y - y, px * s + pz * c], D = [d.x * c - d.z * s, d.y, d.x * s + d.z * c]; let t0 = 0, t1 = max, eje = -1; for (const [i, lo, hi] of [[0, x0, x1], [1, y0, y1], [2, z0, z1]]) { if (Math.abs(D[i]) < 1e-6) { if (O[i] < lo || O[i] > hi) return; continue; } let u = (lo - O[i]) / D[i], v = (hi - O[i]) / D[i]; if (u > v) [u, v] = [v, u]; if (u > t0) { t0 = u; eje = i; } t1 = Math.min(t1, v); if (t0 > t1) return; }
      if (eje >= 0 && (!k || t0 < k.t)) k = { q, t: t0, arriba: eje === 1 }; };
    if (this.activo && !mesa.llevada) prueba('mesa', mesa.x, mesa.z, mesa.giro, mesa.y, [-HX, HX], [0, utiles.etapa === 1 ? LETRERO.abajo + LETRERO.alto : MESA.alto], [-HZ - (utiles.etapa === 1 ? mesa.h.atras : 0), HZ]);
    if (!k) for (const n in utiles.guarda) { const g = utiles.guarda[n], p = utiles.mundo(g); if (!g.llevada && !g.ocupada) prueba(n, p.x, p.z, p.giro, p.y, [-g.hx, g.hx], [0, g.alto], [g.dz - g.hz, g.dz + g.hz]); }
    if (k) { const h = this.mundo.castRay(new this.R.Ray(o, d), k.t, true, undefined, G.rayoCuarto, undefined, mesa.cuerpo ?? undefined); if (h && h.timeOfImpact < k.t - .1) return null; } return k; // detrás de una pared no
  }
  // ---- tomarla. Devuelve un mango: llevar(p, giro) mientras la mano la tiene y soltar() al abrirla
  tomar(q, p, giro, lejos = false) {
    const { mesa, utiles } = this, g = q === 'mesa' ? null : utiles.guarda[q], en = g ? utiles.mundo(g) : Object.assign(V(mesa.x, mesa.y, mesa.z), { giro: mesa.giro }); if (g?.llevada || g?.ocupada || !g && mesa.llevada) return null;
    const m = { q, g, viva: true, lejos, p: p.clone(), giro0: giro.clone(), va: 0, des: V().copy(en).sub(p), g0: en.giro, y0: p.y, bien: { x: en.x, y: en.y, z: en.z, giro: en.giro }, llevar: (p, giro) => { m.p.copy(p); m.va = guino(giro, m.giro0); }, soltar: ya => this.soltar(m, ya) }; m.ahora = { ...m.bien }; this.mangos.add(m); this.suena('bote', 3);
    if (g) { g.llevada = true; g.puesta = false; for (const c of g.col) c.setEnabled(false); return m; }
    this.avisar(null); mesa.llevada = true; mesa.vida.cancelar(); if (mesa.yo.raiz.y > mesa.y + .2 && mesa.falta(mesa.yo.raiz.x, mesa.yo.raiz.z) < .1) mesa.apartar(1, true); m.L = utiles.tomar(); for (const [c, u] of m.L) if (u) c.b.setEnabled(false); mesa.cuerpo.setEnabled(false); return m; // lo que tiene encima va quieto, pegado a ella
  }
  piso(x, y, z) { const h = this.mundo.castRayAndGetNormal(new this.R.Ray({ x, y, z }, { x: 0, y: -1, z: 0 }), 12, true, undefined, G.rayoCuarto, undefined, this.mesa.cuerpo ?? undefined); return h && h.normal.y > .9 ? y - h.timeOfImpact : null; }
  pasa(a, b) { const d = V(b.x - a.x, 0, b.z - a.z), l = d.length(); return l < 1e-4 || !this.mundo.castRay(new this.R.Ray({ x: a.x, y: Math.max(a.y, b.y) + .5, z: a.z }, d.divideScalar(l)), l, true, undefined, G.rayoCuarto, undefined, this.mesa.cuerpo ?? undefined); } // no se salta una pared
  meta(m) { const c = Math.cos(m.va), s = Math.sin(m.va), { x, y, z } = m.des; return { x: m.p.x + x * c + z * s, y: m.p.y + y, z: m.p.z + z * c - x * s, giro: m.g0 + m.va }; } // gira alrededor de la mano
  llevarMesa(m, dt) {
    const { mesa, utiles } = this, k = 1 - Math.exp(-dt * 12), f = this.meta(m), de = { x: mesa.x, y: mesa.y, z: mesa.z, giro: mesa.giro }, n = { x: de.x + (f.x - de.x) * k, z: de.z + (f.z - de.z) * k, giro: de.giro + corto(f.giro - de.giro) * k }, mal = !mesa.puede(de), alto = Math.max(mesa.y + .3, m.lejos ? -99 : m.p.y + .1);
    m.choca = true; for (const q of [n, { ...n, giro: de.giro }, { ...n, z: de.z, giro: de.giro }, { ...n, x: de.x, giro: de.giro }, { ...n, x: de.x, z: de.z }]) { const y = this.piso(q.x, alto, q.z); if (y === null) continue; q.y = y; if (!mesa.puede(q) || !mal && !this.pasa(de, q)) continue; m.choca = q !== n; // si algo estorba, se desliza por el lado
      const S = utiles.sueltas().map(g => [g, utiles.mundo(g)]); mesa.x = q.x; mesa.z = q.z; mesa.y = mesa.yBien = q.y; mesa.giro = corto(q.giro); mesa.colocar(); for (const [g, p] of S) utiles.llevar(g, p.x, p.y, p.z, p.giro); utiles.poner(m.L); break; }
  }
  // ¿la caja o la mochila puede quedar en q? Sobre un piso parejo, sin tocar paredes, muebles, la mesa, la otra ni a él
  cabe(m, q) {
    const { mesa, utiles } = this, { g } = m, c = Math.cos(q.giro), s = Math.sin(q.giro), en = (x, z) => [q.x + x * c + z * s, q.z + z * c - x * s];
    for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const [x, z] = en(a * g.hx, b * g.hz + g.dz), h = mesa.piso(x, q.y + .25, z); if (h === null || Math.abs(h - q.y) > .05 || !mesa.dentro(x, z)) return false; for (const o of Object.values(utiles.guarda)) { if (o === g) continue; const [u, w] = utiles.en(o, ...mesa.local(x, z)); if (Math.abs(q.y - mesa.y - o.y) < .4 && Math.abs(u) < o.hx + .02 && Math.abs(w - o.dz) < o.hz + .02) return false; } }
    for (const o of Object.values(utiles.guarda)) if (o !== g && Math.abs(q.y - mesa.y - o.y) < .4) { const w = utiles.mundo(o); if (Math.hypot(w.x - q.x, w.z - q.z) < Math.min(g.hx, g.hz) + Math.min(o.hx, o.hz)) return false; }
    if (Math.abs(q.y - mesa.y) < .4 && mesa.pisa(g, q, { a0: -HX, a1: HX, b0: -HZ - utiles.tras2, b1: HZ })) return false; const [x, z] = en(0, g.dz), yo = mesa.yo; if (yo.estado !== 'tomado' && Math.abs(yo.raiz.y - q.y) < .5 && Math.hypot(yo.raiz.x - x, yo.raiz.z - z) < Math.hypot(g.hx, g.hz) * .8 + .14) return false;
    return !this.mundo.intersectionWithShape({ x, y: q.y + .05 + g.alto / 2, z }, { x: 0, y: Math.sin(q.giro / 2), z: 0, w: Math.cos(q.giro / 2) }, new this.R.Cuboid(g.hx, g.alto / 2, g.hz), undefined, G.rayoCuarto, undefined, mesa.cuerpo ?? undefined);
  }
  llevarGuarda(m, dt) {
    const { utiles } = this, k = 1 - Math.exp(-dt * 18), f = this.meta(m), a = m.ahora; a.x += (f.x - a.x) * k; a.z += (f.z - a.z) * k; a.giro += corto(f.giro - a.giro) * k; const s = this.piso(a.x, Math.max(f.y, a.y) + .3, a.z); a.y += (Math.max(f.y, s ?? f.y) - a.y) * k; // sigue a la mano, pero no se hunde en el piso
    if (s !== null) { const q = { x: a.x, y: s, z: a.z, giro: a.giro }; if (this.cabe(m, q) && this.pasa(m.bien, q)) m.bien = q; } utiles.llevar(m.g, a.x, a.y, a.z, a.giro);
  }
  soltar(m, ya) {
    if (!m.viva) return; m.viva = false; if (m.g) { this.encajar(m); if (ya) return this.dejar(m); m.cae = 0; m.de = { ...m.ahora }; return; } // baja sola hasta el último lugar donde cabe
    this.mangos.delete(m); const { mesa } = this; mesa.llevada = false; mesa.movida = true; for (const [c, u] of m.L) if (u && c.en === 'mundo') { c.b.setEnabled(true); c.b.setLinvel(V(), true); c.b.setAngvel(V(), true); } if (!mesa.hay) return; this.rehacer(); this.queda = SUELTA; this.suena('bote', 4);
    if (mesa.yo.estado !== 'tomado' && Math.abs(mesa.yo.raiz.y - mesa.y) < .3 && mesa.falta(mesa.yo.raiz.x, mesa.yo.raiz.z) < .1) mesa.apartar(1, true); // quedó encima de él: pasa al lado
  }
  encajar(m) { // la silla soltada sobre su círculo, o cerca, queda sola en su lugar y derecha: detrás de la mesa, frente al cuaderno
    const { mesa, utiles } = this; if (m.g !== utiles.guarda.silla || !utiles.enPuesto(m.g)) return; const p = mesa.punto(PUESTO.a, PUESTO.b), q = { x: p.x, y: mesa.y, z: p.z, giro: mesa.giro + PUESTO.giro }; if (this.cabe(m, q)) { m.bien = q; m.encaja = true; }
  }
  dejar(m) { this.mangos.delete(m); const { g, bien: b } = m, { mesa, utiles } = this; g.llevada = false; if (!mesa.hay) return; g.puesta = !!m.encaja; g.suelta = !g.puesta; /* en su lugar va con la mesa, como la mochila al comienzo */ if (g.puesta) { Object.assign(g, PUESTO, { y: 0 }); utiles.colocar(g); } else utiles.llevar(g, b.x, b.y, b.z, b.giro); this.rehacer(); this.suena('bote', 4); }
  rehacer() { const { mesa } = this; this.utiles.bordes(); mesa.soltar(); mesa.armar(); mesa.colocar(); } // los choques, en su lugar nuevo
  cuadro(dt) {
    this.t += dt; const { mesa } = this; if (!mesa.hay) { if (this.activo || this.mangos.size) this.terminar(); return; }
    for (const m of [...this.mangos]) {
      if (!m.g) { for (const [c, u] of m.L) if (u && c.en !== 'mundo') { c.b.setEnabled(true); m.L.delete(c); } this.llevarMesa(m, dt); continue; }
      if (m.viva) { this.llevarGuarda(m, dt); continue; } const k = m.cae = Math.min(1, m.cae + dt * 4), s = k * k * (3 - 2 * k), { de, bien: b } = m; this.utiles.llevar(m.g, de.x + (b.x - de.x) * s, de.y + (b.y - de.y) * s, de.z + (b.z - de.z) * s, de.giro + corto(b.giro - de.giro) * s); if (k === 1) this.dejar(m);
    }
    if (this.activo) { if (!mesa.llevada && (this.queda -= dt) <= 0) { this.activo = false; this.avisar(null); } const choca = [...this.mangos].some(m => !m.g && m.choca); this.luz.material.color.set(choca ? '#ff5a3c' : '#ffcf4a'); this.luz.material.opacity = mesa.llevada ? 1 : .65 + Math.sin(this.t * 5) * .3; } this.luz.visible = this.activo;
  }
}
