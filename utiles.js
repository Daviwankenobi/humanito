// Lo que acompaña a la mesa en el juego: el letrero atrás, la mochila y la caja de juguetes a los lados, y las cosas desordenadas que se toman con la mano. Todo en "alturas de humanito".
import * as THREE from 'three';
import { MESA, MOCHILA, LETRERO, DESORDEN, letrero, mochila, caja } from './escuela.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), ARRIBA = V(0, 1, 0), HX = MESA.ancho / 2, HZ = MESA.fondo / 2;
const CAJA = { ancho: .42, alto: .2, fondo: .3 }, PIE = .16; // PIE: lo que ocupa el letrero hacia atrás, con lugar para que el pelo no lo atraviese
// a, b y giro en la mesa (ver mesa.punto): su lugar de siempre y, si ahí no cabe, los otros
const LUGARES = { mochila: [[.97, .09, -.3], [-.97, .09, .3], [.9, .8, -.5], [-.9, .8, .5]], caja: [[-.92, .09, .15], [.92, .09, -.15], [-.9, .8, .4], [.9, .8, -.4], [0, .8, 0]] };
const SIN_EL = (32 << 16) | 8 | 16 | 32; // choca con las cosas y las manos, no con él
const LADO = 1.2, huella = (lado, atras) => ({ a0: -lado, a1: lado, b0: -HZ - atras - PIE, b1: HZ, lado, atras });

