// El bosque: sacar un arbolito del inventario, plantarlo en una superficie real y verlo crecer. Todo en "alturas de humanito".
import * as THREE from 'three';
import { G } from './cuerpo.js'; import { arbol } from './cosas.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), hyp = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), suave = x => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const MAX = 6, TRONCO = .14, CRECE = 5, CHICO = .11; // radio del tronco, segundos que tarda y tamaño con que parte
// membresía 32 | 1024: manos, cosas y su cuerpo chocan, pero los rayos del cuarto, el rayo de la mano y su "zona" no lo ven (así puede seguir en calma)
const CHOQUE = ((32 | 1024) << 16) | 0xffff;
// el arbolito solo choca con el cuarto y con tus manos: así no lo empuja a él ni queda montado sobre un tronco
const BROTE_SUELTO = (32 << 16) | 8 | 16, BROTE_EN_MANO = (32 << 16) | 8;
const AMARILLO = new THREE.Color('#ffcf4a'), ROJIZO = new THREE.Color('#e0583f');

export class Bosque {
  constructor({ R, mundo, yo, vida, capa, suena }) {
    Object.assign(this, { R, mundo, yo, vida, capa, suena, arboles: [], brote: null, espera: 25, t: 0, revisa: 0, anilloT: 0, rodeo: null });
    // geometrías y material compartidos entre todos los árboles
    this.geo = []; this.viento = { value: 0 }; this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78 });
    this.mat.onBeforeCompile = s => { s.uniforms.uViento = this.viento; s.vertexShader = 'uniform float uViento;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float h = clamp(position.y / 2.5, 0., 1.), a = h * h, f = uViento * 1.6 + modelMatrix[3].x * 9. + modelMatrix[3].z * 7.; transformed.x += .012 * a * sin(f + position.y * 1.7); transformed.z += .008 * a * cos(f * 1.3 + position.x * 3.); }'); };
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(.5, 'rgba(0,0,0,.3)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    this.geoSombra = new THREE.CircleGeometry(.55, 24).rotateX(-Math.PI / 2); this.matSombra = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    this.anillo = new THREE.Mesh(new THREE.RingGeometry(.262, .3, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: AMARILLO, transparent: true, opacity: .9, depthWrite: false, toneMapped: false })); this.anillo.visible = false; this.anillo.renderOrder = 2; capa.add(this.anillo);
    // ganchos: cómo camina, rodea y dónde pone el canasto
    const antes = yo.evita; yo.evita = (x, z) => antes?.(x, z) || this.frena(x, z);
    vida.desvio = q => this.desvio(q); vida.estorba = (x, z, margen) => this.estorba(x, z, margen);
  }
  get quedan() { return MAX - this.arboles.length - (this.brote ? 1 : 0); }
  radio(a) { return a.r ?? TRONCO * a.k; }
  // todo lo que estorba en el piso: troncos en pie y, si hay, tocones y leños
  circulos() { return this.otros ? [...this.arboles, ...this.otros()] : this.arboles; }
  estorba(x, z, margen = 0) { return this.circulos().some(a => Math.hypot(x - a.x, z - a.z) < this.radio(a) + margen); }
  alNivel(a) { return Math.abs(a.y - this.yo.raiz.y) < .5; }
  // un paso que lo acerca demasiado a un tronco no vale; alejarse siempre vale
  frena(x, z) { const p = this.yo.raiz; return this.circulos().some(a => { const d = Math.hypot(x - a.x, z - a.z); return d < this.radio(a) + .16 && d < Math.hypot(p.x - a.x, p.z - a.z) && this.alNivel(a); }); }
  // si el camino recto pasa por un tronco, devuelve un punto al lado para rodearlo (null: seguir derecho)
  desvio(q) {
    const p = this.yo.raiz, dx = q.x - p.x, dz = q.z - p.z, l2 = dx * dx + dz * dz; let a = null, cual = 2;
    for (const b of this.circulos()) { if (!this.alNivel(b) || !l2) continue; const k = Math.min(1, ((b.x - p.x) * dx + (b.z - p.z) * dz) / l2); if (k > .02 && k < cual && Math.hypot(p.x + dx * k - b.x, p.z + dz * k - b.z) < this.radio(b) + .24) { a = b; cual = k; } }
    if (!a) return this.rodeo = null;
    if (a.grupo) return this.porLaPunta(a.grupo, p, q); // un leño se rodea por una de sus puntas
    const desde = Math.atan2(p.z - a.z, p.x - a.x), falta = Math.atan2(q.z - a.z, q.x - a.x) - desde, corto = Math.atan2(Math.sin(falta), Math.cos(falta)); if (Math.abs(corto) < .5) return this.rodeo = null; // ya está del mismo lado
    if (this.rodeo?.a !== a) this.rodeo = { a, lado: Math.sign(corto) || 1, t: this.t }; // se queda con ese lado mientras pasa
    else if (this.yo.bloqueado > .3 && this.t - this.rodeo.t > 1) { this.rodeo.lado *= -1; this.rodeo.t = this.t; } // por ese lado no hay paso
    const g = desde + this.rodeo.lado * Math.min(1, Math.abs(corto)), r = this.radio(a) + .4; return { x: a.x + Math.cos(g) * r, z: a.z + Math.sin(g) * r };
  }
  porLaPunta(g, p, q) { // g: centro (x, z), eje (ux, uz), medio largo y radio de un leño
    const m = g.radio + .3, lado = t => Math.sign((t.z - g.z) * g.ux - (t.x - g.x) * g.uz) || 1, sp = lado(p), sq = lado(q);
    const punto = (s, l) => ({ x: g.x + g.ux * s * (g.medio + m) - g.uz * l * m, z: g.z + g.uz * s * (g.medio + m) + g.ux * l * m });
    const largo = s => { const a = punto(s, sp), b = punto(s, sq); return Math.hypot(a.x - p.x, a.z - p.z) + Math.hypot(q.x - b.x, q.z - b.z); };
    const despejado = w => { for (let i = 1; i <= 12; i++) { const x = p.x + (w.x - p.x) * i / 12 - g.x, z = p.z + (w.z - p.z) * i / 12 - g.z, t = Math.max(-g.medio, Math.min(g.medio, x * g.ux + z * g.uz)); if (Math.hypot(x - g.ux * t, z - g.uz * t) < g.radio + .2) return false; } return true; };
    if (this.rodeo?.a !== g) this.rodeo = { a: g, lado: largo(1) < largo(-1) ? 1 : -1, t: this.t };
    else if (this.yo.bloqueado > .3 && this.t - this.rodeo.t > 1) { this.rodeo.lado *= -1; this.rodeo.t = this.t; } // por esa punta no hay paso
    const lejos = punto(this.rodeo.lado, sq); return despejado(lejos) ? lejos : punto(this.rodeo.lado, sp);
  }
  // el punto más cercano a (x, z) que queda a d o más de todos los troncos
  despeja(x, z, d = .5) {
    const bien = (x, z) => this.circulos().every(a => Math.hypot(x - a.x, z - a.z) >= d - TRONCO + (a.r ?? TRONCO) - 1e-4) && !this.ocupado?.(x, z); if (bien(x, z)) return { x, z };
    for (let r = .05; r < 4; r += .05) for (let i = 0; i < 24; i++) { const g = i * Math.PI / 12, px = x + Math.cos(g) * r, pz = z + Math.sin(g) * r; if (bien(px, pz)) return { x: px, z: pz }; }
    return { x, z };
  }
  // ---- superficies reales
  superficie(x, y, z, max) { const h = this.mundo.castRayAndGetNormal(new this.R.Ray({ x, y, z }, { x: 0, y: -1, z: 0 }), max, true, undefined, G.rayoCuarto); return h && { y: y - h.timeOfImpact, n: h.normal.y }; }
  // ¿se puede plantar en (x, z), sobre la superficie de altura y0? devuelve la altura exacta o null
  sirve(x, z, y0) {
    const alto = (x, z) => { const s = this.superficie(x, y0 + .25, z, .5); return s && s.n > .9 ? s.y : null; }, y = alto(x, z); if (y === null || Math.abs(y - y0) > .05) return null;
    for (const [a, b] of [[.12, 0], [-.12, 0], [0, .12], [0, -.12]]) { const h = alto(x + a, z + b); if (h === null || Math.abs(h - y) > .05) return null; }
    const { yo, vida } = this, p = { x, z }; if (this.arboles.some(a => hyp(a, p) < .9) || hyp(yo.raiz, p) < .45 || this.otros?.().some(a => hyp(a, p) < a.r + .3) || (vida.can.b && vida.can.m.visible && hyp(vida.can.pos, p) < .35)) return null;
    for (let i = 0; i < 8; i++) { const g = i * Math.PI / 4; if (this.mundo.castRay(new this.R.Ray({ x, y: y + .5, z }, { x: Math.cos(g), y: 0, z: Math.sin(g) }), .45, true, undefined, G.rayoCuarto)) return null; }
    return y;
  }
  lugar(x, z, y0) { // ahí mismo o, si no se puede, lo más cerca posible (hasta 0,7)
    for (let r = 0; r <= .701; r += .1) for (let i = 0, n = r ? 12 : 1; i < n; i++) { const g = i / n * Math.PI * 2, px = x + Math.cos(g) * r, pz = z + Math.sin(g) * r, y = this.sirve(px, pz, y0); if (y !== null) return { x: px, y, z: pz }; }
    return null;
  }
  // ---- el arbolito
  sacar(p) { // queda flotando en p esperando que lo tomes; devuelve false si no quedan
    let b = this.brote; if (b && b.c.en === 'nada') b = this.brote = null; if (b?.c.en === 'tuya') return true;
    if (!b) { if (this.quedan <= 0) return false; b = this.brote = { c: this.vida.crear('brote', p), p: V() }; }
    else { b.c.b.setTranslation(p, true); b.c.pos.copy(p); }
    Object.assign(b, { flota: true, no: false, t: 0 }); b.p.copy(p); return true;
  }
  guardarBrote() { if (this.brote) this.vida.quitar(this.brote.c); this.brote = null; }
  pasoBrote(dt) {
    const b = this.brote; this.anillo.visible = false; if (!b) return; const c = b.c; if (c.en === 'nada') { this.brote = null; return; } // se perdió: vuelve al inventario
    if (c.en === 'tuya') { b.tomado = true; b.flota = b.no = false; b.t = 0; this.vida.choca(c, BROTE_EN_MANO); this.mostrarAnillo(c, dt); return; }
    this.vida.choca(c, BROTE_SUELTO); if ((b.t += dt) > this.espera) { this.guardarBrote(); return; }
    if (b.flota) { this.vida.flotar(c, b.p); return; }
    if (b.no) return; const v = c.b.linvel(), rapidez = Math.hypot(v.x, v.y, v.z), s = this.superficie(c.pos.x, c.pos.y + .05, c.pos.z, 60); if (!s || s.n < .9 || rapidez >= 2.5) return;
    const alto = c.pos.y - s.y; if (alto > c.r + .05 && !(rapidez < .2 && b.t > .6 && alto < .45)) return; // la segunda parte: quedó quieto sobre el canasto
    const q = this.lugar(c.pos.x, c.pos.z, s.y);
    if (!q) { b.no = true; this.suena('no'); c.b.setLinvel({ x: 0, y: 2.2, z: 0 }, true); return; }
    this.guardarBrote(); this.plantar(q.x, q.y, q.z);
  }
  mostrarAnillo(c, dt) {
    const s = this.superficie(c.pos.x, c.pos.y + .05, c.pos.z, 40); if (!s || s.n < .9) return; this.anillo.visible = true; this.anillo.position.set(c.pos.x, s.y + .008, c.pos.z);
    if ((this.anilloT -= dt) <= 0) { this.anilloT = .1; this.anillo.material.color.copy(this.sirve(c.pos.x, c.pos.z, s.y) === null ? ROJIZO : AMARILLO); }
  }
  // ---- los árboles
  plantar(x, y, z) {
    if (this.arboles.length >= MAX) return null; const v = Math.floor(Math.random() * 3), m = new THREE.Mesh(this.geo[v] ??= arbol(v), this.mat); m.castShadow = m.receiveShadow = true; m.rotation.order = 'XZY'; m.rotation.y = Math.random() * Math.PI * 2;
    const a = { x, y, z, v, golpes: 0, yBien: y, m, sombra: new THREE.Mesh(this.geoSombra, this.matSombra), g: 0, k: this.k ?? 1, cuerpo: null, col: null, mira: V(), listo: false, fuera: false }; this.capa.add(m, a.sombra); this.arboles.push(a); this.colocar(a); this.suena('plantar'); this.suena('crecer');
    const { yo, vida } = this; if (yo.estado === 'depie' && !yo.agarres.size && !vida.suya && (!vida.tarea || vida.ocio)) vida.empezar(vida.admirar(a));
    return a;
  }
  colocar(a) { // tamaño según cuánto ha crecido, con un rebote suave al final
    const rebote = (a.k < 1 ? .02 : .07) * Math.sin(Math.PI * Math.min(1, Math.max(0, (a.g - .75) / .25))), e = (CHICO + (1 - CHICO) * suave(a.g / .85) + rebote) * a.k;
    a.m.position.set(a.x, a.y, a.z); a.m.scale.setScalar(e); a.sombra.position.set(a.x, a.y + .004, a.z); a.sombra.scale.setScalar(e); a.mira.set(a.x, a.y + 2 * e, a.z);
  }
  tronco(a) { // choque solo del tronco, nunca de la copa
    if (!a.cuerpo) a.cuerpo = this.mundo.createRigidBody(this.R.RigidBodyDesc.fixed().setTranslation(a.x, a.y, a.z)); else a.cuerpo.setTranslation({ x: a.x, y: a.y, z: a.z }, true);
    if (a.col && a.hechoK === a.k) return; if (a.col) this.mundo.removeCollider(a.col, false); a.hechoK = a.k; a.col = this.mundo.createCollider(this.R.ColliderDesc.cylinder(.7 * a.k, this.radio(a)).setTranslation(0, .7 * a.k, 0).setCollisionGroups(CHOQUE), a.cuerpo);
  }
  celebrar(a) {
    for (let i = 0; i < 14; i++) { const g = Math.random() * Math.PI * 2, r = (.3 + Math.random() * .45) * a.k; this.vida.mig.push({ p: V(a.x + Math.cos(g) * r, a.y + (1.6 + Math.random() * .7) * a.k, a.z + Math.sin(g) * r), v: V(Math.cos(g) * .5, .4 + Math.random() * 1.2, Math.sin(g) * .5), t: 0, s: .014 + Math.random() * .012, col: new THREE.Color(i % 2 ? '#8fcf45' : '#c6e255') }); }
    while (this.vida.mig.length > 36) this.vida.mig.shift(); this.suena('arbol');
  }
  cuadro(dt, S) {
    this.t += dt; this.viento.value = this.t; this.k ??= Math.min(1, 1.9 / (2.5 * S)); this.pasoBrote(dt);
    const mira = (this.revisa -= dt) <= 0; if (mira) this.revisa = .5;
    for (const a of this.arboles) {
      if (mira) { const s = this.superficie(a.x, a.y + .6, a.z, 1.2); if (s && s.n > .9) a.yBien = s.y; } // el visor va corrigiendo la altura del piso
      const mueve = Math.abs(a.yBien - a.y) > .001; if (mueve) a.y += (a.yBien - a.y) * Math.min(1, dt * 6);
      const antes = a.g; if (a.g < 1) a.g = Math.min(1, a.g + dt / CRECE); if (antes < 1 || mueve) this.colocar(a);
      if (a.g > .5 && (!a.cuerpo || mueve)) this.tronco(a);
      if (a.g === 1 && !a.listo) { a.listo = true; this.celebrar(a); }
    }
    // si quedó de pie metido en un tronco (lo lanzaron ahí), se hace a un lado
    const { yo } = this; if (yo.estado === 'depie' && !yo.meta && this.arboles.some(a => this.alNivel(a) && hyp(a, yo.raiz) < this.radio(a) + .12)) { const p = this.despeja(yo.raiz.x, yo.raiz.z, TRONCO + .18), dx = p.x - yo.raiz.x, dz = p.z - yo.raiz.z, l = Math.hypot(dx, dz), k = Math.min(1, dt * .6 / (l || 1)); yo.mover(dx * k, 0, dz * k); }
  }
  // cambia de tamaño: cada árbol queda en su lugar real; ninguno pasa de 1,9 m
  reescala(f, S) {
    this.k = Math.min(1, 1.9 / (2.5 * S)); if (this.brote) this.brote.p.multiplyScalar(f); this.rodeo = null;
    for (const a of this.arboles) { a.x *= f; a.y *= f; a.z *= f; a.yBien *= f; a.k = this.k; this.colocar(a); if (a.cuerpo) this.tronco(a); }
    const { yo } = this, p = yo.raiz; if (this.arboles.some(a => this.alNivel(a) && hyp(a, p) < this.radio(a) + .22)) { const q = this.despeja(p.x, p.z, TRONCO * this.k + .24); yo.mover(q.x - p.x, 0, q.z - p.z); }
  }
  // el visor recentró la pieza: M lleva las coordenadas viejas a las nuevas, así cada árbol sigue en su lugar real
  mudar(M) {
    const p = V(), giro = Math.atan2(M.elements[8], M.elements[10]); if (this.brote) this.brote.p.applyMatrix4(M); this.rodeo = null;
    for (const a of this.arboles) { p.set(a.x, a.y, a.z).applyMatrix4(M); a.x = p.x; a.z = p.z; a.y = a.yBien = p.y; a.m.rotation.y += giro; this.colocar(a); if (a.cuerpo) this.tronco(a); }
  }
  quitar(a) { // deja de existir como árbol en pie: su lugar vuelve al inventario
    const i = this.arboles.indexOf(a); if (i < 0) return; this.arboles.splice(i, 1); a.fuera = true; this.capa.remove(a.m, a.sombra); if (a.cuerpo) this.mundo.removeRigidBody(a.cuerpo); a.cuerpo = a.col = null; this.rodeo = null;
  }
  vaciar() {
    this.guardarBrote(); this.anillo.visible = false; this.rodeo = null;
    for (const a of this.arboles) { a.fuera = true; this.capa.remove(a.m, a.sombra); if (a.cuerpo) this.mundo.removeRigidBody(a.cuerpo); } this.arboles.length = 0;
  }
}
