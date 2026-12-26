// Lo que acompaña a la mesa en el juego: el letrero atrás, la mochila y la caja de juguetes a los lados, y las cosas desordenadas que se toman con la mano. Todo en "alturas de humanito".
import * as THREE from 'three';
import { MESA, MOCHILA, LETRERO, LETRERO2, FRASE2, SILLA, ABIERTO, letrero, mochila, silla, cuadernoAbierto } from './escuela.js'; import { CAJA, caja, DESORDEN, ORDEN_CAJA, ORDEN_MOCHILA } from './objetos.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), ARRIBA = V(0, 1, 0), HX = MESA.ancho / 2, HZ = MESA.fondo / 2;
const TIRADA = 3.5; // segundos que una cosa puede quedar tirada en el piso
const PIE = .16; // PIE: lo que ocupa el letrero hacia atrás, con lugar para que el pelo no lo atraviese
// a, b y giro en la mesa (ver mesa.punto): su lugar de siempre y, si ahí no cabe, los otros
const LUGARES = { mochila: [[.97, .09, -.3], [-.97, .09, .3], [.9, .8, -.5], [-.9, .8, .5]], caja: [[-1, .11, .15], [1, .11, -.15], [-.9, .84, .3], [.9, .84, -.3], [0, .84, 0]], silla: [[-.98, -.02, .45], [.98, -.02, -.45], [-.9, .8, .5], [.9, .8, -.5], [0, .84, 0]] };
const SIN_EL = (32 << 16) | 8 | 16 | 32; // choca con las cosas y las manos, no con él
// etapa 2 (hacer la tarea): quedan la tablet y un lápiz, guardado en la mochila; a, b y giro son su lugar en la mesa, lejos del cuaderno abierto
const TAREA = { tablet: { a: .42, b: .1, giro: -.15 }, lapiz4: { a: -.42, b: -.02, giro: .3, guardado: 'mochila' } };
export const CUADERNO = { a: 0, b: .18 }; // va hacia el lado de la silla y mirando para allá
export const PUESTO = { a: 0, b: .5, giro: Math.PI }; // etapa 2: dónde va la silla, por delante de la mesa: él queda sentado frente al cartel (David, 26/12)
const LADO = { mochila: 1.2, caja: 1.34, silla: 1.2 }, huella = (lado, atras, otro = 'caja') => ({ a0: lado > HX ? -LADO[otro] : -lado, a1: lado, b0: -HZ - atras - PIE, b1: HZ, lado, atras });

