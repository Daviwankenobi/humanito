// Módulo 2, la herramienta: sacarlo de la cama, pasarle algo, que recoja una lista y la deje junto a la cama. El canasto y la ropa (entrega 2).
// La bolsa de basura (bolsa.js, entrega 3) usa esta misma clase: la herramienta y la lista se reciben (herramienta, lista, regadas), y lo que cambia entre una y otra va en MODO.
// Todo se guarda en medidas de la pieza (modulo2.punto / aLocal): así sigue bien al cambiar de tamaño, con «Traer pieza» y si el visor se recentra a medio camino.
import * as THREE from 'three';
import { PIEZA, V } from './pieza.js';

const Q = () => new THREE.Quaternion(), ARRIBA = V(0, 1, 0), hyp = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz), suave = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
const SIN_EL = (32 << 16) | 8 | 16 | 32; // las cosas chocan con el cuarto, las manos y otras cosas, no con él: así no las patea al pasar
const QUIETO = (32 << 16) | 8 | 32; // el canasto mientras él trabaja: tampoco lo mueven las manos
const ESPERA = 3, PERDIDO = 3.5, PASO = .1; // segundos cabizbajo antes de volver a la cama; lo que espera algo caído fuera de la pieza; la grilla de los caminos
export const MODO = {
  mango: { x: .21, y: .235 }, alto: .13, lleva: { y: .24, z: .24 }, boca: .25, hondo: .04, // sus asas, la mitad de su alto, dónde va en sus manos, a qué altura estira las manos para echar algo y hasta dónde cae adentro
  donde: { x: 1.17, z: .9 }, final: { x: -1.42, z: -.02 }, // dónde aparece (lado abierto, sin tapar ropa) y dónde queda lleno, junto a la cama
  vel: .5, animo: [1, .8], seguido: false, // lo que camina cargando, en alturas por segundo; lo sin ganas que anda, antes y después de recibirla; si con la herramienta en el piso recoge también lo que tiene al lado
  pide: 'canasto', recoge: 'recoge', pasos: { recoge: 'recoge', capucha: 'capucha', sentado: 'sentarse' }, globo: 'saca', dormida: true }; // la fase en que la pide, la que sigue al recibirla, qué hace en cada una, el globo de ayuda y si parte acostado
const CAMA_X = -.95, BORDE_X = -.58, BORDE_Z = -.2; // en qué parte de la cama se acuesta, dónde se sienta al final y a qué distancia del respaldo se para antes
// lo que no se puede pisar: la cama, el velador, la pizza y las papas, ya con el ancho de él alrededor
const CAJAS = [[-2, .03, -2, -.25], [-.15, .29, -2, -.6]], CIRCULOS = [[.05, .5, .37], [-1.05, .6, .25]]; let estorbos = CIRCULOS;
export function libre(x, z, r = 0) { // ¿puede estar ahí? r: cuánto más de margen (para dejar el canasto)
  if (x < -1.5 + r || x > 1.42 - r || z < -.93 + r || z > 1.16 - r) return false;
  for (const [a, b, c, d] of CAJAS) if (x > a - r && x < b + r && z > c - r && z < d + r) return false; for (const [a, b, q] of estorbos) if (Math.hypot(x - a, z - b) < q + r) return false; return true;
}
// caminos por puntos libres de la pieza. La grilla se calcula una sola vez, y de nuevo cuando cambia lo que estorba en el piso
const X0 = -1.5, Z0 = -.93, NX = 30, NZ = 22, NODOS = [], rejilla = () => { for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) NODOS[j * NX + i] = libre(X0 + i * PASO, Z0 + j * PASO); }; rejilla();
export function estorba(L = CIRCULOS) { if (L.length === estorbos.length && L.every((c, i) => hyp(c[0], c[1], estorbos[i][0], estorbos[i][1]) < .02 && c[2] === estorbos[i][2])) return; estorbos = L; rejilla(); } // L: círculos [x, z, radio] que no se pueden pisar
const cercano = (x, z) => { let m = -1, d = 1e9; for (let n = 0; n < NODOS.length; n++) if (NODOS[n]) { const q = hyp(x, z, X0 + (n % NX) * PASO, Z0 + Math.floor(n / NX) * PASO); if (q < d) { d = q; m = n; } } return m; };
const despejado = (a, b) => { const n = Math.ceil(hyp(a[0], a[1], b[0], b[1]) / .04); for (let i = 1; i < n; i++) if (!libre(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)) return false; return true; };
export function ruta(de, a) { // de y a: [x, z]. Devuelve { p: puntos hasta llegar (sin el de partida), largo }
  if (despejado(de, a)) return { p: [a], largo: hyp(de[0], de[1], a[0], a[1]) };
  const ini = cercano(...de), fin = cercano(...a), costo = new Float32Array(NODOS.length).fill(1e9), viene = new Int16Array(NODOS.length).fill(-1), abiertos = [ini]; costo[ini] = 0;
  while (abiertos.length) { let k = 0; for (let i = 1; i < abiertos.length; i++) if (costo[abiertos[i]] < costo[abiertos[k]]) k = i; const n = abiertos[k]; abiertos[k] = abiertos.at(-1); abiertos.pop(); if (n === fin) break; const i = n % NX, j = Math.floor(n / NX);
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const x = i + di, z = j + dj, m = z * NX + x; if ((!di && !dj) || x < 0 || x >= NX || z < 0 || z >= NZ || !NODOS[m]) continue; const c = costo[n] + Math.hypot(di, dj) * PASO; if (c < costo[m] - 1e-5) { if (costo[m] === 1e9) abiertos.push(m); costo[m] = c; viene[m] = n; } } }
  const nodos = []; for (let n = fin; n >= 0; n = viene[n]) nodos.push([X0 + (n % NX) * PASO, Z0 + Math.floor(n / NX) * PASO]); nodos.reverse(); nodos.push(a);
  const p = []; let desde = de, largo = 0; for (let i = 0; i < nodos.length;) { let j = nodos.length - 1; while (j > i && !despejado(desde, nodos[j])) j--; p.push(nodos[j]); largo += hyp(desde[0], desde[1], nodos[j][0], nodos[j][1]); desde = nodos[j]; i = j + 1; } return { p, largo }; // se saltan los puntos que se pueden evitar en línea recta
}

