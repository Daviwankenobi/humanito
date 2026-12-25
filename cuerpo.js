// Cuerpo físico del humanito. Todo se calcula en "alturas de humanito" (1 = su estatura), sin importar su tamaño en el cuarto.
import * as THREE from 'three';
import { clone } from './lib/SkeletonUtils.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
const paso = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const ARRIBA = V(0, 1, 0), A = 42 * Math.PI / 180;
// grupos de choque: tronco 1, brazo/muslo 2, antebrazo/pierna 4 (el segundo humanito: 64, 128, 512), cuarto 8, manos 16, cosas 32
const grupo = (soy, choco) => (soy << 16) | choco;
const CAPAS = [[1, 2, 4], [64, 128, 512]], TODOS = 1 | 2 | 4 | 64 | 128 | 512;
export const G = { cuarto: grupo(8, 0xffff), mano: grupo(16, TODOS | 32), cosa: grupo(32, 0xffff), rayoCuarto: grupo(256, 8), techo: grupo(8, 0xffff & ~256), rayoCuerpo: grupo(0xffff, TODOS) };
const capas = i => { const [t, c, l] = CAPAS[i], o = TODOS & ~(t | c | l) | 8 | 16 | 32; return { tronco: grupo(t, l | o), cerca: grupo(c, o), lejos: grupo(l, t | l | o), punta: grupo(l, 16 | 32), alza: grupo(l, 8 | 16 | 32), zona: grupo(t | c | l, 8 | 16) }; }; // zona: lo que puede tocarlo, cuarto y manos


export function definir(p) { // p(nombre) = posición del hueso en reposo
  const d = {
    cadera: { g: 'tronco', den: .58, col: [[V(-.04, .325, 0), V(.04, .325, 0), .125]] },
    pecho: { padre: 'cadera', ancla: p('cintura'), g: 'tronco', den: 1, col: [[V(0, .42, 0), V(0, .51, 0), .1]], lim: [[-.5, .8], [-.5, .5], [-.4, .4]] },
    cabeza: { padre: 'pecho', ancla: p('cabeza'), g: 'tronco', den: .13, col: [[V(0, .79, .012), null, .172], [V(0, .99, -.03), null, .13], [V(0, .86, -.13), null, .125]], lim: [[-.6, .6], [-1, 1], [-.45, .45]] },
  };
  for (const [s, m] of [['I', 1], ['D', -1]]) {
    const h = p('brazo' + s), c = p('antebrazo' + s), w = p('mano' + s), dir = w.clone().sub(c).normalize(), z = (a, b) => m > 0 ? [a, b] : [-b, -a];
    d['brazo' + s] = { padre: 'pecho', ancla: h, g: 'cerca', den: 1, col: [[h, c, .036]], lim: [[-2.8, 1], [-.9, .9], z(-.75, 1.7)] };
    d['antebrazo' + s] = { padre: 'brazo' + s, ancla: c, g: 'lejos', den: 1, col: [[c, w, .027], [w.clone().addScaledVector(dir, .045), null, .036], [w.clone().addScaledVector(dir, .085), null, .022]], eje: V(Math.cos(A), m * Math.sin(A), 0), lim: [[-2.1, .05], [-.2, .2], [-.2, .2]] };
    const mu = p('muslo' + s), r = p('pierna' + s), t = p('pie' + s);
    d['muslo' + s] = { padre: 'cadera', ancla: mu, g: 'cerca', den: .3, col: [[mu, r, .082]], lim: [[-2, .5], [-.4, .4], z(-.2, .7)] };
    d['pierna' + s] = { padre: 'muslo' + s, ancla: r, g: 'lejos', den: 1.5, col: [[r, t.clone().setY(.075), .035], [V(t.x + m * .003, .029, -.02), V(t.x + m * .01, .029, .08), .028]], lim: [[0, 1.9], [-.08, .08], [-.08, .08]] };
  }
  return d;
}
// puntos del cuerpo que pueden tocar una superficie, en reposo: [hueso, punto, radio]
export function apoyos(def, rep) {
  const o = []; for (const n in def) if (n !== 'cabeza') def[n].col.forEach(([a, c, r], i) => { if ((n.startsWith('ante') || n.startsWith('pierna')) && i) return; o.push([n, a, r]); if (c && !n.startsWith('pierna')) o.push([n, c, r]); });
  for (const [s, m] of [['I', 1], ['D', -1]]) { const w = rep['mano' + s], d = V(m * Math.sin(A), -Math.cos(A), 0), t = rep['pie' + s]; o.push(['mano' + s, w.clone().addScaledVector(d, .02), .03], ['mano' + s, w.clone().addScaledVector(d, .05), .03], ['dedos' + s, w.clone().addScaledVector(d, .095), .022], ['pie' + s, V(t.x, .028, -.03), .028], ['pie' + s, V(t.x + m * .006, .022, .09), .022]); } return o;
}
const aVector = (q, o) => { if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); const s = Math.hypot(q.x, q.y, q.z), a = 2 * Math.atan2(s, q.w); return s < 1e-7 ? o.set(0, 0, 0) : o.set(q.x, q.y, q.z).multiplyScalar(a / s); };
const deVector = (v, o) => { const a = v.length(); return a < 1e-7 ? o.identity() : o.setFromAxisAngle(v1.copy(v).divideScalar(a), a); };
const inercia = (b, e) => { const m = b.effectiveWorldInvInertia(); return e.x * (m.m11 * e.x + 2 * m.m12 * e.y + 2 * m.m13 * e.z) + e.y * (m.m22 * e.y + 2 * m.m23 * e.z) + e.z * m.m33 * e.z; };
const v1 = V(), v2 = V(), v3 = V(), v4 = V(), v5 = V(), q1 = Q(), q2 = Q(), q3 = Q(), q4 = Q(), e1 = new THREE.Euler();

// sentado en el suelo con las piernas cruzadas y la tablet en las manos: la pose que aprobó David (imagenes/etapa-1/fase1-entrega2-imagen.png). [x, y, z, w] de cada hueso
const ASIENTO = { y: .075, h: { cadera: [-.05, 0, 0, .9988], cintura: [.0899, 0, 0, .996], pecho: [.06, 0, 0, .9982], cuello: [.025, 0, 0, .9997], cabeza: [.1494, 0, 0, .9888], brazoI: [-.4485, .1977, -.139, .8605], antebrazoI: [-.1956, -.4563, -.4291, .7546], manoI: [.2645, .199, -.0827, -.94], dedosI: [.0799, .0333, -.3303, .9399], brazoD: [-.4485, -.1977, .139, .8605], antebrazoD: [-.1956, .4563, .4291, .7546], manoD: [.2645, -.199, .0827, -.94], dedosD: [-.0799, .0333, -.3303, -.9399], musloI: [.7371, -.5564, .2668, -.2754], piernaI: [-.8645, -.0344, -.0114, -.5013], pieI: [.2648, -.5377, .6915, .4032], musloD: [.738, .5963, -.2787, -.1485], piernaD: [-.9718, .0387, .0053, -.2326], pieD: [.2611, .3437, -.7859, .4428] } };