export class Utiles {
  constructor({ R, vida, mesa, suena }) {
    Object.assign(this, { R, vida, mesa, suena, cosas: [], cola: [], espera: 0, revisa: 0, van: null });
    this.huellas = [{ h: huella(LADO, LETRERO.atras), aires: [.35, 0] }, { h: huella(LADO, .14), aires: [.12, 0] }, { h: huella(HX, .14), aires: [.12, 0] }]; // de la más holgada a la más apretada
    this.letrero = letrero(); this.guarda = { mochila: { m: mochila(), a: 0, b: 0, giro: 0, hx: MOCHILA.ancho / 2, hz: MOCHILA.fondo / 2, alto: .366, pared: .01 }, caja: { m: caja(), a: 0, b: 0, giro: 0, hx: CAJA.ancho / 2, hz: CAJA.fondo / 2, alto: CAJA.alto, pared: .01 } };
    mesa.m.add(this.letrero, this.guarda.mochila.m, this.guarda.caja.m); mesa.lleva = this; vida.vanConLaMesa = () => this.van = this.tomar();
    this.moldes = DESORDEN.map(d => { const m = d.hacer(), [x, y, z] = m.userData.medio, g = new THREE.Group(), pantalla = m.userData.pantalla; m.geometry.translate(0, -y, 0); g.userData.propio = true; if (pantalla) { pantalla.position.y -= y; g.add(pantalla); g.userData.pantalla = pantalla; } return { ...d, m: g, malla: m, medio: [x, y, z] }; }); // se hacen una sola vez y se reusan en cada juego
    // todas se dibujan de una sola vez: en el visor manda el procesador, y cada dibujo cuesta
    const l = this.lote = new THREE.BatchedMesh(this.moldes.length, this.moldes.reduce((s, d) => s + d.malla.geometry.attributes.position.count, 0), 0, this.moldes[0].malla.material.clone()); l.castShadow = l.receiveShadow = true; l.frustumCulled = l.perObjectFrustumCulled = l.sortObjects = false; for (const d of this.moldes) { d.n = l.addInstance(l.addGeometry(d.malla.geometry)); l.setVisibleAt(d.n, false); } l.visible = false; vida.capa.add(l);
    this.alto = Object.fromEntries(this.moldes.map(d => [d.id, d.medio[1] * 2]));
  }
  // ---- dónde va cada cosa grande, según el lugar de la mesa
  lugares(k = 1) { // null: no caben
    if (this.mesa.h.lado > HX) return { mochila: LUGARES.mochila[0], caja: LUGARES.caja[0] }; // ya se midió con todo a su alrededor
    for (const m of LUGARES.mochila) { if (!this.hueco(this.guarda.mochila, m, k)) continue; const c = LUGARES.caja.find(c => Math.hypot(c[0] - m[0], c[1] - m[1]) > .55 && this.hueco(this.guarda.caja, c, k)); if (c) return { mochila: m, caja: c }; } return null;
  }
  acomodar(k = 1) {
    const { mesa } = this, L = this.lugares(k), h = { ...mesa.h }; this.letrero.position.set(0, 0, -HZ - h.atras);
    for (const n in this.guarda) { const g = this.guarda[n], [a, b, giro] = L[n]; Object.assign(g, { a, b, giro }); g.m.position.set(a, 0, b); g.m.rotation.y = giro; if (b < HZ) h[a > 0 ? 'a1' : 'a0'] = Math.sign(a) * LADO; } mesa.h = h; // él rodea también lo que quedó a los lados
  }
  hueco(g, [a, b], k) { // ¿cabe ahí, en el mismo piso y sin una pared ni un mueble encima?
    const { mesa, R } = this, p = mesa.punto(a * k, b * k), r = Math.hypot(g.hx, g.hz) * k; for (const [x, z] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) { const h = mesa.piso(p.x + x, mesa.y + .25, p.z + z); if (h === null || Math.abs(h - mesa.y) > .06 || !mesa.dentro(p.x + x, p.z + z)) return false; }
    return mesa.holgado(p.x, p.z, k) && !mesa.oculto(p.x, p.z);
  }
  armar(cuerpo, grupo) { // son firmes, como la mesa. La mochila y la caja son huecas: lo que cae adentro se queda adentro
    const { R, mesa } = this, pieza = (a, h, f, x, y, z, q = Q()) => mesa.mundo.createCollider(R.ColliderDesc.cuboid(a, h, f).setTranslation(x, y, z).setRotation(q).setFriction(1).setCollisionGroups(grupo), cuerpo);
    const { ancho, alto, abajo, inclina } = LETRERO, z0 = this.letrero.position.z; this.grupo = grupo; this.firme = true; this.tablero = [pieza(ancho / 2, alto / 2, .02, 0, abajo + alto / 2, z0, Q().setFromAxisAngle(V(1, 0, 0), -inclina)), ...[-1, 1].map(s => pieza(.028, abajo / 2, .028, s * (ancho / 2 - .2), abajo / 2, z0 - .052))];
    for (const n in this.guarda) { const { a, b, giro, hx, hz, alto, pared: w } = this.guarda[n], q = Q().setFromAxisAngle(ARRIBA, giro), en = (x, y, z, ...m) => { const p = V(x, y, z).applyQuaternion(q); pieza(...m, p.x + a, p.y, p.z + b, q); }; en(0, .014, 0, hx, .014, hz); for (const s of [-1, 1]) { en(s * (hx - w), alto / 2, 0, w, alto / 2, hz); en(0, alto / 2, s * (hz - w), hx, alto / 2, w); } }
  }
  // ---- las cosas sueltas
  sacar() { this.quitar(); this.cola = [...this.moldes]; this.espera = 0; } // aparecen de a una cuando la mesa ya está puesta
  quitar() { this.cola = []; this.van = null; for (const c of this.cosas) { this.vida.quitar(c); this.lote.setVisibleAt(c.molde.n, false); } this.cosas = []; this.lote.visible = false; }
  dibujar() { const { lote: l } = this; for (const c of this.cosas) { const { position: p, quaternion: q, scale: s } = c.m, u = c.vista ??= { p: V(), q: Q(), s: 0 }; if (u.p.equals(p) && u.q.equals(q) && u.s === s.x) continue; if (!u.s) { l.setVisibleAt(c.molde.n, true); l.visible = true; } u.p.copy(p); u.q.copy(q); u.s = s.x; c.m.updateMatrix(); l.setMatrixAt(c.molde.n, c.m.matrix); } } // solo se toca lo que se movió
  sitio(d) { return this.mesa.punto(d.a, d.b).add(V(0, d.medio[1] + (d.sobre ? this.alto[d.sobre] : 0) + .012, 0)); }
  crear(d) {
    const { R, vida, mesa } = this, c = vida.crear('util', this.sitio(d), 'mundo', { m: d.m, medio: d.medio, duerme: true, col: [R.ColliderDesc.cuboid(...d.medio)], perdida: () => this.volver(c) }); Object.assign(c, { id: d.id, clase: d.tipo, molde: d, fuera: 0 }); c.rot.setFromAxisAngle(ARRIBA, mesa.giro + d.giro); c.b.setRotation(c.rot, true); this.cosas.push(c); return c;
  }
  volver(c) { const p = this.sitio(c.molde); p.y += .12; c.rot.setFromAxisAngle(ARRIBA, this.mesa.giro + c.molde.giro); c.pos.copy(p); c.b.setTranslation(p, true); c.b.setRotation(c.rot, true); c.b.setLinvel(V(), true); c.b.setAngvel(V(), true); c.fuera = 0; c.escala = .01; } // se perdió: reaparece en la mesa
  donde(c) { // en qué está: 'mesa', 'mochila', 'caja', 'mano' o nada (el piso u otra parte)
    const { mesa } = this; if (c.en !== 'mundo') return c.en === 'tuya' ? 'mano' : null; const [a, b] = mesa.local(c.pos.x, c.pos.z), y = c.pos.y - mesa.y;
    for (const n in this.guarda) { const g = this.guarda[n], [x, z] = this.en(g, a, b); if (Math.abs(x) < g.hx && Math.abs(z) < g.hz && y > 0 && y < g.alto + .12) return n; }
    return Math.abs(a) < HX + .02 && Math.abs(b) < HZ + .02 && y > MESA.alto - .02 && y < MESA.alto + .5 ? 'mesa' : null;
  }
  en(g, a, b) { const c = Math.cos(g.giro), s = Math.sin(g.giro), x = a - g.a, z = b - g.b; return [x * c - z * s, x * s + z * c]; }
  // ---- lo que está en la mesa, en la mochila o en la caja se mueve con ellas: se anota su lugar y después se repone
  tomar() {
    const L = new Map(), { mesa } = this; if (!mesa.hay) return L; for (const c of this.cosas) { const n = this.donde(c); if (!n || n === 'mano') continue; const g = this.guarda[n], [a, b] = mesa.local(c.pos.x, c.pos.z), [x, z] = g ? this.en(g, a, b) : [a, b]; L.set(c, { g, x, z, y: c.pos.y - mesa.y, q: Q().setFromAxisAngle(ARRIBA, -mesa.giro - (g?.giro ?? 0)).multiply(c.rot) }); } return L;
  }
  poner(L) {
    const { mesa } = this; if (!L || !mesa.hay) return; for (const [c, { g, x, z, y, q }] of L) { if (c.en !== 'mundo') continue; const s = Math.sin(g?.giro ?? 0), k = Math.cos(g?.giro ?? 0), a = g ? g.a + x * k + z * s : x, b = g ? g.b - x * s + z * k : z; c.pos.copy(mesa.punto(a, b)).setY(mesa.y + y); c.rot.setFromAxisAngle(ARRIBA, mesa.giro + (g?.giro ?? 0)).multiply(q); c.b.setTranslation(c.pos, true); c.b.setRotation(c.rot, true); }
  }
  trasCrecer() { this.poner(this.van); this.van = null; }
  mudar(M) { // el visor recentró la pieza: todas siguen en su lugar real
    const q = Q().setFromAxisAngle(ARRIBA, Math.atan2(M.elements[8], M.elements[10])); for (const c of this.cosas) { c.pos.applyMatrix4(M); c.rot.premultiply(q); c.va.applyMatrix4(M); c.b.setTranslation(c.pos, true); c.b.setRotation(c.rot, true); }
  }
  // lo que queda atravesado en la boca de la mochila se acomoda solo y cae adentro
  meter(dt) {
    const g = this.guarda.mochila, { mesa } = this; for (const c of this.cosas) {
      if (c.en !== 'mundo') { c.entra = null; c.boca = c.veces = 0; continue; }
      if (c.entra) { const e = c.entra, k = e.t = Math.min(1, e.t + dt * 5); c.pos.lerpVectors(e.p, e.a, k); c.rot.slerpQuaternions(e.q, e.r, k); c.b.setTranslation(c.pos, true); c.b.setRotation(c.rot, true); c.b.setLinvel(V(), true); c.b.setAngvel(V(), true); if (k === 1) c.entra = null; continue; }
      if (c.pos.y - mesa.y < g.alto - .06 || (c.veces ?? 0) > 1 || this.donde(c) !== 'mochila' || V().copy(c.b.linvel()).length() > 1) { c.boca = 0; continue; } if ((c.boca = (c.boca ?? 0) + dt) < .15) continue;
      const [x, y, z] = c.medio, largo = z > x, angosto = Math.min(x, z), r = Q().setFromAxisAngle(ARRIBA, mesa.giro + g.giro + (largo ? Math.PI / 2 : 0)), parado = angosto * 2 > .18; if (parado) r.multiply(Q().setFromAxisAngle(largo ? V(0, 0, 1) : V(1, 0, 0), Math.PI / 2)); // a lo ancho de la mochila; lo que es muy grande entra de canto
      c.entra = { t: 0, p: c.pos.clone(), q: c.rot.clone(), a: mesa.punto(g.a, g.b).setY(mesa.y + g.alto + (parado ? angosto : y) - .02), r }; c.boca = 0; c.veces = (c.veces ?? 0) + 1;
    }
  }
  // ---- cada cuadro
  cuadro(dt) {
    const { mesa } = this; if (!mesa.hay) return; this.meter(dt); this.dibujar(); const firme = ['suelto', 'tomado'].includes(mesa.yo.estado) && mesa.colgado < .6 && mesa.tumbado < 2.5; if (firme !== this.firme) { this.firme = firme; for (const p of this.tablero) p.setCollisionGroups(firme ? this.grupo : SIN_EL); } // el letrero lo frena si lo lanzas, pero no lo deja atrapado entre él y la mesa
    if (this.cola.length && mesa.g >= 1 && (this.espera -= dt) <= 0) { this.espera = .07; this.crear(this.cola.shift()); this.suena('bote', 2); }
    if ((this.revisa -= dt) > 0) return; this.revisa = .5; for (const c of this.cosas) { const v = c.b.linvel(), mal = c.en === 'mundo' && (c.pos.y < mesa.y - .5 || (Math.hypot(v.x, v.y, v.z) < .5 && !this.donde(c) && (!mesa.dentro(c.pos.x, c.pos.z) || mesa.oculto(c.pos.x, c.pos.z) && this.tras(c)))); c.fuera = mal ? c.fuera + .5 : 0; if (c.fuera > 2) this.volver(c); } // quedó fuera de la pieza o detrás de una pared
  }
  tras(c) { const { mesa } = this, o = V(mesa.x, mesa.y + .8, mesa.z), d = c.pos.clone().sub(o), l = d.length(); return l > .1 && !!mesa.mundo.castRay(new this.R.Ray(o, d.divideScalar(l)), l - .1, true, undefined, (256 << 16) | 8, undefined, mesa.cuerpo ?? undefined); } // tampoco se ve desde la mesa
}