export class Canasto {
  // m: el módulo (modulo2.js). herramienta: la malla que se le pasa (userData.llenar). lista: lo que recoge (limpieza.js) y regadas, su dibujo
  constructor(m, { herramienta, lista, regadas, modo = MODO }) {
    const { lleva, recoge, dormida, ...resto } = modo; Object.assign(this, resto, { lleva_: lleva, alRecibir: recoge, duerme: dormida, // «lleva» y «recoge» ya son nombres de lo que sabe hacer
      m, herramienta, lista, regadas, activo: false, cosa: null, items: new Map(), juntadas: new Set() });
    this.medios = new Map(lista.map(d => { const o = d.hacer(), x = o.userData.medio; o.geometry.dispose(); return [d.id, x]; }));
    const f = this.flecha = new THREE.Mesh(new THREE.ConeGeometry(.07, .15, 16).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: '#ffcf4a', toneMapped: false, depthTest: false, transparent: true })); f.renderOrder = 8; f.castShadow = false;
    this.cuna = new THREE.Group(); this.cuna.userData.propio = true; herramienta.position.y = -this.alto; this.cuna.add(herramienta); // la cosa gira en su centro; la malla tiene el origen en la base
    this.v = V(); this.w = V(); this.P = V(); this.q = Q(); this.q2 = Q(); this.E = new THREE.Euler();
  }
  get yo() { return this.m.yo; }
  get vida() { return this.m.vida; }
  get cargada() { return this.cosa?.en === 'suya'; } // la lleva él
  get sinGanas() { return this.animo[this.m.fase === this.pide ? 0 : 1]; }
  estorbos() { return CIRCULOS; } // lo grande que hay en el piso, para no pisarlo
  get quedan() { return this.lista.filter(d => !this.juntadas.has(d.id)); }
  get trabaja() { return this.activo && this.m.fase in this.pasos; } // desde que recibe el canasto hasta «Siguiente»
  local(o = {}) { return this.m.aLocal(this.yo.raiz, o); }
  giro() { return this.yo.giro - this.m.giro; }

  // ---- partir y cerrar
  partir() {
    const { m, vida } = this; this.activo = true; this.juntadas.clear(); estorba(this.estorbos()); Object.assign(this, { dormida: this.duerme, crece: 1, espera: 0, ofrece: 0, habla: .6, recibido: false, enBolsa: null, dejado: false, sinCapucha: false, boton: false, mano: null, rescate: 0, saltos: 0, antes: 0 });
    this.herramienta.userData.llenar(0); this.yo.pena = true; this.crear(); for (const d of this.lista) if (!d.cama) this.crearItem(d); /* las de la cama, al destaparla */ m.cosas.g.add(this.flecha); this.cuadro(0);
  }
  guardar() { // ya cumplió: queda en su lugar como un mueble más, sin física, y deja libre el puesto para la herramienta siguiente
    const c = this.cosa; if (!this.activo || !c) return; this.vida.cancelar(); this.suelta(); const { x, z } = c.l; this.q.setFromAxisAngle(ARRIBA, -this.m.giro).multiply(c.rot); this.vida.quitar(c); this.cosa = null; this.cuna.position.set(x, this.alto + .002, z); this.cuna.quaternion.copy(this.q); this.cuna.scale.setScalar(1); this.m.cosas.g.add(this.cuna); this.flecha.removeFromParent(); this.activo = false; this.guardado = true;
  }
  cerrar() { // «Salir»: devuelve todo lo que tocó
    const { yo, vida, m } = this; if (!this.activo && !this.guardado) return; if (this.guardado) this.cuna.removeFromParent(); this.activo = this.guardado = false; vida.cancelar(); yo.sacable = yo.pena = yo.abraza = yo.aplomo = false; yo.lucha = 0; yo.decaido = 0; this.suelta(); for (const id of [...this.items.keys()]) this.quitarItem(id);
    if (this.cosa) { this.cosa.pegada = false; vida.quitar(this.cosa); this.cosa = null; } this.flecha.removeFromParent(); const c = m.cosas; this.regadas.reponer(); c.pieza.cama('dormida'); this.forma(c.pieza.camas.dormida, 1); this.aplana(0); this.herramienta.userData.llenar(0);
  }
  forma(o, k) { o.scale.x = Math.max(.001, k); o.position.x = -1.62 * (1 - o.scale.x); } // la frazada crece desde los pies
  aplana(k) { const o = this.m.cosas.pieza.camas.revuelta, s = 1 - .93 * k; o.scale.y = s; o.position.y = PIEZA.cama.alto * (1 - s); } // para acostarse corre la frazada revuelta: queda pegada al colchón

  // ---- las cosas en el cuarto
  crear() { // la herramienta, en su lugar
    const { m, vida } = this, R = m.R, p = m.punto(this.donde.x, this.alto + .002, this.donde.z, V()), c = this.cosa = vida.crear('util', p, 'mundo', { m: this.cuna, caja: [this.mango.x - .01, this.alto, this.mango.x - .01], r: .16, eje: [V(-this.mango.x * .55, this.mango.y - this.alto, 0), V(this.mango.x * .55, this.mango.y - this.alto, 0)] /* la mano lo agarra de las asas o del borde, no solo del centro vacío */, col: [R.ColliderDesc.cuboid(this.mango.x - .01, this.alto, this.mango.x - .01)], duerme: true, perdida: () => this.volver() });
    c.b.setEnabledRotations(false, true, false, true); c.rot.setFromAxisAngle(ARRIBA, m.giro); c.b.setRotation(c.rot, true); vida.choca(c, SIN_EL); c.era = 'mundo'; c.fuera = 0; c.l = { x: this.donde.x, y: this.alto + .002, z: this.donde.z };
  }
  volver() { // cayó fuera de la pieza: vuelve a su lugar
    const c = this.cosa; if (!c || c.en !== 'mundo') return; this.poner(c, this.m.punto(this.donde.x, this.alto + .08, this.donde.z, this.v), this.q.setFromAxisAngle(ARRIBA, this.m.giro)); c.l = { x: this.donde.x, y: this.alto + .08, z: this.donde.z }; c.fuera = 0;
  }
  poner(c, p, q) { c.pos.copy(p); c.b.setTranslation(p, true); if (q) { c.rot.copy(q); c.b.setRotation(q, true); } c.b.setLinvel({ x: 0, y: 0, z: 0 }, true); c.b.setAngvel({ x: 0, y: 0, z: 0 }, true); }
  lugarItem(d, o) { const h = this.medios.get(d.id); return this.m.punto(d.x, d.y + h[1], d.z, o); }
  giroItem(d, o) { const [rx, rz] = d.inclina ?? [0, 0]; return o.setFromAxisAngle(ARRIBA, this.m.giro).multiply(this.q2.setFromEuler(this.E.set(rx, d.giro, rz))); }
  crearItem(d, pos, rot) { // cada prenda se puede tomar con la mano: un cuerpo invisible que arrastra su dibujo
    const { m, vida } = this, R = m.R, h = this.medios.get(d.id), extra = Math.max(.004, Math.min(.014, d.y / 2 + .007)), y = Math.max(.012, h[1]);
    const c = vida.crear('util', pos ?? this.lugarItem(d, V()), 'mundo', { m: new THREE.Group(), caja: [h[0], y, h[2]], r: Math.max(.03, Math.min(h[0], h[2]) * .7), col: [R.ColliderDesc.cuboid(Math.max(.02, h[0] * .85), y, Math.max(.02, h[2] * .85)).setTranslation(0, d.y > .1 ? 0 : -extra, 0)], duerme: true, perdida: () => this.devolver(d.id) });
    c.rot.copy(rot ?? this.giroItem(d, this.q)); c.b.setRotation(c.rot, true); vida.choca(c, SIN_EL); c.era = 'mundo'; c.fuera = 0; c.d = d; c.l = this.m.aLocal(c.pos, {}); c.movida = !!pos; this.items.set(d.id, c); return c;
  }
  quitarItem(id) { const c = this.items.get(id); if (!c) return; this.vida.quitar(c); this.items.delete(id); }
  devolver(id) { const c = this.items.get(id), d = c?.d; if (!c || c.en !== 'mundo') return; this.poner(c, this.lugarItem(d, this.v), this.giroItem(d, this.q)); c.l = this.m.aLocal(c.pos, {}); c.movida = false; c.fuera = 0; this.regadas.mover(id, this.P.set(d.x, d.y, d.z), this.q2.setFromEuler(this.E.set(d.inclina?.[0] ?? 0, d.giro, d.inclina?.[1] ?? 0))); }
  dibujar(c) { // el dibujo sigue a su cuerpo (en medidas de la pieza)
    const q = this.q.setFromAxisAngle(ARRIBA, -this.m.giro).multiply(c.rot), p = this.m.aLocal(c.pos, this.P), h = this.medios.get(c.d.id)[1]; this.w.set(0, -h, 0).applyQuaternion(q); this.regadas.mover(c.d.id, p.add(this.w), q);
  }
  echada(x) { this.juntar(x.d.id); } // la que echó la persona
  juntar(id) { this.juntadas.add(id); this.quitarItem(id); this.regadas.ver(id, false); this.herramienta.userData.llenar(this.juntadas.size / this.lista.length); this.m.suena('agarrar'); }

  // ---- la cama
  cama(dormida) {
    const { pieza } = this.m.cosas; this.dormida = dormida;
    if (dormida) { pieza.cama('dormida'); this.crece = 0; this.forma(pieza.camas.dormida, 0); this.aplana(0); }
    else { pieza.cama('revuelta'); this.aplana(0); }
    for (const d of this.lista) if (d.cama && !this.juntadas.has(d.id)) { if (dormida) { this.quitarItem(d.id); this.regadas.ver(d.id, false); } else { this.regadas.ver(d.id, true); if (!this.items.has(d.id)) { this.crearItem(d); this.regadas.mover(d.id, this.P.set(d.x, d.y, d.z), this.q2.setFromEuler(this.E.set(d.inclina?.[0] ?? 0, d.giro, d.inclina?.[1] ?? 0))); } } }
  }

  // ---- la pieza saltó (tamaño, «Traer pieza», recentrado): todo vuelve a su lugar dentro de ella
  reponer() {
    const { m, yo } = this; if (!this.activo) return;
    for (const c of [this.cosa, ...this.items.values()]) if (c && c.en === 'mundo') { this.q.setFromAxisAngle(ARRIBA, m.giro - this.giroAntes).multiply(c.rot); this.poner(c, m.punto(c.l.x, c.l.y, c.l.z, this.v), this.q); }
    this.giroAntes = m.giro;
    if (yo.asiento?.cama) return m.reponer_cama(); if (yo.asiento?.lecho) return yo.clavar(); if (yo.agarres.size || yo.flota || !this.mio) return; const p = m.punto(this.mio.x, this.mio.y, this.mio.z, this.v); yo.mover(p.x - yo.raiz.x, p.y - yo.raiz.y, p.z - yo.raiz.z); yo.giro = m.giro + this.mio.giro;
  }

  // ---- cada cuadro (va después de la física: las órdenes que da valen para el cuadro siguiente)
  cuadro(dt) {
    if (!this.activo) return; const { m, yo, vida } = this, fase = m.fase, c = this.cosa, a = yo.asiento; this.giroAntes = m.giro;
    const tomado = yo.estado === 'tomado' || !!yo.flota; yo.sacable = fase === this.pide && !this.esquivo; /* esquivo: ni siquiera antes de recibirla (la aspiradora) */ // solo antes de recibirlo: desde ahí nadie lo toma ni lo empuja (trabaja)
    if (!a && yo.estado === 'depie') yo.saludo = 0; // en este módulo no saluda
    yo.aplomo = !tomado && (yo.accion?.n === 'dejaCanasto' || yo.accion?.n === 'tomaCanasto' || yo.accion?.n === 'recoger'); /* agacharse rápido con las manos ocupadas no es caerse: medido, el tronco se atrasaba y se iba al suelo (un golpe o la mano lo botan igual) */
    yo.decaido = this.sinGanas; if (c) c.fijo = this.trabaja; // sin ganas; en cada entrega del módulo, un poco menos
    // la herramienta y las prendas
    for (const x of [c, ...this.items.values()]) {
      if (!x) continue; if (x.en !== x.era) { if (x.en === 'mundo' || x.en === 'tuya') vida.choca(x, x.fijo ? QUIETO : SIN_EL); /* tampoco en tu mano: al acercárselo lo botabas */ if (x.en === 'tuya') x.movida = true; x.era = x.en; }
      m.aLocal(x.pos, x.l); /* también cargada: ahí le puedes echar una prenda */ if (x.en === 'suya') continue; const l = x.l, mal = x.en === 'mundo' && (l.x < PIEZA.x0 - .05 || l.x > PIEZA.x1 + .12 || l.z < PIEZA.z0 - .05 || l.z > PIEZA.z1 + .12 || l.y < -.2);
      x.fuera = mal ? x.fuera + dt : 0; if (x.fuera > PERDIDO) x === c ? this.volver() : this.devolver(x.d.id);
    }
    for (const x of this.items.values()) { if (x.movida) this.dibujar(x); } // las que nadie ha tocado se ven tal como se dibujaron
    if (c && !this.dormida) for (const x of [...this.items.values()]) if (x.movida && x.en === 'mundo' && hyp(x.l.x, x.l.z, c.l.x, c.l.z) < .2 && x.l.y - c.l.y > .1 && x.l.y - c.l.y < .36) this.echada(x); // la persona la echó por arriba: cuenta. La que está en el piso, aunque el canasto le quede encima, la recoge él
    // la frazada vuelve a crecer
    const pz = m.cosas.pieza; if (a?.lecho) { if (a.dormir) { if (!this.dormida && !a.cama) this.aplana(a.aplana ?? 0); if (!a.cama) for (const d of this.lista) if (d.cama && !this.juntadas.has(d.id) && this.items.has(d.id) && this.items.get(d.id).en === 'mundo') { this.quitarItem(d.id); this.regadas.ver(d.id, false); } if (a.cama && !this.dormida) this.cama(true); } }
    else if (fase === this.pide && this.dormida) this.cama(false); // lo sacaron
    if (this.dormida && this.crece < 1) this.forma(pz.camas.dormida, this.crece = Math.min(1, this.crece + dt / 1.1));
    if (!this.dormida && !a?.dormir && pz.camas.revuelta.scale.y < 1) this.aplana(0); if (!this.dormida && !a && fase === this.pide) for (const d of this.lista) if (d.cama && !this.juntadas.has(d.id) && !this.items.has(d.id)) { this.cama(false); break; } // lo tomaron antes de que se acostara: vuelven las dos
    // su lugar dentro de la pieza, por si ella salta
    if (!tomado && !a) { this.mio ??= {}; this.local(this.mio); this.mio.giro = this.giro(); }
    this.flecha.visible = fase === this.pide && !this.recibido && !!c && c.en === 'mundo'; if (this.flecha.visible) { this.t = (this.t ?? 0) + dt; this.flecha.position.set(c.l.x, c.l.y + (this.punta ?? .34) + Math.abs(Math.sin(this.t * 3.4)) * .07, c.l.z); }
    if (fase === this.pide) this.antes_de_recibir(dt); else this.quiere_recibir = false;
    if (this.rescatar(dt)) return;
    if (yo.estado === 'depie' && !a && !vida.tarea) { if (fase in this.pasos) this.hacer(this[this.pasos[fase]]()); else if (fase === this.pide && !this.quiere_recibir) this.hacer(this.vuelve()); }
  }
  hacer(g) { g.cierra = true; this.vida.empezar(g); for (const x of [this.cosa, ...this.items.values()]) if (x?.en === 'mundo') this.vida.choca(x, x.fijo ? QUIETO : SIN_EL); /* empezar() las deja sueltas y él las empujaría al pasar */ } // cierra: si lo interrumpen, deja todo en orden
  rescatar(dt) { // quedó parado sobre la cama, un mueble o detrás de una pared: aparece en el piso libre más cercano
    const { yo, m } = this; if (yo.estado !== 'depie' || yo.asiento || yo.flota) { this.rescate = 0; return false; } const l = this.local(this.aux ??= {}), mal = Math.abs(l.y) > .08 || l.x < PIEZA.x0 || l.x > PIEZA.x1 + .9 || l.z < PIEZA.z0 || l.z > PIEZA.z1 + .9 || (l.x < -.15 && l.z < -.4);
    this.rescate = mal ? this.rescate + dt : 0; if (this.rescate < .8) return mal; this.rescate = 0; const n = cercano(l.x, l.z), p = m.punto(X0 + (n % NX) * PASO, .005, Z0 + Math.floor(n / NX) * PASO, this.v); this.vida.cancelar(); yo.aparecer(p.x, p.y, p.z, yo.giro, .04); return true;
  }

  // ---- antes de recibirlo: acostado, afuera o de vuelta a la cama
  antes_de_recibir(dt) {
    const { yo, vida, m } = this, c = this.cosa, a = yo.asiento; let cerca = false;
    if (c?.en === 'tuya') { const dx = c.pos.x - yo.raiz.x, dz = c.pos.z - yo.raiz.z, y = c.pos.y - yo.raiz.y; cerca = Math.hypot(dx, dz) < 1 && y > -.35 && y < 1.5; }
    this.ofrece = cerca ? this.ofrece + dt : 0; this.quiere_recibir = false;
    if (cerca && a) { this.habla = 6; vida.decir('primero', .4); return; }
    if (cerca && yo.estado === 'depie' && this.ofrece > .25) { this.quiere_recibir = true; if (!vida.tarea || !this.recibiendo) this.hacer(this.recibe()); return; }
    if ((this.habla -= dt) <= 0) this.habla = 14; if (this.habla > 8 && !cerca && yo.estado !== 'tomado') vida.decir(this.globo, .3); // el globo de ayuda, de a ratos
  }
  *vuelve() { // espera cabizbajo y, si no le pasan nada, vuelve a acostarse
    const { yo } = this; let t = 0; yo.mira = null; while (t < ESPERA) { t += yield; yo.mira = null; }
    if (!(yield* this.camina(CAMA_X, BORDE_Z, 0, .42))) return; yo.alLecho(this.m.lecho, true, CAMA_X);
  }
  *recibe() { // va hacia lo que le pasan y lo toma con las dos manos
    const { yo, vida } = this, c = this.cosa; this.recibiendo = true; let t = 0;
    try {
      while (c.en === 'tuya') {
        yo.mira = c.pos; const d = Math.hypot(c.pos.x - yo.raiz.x, c.pos.z - yo.raiz.z), g = Math.atan2(c.pos.x - yo.raiz.x, c.pos.z - yo.raiz.z);
        if (d > .5) { t = 0; yo.alcanzar('I', null); yo.alcanzar('D', null); yo.meta = { x: c.pos.x - Math.sin(g) * .34, z: c.pos.z - Math.cos(g) * .34, vel: .55 }; yield; continue; }
        yo.meta = d > .12 ? { x: yo.raiz.x, z: yo.raiz.z, giro: g } : null; const lado = s => V(Math.cos(yo.giro) * s * this.mango.x, this.mango.y - this.alto, -Math.sin(yo.giro) * s * this.mango.x).add(c.pos); yo.alcanzar('I', lado(1)); yo.alcanzar('D', lado(-1)); yo.cierra.I = yo.cierra.D = .5; t += yield;
        if (t > .8 || (t > .35 && yo.agarre('D').distanceTo(lado(-1)) < .1)) { yo.meta = null; this.toma(.5); this.recibido = true; this.m.fase = this.alRecibir; this.m.suena('tomar'); return; }
      }
    } finally { this.recibiendo = false; yo.meta = null; yo.alcanzar('I', null); yo.alcanzar('D', null); }
  }

  // ---- la herramienta en sus manos
  toma(dur = .4) {
    const { vida } = this, c = this.cosa; if (c.en === 'suya') return; c.en = 'suya'; c.pegada = true; vida.activa(c, false); vida.suya = c; this.carga(dur);
  }
  carga(dur = .25) { // desde donde esté, a sus manos, y ahí se queda
    const c = this.cosa, de = c.pos.clone(), q0 = c.rot.clone(); let k = 0; c.sigue = dt => { k = Math.min(1, k + dt / dur); const u = suave(k), p = this.lleva(this.w); c.pos.lerpVectors(de, p, u); this.q2.setFromAxisAngle(ARRIBA, this.yo.giro); c.rot.slerpQuaternions(q0, this.q2, u); };
  }
  lleva(o) { // delante de la cintura; si lo tienen tomado, abrazado contra el pecho
    const { yo } = this; if (yo.estado === 'depie' || yo.estado === 'levantando') return o.set(Math.sin(yo.giro) * this.lleva_.z, this.lleva_.y + this.alto, Math.cos(yo.giro) * this.lleva_.z).add(yo.raiz);
    const p = yo.leer('pecho'); return o.set(0, -.08, .24).applyQuaternion(p.rot).add(p.pos);
  }
  suelta(p) { // la deja en el mundo; p: dónde
    const { vida } = this, c = this.cosa; if (!c || c.en !== 'suya') return; if (vida.suya === c) vida.suya = null; c.pegada = false; c.sigue = null; c.en = 'mundo'; vida.activa(c, true);
    this.poner(c, p ?? c.pos, this.q2.setFromAxisAngle(ARRIBA, this.yo.giro)); c.b.setGravityScale(1, true); vida.choca(c, c.fijo ? QUIETO : SIN_EL); c.era = 'mundo'; this.m.aLocal(c.pos, c.l);
  }
  brazos(baja = 0) { // las dos manos en las asas
    const { yo } = this, c = this.cosa; if (!this.cargada || yo.estado !== 'depie') return; for (const [s, k] of [['I', 1], ['D', -1]]) { this.v.set(Math.cos(yo.giro) * k * this.mango.x, this.mango.y - this.alto - baja, -Math.sin(yo.giro) * k * this.mango.x).add(c.pos); yo.alcanzar(s, this.v); yo.cierra[s] = .6; }
  }
  soltarBrazos() { const { yo } = this; yo.alcanzar('I', null); yo.alcanzar('D', null); yo.cierra.I = yo.cierra.D = 0; }

  // ---- caminar por la pieza
  *camina(x, z, g, vel = this.vel) { // hasta (x, z) de la pieza, mirando hacia g; true si llegó
    const { yo, m } = this, l = this.local({}), { p } = ruta([l.x, l.z], [x, z]), meta = V();
    for (let i = 0; i < p.length - 1; i++) { let t = 0; yo.bloqueado = 0; for (;;) { m.punto(p[i][0], 0, p[i][1], meta); if (Math.hypot(meta.x - yo.raiz.x, meta.z - yo.raiz.z) < .13 || t > 7 || yo.bloqueado > .5) break; yo.meta = { x: meta.x, z: meta.z, vel }; yo.mira = null; this.brazos(); t += yield; } }
    let t = 0; yo.bloqueado = 0; yo.llego = false; let primero = true;
    for (;;) {
      m.punto(x, 0, z, meta); yo.meta = { x: meta.x, z: meta.z, giro: m.giro + g, vel }; yo.mira = null; this.brazos(); t += yield;
      if (yo.llego && !primero) { yo.meta = null; return true; } primero = false; if (yo.bloqueado > .6 || t > 6) break;
    }
    yo.meta = null; if (Math.hypot(meta.x - yo.raiz.x, meta.z - yo.raiz.z) > .12) this.saltos++; /* no hubo paso: se corre hasta ahí, para que el juego nunca se quede pegado */ yo.despertar(); yo.mover(meta.x - yo.raiz.x, 0, meta.z - yo.raiz.z); yo.giro = m.giro + g; return true;
  }
  *gira(g, max = .7) { const { yo, m } = this; let t = 0; while (t < max) { const d = Math.atan2(Math.sin(m.giro + g - yo.giro), Math.cos(m.giro + g - yo.giro)); if (Math.abs(d) < .12) break; yo.meta = { x: yo.raiz.x, z: yo.raiz.z, giro: m.giro + g }; this.brazos(); t += yield; } yo.meta = null; }
  *espera(s) { while (s > 0) { this.brazos(); s -= yield; } }

  // ---- dejarlo y levantarlo, como en la grabación 143_13
  *deja(x, z) { // lo deja en (x, z), mirando hacia donde mira
    const { yo, m } = this; if (!this.cargada) return; const re = yo.ac.dejaCanasto; let abajo = false;
    this.soltarBrazos(); yo.hacer('dejaCanasto', { vel: 2.3, ent: .2, sal: .25 }); const a = yo.accion, c = this.cosa, piso = V(), de = V(); let de_q = false;
    c.sigue = null; c.sigue = () => { const q = a.q; m.punto(x, this.alto + .002, z, piso); const u = suave((q - 8) / (re.marca - 8)); if (!de_q) { de.copy(c.pos).sub(yo.raiz); de_q = true; } c.pos.copy(de).add(yo.raiz).lerp(piso, u); };
    while (yo.accion === a && a.q < re.marca) { this.manosA(c, .9); this.aparta(x, z, yield); }
    this.suelta(m.punto(x, this.alto + .002, z, this.v)); this.soltarBrazos(); while (yo.accion === a && a.q < re.marca + 14) yield; yo.terminar(); while (yo.accion === a) yield;
  }
  tapa(x, z) { return [...this.items.values()].filter(i => i.en === 'mundo' && i.l.y < .16 && hyp(i.l.x, i.l.z, x, z) < .18 + this.medios.get(i.d.id)[0] * .8); } // la ropa que quedaría debajo del canasto si lo deja ahí
  aparta(x, z, dt) { // si pusiste ropa justo ahí, al bajarlo la corre hacia el lado: nunca queda tapada
    for (const i of this.tapa(x, z)) { const d = hyp(i.l.x, i.l.z, x, z) || 1, g = dt * .7, nx = i.l.x + (d < .02 ? 1 : (i.l.x - x) / d) * g, nz = i.l.z + (d < .02 ? 0 : (i.l.z - z) / d) * g; i.movida = true; this.poner(i, this.m.punto(Math.max(PIEZA.x0 + .15, Math.min(PIEZA.x1 - .1, nx)), i.l.y, Math.max(PIEZA.z0 + .15, Math.min(PIEZA.z1 - .1, nz)), this.v)); }
  }
  manosA(c, cierra = .6) { const { yo } = this; for (const [s, k] of [['I', 1], ['D', -1]]) { yo.alcanzar(s, V(Math.cos(yo.giro) * k * this.mango.x, this.mango.y - this.alto, -Math.sin(yo.giro) * k * this.mango.x).add(c.pos)); yo.cierra[s] = cierra; } }
  *levanta() { // va por el canasto y lo levanta
    const { yo, m } = this, c = this.cosa, re = yo.ac.tomaCanasto, lejos = re.mano.z + .02; m.aLocal(c.pos, c.l);
    let g = null, menos = 1e9, t0 = performance.now(); const l = this.local({}); for (let i = 0; i < 16; i++) { if (performance.now() - t0 > 2) { yield; t0 = performance.now(); } const a = i * Math.PI / 8, x = c.l.x - Math.sin(a) * lejos, z = c.l.z - Math.cos(a) * lejos; if (!libre(x, z)) continue; const k = ruta([l.x, l.z], [x, z]).largo + Math.abs(Math.atan2(Math.sin(a - this.giro()), Math.cos(a - this.giro()))) * .08; if (k < menos) { menos = k; g = a; } }
    if (g === null) g = Math.atan2(c.l.x - l.x, c.l.z - l.z);
    yield* this.camina(c.l.x - Math.sin(g) * lejos, c.l.z - Math.cos(g) * lejos, g); if (c.en !== 'mundo') return;
    yo.hacer('tomaCanasto', { vel: 2.2, ent: .2, sal: .25 }); const a = yo.accion; while (yo.accion === a && a.q < re.marca) { if (c.en !== 'mundo') return void yo.terminar(); if (a.q > re.marca - 14) this.manosA(c); yield; }
    this.toma(.35); this.m.suena('tomar'); while (yo.accion === a && a.q < re.marca + 16) { this.brazos(); yield; } yo.terminar(); let t = 0; while (yo.accion === a || t < .12) { this.brazos(); t += yield; }
  }

  // ---- recoger la lista
  *elige(cerca = false) { // cerca: solo lo que alcanza sin mover la herramienta, que está en el piso. La prenda más cercana que se pueda ir a buscar: dónde pararse, hacia dónde y dónde dejar el canasto. Se calcula de a pedazos: en el visor, de una vez daba un tirón
    const { yo } = this, l = this.local({}), de = [l.x, l.z], mano = yo.ac.recoger.mano; let mejor = null, t0 = performance.now(); const b = this.cosa.l; estorba([...this.estorbos(), ...(cerca ? [[b.x, b.z, .3]] : [])]);
    for (const x of [...this.items.values()]) { const mucho = () => performance.now() - t0 > 1.5; // se pregunta en cada lugar que prueba: una sola prenda son hasta 32 caminos, y el visor es mucho más lento que el PC
      if (mucho()) { this.brazos(); yield; t0 = performance.now(); }
      if (x.en !== 'mundo') continue; const p = x.l; let k = null; if (cerca && (hyp(p.x, p.z, b.x, b.z) > .95 || hyp(p.x, p.z, b.x, b.z) < .2 + this.medios.get(x.d.id)[0])) continue;
      const prueba = (sx, sz, g, extra) => { if (cerca) { const q = hyp(sx, sz, b.x, b.z); if (q < .32 || q > .58) return; const c = ruta(de, [sx, sz]).largo + extra + Math.abs(Math.atan2(Math.sin(g - this.giro()), Math.cos(g - this.giro()))) * .05; if (c < .75 && (!k || c < k.costo)) k = { item: x, x: sx, z: sz, g, costo: c, cama: p.y > .15 }; return; } let lado = null, costo = 0; for (const s of [1, -1]) { const gl = g + s * Math.PI / 2, bx = sx + Math.sin(gl) * .42, bz = sz + Math.cos(gl) * .42; if (libre(bx, bz, .1)) { const c = ruta(de, [sx, sz]).largo + extra + Math.abs(Math.atan2(Math.sin(gl - this.giro()), Math.cos(gl - this.giro()))) * .03 + (this.tapa(bx, bz).length ? .8 : 0); if (lado === null || c < costo) { lado = { x: bx, z: bz, g: gl, limpio: !this.tapa(bx, bz).length }; costo = c; } } } if (lado && (!k || costo < k.costo)) k = { item: x, x: sx, z: sz, g, lado, costo, cama: p.y > .15 }; };
      if (p.y > .15 && p.z < -.3 && p.x > -.17) for (const dx of [0, .1, -.1]) { const sx = Math.max(.07, Math.min(.27, p.x + dx)); prueba(sx, -.55, Math.atan2(p.x - sx, p.z + .55), Math.abs(dx)); } // está sobre el velador
      else if (p.y > .15 && p.z < -.3) for (const dx of [0, .2, -.2, .4, -.4]) { if (mucho()) { this.brazos(); yield; t0 = performance.now(); } const sx = Math.max(-1.45, Math.min(-.25, p.x + dx)); prueba(sx, -.2, Math.atan2(p.x - sx, p.z + .2), Math.abs(dx)); } // está sobre la cama: desde el borde
      else { if (hyp(p.x, p.z, l.x, l.z) > 3.6) continue; for (let i = 0; i < 16; i++) { if (mucho()) { this.brazos(); yield; t0 = performance.now(); } const g = i * Math.PI / 8, c = Math.cos(g), s = Math.sin(g), sx = p.x - (mano.x * c + mano.z * s), sz = p.z - (mano.z * c - mano.x * s); if (libre(sx, sz)) prueba(sx, sz, g, 0); } if (!k) for (let i = 0; i < 16; i++) for (const r of [.3, .4, .5]) { if (mucho()) { this.brazos(); yield; t0 = performance.now(); } const g = i * Math.PI / 8, sx = p.x - Math.sin(g) * r, sz = p.z - Math.cos(g) * r; if (libre(sx, sz)) prueba(sx, sz, g, r); } }
      if (k && (!mejor || k.costo < mejor.costo)) mejor = k;
    }
    if (!mejor && !cerca) for (const x of this.items.values()) if (x.en === 'mundo' && x.l.y < .2) { const d = hyp(x.l.x, x.l.z, .5, .2) || 1; x.movida = true; this.poner(x, this.m.punto(x.l.x + (.5 - x.l.x) / d * .012, x.l.y, x.l.z + (.2 - x.l.z) / d * .012, this.v)); break; } // la dejaron donde él no cabe: se corre de a poco hacia el medio, hasta que la alcance
    return mejor;
  }
  *recoge() {
    const { yo, m, vida } = this;
    try {
      for (;;) {
        if (!this.cargada) { if (this.cosa.en === 'tuya') { this.soltarBrazos(); yo.mira = vida.ojos; yield; continue; } }
        let q = !this.cargada && this.seguido && this.quedan.length ? yield* this.elige(true) : null; const alLado = !!q; if (!q) estorba(this.estorbos()); if (!q && !this.cargada) { yield* this.levanta(); continue; }
        if (!this.quedan.length) break; q ??= yield* this.elige(); if (!q) { this.brazos(); yo.mira = vida.ojos; yield; continue; } // las que faltan las tiene la persona en la mano
        const x = q.item, vale = () => this.items.get(x.d.id) === x && x.en === 'mundo';
        if (!alLado) { yield* this.camina(q.x, q.z, q.lado.g); if (!vale() || q.lado.limpio && this.tapa(q.lado.x, q.lado.z).length) continue; /* mientras llegaba le pusieron ropa ahí: busca de nuevo */ yield* this.deja(q.lado.x, q.lado.z); }
        yield* this.camina(q.x, q.z, q.g); if (!vale()) continue; const h = this.medios.get(x.d.id), grande = Math.max(h[0], h[2]) > .12 && this.seguido;
        // toma la prenda: agachado como en la grabación; en la cama, estirando los brazos
        const re = yo.ac.recoger; let a = null; yo.mira = x.pos; if (!q.cama) { yo.hacer('recoger', { vel: 2.6, ent: .2, sal: .25 }); a = yo.accion; while (yo.accion === a && a.q < re.marca) { if (a.q > re.marca - 24) { if (grande) this.dosManos(x.pos, h); else yo.alcanzar('D', V().copy(x.pos)); } yield; } }
        else { let t = 0; while (t < .55 && vale()) { const lado = s => V(Math.cos(yo.giro) * s * .08, .03, -Math.sin(yo.giro) * s * .08).add(x.pos); yo.alcanzar('I', lado(1)); yo.alcanzar('D', lado(-1)); t += yield; } }
        if (!vale()) { yo.alcanzar('I', null); yo.alcanzar('D', null); yo.terminar(); continue; }
        const d = x.d, rot = x.rot.clone(), desde = m.aLocal(x.pos, {}); this.quitarItem(d.id); this.mano = { d, rot, p: V(desde.x, desde.y, desde.z), s: 1 }; // ya es suya
        let t = 0; const rot0 = rot.clone(), lleva = (dt, subir) => { t += dt; if (grande) return this.llevaGrande(t, desde, rot0, h); const p = yo.agarre('D', this.v); if (subir > 0) p.lerp(yo.agarre('I', this.w), .5 * subir); const u = suave(t / .18); m.aLocal(p, this.P); this.mano.p.set(desde.x + (this.P.x - desde.x) * u, desde.y + (this.P.y - desde.y) * u, desde.z + (this.P.z - desde.z) * u); this.enMano(); };
        if (!grande) { yo.alcanzar('D', null); yo.alcanzar('I', null); } yo.cierra.D = .8; yo.cierra.I = .6; this.m.suena('tomar');
        if (a) { while (yo.accion === a && a.q < re.marca + 22) lleva(yield, 0); yo.terminar(); while (yo.accion === a) lleva(yield, 0); }
        // se vuelve hacia el canasto y la echa adentro
        const c = this.cosa; yo.mira = c.pos; let w = 0; while (w < .7) { const g = Math.atan2(c.pos.x - yo.raiz.x, c.pos.z - yo.raiz.z), dg = Math.atan2(Math.sin(g - yo.giro), Math.cos(g - yo.giro)); if (Math.abs(dg) < .2) break; yo.meta = { x: yo.raiz.x, z: yo.raiz.z, giro: g }; const dt = yield; w += dt; lleva(dt, Math.min(1, w * 4)); } yo.meta = null;
        let s = 0; const boca = V(), sobre = this.mano.p.clone(); while (s < .4) { boca.copy(c.pos); boca.y += this.boca; if (grande) { const dt = yield; s += dt; m.aLocal(boca, this.P); this.P.y += .12; this.mano.p.lerpVectors(sobre, this.P, suave(s / .4)); m.punto(this.mano.p.x, this.mano.p.y, this.mano.p.z, this.w); this.dosManos(this.w, h); this.enMano(); continue; } const lado = k => V(Math.cos(yo.giro) * k * .1, 0, -Math.sin(yo.giro) * k * .1).add(boca); yo.alcanzar('I', lado(1)); yo.alcanzar('D', lado(-1)); const dt = yield; s += dt; lleva(dt, 1); }
        const p0 = this.mano.p.clone(), fin = () => { m.aLocal(c.pos, this.P); return this.P.setY(this.P.y + this.hondo); }, cabe = this.seguido ? Math.min(1, .055 / Math.max(...h)) : 1, dura = this.seguido ? .36 : .22, q0 = this.mano.rot.clone(), q1 = this.q2.setFromAxisAngle(V(Math.cos(yo.giro), 0, -Math.sin(yo.giro)), grande ? 1.3 : 0).clone().multiply(q0); let k = 0; while (k < 1) { k = Math.min(1, k + (yield) / dura); this.mano.s = 1 + (cabe - 1) * suave(k); if (grande) { this.mano.rot.slerpQuaternions(q0, q1, suave(k * 1.6)); if (k > .35) { yo.alcanzar('I', null); yo.alcanzar('D', null); } } const f = fin(); this.mano.p.lerpVectors(p0, f, suave(k)); this.mano.p.y += Math.sin(Math.PI * k) * .1; this.enMano(); }
        this.mano = null; yo.alcanzar('I', null); yo.alcanzar('D', null); yo.cierra.I = yo.cierra.D = 0; this.juntar(d.id);
        if (this.quedan.length && !this.seguido) yield* this.levanta();
      }
      if (m.fase === this.alRecibir) this.completa();
    } finally {
      if (this.mano) { const { d, rot, p } = this.mano; this.mano = null; if (this.activo && !this.juntadas.has(d.id)) { const x = Math.max(PIEZA.x0 + .15, Math.min(PIEZA.x1 - .1, p.x)), z = Math.max(PIEZA.z0 + .15, Math.min(PIEZA.z1 - .1, p.z)); this.crearItem(d, m.punto(x, Math.max(.06, p.y), z, V()), rot); } } // lo interrumpieron con una prenda en la mano: cae ahí
      yo.meta = null; this.soltarBrazos(); yo.terminar(); if (this.cargada) this.carga();
    }
  }
  completa() { this.m.fase = 'capucha'; this.m.cosas.pieza.ir({ cortina: .72 }); } // ya recogió todo
  dosManos(p, h) { const { yo } = this, w = Math.min(.19, Math.max(h[0], h[2])), f = -.05; for (const [s, k] of [['I', 1], ['D', -1]]) { this.v.set(Math.cos(yo.giro) * k * w + Math.sin(yo.giro) * f, 0, -Math.sin(yo.giro) * k * w + Math.cos(yo.giro) * f).add(p); yo.alcanzar(s, this.v); } } // lo grande, por los dos lados
  llevaGrande(t, desde, rot0, h) { // la sube derecha hasta delante del pecho, con un lado hacia él
    const { yo, m } = this, u = suave(t / .55), o = this.mano, dice = V(0, 0, 1).applyQuaternion(rot0), g = Math.atan2(dice.x, dice.z) - yo.giro, cuarto = Math.round(g / (Math.PI / 2)) * Math.PI / 2; o.rot.slerpQuaternions(rot0, this.q2.setFromAxisAngle(ARRIBA, yo.giro + cuarto), u); this.regadas.cerrar(o.d.id, suave(t / .4));
    m.aLocal(this.w.set(Math.sin(yo.giro) * .27, .4, Math.cos(yo.giro) * .27).add(yo.raiz), this.P); o.p.set(desde.x + (this.P.x - desde.x) * u, desde.y + (this.P.y - desde.y) * u, desde.z + (this.P.z - desde.z) * u); m.punto(o.p.x, o.p.y, o.p.z, this.w); this.dosManos(this.w, h); this.enMano();
  }
  enMano() { const { d, rot, p, s = 1 } = this.mano, q = this.q.setFromAxisAngle(ARRIBA, -this.m.giro).multiply(rot), h = this.medios.get(d.id)[1]; this.w.set(0, -h * s, 0).applyQuaternion(q).add(p); this.regadas.mover(d.id, this.w, q, s); }

  // ---- al terminar: lo deja junto a la cama, se baja la capucha y se sienta
  *capucha() {
    const { yo, m, vida } = this, cap = m.capucha;
    try {
      if (!this.dejado) { if (!this.cargada) yield* this.levanta(); const x = this.final.x + .42; yield* this.camina(x, this.final.z, -Math.PI / 2); yield* this.deja(this.final.x, this.final.z); this.dejado = true; }
      if (!this.sinCapucha) {
        yield* this.camina(-.75, .02, 0); yo.mira = null; const cab = V(), pon = (s, sube, ade) => { const p = yo.leer('cabeza'); return V(s, sube, ade).applyQuaternion(p.rot).add(p.pos); }; let t = 0;
        while (t < .55) { yo.alcanzar('I', pon(.17, .13, .1)); yo.alcanzar('D', pon(-.17, .13, .1)); yo.cierra.I = yo.cierra.D = .7; t += yield; } // las dos manos al borde de la capucha
        cap.bajar(1.2); this.sinCapucha = true; t = 0; while (t < 1.25) { const u = suave(t / 1.1); yo.alcanzar('I', pon(.19, .16 - .2 * u, .08 - .24 * u)); yo.alcanzar('D', pon(-.19, .16 - .2 * u, .08 - .24 * u)); t += yield; } // la echa hacia atrás
        this.soltarBrazos(); t = 0; while (t < .5) t += yield;
      }
      m.fase = 'sentado';
    } finally { yo.meta = null; this.soltarBrazos(); if (this.cargada) this.carga(); }
  }
  *sentarse() { // se sienta en el borde, cabizbajo
    const { yo } = this; yo.mira = null; if (!(yield* this.camina(BORDE_X, BORDE_Z, 0, .45))) return; yo.alLecho(this.m.lecho, false, BORDE_X);
  }
}