export class Humanito {
  constructor(R, mundo, escena, clips, mov, acciones, cual = 0) {
    this.capas = capas(cual); this.otros = []; this.evita = null; this.R = R; this.mundo = mundo; this.escena = escena; this.g = 28; this.t = 0; this.estado = 'suelto'; this.fuerza = 0; this.reloj = 0; this.raiz = V(); this.giro = 0; this.mira = null; this.agarres = new Map(); this.avisos = []; this.puntas = [];
    escena.updateMatrixWorld(true); this.hueso = {}; escena.traverse(o => { if (o.isBone) this.hueso[o.name] = o; }); this.reposo = {}; for (const n in this.hueso) this.reposo[n] = this.hueso[n].getWorldPosition(V());
    this.guia = clone(escena); this.gh = {}; this.guia.traverse(o => { if (o.isBone) this.gh[o.name] = o; }); // esqueleto invisible: marca la pose deseada
    this.mix = new THREE.AnimationMixer(this.guia); this.acc = {}; for (const c of clips) { const a = this.acc[c.name] = this.mix.clipAction(c); a.play(); a.setEffectiveWeight(c.name === 'Quieto' ? 1 : 0); } this.peso = { Quieto: 1, Saludar: 0, Caminar: 0 };
    this.def = definir(n => this.reposo[n].clone()); this.p = {}; this.orden = Object.keys(this.def);
    for (const n of this.orden) {
      const d = this.def[n], o = this.reposo[n], b = mundo.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(o.x, o.y, o.z).setAngularDamping(1.2).setLinearDamping(.08).setCanSleep(false).setCcdEnabled(true)); d.col.forEach(([a, c, r], i) => {
        const m = c ? a.clone().add(c).multiplyScalar(.5) : a, f = c ? R.ColliderDesc.capsule(a.distanceTo(c) / 2, r) : R.ColliderDesc.ball(r); if (c) { q1.setFromUnitVectors(ARRIBA, v1.copy(c).sub(a).normalize()); f.setRotation(q1); }
        const k = mundo.createCollider(f.setTranslation(m.x - o.x, m.y - o.y, m.z - o.z).setDensity(n === 'cabeza' && i ? .015 : d.den).setFriction(1).setRestitution(.15).setCollisionGroups(this.capas[d.g]), b); if (d.g === 'lejos') this.puntas.push([k, i > 0]); // antebrazos y piernas; i > 0: manos y pies
      });
      b.recomputeMassPropertiesFromColliders(); if (d.g !== 'tronco') { const k = b.principalInertia(), e = Math.max(k.x, k.y, k.z) * .6; b.setAdditionalMassProperties(0, b.localCom(), { x: e, y: e, z: e }, { x: 0, y: 0, z: 0, w: 1 }, true); b.recomputeMassPropertiesFromColliders(); } // brazos y piernas finos: que no giren como trompo
      this.p[n] = { n, b, d, com: V().copy(b.localCom()), pT: V(), qT: Q(), cAnt: V(), pos: V(), rot: Q(), v: V(), w: V() };
      if (d.padre) d.brazo = this.p[n].com.clone().add(o).sub(d.ancla);
      if (d.padre) { const pa = this.p[d.padre], a = v1.copy(d.ancla).sub(this.reposo[d.padre]).clone(), c = d.ancla.clone().sub(o), j = mundo.createImpulseJoint(R.JointData.spherical(a, c), pa.b, b, true); j.setContactsEnabled(false); if (d.eje) d.base = Q().setFromUnitVectors(V(1, 0, 0), d.eje); }
    }
    this.apoyos = apoyos(this.def, this.reposo).map(([n, q, rad]) => [this.gh[n], q.clone().sub(this.reposo[n]), rad]); this.preparar(mov); this.prepararAcciones(acciones);
    this.masa = this.orden.reduce((s, n) => s + this.p[n].b.mass(), 0); this.sereno = false; this.paz = 0; this.zona = new R.Cylinder(.6, .5);
  }
  get cadera() { return this.leer('cadera').pos; }
  leer(n) { const p = this.p[n]; p.pos.copy(p.b.translation()); p.rot.copy(p.b.rotation()); return p; }
  suelo(x, y, z) { const r = this.mundo.castRay(new this.R.Ray({ x, y: y + .25, z }, { x: 0, y: -1, z: 0 }), 60, true, undefined, G.rayoCuarto); return r ? y + .25 - r.timeOfImpact : this.raiz.y; } // si la superficie se está rehaciendo, vale la última
  // lo pone en un lugar, un poco en el aire, y lo deja caer
  aparecer(x, y, z, giro, alto = .5) {
    this.asiento = null; this.despertar(); this.soltarTodo(); this.raiz.set(x, y, z); this.giro = giro; q1.setFromAxisAngle(ARRIBA, giro);
    for (const n of this.orden) { const p = this.p[n]; v1.copy(this.reposo[n]).applyQuaternion(q1).add(v2.set(x, y + alto, z)); p.b.setTranslation(v1, true); p.b.setRotation(q1, true); p.b.setLinvel({ x: 0, y: 0, z: 0 }, true); p.b.setAngvel({ x: 0, y: 0, z: 0 }, true); }
    this.estado = 'suelto'; this.fuerza = 0; this.reloj = 0; this.calma = 0; this.saludo = 0; this.dejar();
  }
  mover(dx, dy, dz) { for (const n of this.orden) { const t = this.p[n].b.translation(); this.p[n].b.setTranslation({ x: t.x + dx, y: t.y + dy, z: t.z + dz }, true); this.p[n].cAnt.add(v1.set(dx, dy, dz)); } this.raiz.add(v1.set(dx, dy, dz)); }
  // ---- manos
  masCercano(punto) { let m = null, dm = 1e9; for (const n of this.orden) { const b = this.p[n].b; for (let i = 0; i < b.numColliders(); i++) { const r = b.collider(i).projectPoint(punto, true); if (!r) continue; const d = r.isInside ? 0 : v1.copy(r.point).distanceTo(punto); if (d < dm) { dm = d; m = { n, d, punto: V().copy(r.point) }; } } } return m; }
  tomar(id, punto, max, giro = Q()) { // giro: orientación de la mano; al tomarlo del tronco lo gira contigo
    if (this.asiento) return false; /* sentado jugando no se le puede levantar */ const c = this.masCercano(punto); if (!c || c.d > max || this.agarres.has(id)) return false; this.despertar();
    const { R, mundo } = this, p = this.leer(c.n), a = c.punto.clone().sub(p.pos).applyQuaternion(q1.copy(p.rot).invert()), m = mundo.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(c.punto.x, c.punto.y, c.punto.z));
    const j = mundo.createImpulseJoint(R.JointData.spherical({ x: 0, y: 0, z: 0 }, a), m, p.b, true); this.agarres.set(id, { n: c.n, m, j, en: c.punto.clone(), va: V().copy(punto), q: giro.clone(), rel: giro.clone().invert().multiply(p.rot), gira: p.d.g === 'tronco' }); this.estado = 'tomado'; this.fuerza = 0; this.reloj = 0; this.dejar(); this.avisos.push(['tomado', 1]); return true;
  }
  llevar(id, punto, giro) { const a = this.agarres.get(id); if (a && isFinite(punto.x + punto.y + punto.z)) { a.va.copy(punto); if (giro) a.q.copy(giro); } }
  soltar(id) {
    const a = this.agarres.get(id); if (!a) return; this.mundo.removeRigidBody(a.m); this.agarres.delete(id); if (this.agarres.size) return;
    const c = this.leer('cadera'), al = c.pos.y - this.suelo(c.pos.x, c.pos.y, c.pos.z), v = v2.copy(c.b.linvel()).length(), der = v1.copy(ARRIBA).applyQuaternion(this.leer('pecho').rot).y; this.calma = 0; this.reloj = 0;
    if (al < .5 && al > .12 && der > .3 && v < 2.5) this.parar(); else { this.estado = 'suelto'; this.avisos.push(['soltado', v]); }
  }
  soltarTodo() { for (const id of [...this.agarres.keys()]) { this.mundo.removeRigidBody(this.agarres.get(id).m); this.agarres.delete(id); } }
  impulsar(dv) { this.despertar(); for (const n of this.orden) { const b = this.p[n].b; b.setLinvel(v1.copy(b.linvel()).add(dv), true); } } // lanzarlo sin romper las articulaciones
  golpe(n, dir, fuerza) { this.despertar(); const m = this.masa * fuerza; this.p[n].b.applyImpulse({ x: dir.x * m, y: dir.y * m, z: dir.z * m }, true); }
  caer() { if (this.estado === 'tomado' || this.estado === 'suelto') return; this.asiento = null; this.estado = 'suelto'; this.fuerza = 0; this.reloj = 0; this.calma = 0; this.dejar(); this.avisos.push(['caer', 1]); }
  // ---- caminar, comer y jugar: movimientos de personas reales (acciones.json)
  prepararAcciones(ac) {
    this.ac = {}; this.accion = null; this.meta = null; this.rapidez = 0; this.fase = 0; this.pc = 0; this.bloqueado = 0; this.llego = false; this.decaido = 0; this.enojo = 0; this.furia = 0; this.cierra = { I: 0, D: 0 }; this.alc = { I: { p: V(), w: 0, meta: 0 }, D: { p: V(), w: 0, meta: 0 } };
    for (const n in this.gh) this.gh[n].quaternion.copy(this.hueso[n].quaternion); this.gh.cadera.position.copy(this.hueso.cadera.position); this.guia.updateMatrixWorld(true); // vuelve al reposo: de ahí parte el mezclador
    this.base = Object.keys(this.gh).map(n => [this.gh[n], this.gh[n].quaternion.clone()]); this.baseY = this.gh.cadera.position.clone(); if (!ac) return; const g = this.gh, fin = q => q.clone();
    for (const c of ac.clips) {
      const m = this.ac[c.n] = { ...c, fps: ac.fps, h: {} }; for (const n in c.h) m.h[n] = Float32Array.from(c.h[n]); if (c.ciclo) m.paso = c.xz.at(-1);
      if (c.marca !== undefined) { const q0 = Object.keys(m.h).map(n => [g[n], g[n].quaternion.clone()]), p0 = g.cadera.position.clone(), i = c.marca; for (const n in m.h) g[n].quaternion.fromArray(m.h[n], i * 4); g.cadera.position.set(c.xz[i * 2] - c.xz[0], c.y[i], c.xz[i * 2 + 1] - c.xz[1]); this.guia.updateMatrixWorld(true); m.mano = V(-.037, -.041, 0).applyMatrix4(g.manoD.matrixWorld); m.pie = V(0, -.02, .09).applyMatrix4(g.pieD.matrixWorld); for (const [b, q] of q0) b.quaternion.copy(q); g.cadera.position.copy(p0); this.guia.updateMatrixWorld(true); }
    }
  }
  dejar() { this.accion = null; this.meta = null; this.rapidez = 0; this.alc.I.meta = this.alc.D.meta = 0; if (this.estado === 'suelto' || this.estado === 'tomado') this.apoyo(true); }
  hacer(n, op = {}) { const m = this.ac[n], g = this.gh; this.accion = { n, m, q: op.desde ?? 0, hasta: op.hasta ?? m.f - 1, vel: op.vel ?? 1, arriba: !!op.arriba, ent: op.ent ?? .28, sal: op.sal ?? .35, t: 0, s: 0, alMarca: op.alMarca, snap: Object.fromEntries(Object.keys(m.h).map(k => [k, g[k].quaternion.clone()])), sy: g.cadera.position.y }; this.apoyo(false); }
  // ---- sentarse a jugar: parte de una grabación real de alguien en el suelo (levantarse.json) puesta al revés y termina en la pose aprobada. Mientras tanto nada lo levanta ni lo bota
  // PROVISORIO: cuando esté la grabación de una persona sentándose, reemplaza aquí a la que va al revés
  bajada() { // el momento de una grabación que más se parece a estar sentado
    if (this.baja) return this.baja; const g = this.gh, q0 = Object.keys(g).map(n => [g[n], g[n].quaternion.clone()]), p0 = g.cadera.position.clone(), gp = this.guia.position.clone(), gq = this.guia.quaternion.clone(); this.guia.position.set(0, 0, 0); this.guia.quaternion.identity(); for (const n in ASIENTO.h) g[n].quaternion.fromArray(ASIENTO.h[n]); g.cadera.position.set(0, 0, 0); this.guia.updateMatrixWorld(true);
    const mio = this.rasgos((n, a) => a ? v1.copy(a).applyMatrix4(g[n].matrixWorld) : v1.setFromMatrixPosition(g[n].matrixWorld)); for (const [b, q] of q0) b.quaternion.copy(q); g.cadera.position.copy(p0); this.guia.position.copy(gp); this.guia.quaternion.copy(gq); this.guia.updateMatrixWorld(true);
    let mejor = null; for (const m of this.mov) m.rasgos.forEach((r, i) => { let s = 0, k = 0; for (let j = 0; j < r.length; j += 3) { s += r[j] * mio[j] + r[j + 2] * mio[j + 2]; k += r[j + 2] * mio[j] - r[j] * mio[j + 2]; } const gi = Math.atan2(k, s), co = Math.cos(gi), si = Math.sin(gi); let d = 0; for (let j = 0; j < r.length; j += 3) d += (r[j] * co + r[j + 2] * si - mio[j]) ** 2 + (r[j + 1] - mio[j + 1]) ** 2 + (r[j + 2] * co - r[j] * si - mio[j + 2]) ** 2; d += Math.abs(m.y[Math.min(m.f - 1, i * 2)] - .1) * 2; if (!mejor || d < mejor.d) mejor = { m, i: i * 2, g: gi, d }; }); return this.baja = mejor;
  }
  giroAsiento() { return -this.bajada().g; } // cuánto queda girado, al sentarse, respecto de como estaba de pie
  sentarse() { const { m, i, g } = this.bajada(), h = this.gh; this.meta = null; this.accion = null; this.rapidez = 0; this.mira = null; this.saludo = Math.min(this.saludo ?? 0, .0001); this.asiento = { m, i, q: m.f - 1, t: 0, s: 0, k: 0, giro: -g, mira: this.giro - g, vaiven: Q(), empuje: V(), dedoI: 0, dedoD: 0, cabeza: 0, gira: 0, sy: h.cadera.position.y, snap: Object.fromEntries(Object.keys(m.h).map(n => [n, h[n].quaternion.clone()])) }; this.serenar(); }
  levantarse() { if (!this.asiento) return; this.asiento = null; if (this.estado === 'depie') this.parar(); }
  sentar(dt) { // devuelve cuánto le falta para quedar sentado
    if (this.asiento.tirado) return this.patalear(dt); const a = this.asiento, { m } = a, g = this.gh, u = m.f - 1, q0 = a.q, x = (q, k) => { const i = Math.min(u - 1, Math.floor(q)); return m.xz[i * 2 + k] + (m.xz[i * 2 + 2 + k] - m.xz[i * 2 + k]) * (q - i); }; a.t += dt; a.q = Math.max(a.i, a.q - dt * m.fps * 1.35 * paso(-.1, .4, a.t)); if (a.q < a.i + 14) a.s += dt; a.k = Math.min(1, a.s / .8); const ent = paso(0, .45, a.t), k = paso(0, 1, a.k), i = Math.min(u - 1, Math.floor(a.q)), t = a.q - i;
    if (a.k < 1) { const dx = x(a.q, 0) - x(q0, 0), dz = x(a.q, 1) - x(q0, 1), co = Math.cos(this.giro), si = Math.sin(this.giro), rx = dx * co + dz * si, rz = dz * co - dx * si, l = Math.hypot(rx, rz); if (l > 1e-6 && this.libre(rx / l, rz / l)) { this.raiz.x += rx; this.raiz.z += rz; } }
    for (const n in ASIENTO.h) { const b = g[n].quaternion; if (m.h[n] && k < 1) { b.fromArray(m.h[n], i * 4).slerp(q2.fromArray(m.h[n], i * 4 + 4), t); if (ent < 1) b.copy(q1.copy(a.snap[n]).slerp(b, ent)); } q3.fromArray(ASIENTO.h[n]); if (n === 'cadera') q3.premultiply(q4.setFromAxisAngle(ARRIBA, a.giro)); b.slerp(q3, k); }
    if (k === 1) { q3.setFromAxisAngle(ARRIBA, this.giro); g.cadera.quaternion.premultiply(q4.copy(q3).invert().multiply(a.vaiven).multiply(q3)); g.cabeza.quaternion.multiply(q4.setFromEuler(e1.set(a.cabeza, a.gira, 0))); g.dedosI.quaternion.multiply(q4.setFromEuler(e1.set(0, 0, -a.dedoI))); g.dedosD.quaternion.multiply(q4.setFromEuler(e1.set(0, 0, a.dedoD))); }
    const y = m.y[i] + (m.y[i + 1] - m.y[i]) * t, p = g.cadera.position; p.y = (a.sy + (y - a.sy) * ent) * (1 - k) + ASIENTO.y * k; p.x *= 1 - ent; p.z *= 1 - ent; return 1 - k;
  }
  // ---- la rabieta, desde sentado: se echa de espalda y patalea (acciones.json, 'rabieta'). Vale como estar sentado: nada lo levanta ni lo bota hasta que se pare
  tirarse({ x, z, giro }) { const h = this.gh, m = this.ac.rabieta; let d = giro - this.asiento.mira; d = Math.atan2(Math.sin(d), Math.cos(d)); this.asiento = { ...this.asiento, tirado: true, t: 0, q: 0, u: 0, dx: x - this.raiz.x, dz: z - this.raiz.z, dg: giro - this.giro, mira: giro, sy: h.cadera.position.y, snap: Object.fromEntries(Object.keys(m.h).map(n => [n, h[n].quaternion.clone()])) }; this.asiento.dg = Math.atan2(Math.sin(this.asiento.dg), Math.cos(this.asiento.dg)); }
  patalear(dt) {
    const a = this.asiento, m = this.ac.rabieta, g = this.gh, u = m.f - 1; a.t += dt; a.q = Math.min(u, a.q + dt * m.fps * 1.6); const k = paso(0, .6, a.t), d = k - a.u, i = Math.min(u - 1, Math.floor(a.q)), t = a.q - i; a.u = k; this.raiz.x += a.dx * d; this.raiz.z += a.dz * d; this.giro += a.dg * d;
    for (const n in m.h) { const b = g[n].quaternion; b.fromArray(m.h[n], i * 4).slerp(q2.fromArray(m.h[n], i * 4 + 4), t); if (k < 1) b.copy(q1.copy(a.snap[n]).slerp(b, k)); } const p = g.cadera.position; p.set(0, a.sy + (m.y[i] + (m.y[i + 1] - m.y[i]) * t - a.sy) * k, 0); return 1;
  }
  enfurecer(dt) { // parado con rabia: el tronco y los brazos de alguien enojado de verdad ('furia'), yendo y viniendo despacio
    this.furia += Math.max(-dt * 2.5, Math.min(dt * 2.5, (this.enojo ? 1 : 0) - this.furia)); if (this.furia < .01) return; const m = this.ac.furia, x = (.5 - .5 * Math.cos(this.t * 1.7)) * (m.f - 1), i = Math.min(m.f - 2, Math.floor(x)), w = paso(0, 1, this.furia); for (const n in m.h) if (/^(cintura|pecho|brazo|antebrazo|mano)/.test(n)) this.gh[n].quaternion.slerp(q1.fromArray(m.h[n], i * 4).slerp(q2.fromArray(m.h[n], i * 4 + 4), x - i), w);
  }
  terminar() { if (this.accion) this.accion.hasta = -1; }
  alcanzar(s, p) { const a = this.alc[s]; if (p) a.p.copy(p); a.meta = p ? 1 : 0; } // lleva esa mano a un punto
  agarre(s, o = V()) { const p = this.leer('antebrazo' + s), m = s === 'I' ? 1 : -1; return o.copy(this.reposo['mano' + s]).add(v5.set(m * Math.sin(A) * .055, -Math.cos(A) * .055, 0)).sub(this.reposo['antebrazo' + s]).applyQuaternion(p.rot).add(p.pos); }
  boca(o = V()) { const p = this.leer('cabeza'); return o.set(0, .055, .15).applyQuaternion(p.rot).add(p.pos); }
  frente(o = V()) { return o.set(Math.sin(this.giro), 0, Math.cos(this.giro)); }
  // ¿puede pisar un poco más allá? ni bordes ni paredes
  libre(dx, dz) { const { x, y, z } = this.raiz; if (this.evita?.(x + dx * .2, z + dz * .2)) return false; for (const d of [.1, .2]) { const h = this.suelo(x + dx * d, y, z + dz * d); if (Math.abs(h - y) > .09) return false; } const r = this.mundo.castRay(new this.R.Ray({ x, y: y + .3, z }, { x: dx, y: 0, z: dz }), .27, true, undefined, G.rayoCuarto); return !r; }
  andar(dt) { // va hacia la meta: gira, acelera, frena y se acomoda; devuelve cuánto avanzó
    const q = this.meta; this.llego = false; const parado = () => { this.rapidez += Math.max(-4 * dt, -this.rapidez); return 0; }; if (!q) return parado();
    const dx = q.x - this.raiz.x, dz = q.z - this.raiz.z, d = Math.hypot(dx, dz), lejos = d > (q.giro === undefined ? .05 : .28), gm = lejos ? Math.atan2(dx, dz) : q.giro ?? this.giro; let dg = gm - this.giro; dg = Math.atan2(Math.sin(dg), Math.cos(dg)); this.giro += Math.sign(dg) * Math.min(Math.abs(dg), (lejos ? 6 : 5) * dt); this.dando = Math.abs(dg) > .15;
    const mx = (q.correr && d > .5 ? 1.15 : this.enojo ? .4 : .5) * (1 - .3 * this.decaido), qu = Math.min(mx, d * 4.5) * (lejos ? Math.max(0, Math.cos(dg)) : 1); this.rapidez += Math.max(-4 * dt, Math.min(2.6 * dt, qu - this.rapidez)); if (d < .025 && Math.abs(dg) < .1) { this.llego = true; return parado(); }
    const ux = lejos ? Math.sin(this.giro) : dx / (d || 1), uz = lejos ? Math.cos(this.giro) : dz / (d || 1); this.mide = (this.mide ?? 0) - dt; if (this.mide <= 0) { this.mide = .04; this.paso1 = d < .03 || this.libre(ux, uz); } if (!this.paso1) { this.bloqueado += dt; this.rapidez = 0; return 0; } this.bloqueado = 0;
    const a = Math.min(this.rapidez * dt, d); this.raiz.x += ux * a; this.raiz.z += uz * a; return a * (Math.sin(this.giro) * ux + Math.cos(this.giro) * uz < -.2 ? -1 : 1);
  }
  marchar(w, k) { // pose de caminar (k = 0) o trotar (k = 1), según la fase del paso
    if (w < .002 || !this.ac.caminar) return; const g = this.gh, m = this.enojo ? this.ac.caminarRabia : this.ac.caminar, t = this.ac.trotar, f = this.fase - Math.floor(this.fase), L = (m, o) => { const x = f * (m.f - 1); o.i = Math.min(m.f - 2, Math.floor(x)); o.t = x - o.i; o.y = m.y[o.i] + (m.y[o.i + 1] - m.y[o.i]) * o.t; return o; }, a = L(m, {}), b = L(t, {});
    for (const n in m.h) { q1.fromArray(m.h[n], a.i * 4).slerp(q2.fromArray(m.h[n], a.i * 4 + 4), a.t); if (k > .01) { q2.fromArray(t.h[n], b.i * 4).slerp(q3.fromArray(t.h[n], b.i * 4 + 4), b.t); q1.slerp(q2, k); } g[n].quaternion.slerp(q1, w); }
    g.cadera.position.y += (a.y + (b.y - a.y) * k - g.cadera.position.y) * w; g.cadera.position.x *= 1 - w; g.cadera.position.z *= 1 - w;
  }
  actuar(dt) { // pone la acción grabada encima de la pose
    const a = this.accion; if (!a) return; const { m } = a, g = this.gh, u = m.f - 1, tope = Math.min(u, a.hasta < 0 ? a.q : a.hasta), q0 = a.q; a.t += dt; a.q = Math.min(tope, Math.max(0, a.q + dt * m.fps * a.vel)); if (a.q >= tope && a.vel) a.s += dt; else if (a.hasta < 0) a.s += dt;
    if (a.alMarca && a.q >= m.marca) { const f = a.alMarca; a.alMarca = null; f(); if (this.accion !== a) return; }
    const i = Math.min(u - 1, Math.floor(a.q)), t = a.q - i, ent = paso(0, a.ent, a.t), sal = 1 - paso(0, a.sal, a.s), y = m.y[i] + (m.y[i + 1] - m.y[i]) * t;
    for (const n in m.h) { const al = !a.arriba ? 1 : /^(brazo|antebrazo|mano)/.test(n) ? 1 : n === 'cintura' || n === 'cabeza' ? .35 : 0; if (!al) continue; const b = g[n].quaternion; b.slerp(q1.fromArray(m.h[n], i * 4).slerp(q2.fromArray(m.h[n], i * 4 + 4), t), sal * al); if (ent < 1) b.copy(q1.copy(a.snap[n]).slerp(b, ent)); }
    if (!a.arriba) { const p = g.cadera.position; p.y += (y - p.y) * sal; p.x *= 1 - sal; p.z *= 1 - sal; if (ent < 1) p.y = a.sy + (p.y - a.sy) * ent; const X = (q, k) => { const i = Math.min(u - 1, Math.floor(q)); return m.xz[i * 2 + k] + (m.xz[i * 2 + 2 + k] - m.xz[i * 2 + k]) * (q - i); }, dx = X(a.q, 0) - X(q0, 0), dz = X(a.q, 1) - X(q0, 1), co = Math.cos(this.giro), si = Math.sin(this.giro), rx = dx * co + dz * si, rz = dz * co - dx * si, l = Math.hypot(rx, rz); if (l > 1e-6 && this.libre(rx / l, rz / l)) { this.raiz.x += rx; this.raiz.z += rz; } }
    if (a.s >= a.sal) { this.accion = null; this.apoyo(true); }
  }
  brazoHacia(s, p, w) { // hombro y codo calculados para que la mano llegue justo al punto
    const g = this.gh, m = s === 'I' ? 1 : -1, H = V().setFromMatrixPosition(g['brazo' + s].matrixWorld), C0 = V().setFromMatrixPosition(g['antebrazo' + s].matrixWorld), R = this.reposo, L1 = R['brazo' + s].distanceTo(R['antebrazo' + s]), L2 = R['antebrazo' + s].distanceTo(R['mano' + s]) + .055, u = p.clone().sub(H), d = Math.max(Math.abs(L1 - L2) + .02, Math.min(u.length(), (L1 + L2) * .985)); if (u.lengthSq() < 1e-8) return; u.normalize();
    const f = this.frente(v4), cod = C0.sub(H).multiplyScalar(4).add(V(f.z * m * .35, -.6, -f.x * m * .35)); cod.addScaledVector(u, -cod.dot(u)).normalize(); const ca = (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), sa = Math.sqrt(Math.max(0, 1 - ca * ca)), a = u.clone().multiplyScalar(ca).addScaledVector(cod, sa), T = H.clone().addScaledVector(u, d), C = H.clone().addScaledVector(a, L1), b = T.sub(C).normalize(), n = V().crossVectors(b, a).normalize(); if (!isFinite(n.x) || n.lengthSq() < .5) return;
    const eje = V(Math.cos(A), m * Math.sin(A), 0), dir = V(m * Math.sin(A), -Math.cos(A), 0), M = (x, y) => new THREE.Matrix4().makeBasis(x, y, V().crossVectors(x, y)), M0 = M(dir, eje).invert(), QB = Q().setFromRotationMatrix(M(a, n).multiply(M0)), QA = Q().setFromRotationMatrix(M(b, n).multiply(M0)), P = Q(), S = V(), X = V();
    g.pecho.matrixWorld.decompose(X, P, S); const qb = g['brazo' + s].getWorldQuaternion(Q()).slerp(QB, w), qa = g['antebrazo' + s].getWorldQuaternion(Q()).slerp(QA, w); g['brazo' + s].parent.getWorldQuaternion(P); g['brazo' + s].quaternion.copy(P.invert()).multiply(qb); g['antebrazo' + s].quaternion.copy(qb.invert()).multiply(qa); g['mano' + s].quaternion.slerp(q1.identity(), w);
  }
  // ---- levantarse: movimientos de personas reales (levantarse.json) y su versión en espejo
  preparar(mov) {
    this.mov = []; const g = this.gh, esp = n => n.endsWith('I') ? n.slice(0, -1) + 'D' : n.endsWith('D') ? n.slice(0, -1) + 'I' : n;
    for (const c of mov.clips) for (const e of [0, 1]) {
      const h = {}; for (const n in c.h) h[e ? esp(n) : n] = Float32Array.from(c.h[n], (x, i) => e && (i % 4 === 1 || i % 4 === 2) ? -x : x);
      const m = { n: c.n + (e ? ' espejo' : ''), f: c.f, fps: mov.fps, h, y: c.y, xz: c.xz.map((x, i) => e && i % 2 === 0 ? -x : x), rasgos: [] };
      for (let i = 0; i < c.f; i += 2) { for (const n in h) g[n].quaternion.fromArray(h[n], i * 4); g.cadera.position.set(0, 0, 0); this.guia.updateMatrixWorld(true); m.rasgos.push(this.rasgos((n, a) => a ? v1.copy(a).applyMatrix4(g[n].matrixWorld) : v1.setFromMatrixPosition(g[n].matrixWorld))); } this.mov.push(m);
    }
  }
  rasgos(de) { const o = [], p = (n, a) => { const q = de(n, a); o.push(q.x, q.y, q.z); }; p('cabeza'); p('cabeza', V(0, .2, 0)); p('cabeza', V(0, .1, .15)); p('pecho', V(0, .05, .2)); p('cadera', V(0, 0, .2)); for (const s of 'ID') { p('mano' + s); p('pierna' + s); p('pie' + s); } return o; }
  parecido() { // busca el momento de una grabación que más se parece a cómo quedó tirado
    const c = this.leer('cadera').pos.clone(), dep = { mano: 'antebrazo', pie: 'pierna' }, mio = this.rasgos((n, a) => { const b = dep[n.slice(0, -1)], q = this.leer(b ? b + n.at(-1) : n); return v1.copy(b ? v2.copy(this.reposo[n]).sub(this.reposo[b + n.at(-1)]) : a ?? v2.set(0, 0, 0)).applyQuaternion(q.rot).add(q.pos).sub(c); });
    let mejor = null; for (const m of this.mov) m.rasgos.forEach((r, i) => { if (i * 2 > m.f * .7) return; let s = 0, k = 0; for (let j = 0; j < r.length; j += 3) { s += r[j] * mio[j] + r[j + 2] * mio[j + 2]; k += r[j + 2] * mio[j] - r[j] * mio[j + 2]; } const g = Math.atan2(k, s), co = Math.cos(g), si = Math.sin(g); let d = 0; for (let j = 0; j < r.length; j += 3) d += (r[j] * co + r[j + 2] * si - mio[j]) ** 2 + (r[j + 1] - mio[j + 1]) ** 2 + (r[j + 2] * co - r[j] * si - mio[j + 2]) ** 2; d *= 1 + Math.random() * .12; if (!mejor || d < mejor.d) mejor = { m, i: i * 2, g, d }; }); return mejor;
  }
  parar() {
    this.despertar(); const c = this.leer('cadera'), pe = this.leer('pecho'), al = c.pos.y - this.suelo(c.pos.x, c.pos.y, c.pos.z), de = v1.copy(ARRIBA).applyQuaternion(pe.rot).y, recto = de > .75 && al > .2, k = recto ? null : this.parecido(), f = v1.set(0, 0, 1).applyQuaternion(c.rot);
    this.giro = k ? k.g : Math.atan2(f.x, f.z); this.raiz.set(c.pos.x, c.pos.y - al, c.pos.z); this.estado = 'levantando'; this.reloj = 0; this.clip = k; this.cuadro = k?.i ?? 0; c.pT.copy(c.pos); pe.pT.copy(pe.pos); this.mal = 0; for (const n of this.orden) this.p[n].cAnt.set(0, NaN, 0);
    const cap = this.cap = { y: al, h: {} }, L = (n, a, b) => cap.h[n] = q1.copy(a).invert().multiply(b).clone(), r = n => this.leer(n).rot; L('cadera', q2.setFromAxisAngle(ARRIBA, this.giro), r('cadera')); L('cintura', r('cadera'), r('pecho')); L('cabeza', r('pecho'), r('cabeza')); for (const s of 'ID') { L('brazo' + s, r('pecho'), r('brazo' + s)); L('antebrazo' + s, r('brazo' + s), r('antebrazo' + s)); L('muslo' + s, r('cadera'), r('muslo' + s)); L('pierna' + s, r('muslo' + s), r('pierna' + s)); for (const n of ['mano', 'pie']) cap.h[n + s] = this.hueso[n + s].quaternion.clone(); }
    this.apoyo(false); if (k) this.avisos.push(['levantar', 1]);
  }
  apoyo(si) { if (this.apoya === si) return; this.apoya = si; for (const [k, punta] of this.puntas) k.setCollisionGroups(si ? this.capas.lejos : punta ? this.capas.punta : this.capas.alza); } // al levantarse, manos y pies los guía la grabación y no chocan con su propio cuerpo
  posar(dt) { // mezcla: cómo quedó tirado → grabación → de pie
    const m = this.clip?.m, g = this.gh, ini = paso(0, m ? .5 : .55, this.reloj); let fin = 1;
    if (m) {
      const a = this.cuadro, u = m.f - 1; this.cuadro = Math.min(u, a + dt * m.fps * 1.3 * paso(-.1, .35, this.reloj)); const i = Math.min(u - 1, Math.floor(this.cuadro)), t = this.cuadro - i, x = (q, k) => { const i = Math.min(u - 1, Math.floor(q)); return m.xz[i * 2 + k] + (m.xz[i * 2 + 2 + k] - m.xz[i * 2 + k]) * (q - i); };
      const dx = x(this.cuadro, 0) - x(a, 0), dz = x(this.cuadro, 1) - x(a, 1), co = Math.cos(this.giro), si = Math.sin(this.giro); this.raiz.x += dx * co + dz * si; this.raiz.z += dz * co - dx * si;
      if (this.cuadro > u - 8) this.sale = (this.sale ?? 0) + dt; else this.sale = 0; fin = paso(0, .65, this.sale); const y = m.y[i] + (m.y[i + 1] - m.y[i]) * t; g.cadera.position.multiplyScalar(fin); g.cadera.position.y += y * (1 - fin);
      for (const n in m.h) { q1.fromArray(m.h[n], i * 4).slerp(q2.fromArray(m.h[n], i * 4 + 4), t); g[n].quaternion.slerp(q1, 1 - fin); }
    }
    g.cadera.position.multiplyScalar(ini); g.cadera.position.y += this.cap.y * (1 - ini); for (const n in this.cap.h) g[n].quaternion.slerp(this.cap.h[n], 1 - ini); return m ? this.sale > .65 : this.reloj > .6;
  }
  // ---- un paso de física
  avanzar(dt) {
    this.t += dt; this.reloj += dt; const { p, orden } = this, ca = this.leer('cadera'), pe = this.leer('pecho');
    for (const a of this.agarres.values()) { v1.copy(a.va).sub(a.en); const l = v1.length(), mx = 22 * dt; a.en.addScaledVector(v1, l > mx ? mx / l : 1); a.m.setNextKinematicTranslation(a.en); }
    let camina = 0, anda = 0; const actua = this.estado === 'depie' && this.accion && !this.accion.arriba;
    if (this.estado === 'suelto') {
      const v = v1.copy(ca.b.linvel()).length() + .25 * v2.copy(pe.b.angvel()).length(), al = ca.pos.y - this.suelo(ca.pos.x, ca.pos.y, ca.pos.z);
      this.calma = v < .7 && al < .5 ? (this.calma ?? 0) + dt : 0; if ((this.calma > .55 && this.reloj > .7) || (this.reloj > 4 && al < .5)) this.parar();
    }
    const enPie = this.estado === 'depie' || this.estado === 'levantando';
    if (enPie) {
      const lev = this.estado === 'levantando'; this.fuerza = lev ? .4 + .6 * paso(0, .4, this.reloj) : 1;
      const y0 = this.suelo(ca.pos.x, ca.pos.y, ca.pos.z); this.raiz.y += (y0 - this.raiz.y) * Math.min(1, dt * 10);
      if (this.asiento) { this.mal = 0; this.fuerza = 1; if (y0 < this.raiz.y - .35) { this.caer(); return this.avanzarSuelto(dt); } } else {
      // cede cuando lo empujan: la meta se corre hacia donde quedó, dando pasitos
      const cb = this.leer('cabeza').b.worldCom(), cm = p.cabeza.cAnt, hx = isNaN(cm.y) ? 0 : cb.x - cm.x, hz = isNaN(cm.y) ? 0 : cb.z - cm.z, gx = (ca.pos.x - ca.pT.x) * .2 + (pe.pos.x - pe.pT.x) * .35 + hx * .45, gz = (ca.pos.z - ca.pT.z) * .2 + (pe.pos.z - pe.pT.z) * .35 + hz * .45, er = Math.hypot(gx, gz); if (er > .012) { const k = Math.min(1, (lev ? 3 : 16) * dt); this.raiz.x += gx * k; this.raiz.z += gz * k; if (!lev) camina = Math.min(1, er * 9); }
      const incl = v1.copy(ARRIBA).applyQuaternion(pe.rot).dot(v2.copy(ARRIBA).applyQuaternion(pe.qT)); if (!lev && (er > .2 || incl < .72 || ca.pos.y < ca.pT.y - .14)) this.mal = (this.mal ?? 0) + dt; else this.mal = 0;
      if (this.mal > .05 || (lev && this.reloj > .3 && er > .3) || y0 < this.raiz.y - .35) { this.mal = 0; this.caer(); return this.avanzarSuelto(dt); }
      if (!lev && !actua) anda = this.andar(dt); if (this.mira && !lev && !actua && !this.meta) { let d = Math.atan2(this.mira.x - this.raiz.x, this.mira.z - this.raiz.z) - this.giro; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) > .75) this.girando = true; if (Math.abs(d) < .12) this.girando = false; if (this.girando) { this.giro += Math.sign(d) * Math.min(Math.abs(d), 2.4 * dt); camina = Math.max(camina, .6); } }
      }
      this.saludo = this.saludo > 0 && !lev ? Math.max(.0001, this.saludo - dt) : this.saludo;
    }
    const sal = this.estado === 'depie' && this.saludo > .3 && !this.meta && !this.accion ? 1 : 0, meta = { Caminar: 0, Saludar: (1 - camina) * sal }; meta.Quieto = 1 - meta.Saludar;
    for (const n in meta) { this.peso[n] += (meta[n] - this.peso[n]) * Math.min(1, dt * 9); this.acc[n].setEffectiveWeight(this.peso[n]); }
    for (const [b, q] of this.base) b.quaternion.copy(q); this.gh.cadera.position.copy(this.baseY); this.mix.update(dt); for (const [b, q] of this.base) q.copy(b.quaternion); this.baseY.copy(this.gh.cadera.position); if (!enPie) return this.avanzarSuelto(dt);
    if (this.estado === 'levantando' && this.posar(dt)) { this.estado = 'depie'; this.clip = null; this.apoyo(true); if (!this.saludo) this.saludo = 2.4; }
    if (this.estado === 'depie') {
      const v = this.rapidez, k = paso(.6, .95, v), w = Math.max(camina, Math.min(1, v / .22), this.meta && this.dando ? .55 : 0), P = ((this.enojo ? this.ac.caminarRabia : this.ac.caminar)?.paso ?? 1) * (1 - k) + (this.ac.trotar?.paso ?? 1) * k; this.pc += (w - this.pc) * Math.min(1, dt * 9); this.fase += anda ? anda / P : w > .05 ? dt * 1.5 : 0; if (this.fase < 0) this.fase += 1e3;
      if (this.decaido > .01) { this.gh.cintura.quaternion.multiply(q1.setFromAxisAngle(v1.set(1, 0, 0), .14 * this.decaido)); this.gh.cabeza.quaternion.multiply(q1.setFromAxisAngle(v1.set(1, 0, 0), .16 * this.decaido)); } this.enfurecer(dt); this.marchar(this.pc, k); this.actuar(dt); this.postura?.(this.gh); if (this.asiento) this.enAire = this.sentar(dt); if (this.mastica) this.gh.cabeza.quaternion.multiply(q1.setFromAxisAngle(v1.set(1, 0, 0), this.mastica));
    }
    // músculos: llevan cada parte hacia la pose, con fuerza limitada
    this.guia.position.copy(this.raiz); this.guia.quaternion.setFromAxisAngle(ARRIBA, this.giro); this.guia.updateMatrixWorld(true);
    for (const s of 'ID') { const a = this.alc[s]; a.w += Math.max(-dt * 4.5, Math.min(dt * 4.5, (this.estado === 'depie' ? a.meta : 0) - a.w)); if (a.w > .01) { this.brazoHacia(s, a.p, a.w * a.w * (3 - 2 * a.w)); this.guia.updateMatrixWorld(true); } }
    // ninguna postura pasa del piso
    if (this.estado === 'levantando' || this.accion || (this.asiento && this.enAire > 0)) { let b = 0; for (const [h, q, rad] of this.apoyos) b = Math.min(b, v1.copy(q).applyMatrix4(h.matrixWorld).y - rad - this.raiz.y); if (this.asiento) b *= this.enAire; if (b < 0) { this.guia.position.y -= b; this.guia.updateMatrixWorld(true); } } const f = this.fuerza;
    const solo = this.estado === 'depie' && !this.agarres.size && (!!this.asiento || !this.vecino()); if (this.asiento && !this.sereno) this.serenar(); if (!solo) { this.despertar(); this.paz = 0; } let lejos = 0; if (solo && this.apoya && !this.asiento) this.despejar();
    for (const n of orden) {
      const o = p[n], b = o.b, h = this.gh[n]; h.matrixWorld.decompose(o.pT, o.qT, v1); if (n === 'cabeza' && this.mira) this.mirar(o, dt); if (this.sereno) { this.seguir(o, dt); continue; }
      b.setGravityScale(1 - f, false); const meta = v1.copy(o.com).applyQuaternion(o.qT).add(o.pT), ade = v4.set(0, 0, 0); if (!isNaN(o.cAnt.y)) { ade.copy(meta).sub(o.cAnt).divideScalar(dt); const l = ade.length(); if (l > 30) ade.set(0, 0, 0); else if (l > 9) ade.setLength(9); } o.cAnt.copy(meta);
      const v = v2.copy(b.linvel()), dv = v3.copy(meta).sub(b.worldCom()); lejos = Math.max(lejos, dv.lengthSq() * (o.d.g === 'tronco' ? 1 : .06)); dv.multiplyScalar(22); if (dv.length() > 5) dv.setLength(5); dv.add(ade).sub(v); const mx = 170 * f * dt; if (dv.length() > mx) dv.setLength(mx); b.setLinvel(v.add(dv), true);
      this.girar(o, q1.copy(o.qT).multiply(q2.copy(b.rotation()).invert()), 22, 1100 * f * dt);
    }
    if (solo && !this.sereno && (this.paz = lejos < .0016 ? this.paz + dt : 0) > .3) this.serenar();
  }
  // ---- tranquilo: si no hay nada cerca que lo toque, sigue la misma pose con la misma regla de los músculos, sin resolver choques ni articulaciones
  vecino() { const { x, y, z } = this.raiz; return this.molesta > this.t || !!this.mundo.intersectionWithShape({ x, y: y + .68, z }, { x: 0, y: 0, z: 0, w: 1 }, this.zona, undefined, this.capas.zona) || this.otros.some(o => { const d = Math.hypot(o.raiz.x - x, o.raiz.z - z), c = o.estado === 'depie' ? null : o.p.cadera.b.translation(); return c ? Math.hypot(c.x - x, c.y - y - .4, c.z - z) < 1.4 : d < .42 && Math.abs(o.raiz.y - y) < 1; }); } // manos, paredes o muebles a su alrededor
  serenar() { this.sereno = true; for (const n of this.orden) { const o = this.p[n]; o.v.copy(o.b.linvel()); o.w.copy(o.b.angvel()); o.b.setBodyType(this.R.RigidBodyType.KinematicPositionBased, false); } }
  despertar() { if (!this.sereno) return; this.sereno = false; this.paz = 0; for (const n of this.orden) { const o = this.p[n]; o.b.setBodyType(this.R.RigidBodyType.Dynamic, true); o.b.setLinvel(o.v, true); o.b.setAngvel(o.w, true); } } // vuelve con la velocidad que llevaba
  despejar() { // los brazos pasan por fuera del cuerpo: los abre desde el hombro lo justo
    const R = this.reposo, g = this.gh; this.tronco ??= [['cadera', V(-.04, .325, 0), V(.04, .325, 0), .125], ['pecho', V(0, .42, 0), V(0, .51, 0), .1]].map(([n, a, b, r]) => ({ h: g[n], a: a.sub(R[n]), b: b.sub(R[n]), r, A: V(), B: V() })); for (const t of this.tronco) { t.A.copy(t.a).applyMatrix4(t.h.matrixWorld); t.B.copy(t.b).applyMatrix4(t.h.matrixWorld).sub(t.A); }
    this.bordes ??= Object.fromEntries(['I', 'D'].map(s => { const c = R['antebrazo' + s], w = R['mano' + s].clone().sub(c), d = w.clone().normalize(); return [s, [[V(), .027], [w.clone().multiplyScalar(.5), .027], [w.clone(), .027], [w.clone().addScaledVector(d, .045), .036], [w.clone().addScaledVector(d, .085), .022]]]; }));
    for (const s of 'ID') for (let i = 0; i < 4; i++) {
      let h = .0005; const H = g['brazo' + s], M = g['antebrazo' + s].matrixWorld; for (const [q, r] of this.bordes[s]) { v1.copy(q).applyMatrix4(M); for (const t of this.tronco) { v2.copy(v1).sub(t.A); const k = Math.max(0, Math.min(1, v2.dot(t.B) / t.B.lengthSq())); v2.addScaledVector(t.B, -k); const l = v2.length(), d = t.r + r - l; if (d > h && l > 1e-4) { h = d; v3.copy(v2).divideScalar(l); v4.copy(v1); } } }
      if (h <= .0005) break; v4.sub(v5.setFromMatrixPosition(H.matrixWorld)); const eje = v1.crossVectors(v4, v3), l = eje.length(); if (l < 1e-4) break; H.parent.getWorldQuaternion(q1); q2.setFromAxisAngle(eje.divideScalar(l), Math.min(.5, h / l)); H.quaternion.premultiply(q3.copy(q1).invert().multiply(q2).multiply(q1)); H.updateMatrixWorld(true);
    }
  }
  seguir(o, dt) {
    this.leer(o.n); const k = (1 - (1 - 22 / 180) ** (dt * 180)) / dt, com = v5.copy(o.com).applyQuaternion(o.rot).add(o.pos), meta = v1.copy(o.com).applyQuaternion(o.qT).add(o.pT), ade = v4.set(0, 0, 0); if (!isNaN(o.cAnt.y)) { ade.copy(meta).sub(o.cAnt).divideScalar(dt); const l = ade.length(); if (l > 30) ade.set(0, 0, 0); else if (l > 9) ade.setLength(9); } o.cAnt.copy(meta);
    const dv = v3.copy(meta).sub(com).multiplyScalar(k); if (dv.length() > 5) dv.setLength(5); dv.add(ade).sub(o.v); const mx = 170 * dt; if (dv.length() > mx) dv.setLength(mx); o.v.add(dv); com.addScaledVector(o.v, dt);
    const e = aVector(q1.copy(o.qT).multiply(q2.copy(o.rot).invert()), v3).multiplyScalar(k); if (e.length() > 16) e.setLength(16); e.sub(o.w); if (e.length() > 1100 * dt) e.setLength(1100 * dt); o.w.add(e); o.rot.premultiply(deVector(v3.copy(o.w).multiplyScalar(dt), q1)).normalize();
    o.b.setNextKinematicTranslation(com.sub(v3.copy(o.com).applyQuaternion(o.rot))); o.b.setNextKinematicRotation(o.rot);
  }
  girar(o, dq, ritmo, max) { const e = aVector(dq, v3).multiplyScalar(ritmo); if (e.length() > 16) e.setLength(16); const w = v2.copy(o.b.angvel()); e.sub(w); if (e.length() > max) e.setLength(max); o.b.setAngvel(w.add(e), true); }
  mirar(o, dt) { // gira la cabeza hacia ti
    v5.copy(this.mira).sub(o.pT).applyQuaternion(q3.setFromAxisAngle(ARRIBA, -this.giro)); const y = Math.max(-.95, Math.min(.95, Math.atan2(v5.x, v5.z))), x = Math.max(-.5, Math.min(.3, -Math.atan2(v5.y - .12, Math.hypot(v5.x, v5.z)))), r = 1 - Math.exp(-7.3 * dt), k = this.estado !== 'depie' || v5.z < -.2 * Math.abs(v5.x) ? 0 : 1; this.my = (this.my ?? 0) + (y * k - (this.my ?? 0)) * r; this.mx = (this.mx ?? 0) + (x * k - (this.mx ?? 0)) * r;
    q3.setFromAxisAngle(ARRIBA, this.giro); q4.setFromEuler(e1.set(this.mx, this.my, 0, 'YXZ')); o.qT.premultiply(q2.copy(q3).invert()).premultiply(q4).premultiply(q3);
  }
  avanzarSuelto(dt) { this.despertar(); this.apoyo(true); // sin equilibrio: cuelga o cae, con tono muscular y topes en las articulaciones
    const tom = this.estado === 'tomado', ani = tom ? .35 + .65 * Math.exp(-Math.max(0, this.reloj - 1.6) * .8) : 0, s = Math.sin(this.t * 9), c = Math.sin(this.t * 9 + 2.2), lib = new Set([...this.agarres.values()].map(a => a.n));
    for (const n of this.orden) {
      const o = this.p[n], d = o.d; o.b.setGravityScale(1, false); if (!d.padre) continue; const pa = this.p[d.padre], qp = q1.copy(pa.b.rotation()), rel = q2.copy(qp).invert().multiply(q3.copy(o.b.rotation())); if (d.base) rel.premultiply(q4.copy(d.base).invert()).multiply(d.base);
      const r = aVector(rel.clone(), v5), m = n.endsWith('I') ? 1 : -1, z = V(Math.min(d.lim[0][1], Math.max(d.lim[0][0], r.x)), Math.min(d.lim[1][1], Math.max(d.lim[1][0], r.y)), Math.min(d.lim[2][1], Math.max(d.lim[2][0], r.z)));
      const pasado = z.distanceTo(r) > .01; let ritmo = 22, mx = 900; // topes: firmes
      if (!pasado) { // tono: patalea si lo tienes tomado, se protege un poco si cae
        mx = tom ? 1100 : n === 'cabeza' ? 200 : 40; ritmo = tom ? 14 : 9; if (lib.has(n)) continue;
        if (n === 'pecho') z.set(.12, 0, 0); else if (n === 'cabeza') z.set(tom ? .12 : .25, 0, 0); else if (n.startsWith('brazo')) z.set(tom ? -.5 - .5 * ani * (m > 0 ? s : c) : -.5, 0, m * (tom ? .15 + .35 * ani * s * m : -.1)); else if (n.startsWith('ante')) z.set(tom ? -.8 - .5 * ani * c : -.7, 0, 0); else if (n.startsWith('muslo')) z.set(tom ? -.35 - .55 * ani * s * m : -.35, 0, m * .08); else z.set(tom ? .7 + .6 * ani * c * m : .5, 0, 0);
      }
      const falta = deVector(z, q3).multiply(rel.invert()); if (d.base) falta.premultiply(d.base).multiply(q4.copy(d.base).invert()); const e = aVector(falta, v3).applyQuaternion(qp), an = e.length(); if (an < 1e-4) continue; e.divideScalar(an);
      const wc = v2.copy(o.b.angvel()), wp = v4.copy(pa.b.angvel()), va = wc.dot(e) - wp.dot(e), q = Math.min(an * ritmo, 14) - va; let k = pasado ? Math.max(0, q) : q; k = Math.max(-mx * dt, Math.min(mx * dt, k)); k *= pasado ? .6 : tom ? .6 : .35;
      const br = v1.copy(d.brazo).applyQuaternion(q4.copy(o.b.rotation())), pe2 = br.lengthSq() - br.dot(e) ** 2, im = 1 / (1 / inercia(o.b, e) + o.b.mass() * pe2) + inercia(pa.b, e) * .5; // la parte gira en torno a su articulación, no a su centro
      if (globalThis.MIDE) globalThis.MIDE(n, r, d); if (im < 1e-9) continue; e.multiplyScalar(k / im); o.b.applyTorqueImpulse(e, true); pa.b.applyTorqueImpulse(e.negate(), true); // iguales y opuestas: no inventa energía
    }
    for (const a of this.agarres.values()) if (a.gira) { const o = this.p[a.n]; this.girar(o, q1.copy(a.q).multiply(a.rel).multiply(q2.copy(o.b.rotation()).invert()), 16, 2600 * dt); }
    for (const n of this.orden) { const b = this.p[n].b, w = v2.copy(b.angvel()), v = v3.copy(b.linvel()); if (w.length() > 25) b.setAngvel(w.setLength(25), true); if (v.length() > 30) b.setLinvel(v.setLength(30), true); }
  }
  // ---- copia la física al modelo que se ve
  superficie() { let m = 1e9; for (const n of ['cadera', 'cabeza', 'antebrazoI', 'antebrazoD', 'piernaI', 'piernaD']) { const p = this.p[n].pos; m = Math.min(m, this.suelo(p.x, p.y, p.z)); } return m; } // la más baja que tiene debajo: si cuelga del borde de una mesa, vale el piso
  dibujar(dt) {
    const h = this.hueso, r = n => this.p[n].rot, local = (n, padre) => h[n].quaternion.copy(q1.copy(r(padre)).invert()).multiply(r(n)); for (const n of this.orden) this.leer(n);
    h.cadera.position.copy(this.p.cadera.pos); h.cadera.quaternion.copy(r('cadera')); h.cintura.quaternion.copy(q1.copy(r('cadera')).invert()).multiply(r('pecho')); h.pecho.quaternion.identity(); h.cuello.quaternion.identity(); local('cabeza', 'pecho');
    const bl = Math.min(1, dt * 8), abre = this.estado === 'tomado' ? 1.12 : this.estado === 'suelto' && this.reloj > .25 ? .3 : 1; this.ojo = (this.ojo ?? 1) + (abre - (this.ojo ?? 1)) * bl;
    for (const s of ['I', 'D']) { for (const [a, b] of [['brazo', 'pecho'], ['antebrazo', 'brazo' + s], ['muslo', 'cadera'], ['pierna', 'muslo' + s]]) local(a + s, b); for (const n of ['mano', 'dedos', 'pie']) h[n + s].quaternion.slerp(this.fuerza > .5 ? this.gh[n + s].quaternion : q1.setFromEuler(e1.set(n === 'pie' ? .35 : 0, 0, n === 'dedos' ? (s === 'I' ? -.5 : .5) : 0)), bl * 2 > 1 ? 1 : bl * 2); if (this.cierra[s] > .01) h['dedos' + s].quaternion.slerp(q1.setFromEuler(e1.set(0, 0, s === 'I' ? -1.15 : 1.15)), this.cierra[s]); h['ojo' + s].scale.set(1, Math.min(this.gh['ojo' + s].scale.y, 1) * this.ojo, 1); }
  }
}