export class Utiles {
  constructor({ R, vida, mesa, suena }) {
    Object.assign(this, { R, vida, mesa, suena, cosas: [], cola: [], espera: 0, revisa: 0, van: null });
    const H = (lado, atras, aire, otro) => ({ h: huella(lado, atras, otro), aires: [aire, 0] }); this.etapas = { 1: { huellas: [H(LADO.mochila, LETRERO.atras, .35), H(LADO.mochila, .14, .12), H(HX, .14, .12)] }, 2: { huellas: [H(LADO.mochila, LETRERO2.atras, .35, 'silla'), H(LADO.mochila, .15, .12, 'silla'), H(HX, .15, .12, 'silla')] } }; // de la más holgada a la más apretada. En la etapa 2 atrás tiene que caber la silla: en la apretada el letrero va colgado, sin patas, para que él pase
    this.letreros = { 1: letrero(), 2: letrero(FRASE2, LETRERO2) }; this.letrero = this.letreros[1]; this.cuaderno = cuadernoAbierto(); this.cuaderno.position.set(CUADERNO.a, MESA.alto, CUADERNO.b); const si = silla(), [sx, sy, sz] = si.userData.medio; this.grandes = { mochila: { m: mochila(), a: 0, b: 0, y: 0, giro: 0, hx: MOCHILA.ancho / 2, hz: MOCHILA.fondo / 2, dz: .028, alto: .366, pared: .01, col: [] }, caja: { m: caja(), a: 0, b: 0, y: 0, giro: 0, hx: CAJA.ancho / 2, hz: CAJA.fondo / 2, dz: 0, alto: CAJA.alto, pared: .01, col: [] }, silla: { m: si, a: 0, b: 0, y: 0, giro: 0, hx: sx, hz: sz, dz: 0, alto: sy * 2, firme: true, col: [] } }; // firme: no se guarda nada adentro. dz: el hueco de la mochila no queda al centro del modelo, por los tirantes. y: cuánto más arriba que el piso de la mesa
    mesa.m.add(...Object.values(this.letreros), this.cuaderno, ...Object.values(this.grandes).map(g => g.m)); mesa.lleva = this; vida.vanConLaMesa = () => this.van = this.tomar();
    this.moldes = DESORDEN.map(d => { const m = d.hacer(), [x, y, z] = m.userData.medio, g = new THREE.Group(), pantalla = m.userData.pantalla; m.geometry.translate(0, -y, 0); g.userData.propio = true; if (pantalla) { pantalla.position.y -= y; g.add(pantalla); g.userData.pantalla = pantalla; } return { ...d, m: g, malla: m, medio: [x, y, z] }; }); // se hacen una sola vez y se reusan en cada juego
    // todas se dibujan de una sola vez: en el visor manda el procesador, y cada dibujo cuesta
    const l = this.lote = new THREE.BatchedMesh(this.moldes.length, this.moldes.reduce((s, d) => s + d.malla.geometry.attributes.position.count, 0), 0, this.moldes[0].malla.material.clone()); l.castShadow = l.receiveShadow = true; l.frustumCulled = l.perObjectFrustumCulled = l.sortObjects = false; for (const d of this.moldes) { d.n = l.addInstance(l.addGeometry(d.malla.geometry)); l.setVisibleAt(d.n, false); } l.visible = false; vida.capa.add(l);
    // el lugar propio de cada cosa guardada, desde el centro del piso de la caja o de la mochila
    this.lugar = {}; for (const [n, O] of [['caja', ORDEN_CAJA], ['mochila', ORDEN_MOCHILA]]) for (const id in O) { const { p, r } = O[id], d = this.moldes.find(d => d.id === id); this.lugar[id] = { n, p: V(p[0], p[1] + (n === 'caja' ? d.medio[1] : 0), p[2] + this.grandes[n].dz), q: Q().setFromEuler(new THREE.Euler(...r)) }; }
    this.alto = Object.fromEntries(this.moldes.map(d => [d.id, d.medio[1] * 2]));
    this.etapas[1].moldes = this.moldes; this.etapas[2].moldes = this.moldes.filter(d => d.id in TAREA).map(d => ({ ...d, sobre: undefined, ...TAREA[d.id] })); this.etapas[1].grandes = ['mochila', 'caja']; this.etapas[2].grandes = ['mochila', 'silla'];
    this.ponerEtapa(1);
  }
  ponerEtapa(n) { // qué acompaña a la mesa: 1, ordenar (letrero, mochila, caja y todas las cosas); 2, la tarea (cuaderno abierto, silla, y la mochila con el lápiz)
    this.quitar(); this.etapa = n; const E = this.etapas[n]; this.huellas = E.huellas; this.moldes = E.moldes; this.guarda = Object.fromEntries(E.grandes.map(k => [k, this.grandes[k]])); for (const k in this.grandes) { this.grandes[k].m.visible = k in this.guarda; this.grandes[k].suelta = this.grandes[k].puesta = this.grandes[k].ocupada = false; } for (const k in this.letreros) this.letreros[k].visible = +k === n; this.letrero = this.letreros[n]; this.cuaderno.visible = n === 2;
  }
  get tras2() { return this.etapa === 1 ? this.mesa.h.atras + .08 : 0; } // cuánto lugar toma lo que hay detrás de la mesa
  // ---- dónde va cada cosa grande, según el lugar de la mesa
  lugares(k = 1) { // null: no caben
    const otra = this.guarda.caja ? 'caja' : 'silla'; if (this.mesa.h.lado > HX) return { mochila: LUGARES.mochila[0], [otra]: LUGARES[otra][0] }; // ya se midió con todo a su alrededor
    for (const m of LUGARES.mochila) { if (!this.hueco(this.guarda.mochila, m, k)) continue; const c = LUGARES[otra].find(c => Math.hypot(c[0] - m[0], c[1] - m[1]) > .62 && this.hueco(this.guarda[otra], c, k)); if (c) return { mochila: m, [otra]: c }; } return null;
  }
  acomodar(k = 1) { // todo a su lugar de siempre, al lado de la mesa
    const L = this.lugares(k), { atras } = this.mesa.h, colgado = this.etapa === 2 && atras < .3; this.letrero.userData.patas.visible = !colgado; this.letrero.position.set(0, 0, -HZ - atras - (colgado ? .1 : 0));
    for (const n in this.guarda) { const g = this.guarda[n], [a, b, giro] = g.puesta ? [PUESTO.a, PUESTO.b, PUESTO.giro] : L[n]; Object.assign(g, { a, b, giro, y: 0, suelta: false }); this.colocar(g); } this.bordes();
  }
  colocar(g) { g.m.position.set(g.a, g.y, g.b); g.m.rotation.y = g.giro; }
  bordes() { const h = { ...this.mesa.h, a0: -HX, a1: HX }; for (const n in this.guarda) { const g = this.guarda[n]; if (g.suelta || g.puesta || g.b >= HZ) continue; if (g.a > 0) h.a1 = LADO[n]; else h.a0 = -LADO[n]; } this.mesa.h = h; } // él rodea también lo que quedó a los lados
  ocupar(g, si) { g.ocupada = si; for (const c of g.col) c.setEnabled(!si && !g.llevada); } // él está sentado en la silla: no se toma ni lo empuja
  enPuesto(g) { return Math.hypot(g.a - PUESTO.a, g.b - PUESTO.b) < .34; } // la silla está sobre su círculo, o casi
  // las que la persona dejó en otra parte: dónde están en el cuarto, para que él las rodee y para que no se muevan con la mesa
  sueltas() { return Object.values(this.guarda).filter(g => g.suelta); }
  estorbos() { return Object.values(this.guarda).filter(g => g.suelta || g.puesta); } // y la silla en su lugar: ahí no se sienta en el suelo ni se tira
  circulos() { const { mesa } = this; return mesa.hay ? this.estorbos().filter(g => !g.llevada && !g.arrima && !(g.puesta && (g.ocupada || mesa.arrima))).map(g => { const p = this.mundo(g); return (g.circulo = Object.assign(g.circulo ?? {}, { x: p.x, y: p.y, z: p.z, r: Math.hypot(g.hx, g.hz) * .85 })); }) : []; }
  mundo(g) { const p = this.mesa.punto(g.a, g.b).setY(this.mesa.y + g.y); return Object.assign(p, { giro: this.mesa.giro + g.giro }); }
  llevar(g, x, y, z, giro) { const [a, b] = this.mesa.local(x, z); Object.assign(g, { a, b, y: y - this.mesa.y, giro: giro - this.mesa.giro }); this.colocar(g); }
  reescala(f) { for (const g of this.sueltas()) { g.a *= f; g.b *= f; g.y *= f; this.colocar(g); } }
  hueco(g, [a, b], k, y = 0) { // ¿cabe ahí, en el mismo piso y sin una pared ni un mueble encima?
    const { mesa, R } = this, p = mesa.punto(a * k, b * k), r = Math.hypot(g.hx, g.hz) * k; for (const [x, z] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) { const h = mesa.piso(p.x + x, mesa.y + y + .25, p.z + z); if (h === null || Math.abs(h - mesa.y - y) > .06 || !mesa.dentro(p.x + x, p.z + z)) return false; }
    return mesa.holgado(p.x, p.z, k) && !mesa.oculto(p.x, p.z);
  }
  armar(cuerpo, grupo) { // son firmes, como la mesa. La mochila y la caja son huecas: lo que cae adentro se queda adentro
    const { R, mesa } = this, pieza = (a, h, f, x, y, z, q = Q()) => mesa.mundo.createCollider(R.ColliderDesc.cuboid(a, h, f).setTranslation(x, y, z).setRotation(q).setFriction(1).setCollisionGroups(grupo), cuerpo);
    const { ancho, alto, abajo, inclina, pata } = this.etapa === 2 ? LETRERO2 : LETRERO, z0 = this.letrero.position.z; this.grupo = grupo; this.firme = true; this.tablero = [pieza(ancho / 2, alto / 2, .02, 0, abajo + alto / 2, z0, Q().setFromAxisAngle(V(1, 0, 0), -inclina)), ...(this.letrero.userData.patas.visible ? [-1, 1] : []).map(s => pieza(.028, abajo / 2, .028, s * pata, abajo / 2, z0 - .052))]; if (this.cuaderno.visible) pieza(ABIERTO.ancho / 2, ABIERTO.alto / 2, ABIERTO.fondo / 2, CUADERNO.a, MESA.alto + ABIERTO.alto / 2, CUADERNO.b);
    for (const n in this.guarda) { const g = this.guarda[n], { a, b, y: y0, dz, giro, hx, hz, alto, pared: w } = g, col = [], q = Q().setFromAxisAngle(ARRIBA, giro), en = (x, y, z, ...m) => { const p = V(x, y, z + dz).applyQuaternion(q), c = pieza(...m, p.x + a, p.y + y0, p.z + b, q); if (g.llevada || g.ocupada) c.setEnabled(false); col.push(c); }; g.col = col; if (g.firme) { const s = SILLA.asiento / 2; en(0, s, 0, hx, s, hz); en(0, (alto + s * 2) / 2, -hz + .025, hx, alto / 2 - s, .025); continue; } en(0, .014, 0, hx, .014, hz); for (const s of [-1, 1]) { en(s * (hx - w), alto / 2, 0, w, alto / 2, hz); en(0, alto / 2, s * (hz - w), hx, alto / 2, w); } }
  }
  // ---- las cosas sueltas
  sacar() { this.quitar(); this.cola = [...this.moldes]; this.espera = 0; } // aparecen de a una cuando la mesa ya está puesta
  quitar() { this.cola = []; this.van = null; for (const c of this.cosas) { this.vida.quitar(c); this.lote.setVisibleAt(c.molde.n, false); } this.cosas = []; this.lote.visible = false; }
  dibujar() { const { lote: l } = this; for (const c of this.cosas) { const { position: p, quaternion: q, scale: s } = c.m, u = c.vista ??= { p: V(), q: Q(), s: 0 }; if (u.p.equals(p) && u.q.equals(q) && u.s === s.x) continue; if (!u.s) { l.setVisibleAt(c.molde.n, true); l.visible = true; } u.p.copy(p); u.q.copy(q); u.s = s.x; c.m.updateMatrix(); l.setMatrixAt(c.molde.n, c.m.matrix); } } // solo se toca lo que se movió
  sitio(d) { return this.mesa.punto(d.a, d.b).add(V(0, d.medio[1] + (d.sobre ? this.alto[d.sobre] : 0) + .012, 0)); }
  crear(d) {
    const { R, vida, mesa } = this, c = vida.crear('util', this.sitio(d), 'mundo', { m: d.m, caja: d.medio, duerme: true, col: [R.ColliderDesc.cuboid(...d.medio)], perdida: () => this.volver(c) }); Object.assign(c, { id: d.id, clase: d.tipo, molde: d, fuera: 0 }); c.rot.setFromAxisAngle(ARRIBA, mesa.giro + d.giro); c.b.setRotation(c.rot, true); this.cosas.push(c); if (d.guardado) { c.guardada = d.guardado; c.b.setEnabled(false); const { p, q } = this.destino(c); this.pon(c, p, q); } return c;
  }
  volver(c) { if (c.guardada || c.entra) this.sacarla(c); const p = this.sitio(c.molde); p.y += .12; c.rot.setFromAxisAngle(ARRIBA, this.mesa.giro + c.molde.giro); c.pos.copy(p); c.b.setTranslation(p, true); c.b.setRotation(c.rot, true); c.b.setLinvel(V(), true); c.b.setAngvel(V(), true); c.fuera = 0; c.escala = .01; } // se perdió: reaparece en la mesa
  donde(c) { // en qué está: 'mesa', 'mochila', 'caja', 'mano' o nada (el piso u otra parte)
    const { mesa } = this; if (c.en !== 'mundo') return c.en === 'tuya' ? 'mano' : null; if (c.guardada) return c.guardada; for (const n in this.guarda) if (!this.guarda[n].firme && this.sobre(c, this.guarda[n])) return n; return this.enMesa(c) ? 'mesa' : null;
  }
  enMesa(c) { const { mesa } = this, [a, b] = mesa.local(c.pos.x, c.pos.z), y = c.pos.y - mesa.y; return Math.abs(a) < HX + .02 && Math.abs(b) < HZ + .02 && y > MESA.alto - .02 && y < MESA.alto + .5; }
  sobre(c, g, m = 0, alto = .12) { const { mesa } = this, [x, z] = this.en(g, ...mesa.local(c.pos.x, c.pos.z)), y = c.pos.y - mesa.y - g.y; return Math.abs(x) < g.hx + m && Math.abs(z - g.dz) < g.hz + m && y > -.02 && y < g.alto + alto; } // dentro de la caja o la mochila, o encima; m: cuánto alrededor
  en(g, a, b) { const c = Math.cos(g.giro), s = Math.sin(g.giro), x = a - g.a, z = b - g.b; return [x * c - z * s, x * s + z * c]; }
  // ---- lo que está en la mesa, en la mochila o en la caja se mueve con ellas: se anota su lugar y después se repone
  tomar() { // lo ya guardado no hace falta anotarlo: siempre está en su lugar propio
    const L = new Map(), { mesa } = this; if (!mesa.hay) return L; for (const c of this.cosas) { if (c.guardada || c.entra) { L.set(c, null); continue; } if (this.donde(c) !== 'mesa') continue; const [x, z] = mesa.local(c.pos.x, c.pos.z); L.set(c, { x, z, y: c.pos.y - mesa.y, q: Q().setFromAxisAngle(ARRIBA, -mesa.giro).multiply(c.rot) }); } return L;
  }
  poner(L) {
    const { mesa } = this; if (!L || !mesa.hay) return; for (const [c, u] of L) { if (!u || c.en !== 'mundo') continue; c.pos.copy(mesa.punto(u.x, u.z)).setY(mesa.y + u.y); c.rot.setFromAxisAngle(ARRIBA, mesa.giro).multiply(u.q); c.b.setTranslation(c.pos, true); c.b.setRotation(c.rot, true); }
  }
  trasCrecer() { this.poner(this.van); this.van = null; }
  mudar(M) { // el visor recentró la pieza: todas siguen en su lugar real
    const q = Q().setFromAxisAngle(ARRIBA, Math.atan2(M.elements[8], M.elements[10])); for (const c of this.cosas) { c.pos.applyMatrix4(M); c.rot.premultiply(q); c.va.applyMatrix4(M); c.b.setTranslation(c.pos, true); c.b.setRotation(c.rot, true); }
  }
  // ---- el auto orden: lo que se suelta encima, adentro o muy cerca de la caja o de la mochila se va solo a su lugar propio. Los juguetes solo van en la caja y los útiles solo en la mochila: lo que se suelta en la que no corresponde no entra y vuelve a la mesa, igual que la tablet
  destino(c) { const l = c.entra?.no ? null : this.lugar[c.id]; if (!l) { const p = this.sitio(c.molde); p.y += .03; return { p, q: Q().setFromAxisAngle(ARRIBA, this.mesa.giro + c.molde.giro) }; } const g = this.guarda[l.n], q = Q().setFromAxisAngle(ARRIBA, this.mesa.giro + g.giro); return { p: l.p.clone().applyQuaternion(q).add(this.mundo(g)), q: q.multiply(l.q) }; }
  pon(c, p, q) { if (c.pos.distanceToSquared(p) < 1e-9 && Math.abs(c.rot.dot(q)) > .9999999) return; c.pos.copy(p); c.rot.copy(q); c.b.setTranslation(p, false); c.b.setRotation(q, false); }
  guardar(c, no = false) { c.guardada = null; c.entra = { no, t: 0, p: c.pos.clone(), q: c.rot.clone() }; c.b.setEnabled(false); } // guardada, no choca ni pesa: así nada se encima ni se atraviesa
  sacarla(c) { c.guardada = c.entra = null; c.b.setEnabled(true); }
  meter(dt) {
    for (const c of this.cosas) {
      if (c.en !== 'mundo') { if (c.guardada || c.entra) this.sacarla(c); c.recien = .8; c.afuera = 0; continue; }
      if (c.guardada) { const d = this.destino(c); this.pon(c, d.p, d.q); continue; }
      if (c.entra) { // primero sube y se pone encima; después baja derecho
        const e = c.entra, d = this.destino(c), k = e.t = Math.min(1, e.t + dt * 2.2), s = x => x * x * (3 - 2 * x), h = Math.max(e.p.y, d.p.y + .26), u = s(Math.min(1, k / .55)), w = s(Math.max(0, (k - .55) / .45)), p = V().lerpVectors(e.p, d.p, u); p.y = k < .55 ? e.p.y + (h - e.p.y) * s(Math.min(1, k / .35)) : h + (d.p.y - h) * w; this.pon(c, p, Q().slerpQuaternions(e.q, d.q, u));
        if (k === 1) { const l = c.entra.no ? null : this.lugar[c.id]; c.entra = null; if (l) c.guardada = l.n; else { this.sacarla(c); c.b.setLinvel(V(), true); c.b.setAngvel(V(), true); } this.suena('bote', 2.5); } continue;
      }
      const recien = (c.recien = Math.max(0, (c.recien ?? 0) - dt)) > 0, v = c.b.linvel(); if (this.enMesa(c)) { c.afuera = c.tirada = 0; continue; } if (c.id === 'tablet' && (c.afuera = (c.afuera ?? 0) + dt) > .5) { c.afuera = 0; this.guardar(c, true); continue; } /* regla de David (24/12): la tablet, soltada en cualquier parte, vuelve sola a la mesa */ const suya = this.lugar[c.id]?.n, rapida = Math.hypot(v.x, v.y, v.z), quieta = rapida < 2, en = (g, m) => recien ? this.sobre(c, g, m, .5) : quieta && this.sobre(c, g);
      if (Object.entries(this.guarda).some(([n, g]) => n !== suya && !g.firme && en(g, .03))) this.guardar(c, true); else if (this.guarda[suya] && en(this.guarda[suya], .13)) this.guardar(c); // en la que no es, solo si cae adentro
      else if (c === this.busca || rapida > .5) c.tirada = 0; else if ((c.tirada = (c.tirada ?? 0) + dt) > TIRADA) { c.tirada = 0; const g = this.guarda[suya]; this.guardar(c, !(g && !g.llevada && this.sobre(c, g, .3))); } // nada se pierde (26/12): lo que queda tirado en el piso entra solo si está al lado de la suya; si no, vuelve a la mesa. Antes podía quedar una cosa bajo la mesa y la etapa no terminaba nunca. busca: la que él va a recoger
    }
  }
  // ---- cada cuadro
  cuadro(dt) {
    const { mesa } = this; if (!mesa.hay) return; this.meter(dt); this.dibujar(); const firme = ['suelto', 'tomado'].includes(mesa.yo.estado) && mesa.colgado < .6 && mesa.tumbado < 2.5; if (firme !== this.firme) { this.firme = firme; for (const p of this.tablero) p.setCollisionGroups(firme ? this.grupo : SIN_EL); } // el letrero lo frena si lo lanzas, pero no lo deja atrapado entre él y la mesa
    if (this.cola.length && mesa.g >= 1 && (this.espera -= dt) <= 0) { this.espera = .07; this.crear(this.cola.shift()); this.suena('bote', 2); }
    if ((this.revisa -= dt) > 0) return; this.revisa = .5; for (const c of this.cosas) { if (c.guardada || c.entra) { c.fuera = 0; continue; } const v = c.b.linvel(), mal = c.en === 'mundo' && (c.pos.y < mesa.y - .5 || (Math.hypot(v.x, v.y, v.z) < .5 && !this.donde(c) && (!mesa.dentro(c.pos.x, c.pos.z) || mesa.oculto(c.pos.x, c.pos.z) && this.tras(c)))); c.fuera = mal ? c.fuera + .5 : 0; if (c.fuera > 2) this.volver(c); } // quedó fuera de la pieza o detrás de una pared
  }
  tras(c) { const { mesa } = this, o = V(mesa.x, mesa.y + .8, mesa.z), d = c.pos.clone().sub(o), l = d.length(); return l > .1 && !!mesa.mundo.castRay(new this.R.Ray(o, d.divideScalar(l)), l - .1, true, undefined, (256 << 16) | 8, undefined, mesa.cuerpo ?? undefined); } // tampoco se ve desde la mesa
}
