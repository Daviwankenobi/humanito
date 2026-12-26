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
const capas = i => { const [t, c, l] = CAPAS[i], o = TODOS & ~(t | c | l) | 8 | 16 | 32; return { tronco: grupo(t, l | o), cerca: grupo(c, o), lejos: grupo(l, t | l | o), punta: grupo(l, 16 | 32), alza: grupo(l, 8 | 16 | 32), brazo: grupo(l, (t | l | o) & ~32), brazoPunta: grupo(l, 16), brazoAlza: grupo(l, 8 | 16), zona: grupo(t | c | l, 8 | 16) }; }; // zona: lo que puede tocarlo, cuarto y manos. brazo…: los antebrazos junto a la mesa, sin chocar con ella ni con las cosas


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
const v1 = V(), v2 = V(), v3 = V(), v4 = V(), v5 = V(), q1 = Q(), q2 = Q(), q3 = Q(), q4 = Q(), q5 = Q(), e1 = new THREE.Euler();

// sentado en el suelo con las piernas cruzadas y la tablet en las manos: la pose que aprobó David (imagenes/etapa-1/fase1-entrega2-imagen.png). [x, y, z, w] de cada hueso
const ENSILLA = { y: .235, h: (() => { const E = (x = 0, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z)).toArray(), h = { cadera: E(), cintura: E(), pecho: E(), cuello: E(), cabeza: E(.05) }; for (const [s, m] of [['I', 1], ['D', -1]]) Object.assign(h, { ['brazo' + s]: E(-.7, 0, (.3 - A) * m), ['antebrazo' + s]: new THREE.Quaternion().setFromAxisAngle(V(Math.cos(A), m * Math.sin(A), 0), -1).toArray(), ['mano' + s]: E(), ['dedos' + s]: E(0, 0, -.28 * m), ['muslo' + s]: E(-1.45, 0, .12 * m), ['pierna' + s]: E(1.4), ['pie' + s]: E() }); return h; })() }; // sentado en la silla: la pose que aprobó David en la imagen de la etapa 2
const ASIENTO = { y: .075, h: { cadera: [-.05, 0, 0, .9988], cintura: [.0899, 0, 0, .996], pecho: [.06, 0, 0, .9982], cuello: [.025, 0, 0, .9997], cabeza: [.1494, 0, 0, .9888], brazoI: [-.4485, .1977, -.139, .8605], antebrazoI: [-.1956, -.4563, -.4291, .7546], manoI: [.2645, .199, -.0827, -.94], dedosI: [.0799, .0333, -.3303, .9399], brazoD: [-.4485, -.1977, .139, .8605], antebrazoD: [-.1956, .4563, .4291, .7546], manoD: [.2645, -.199, .0827, -.94], dedosD: [-.0799, .0333, -.3303, -.9399], musloI: [.7371, -.5564, .2668, -.2754], piernaI: [-.8645, -.0344, -.0114, -.5013], pieI: [.2648, -.5377, .6915, .4032], musloD: [.738, .5963, -.2787, -.1485], piernaD: [-.9718, .0387, .0053, -.2326], pieD: [.2611, .3437, -.7859, .4428] } };

// acostado de lado en la cama del módulo 2 (modulo2.js): la pose de la imagen aprobada, sacada de pruebas/modulo2/escena. Es una pose fija, no una animación: David no ha grabado cómo acostarse ni levantarse
// p, q: dónde queda la cadera y girada cómo, desde su raíz (el punto de la cama); h: [x, y, z, w] de cada hueso
const ACOSTADO = (() => { const q = new THREE.Quaternion(-.2221, -.2091, -.6529, .6933).normalize(), p = V(0, .325, 0).applyQuaternion(q).add(V(0, .365, 0)); return { q, p, h: { cintura: [.04, 0, 0, .9992], pecho: [.03, 0, 0, .9996], cuello: [-.0399, .002, .0499, .998], cabeza: [-.0468, .0528, .0573, .9959], brazoI: [-.0953, -.3839, -.1536, .9055], antebrazoI: [-.5912, -.5323, 0, .6058], manoI: [0, 0, 0, 1], dedosI: [0, 0, -.1395, .9902], brazoD: [-.0535, .3079, .3605, .8789], antebrazoD: [-.5578, .5023, 0, .6607], manoD: [0, 0, 0, 1], dedosD: [0, 0, .1395, .9902], musloI: [-.3663, 0, 0, .9305], piernaI: [.5227, 0, 0, .8525], pieI: [0, 0, 0, 1], musloD: [-.4573, 0, 0, .8893], piernaD: [.6052, 0, 0, .7961], pieD: [0, 0, 0, 1] } }; })();

const EJEX = V(1, 0, 0);
// un ciclo de caminar igual de los dos lados: cada cuadro se promedia con el del otro pie, medio paso después y en espejo. cuelga: dónde quedan los brazos en promedio
export function parejo(m) {
  const u = m.f - 1, lado = n => n.endsWith('I') ? n.slice(0, -1) + 'D' : n.endsWith('D') ? n.slice(0, -1) + 'I' : n, en = (l, x, q) => { x %= u; const i = Math.floor(x); return q.fromArray(l, i * 4).slerp(q2.fromArray(l, i * 4 + 4), x - i); }, h = {}, y = [], cuelga = {};
  for (const n in m.h) { h[n] = new Float32Array(m.f * 4); const o = m.h[lado(n)], s = [0, 0, 0, 0]; for (let i = 0; i <= u; i++) { const b = en(o, i + u / 2, q3); b.set(b.x, -b.y, -b.z, b.w); en(m.h[n], i, q1).slerp(b, .5).toArray(h[n], i * 4); const g = q1.dot(q4.fromArray(h[n], 0)) < 0 ? -1 : 1; for (let k = 0; k < 4; k++) s[k] += h[n][i * 4 + k] * g; } if (/^(brazo|antebrazo)/.test(n)) cuelga[n] = new THREE.Quaternion(...s).normalize(); }
  for (let i = 0; i <= u; i++) { const x = (i + u / 2) % u, j = Math.floor(x); y.push((m.y[i % u] + m.y[j] + (m.y[j + 1] - m.y[j]) * (x - j)) / 2); }
  return { ...m, h, y, cuelga };
}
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
        const k = mundo.createCollider(f.setTranslation(m.x - o.x, m.y - o.y, m.z - o.z).setDensity(n === 'cabeza' && i ? .015 : d.den).setFriction(1).setRestitution(.15).setCollisionGroups(this.capas[d.g]), b); if (d.g === 'lejos') this.puntas.push([k, i > 0, n.startsWith('ante')]); // antebrazos y piernas; i > 0: manos y pies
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
    this.asiento = this.flota = null; this.despertar(); this.soltarTodo(); this.raiz.set(x, y, z); this.giro = giro; q1.setFromAxisAngle(ARRIBA, giro);
    for (const n of this.orden) { const p = this.p[n]; v1.copy(this.reposo[n]).applyQuaternion(q1).add(v2.set(x, y + alto, z)); p.b.setTranslation(v1, true); p.b.setRotation(q1, true); p.b.setLinvel({ x: 0, y: 0, z: 0 }, true); p.b.setAngvel({ x: 0, y: 0, z: 0 }, true); }
    this.estado = 'suelto'; this.fuerza = 0; this.reloj = 0; this.calma = 0; this.saludo = 0; this.dejar();
  }
  mover(dx, dy, dz) { for (const n of this.orden) { const t = this.p[n].b.translation(); this.p[n].b.setTranslation({ x: t.x + dx, y: t.y + dy, z: t.z + dz }, true); this.p[n].cAnt.add(v1.set(dx, dy, dz)); } this.raiz.add(v1.set(dx, dy, dz)); }
  // ---- manos
  masCercano(punto) { let m = null, dm = 1e9; for (const n of this.orden) { const b = this.p[n].b; for (let i = 0; i < b.numColliders(); i++) { const r = b.collider(i).projectPoint(punto, true); if (!r) continue; const d = r.isInside ? 0 : v1.copy(r.point).distanceTo(punto); if (d < dm) { dm = d; m = { n, d, punto: V().copy(r.point) }; } } } return m; }
  alTronco(punto, d, holgura) { // con la mano completa se toma del cuerpo, no del brazo que cuelga delante: el punto de su eje que queda en la mano
    let m = null; for (const [n, a, b, r] of [['cadera', .29, .37, .125], ['pecho', .38, .5, .1]]) { const p = this.leer(n), l = V().copy(punto).sub(p.pos).applyQuaternion(q1.copy(p.rot).invert()).add(this.reposo[n]), eje = V(0, Math.min(b, Math.max(a, l.y)), 0), x = l.distanceTo(eje) - r; if (x < d + holgura && (!m || x < m.x)) m = { n, x, punto: eje.sub(this.reposo[n]).applyQuaternion(p.rot).add(p.pos) }; } return m;
  }
  // ---- chiquito, flota de pie sobre tu palma: palma.js le dice dónde. Para todo lo demás sigue «tomado», así nadie lo manda a caminar
  flotar(p) {
    if (p && !this.flota && (this.intocable || this.asiento?.lecho)) return; if (!p) { if (!this.flota) return; this.flota = null; this.estado = 'suelto'; this.fuerza = 0; this.reloj = 0; this.calma = 0; return; }
    if (!this.flota) { this.soltarTodo(); this.despertar(); this.estado = 'tomado'; this.dejar(); const c = this.leer('cadera'), f = v1.set(0, 0, 1).applyQuaternion(c.rot); this.giro = Math.atan2(f.x, f.z); this.raiz.set(c.pos.x, c.pos.y - .325, c.pos.z); this.reloj = 0; this.saludo = 2.6; this.flota = { p: V(), v: V(), lx: 0, lz: 0, t: 0, mira: this.giro }; for (const n of this.orden) this.p[n].cAnt.set(0, NaN, 0); }
    this.flota.p.copy(p);
  }
  flotando(dt) { // sigue a la palma con un pequeño atraso y se inclina apenas hacia donde lo llevas
    const f = this.flota; f.t += dt; this.fuerza = .25 + .75 * paso(0, .45, f.t); this.mal = 0; const x0 = this.raiz.x, z0 = this.raiz.z; v1.copy(f.p).sub(this.raiz); const l = v1.length(); if (l > 2.5) this.raiz.copy(f.p); else { this.raiz.addScaledVector(v1, 1 - Math.exp(-dt * 16)); v1.copy(this.raiz).sub(f.p); if (v1.length() > .45) this.raiz.copy(f.p).add(v1.setLength(.45)); }
    const k = 1 - Math.exp(-dt * 6), g = x => Math.max(-.32, Math.min(.32, x / dt * .07)); f.lx += (g(this.raiz.x - x0) - f.lx) * k; f.lz += (g(this.raiz.z - z0) - f.lz) * k; let d = f.mira - this.giro; d = Math.atan2(Math.sin(d), Math.cos(d)); this.giro += Math.sign(d) * Math.min(Math.abs(d), 4 * dt); if (this.saludo > 0) this.saludo = Math.max(.0001, this.saludo - dt);
  }
  tomar(id, punto, max, giro = Q(), holgura = 0) { // giro: orientación de la mano; al tomarlo del tronco lo gira contigo. holgura: con la mano completa, cuánto más lejos puede estar el tronco
    if (this.asiento && !(this.asiento.lecho && this.sacable) || this.intocable) return false; /* sentado jugando, o mientras recibe lo que le entregan, no se le puede levantar. De la cama, solo cuando el módulo 2 lo pide (sacable) */ let c = this.masCercano(punto); if (!c || c.d > max || this.agarres.has(id)) return false; const tronco = holgura ? this.alTronco(punto, c.d, holgura) : null; if (tronco) c = tronco; this.flota = null; this.asiento = null; /* lo sacaron de la cama */ this.despertar();
    const { R, mundo } = this, p = this.leer(c.n), a = c.punto.clone().sub(p.pos).applyQuaternion(q1.copy(p.rot).invert()), m = mundo.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(c.punto.x, c.punto.y, c.punto.z));
    const j = mundo.createImpulseJoint(R.JointData.spherical({ x: 0, y: 0, z: 0 }, a), m, p.b, true); this.agarres.set(id, { n: c.n, m, j, en: c.punto.clone(), va: V().copy(punto), q: giro.clone(), rel: giro.clone().invert().multiply(tronco && v1.set(0, 1, 0).applyQuaternion(p.rot).y > .5 ? q1.setFromUnitVectors(v1, v2.set(0, 1, 0)).multiply(p.rot) : p.rot), /* con la mano completa, si estaba de pie se acomoda derecho */ gira: p.d.g === 'tronco', centro: !!tronco }); this.estado = 'tomado'; this.fuerza = 0; this.reloj = 0; this.dejar(); this.avisos.push(['tomado', 1]); this.alTomar?.(); return true;
  }
  llevar(id, punto, giro) { const a = this.agarres.get(id); if (a && isFinite(punto.x + punto.y + punto.z)) { a.va.copy(punto); if (giro) a.q.copy(giro); } }
  soltar(id) {
    const a = this.agarres.get(id); if (!a) return; this.mundo.removeRigidBody(a.m); this.agarres.delete(id); if (this.agarres.size) return;
    const c = this.leer('cadera'), al = c.pos.y - this.suelo(c.pos.x, c.pos.y, c.pos.z), v = v2.copy(c.b.linvel()).length(), der = v1.copy(ARRIBA).applyQuaternion(this.leer('pecho').rot).y; this.calma = 0; this.reloj = 0;
    if (al < .5 && al > .12 && der > .3 && v < 2.5) this.parar(); else { this.estado = 'suelto'; this.avisos.push(['soltado', v]); }
  }
  soltarTodo() { for (const id of [...this.agarres.keys()]) { this.mundo.removeRigidBody(this.agarres.get(id).m); this.agarres.delete(id); } }
  impulsar(dv) { this.despertar(); for (const n of this.orden) { const b = this.p[n].b; b.setLinvel(v1.copy(b.linvel()).add(dv), true); } } // lanzarlo sin romper las articulaciones
  frenar(max) { for (const n of this.orden) { const b = this.p[n].b, v = v1.copy(b.linvel()); if (v.length() > max) b.setLinvel(v.setLength(max), true); } } // se te suelta sin querer: cae, no sale volando
  golpe(n, dir, fuerza) { if (this.intocable || this.asiento?.lecho) return; this.despertar(); const m = this.masa * fuerza; this.p[n].b.applyImpulse({ x: dir.x * m, y: dir.y * m, z: dir.z * m }, true); }
  caer() { if (this.estado === 'tomado' || this.estado === 'suelto') return; this.asiento = null; this.estado = 'suelto'; this.fuerza = 0; this.reloj = 0; this.calma = 0; this.dejar(); this.avisos.push(['caer', 1]); }
  // ---- caminar, comer y jugar: movimientos de personas reales (acciones.json)
  prepararAcciones(ac) {
    this.ac = {}; this.accion = null; this.meta = null; this.rapidez = 0; this.fase = 0; this.pc = 0; this.bloqueado = 0; this.llego = false; this.decaido = 0; this.enojo = 0; this.furia = 0; this.cierra = { I: 0, D: 0 }; this.alc = { I: { p: V(), w: 0, meta: 0 }, D: { p: V(), w: 0, meta: 0 } };
    for (const n in this.gh) this.gh[n].quaternion.copy(this.hueso[n].quaternion); this.gh.cadera.position.copy(this.hueso.cadera.position); this.guia.updateMatrixWorld(true); // vuelve al reposo: de ahí parte el mezclador
    this.base = Object.keys(this.gh).map(n => [this.gh[n], this.gh[n].quaternion.clone()]); this.baseY = this.gh.cadera.position.clone(); if (ac) this.agregarAcciones(ac);
  }
  agregarAcciones(ac) { // sirve también para las que llegan después (módulo 2): para medir las manos, el esqueleto guía vuelve un momento al origen
    const g = this.gh, gp = this.guia.position.clone(), gq = this.guia.quaternion.clone(); this.guia.position.set(0, 0, 0); this.guia.quaternion.identity(); this.guia.updateMatrixWorld(true);
    for (const c of ac.clips) {
      const m = this.ac[c.n] = { ...c, fps: ac.fps, h: {} }; for (const n in c.h) m.h[n] = Float32Array.from(c.h[n]); if (c.ciclo) m.paso = c.xz.at(-1);
      if (c.marca !== undefined) { const q0 = Object.keys(m.h).map(n => [g[n], g[n].quaternion.clone()]), p0 = g.cadera.position.clone(), i = c.marca; for (const n in m.h) g[n].quaternion.fromArray(m.h[n], i * 4); g.cadera.position.set(c.xz[i * 2] - c.xz[0], c.y[i], c.xz[i * 2 + 1] - c.xz[1]); this.guia.updateMatrixWorld(true); m.mano = V(-.037, -.041, 0).applyMatrix4(g.manoD.matrixWorld); m.pie = V(0, -.02, .09).applyMatrix4(g.pieD.matrixWorld); for (const [b, q] of q0) b.quaternion.copy(q); g.cadera.position.copy(p0); this.guia.updateMatrixWorld(true); }
    }
    this.guia.position.copy(gp); this.guia.quaternion.copy(gq); this.guia.updateMatrixWorld(true);
  }
  dejar() { this.accion = null; this.meta = null; this.rapidez = 0; this.alc.I.meta = this.alc.D.meta = 0; if (this.estado === 'suelto' || this.estado === 'tomado') this.apoyo(true, false); }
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
  levantarse() { if (!this.asiento) return; const { silla, k } = this.asiento; this.asiento = null; if (this.estado !== 'depie') return; if (!silla) this.parar(); else if (k > .3) this.hacer('pararse', { ent: .22 }); } // de la silla se para como en la grabación
  sentar(dt) { // devuelve cuánto le falta para quedar sentado
    if (this.asiento.lecho) return this.asiento.cama ? this.yacer() : this.enLecho(dt); if (this.asiento.silla) return this.ensillar(dt); if (this.asiento.tirado) return this.patalear(dt); const a = this.asiento, { m } = a, g = this.gh, u = m.f - 1, q0 = a.q, x = (q, k) => { const i = Math.min(u - 1, Math.floor(q)); return m.xz[i * 2 + k] + (m.xz[i * 2 + 2 + k] - m.xz[i * 2 + k]) * (q - i); }; a.t += dt; a.q = Math.max(a.i, a.q - dt * m.fps * 1.35 * paso(-.1, .4, a.t)); if (a.q < a.i + 14) a.s += dt; a.k = Math.min(1, a.s / .8); const ent = paso(0, .45, a.t), k = paso(0, 1, a.k), i = Math.min(u - 1, Math.floor(a.q)), t = a.q - i;
    if (a.k < 1) { const dx = x(a.q, 0) - x(q0, 0), dz = x(a.q, 1) - x(q0, 1), co = Math.cos(this.giro), si = Math.sin(this.giro), rx = dx * co + dz * si, rz = dz * co - dx * si, l = Math.hypot(rx, rz); if (l > 1e-6 && this.libre(rx / l, rz / l)) { this.raiz.x += rx; this.raiz.z += rz; } }
    for (const n in ASIENTO.h) { const b = g[n].quaternion; if (m.h[n] && k < 1) { b.fromArray(m.h[n], i * 4).slerp(q2.fromArray(m.h[n], i * 4 + 4), t); if (ent < 1) b.copy(q1.copy(a.snap[n]).slerp(b, ent)); } q3.fromArray(ASIENTO.h[n]); if (n === 'cadera') q3.premultiply(q4.setFromAxisAngle(ARRIBA, a.giro)); b.slerp(q3, k); }
    if (k === 1) { q3.setFromAxisAngle(ARRIBA, this.giro); g.cadera.quaternion.premultiply(q4.copy(q3).invert().multiply(a.vaiven).multiply(q3)); g.cabeza.quaternion.multiply(q4.setFromEuler(e1.set(a.cabeza, a.gira, 0))); g.dedosI.quaternion.multiply(q4.setFromEuler(e1.set(0, 0, -a.dedoI))); g.dedosD.quaternion.multiply(q4.setFromEuler(e1.set(0, 0, a.dedoD))); }
    const y = m.y[i] + (m.y[i + 1] - m.y[i]) * t, p = g.cadera.position; p.y = (a.sy + (y - a.sy) * ent) * (1 - k) + ASIENTO.y * k; p.x *= 1 - ent; p.z *= 1 - ent; return 1 - k;
  }
  // ---- en la silla (etapa 2): se sienta como en la grabación 75_17 y termina en la pose aprobada. Quien lo sienta (tarea.js) dice en cada cuadro dónde va: asiento.en = { x, z, giro }. Vale como estar sentado: nada lo levanta ni lo bota
  // k: 0 de pie, 1 sentado; va: cuánto se ha ido hacia atrás; escribe: cuánto se inclina sobre la mesa; fiesta: celebra con los brazos
  // en la cama: cama = { donde(v): pone en v el punto de su raíz; giro(): hacia dónde }. Como sentado, nada lo toma, lo empuja ni lo bota; aparece ya acostado
  acostarse(cama) {
    this.soltarTodo(); this.despertar(); this.meta = null; this.accion = null; this.flota = null; this.rapidez = 0; this.mira = null; this.saludo = 0; this.enojo = 0; this.decaido = 0; this.alc.I.meta = this.alc.D.meta = this.alc.I.w = this.alc.D.w = 0; this.cierra.I = this.cierra.D = 0; this.estado = 'depie'; this.fuerza = 1; this.ojo = 1;
    this.asiento = { lecho: true, cama: true, en: cama, t: 0, k: 1 }; cama.donde(this.raiz); this.giro = cama.giro(); this.yacer(); this.clavar();
  }
  clavar() { // en la cama la pieza manda: si salta a otro lado, él aparece ahí con ella, no vuela detrás
    const a = this.asiento; if (!a.cama) this.enLecho(0); this.guia.position.copy(this.raiz); this.guia.quaternion.setFromAxisAngle(ARRIBA, this.giro); this.guia.updateMatrixWorld(true); this.serenar();
    for (const n of this.orden) { const o = this.p[n]; this.gh[n].matrixWorld.decompose(o.pT, o.qT, v1); o.pos.copy(o.pT); o.rot.copy(o.qT); o.v.set(0, 0, 0); o.w.set(0, 0, 0); o.cAnt.set(0, NaN, 0); o.b.setTranslation(o.pT, true); o.b.setRotation(o.qT, true); o.b.setNextKinematicTranslation(o.pT); o.b.setNextKinematicRotation(o.qT); }
  }
  yacer() { // respira, y de vez en cuando suspira
    const a = this.asiento, g = this.gh; g.cadera.position.copy(ACOSTADO.p); g.cadera.quaternion.copy(ACOSTADO.q); for (const n in ACOSTADO.h) g[n].quaternion.fromArray(ACOSTADO.h[n]); g.ojoI.scale.y = g.ojoD.scale.y = 1;
    const u = (a.t % 9.5) / 2.6, s = a.t > 3 && u < 1 ? Math.sin(u * Math.PI) ** 2 : 0, r = Math.sin(a.t * 1.7) * .016 - s * .06;
    g.cintura.quaternion.multiply(q4.setFromEuler(e1.set(r, 0, 0))); g.pecho.quaternion.multiply(q4.setFromEuler(e1.set(r, 0, 0))); g.cabeza.quaternion.multiply(q4.setFromEuler(e1.set(-r * 1.2 + s * .05, 0, 0))); return 0;
  }
  // ---- acostarse de verdad (módulo 2). Parte de pie al borde de la cama, mirando hacia afuera: se sienta como en la grabación 75_17, sube las piernas y gira sobre la cadera, se tiende como en la 113_08 y se acomoda de lado.
  // cama, además: punto(x, z, v) y local(v), en medidas de la pieza; alto: el colchón. x: en qué parte de la cama. dormir: false, se queda sentado en el borde, cabizbajo
  alLecho(cama, dormir, x) {
    this.meta = null; this.accion = null; this.rapidez = 0; this.mira = null; this.saludo = 0; this.alc.I.meta = this.alc.D.meta = 0; this.cierra.I = this.cierra.D = 0; const [x0, z0] = cama.local(this.raiz), h = this.gh;
    this.asiento = { lecho: true, en: cama, dormir, x, x0, z0, t: 0, u: 0, k: 0, aplana: 0, sy: h.cadera.position.y, snap: Object.fromEntries(Object.keys(ENSILLA.h).map(n => [n, h[n].quaternion.clone()])) }; this.serenar();
  }
  enLecho() {
    const a = this.asiento, C = a.en, g = this.gh, p = g.cadera.position, S = this.ac.sentarse, u = S.f - 1, t = a.t;
    // 1: sentarse en el borde
    const q = Math.min(u, t * S.fps * 1.15), i = Math.min(u - 1, Math.floor(q)), w = q - i, L = (l, n = 1, o = 0) => l[i * n + o] + (l[i * n + n + o] - l[i * n + o]) * w, va = paso(0, 1, Math.min(1, Math.max(0, L(S.xz, 2, 1) / S.xz[u * 2 + 1]))), ent = paso(0, .3, t), k = paso(.35, 1, t), asiento = C.alto + .08;
    for (const n in ENSILLA.h) { const b = g[n].quaternion; if (S.h[n] && k < 1) { b.fromArray(S.h[n], i * 4).slerp(q2.fromArray(S.h[n], i * 4 + 4), w); if (ent < 1) b.copy(q1.copy(a.snap[n]).slerp(b, ent)); } else if (!S.h[n]) b.copy(a.snap[n]); b.slerp(q3.fromArray(ENSILLA.h[n]), k); }
    let lx = a.x0 + (a.x - a.x0) * paso(0, .45, t), lz = a.z0 + (C.borde - a.z0) * va, lg = 0, y = a.sy + (asiento - a.sy) * paso(0, .8, t) + Math.sin(Math.PI * paso(.1, .9, t)) * .05; p.set(0, y, 0); a.k = k;
    const pena = paso(.8, 1.4, t) * (a.dormir ? 0 : 1); if (pena) { const r = Math.sin(t * 1.7) * .014; g.cintura.quaternion.multiply(q4.setFromEuler(e1.set(.13 * pena + r, 0, 0))); g.cabeza.quaternion.multiply(q4.setFromEuler(e1.set(.26 * pena - r, 0, 0))); g.brazoI.quaternion.multiply(q4.setFromEuler(e1.set(.22 * pena, 0, 0))); g.brazoD.quaternion.multiply(q4.setFromEuler(e1.set(.22 * pena, 0, 0))); }
    if (a.dormir && t > .9) { // 2: sube las piernas (quedan sobre el colchón) y gira hasta quedar a lo largo de la cama
      const s = t - .9, sube = paso(0, .4, s), vuelta = paso(.18, .8, s), M = this.ac.acostarse, n = M.f - 1, c = Math.min(n, Math.max(0, (s - .8) * M.fps * 1.2)), j = Math.min(n - 1, Math.floor(c)), v = c - j, Y = l => l[j] + (l[j + 1] - l[j]) * v, XZ = o => M.xz[j * 2 + o] + (M.xz[j * 2 + 2 + o] - M.xz[j * 2 + o]) * v - M.xz[o];
      for (const b of Object.keys(ENSILLA.h)) { const q = g[b].quaternion; if (M.h[b]) { q5.fromArray(M.h[b], j * 4).slerp(q2.fromArray(M.h[b], j * 4 + 4), v); q.slerp(q5, sube); } else q.slerp(q5.identity(), sube); }
      lg = -Math.PI / 2 * vuelta; const gx = XZ(0), gz = XZ(1), fx = C.tiende.x - .08, fz = C.tiende.z; lx += (fx - lx) * vuelta; lz += (fz - lz) * vuelta; lx += gx * Math.cos(lg) + gz * Math.sin(lg); lz += gz * Math.cos(lg) - gx * Math.sin(lg);
      y += (C.alto + Y(M.y) - y) * sube; p.set(0, y, 0); a.aplana = paso(0, .25, s);
      // 3: ya tendido, se acomoda de lado, en la pose de siempre
      const fin = paso(0, .65, s - .8 - n / (M.fps * 1.2)); if (fin > 0) { const R = C.lecho, giro = q4.setFromAxisAngle(ARRIBA, lg); g.cadera.quaternion.premultiply(giro); p.set(lx - R.x, y, lz - R.z); lx = R.x; lz = R.z; lg = 0; g.cadera.quaternion.slerp(ACOSTADO.q, fin); p.lerp(ACOSTADO.p, fin); for (const b in ACOSTADO.h) g[b].quaternion.slerp(q3.fromArray(ACOSTADO.h[b]), fin); if (fin >= 1) { a.cama = true; a.t = 0; } }
    }
    g.ojoI.scale.y = g.ojoD.scale.y = 1; C.punto(lx, lz, this.raiz); this.giro = C.giro() + lg; return 0;
  }
  ensillarse() { this.meta = null; this.accion = null; this.rapidez = 0; this.mira = null; this.saludo = Math.min(this.saludo ?? 0, .0001); this.asiento = { silla: true, en: null, baja: false, t: 0, q: 0, k: 0, va: 0, escribe: 0, inclina: 0, fiesta: 0, celebra: 0, mira: this.giro, vaiven: Q(), empuje: V() }; this.serenar(); }
  trasladar(dt) { // de pie, camina hasta la silla; sentado, se mueve con ella
    const a = this.asiento; this.rapidez = 0; if (!a.en) return 0; const dx = a.en.x - this.raiz.x, dz = a.en.z - this.raiz.z, d = Math.hypot(dx, dz); this.raiz.x = a.en.x; this.raiz.z = a.en.z; this.giro = a.mira = a.en.giro; if (a.baja || d < 1e-5) return 0; this.rapidez = Math.min(.6, d / dt); return d;
  }
  ensillar(dt) {
    const a = this.asiento, g = this.gh, m = this.ac.sentarse, u = m.f - 1, p = g.cadera.position; if (!a.baja) return 1; if (!a.snap) { a.snap = Object.fromEntries(Object.keys(ENSILLA.h).map(n => [n, g[n].quaternion.clone()])); a.sy = p.y; }
    a.t += dt; a.q = Math.min(u, a.q + dt * m.fps); const ent = paso(0, .3, a.t), k = a.k = paso(.4, 1.12, a.t), i = Math.min(u - 1, Math.floor(a.q)), t = a.q - i, L = (l, s = 1, o = 0) => l[i * s + o] + (l[i * s + s + o] - l[i * s + o]) * t, y = Math.min(1, Math.max(0, (m.y[0] - L(m.y)) / (m.y[0] - m.y[u]))); a.va = Math.min(1, Math.max(0, L(m.xz, 2, 1) / m.xz[u * 2 + 1]));
    for (const n in ENSILLA.h) { const b = g[n].quaternion; if (m.h[n] && k < 1) { b.fromArray(m.h[n], i * 4).slerp(q2.fromArray(m.h[n], i * 4 + 4), t); if (ent < 1) b.copy(q1.copy(a.snap[n]).slerp(b, ent)); } b.slerp(q3.fromArray(ENSILLA.h[n]), k); }
    p.set(0, a.sy + (ENSILLA.y - a.sy) * (a.t > 1.1 ? 1 : y), 0); a.inclina += (a.escribe - a.inclina) * Math.min(1, dt * 4); if (k === 1) { const r = Math.sin(this.t * 1.9) * .012; g.cintura.quaternion.multiply(q4.setFromEuler(e1.set(.17 * a.inclina + r, 0, 0))); g.cabeza.quaternion.multiply(q4.setFromEuler(e1.set(.1 * a.inclina - r, 0, 0))); }
    a.celebra += (a.fiesta - a.celebra) * Math.min(1, dt * 6); if (a.celebra > .01) { const f = this.ac.fiesta, x = (a.t * f.fps) % (f.f - 1), j = Math.floor(x); for (const n in f.h) if (/^(brazo|antebrazo|mano|cabeza)/.test(n)) g[n].quaternion.slerp(q1.fromArray(f.h[n], j * 4).slerp(q2.fromArray(f.h[n], j * 4 + 4), x - j), a.celebra); } return 1 - k;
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
    const dx = q.x - this.raiz.x, dz = q.z - this.raiz.z, d = Math.hypot(dx, dz), lejos = d > (q.giro === undefined ? .05 : .28), gm = lejos ? Math.atan2(dx, dz) : q.giro ?? this.giro; let dg = gm - this.giro; dg = Math.atan2(Math.sin(dg), Math.cos(dg)); this.giro += Math.sign(dg) * Math.min(Math.abs(dg), (q.gira ?? (lejos ? 6 : 5)) * dt); this.dando = Math.abs(dg) > .15 /* gira: a qué ritmo se da vuelta, si no va al de siempre */;
    const mx = q.vel ?? (q.correr && d > .5 ? 1.15 : this.enojo ? .4 : .5) * (1 - .3 * this.decaido), qu = Math.min(mx, d * 4.5) * (lejos ? Math.max(0, Math.cos(dg)) : 1); this.rapidez += Math.max(-4 * dt, Math.min(2.6 * dt, qu - this.rapidez)); if (d < .025 && Math.abs(dg) < .1) { this.llego = true; return parado(); }
    const ux = lejos ? Math.sin(this.giro) : dx / (d || 1), uz = lejos ? Math.cos(this.giro) : dz / (d || 1); this.mide = (this.mide ?? 0) - dt; if (this.mide <= 0) { this.mide = .04; this.paso1 = d < .03 || this.libre(ux, uz); } if (!this.paso1) { this.bloqueado += dt; this.rapidez = 0; return 0; } this.bloqueado = 0;
    const a = Math.min(this.rapidez * dt, d); this.raiz.x += ux * a; this.raiz.z += uz * a; return a * (Math.sin(this.giro) * ux + Math.cos(this.giro) * uz < -.2 ? -1 : 1);
  }
  marchar(w, k) { // pose de caminar (k = 0) o trotar (k = 1), según la fase del paso
    if (w < .002 || !this.ac.caminar) return; const g = this.gh, m = this.paso_de(), t = this.ac.trotar, f = this.fase - Math.floor(this.fase), L = (m, o) => { const x = f * (m.f - 1); o.i = Math.min(m.f - 2, Math.floor(x)); o.t = x - o.i; o.y = m.y[o.i] + (m.y[o.i + 1] - m.y[o.i]) * o.t; return o; }, a = L(m, {}), b = L(t, {});
    for (const n in m.h) { q1.fromArray(m.h[n], a.i * 4).slerp(q2.fromArray(m.h[n], a.i * 4 + 4), a.t); if (k > .01) { q2.fromArray(t.h[n], b.i * 4).slerp(q3.fromArray(t.h[n], b.i * 4 + 4), b.t); q1.slerp(q2, k); } g[n].quaternion.slerp(q1, w); }
    if (this.pena && m.cuelga) { // sin ganas (módulo 2): tronco y cabeza caídos, y los brazos colgando, casi sin balanceo
      const d = this.decaido; g.cintura.quaternion.multiply(q1.setFromAxisAngle(EJEX, .14 * d * w)); g.cabeza.quaternion.multiply(q1.setFromAxisAngle(EJEX, .16 * d * w));
      for (const n in m.cuelga) { q1.copy(m.cuelga[n]); if (n.startsWith('brazo')) q1.premultiply(q2.setFromAxisAngle(EJEX, -.16 * d)); else q1.slerp(q2.identity(), .6); g[n].quaternion.slerp(q1, .8 * d * w); }
    }
    g.cadera.position.y += (a.y + (b.y - a.y) * k - g.cadera.position.y) * w; g.cadera.position.x *= 1 - w; g.cadera.position.z *= 1 - w;
  }
  paso_de() { return this.pena && this.ac.caminarPena || (this.enojo ? this.ac.caminarRabia : this.ac.caminar); } // decaído (módulo 2), con rabia o el de siempre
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
  // ---- junto a la mesa levanta las manos antes de llegar al borde. Además, de pie, sus antebrazos no chocan con ella: antes se le trababan en el borde o quedaban atrapados detrás del cuerpo al darse vuelta
  // borde(x, z): cuánto falta hasta la mesa y lo que tiene a los lados (mesa.js); bordeAlto: la altura del tablero
  alzarManos(dt) {
    const { x, y, z } = this.raiz, hay = this.estado === 'depie' && !this.asiento, d0 = hay && this.borde ? this.borde(x, z) : 9, f = this.frente(v4), sube = this.sube ??= { I: 0, D: 0 };
    for (const s of 'ID') {
      let meta = 0; if (d0 < .6) { v5.setFromMatrixPosition(this.gh['mano' + s].matrixWorld); if (v5.y - y < this.bordeAlto + .12) { const a = this.rapidez * .45, d = Math.min(this.borde(v5.x, v5.z), this.borde(v5.x + f.x * a, v5.z + f.z * a), this.meta && this.dando ? d0 - .2 : 9); meta = 1 - paso(.08, .2, d); } } // mira también adónde va a estar la mano en un instante, y al girar, toda la vuelta que da
      sube[s] += Math.max(-dt * 2.2, Math.min(dt * 5, meta - sube[s])); const w = paso(0, 1, sube[s]) * .92; if (w < .004) continue; const m = s === 'I' ? .19 : -.19; this.brazoHacia(s, v3.set(x + f.z * m + f.x * .13, y + this.bordeAlto + .1, z - f.x * m + f.z * .13).clone(), w); this.guia.updateMatrixWorld(true);
    }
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
  apoyo(si, pasa = !!this.pasa) { if (this.apoya === si && this.pasa === pasa) return; this.apoya = si; this.pasa = pasa; const c = this.capas; for (const [k, punta, brazo] of this.puntas) { const p = pasa && brazo; k.setCollisionGroups(si ? p ? c.brazo : c.lejos : punta ? p ? c.brazoPunta : c.punta : p ? c.brazoAlza : c.alza); } } // al levantarse, manos y pies los guía la grabación y no chocan con su propio cuerpo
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
    this.t += dt; this.reloj += dt; if (this.asiento?.lecho) this.asiento.t += dt; const { p, orden } = this, ca = this.leer('cadera'), pe = this.leer('pecho');
    for (const a of this.agarres.values()) { v1.copy(a.va).sub(a.en); const l = v1.length(), mx = 22 * dt; a.en.addScaledVector(v1, l > mx ? mx / l : 1); a.m.setNextKinematicTranslation(a.en); }
    let camina = 0, anda = 0; const actua = this.estado === 'depie' && this.accion && !this.accion.arriba;
    if (this.estado === 'suelto') {
      const v = v1.copy(ca.b.linvel()).length() + .25 * v2.copy(pe.b.angvel()).length(), al = ca.pos.y - this.suelo(ca.pos.x, ca.pos.y, ca.pos.z);
      this.calma = v < .7 && al < .5 ? (this.calma ?? 0) + dt : 0; if ((this.calma > .55 && this.reloj > .7) || (this.reloj > 4 && al < .5)) this.parar();
    }
    const enPie = this.estado === 'depie' || this.estado === 'levantando' || !!this.flota;
    if (this.flota) this.flotando(dt); else if (this.asiento?.lecho) { this.fuerza = 1; this.mal = 0; if (this.asiento.cama) { this.asiento.en.donde(this.raiz); this.giro = this.asiento.en.giro(); } /* la cama manda: aquí no hay piso que buscar ni caídas; mientras se acuesta, lo mueve enLecho() */ } else if (enPie) {
      const lev = this.estado === 'levantando'; this.fuerza = lev ? .4 + .6 * paso(0, .4, this.reloj) : 1;
      const y0 = this.suelo(ca.pos.x, ca.pos.y, ca.pos.z); this.raiz.y += (y0 - this.raiz.y) * Math.min(1, dt * 10);
      if (this.asiento) { this.mal = 0; this.fuerza = 1; if (y0 < this.raiz.y - .35) { this.caer(); return this.avanzarSuelto(dt); } if (this.asiento.silla) anda = this.trasladar(dt); } else {
      // cede cuando lo empujan: la meta se corre hacia donde quedó, dando pasitos
      const cb = this.leer('cabeza').b.worldCom(), cm = p.cabeza.cAnt, hx = isNaN(cm.y) ? 0 : cb.x - cm.x, hz = isNaN(cm.y) ? 0 : cb.z - cm.z, gx = (ca.pos.x - ca.pT.x) * .2 + (pe.pos.x - pe.pT.x) * .35 + hx * .45, gz = (ca.pos.z - ca.pT.z) * .2 + (pe.pos.z - pe.pT.z) * .35 + hz * .45, er = this.corrido = Math.hypot(gx, gz); /* cuánto lo tienen corrido: genio.js lo mira para saber si lo empujan */ if (er > .012) { const k = Math.min(1, (lev ? 3 : 16) * dt); this.raiz.x += gx * k; this.raiz.z += gz * k; if (!lev) camina = Math.min(1, er * 9); }
      const incl = v1.copy(ARRIBA).applyQuaternion(pe.rot).dot(v2.copy(ARRIBA).applyQuaternion(pe.qT)); if (!lev && !this.aplomo && (er > .2 || incl < .72 || ca.pos.y < ca.pT.y - .14)) this.mal = (this.mal ?? 0) + dt; else this.mal = 0;
      if (this.mal > .05 || (lev && this.reloj > .3 && er > .3) || y0 < this.raiz.y - .35) { this.mal = 0; this.caer(); return this.avanzarSuelto(dt); }
      if (!lev && !actua) anda = this.andar(dt); if (this.mira && !lev && !actua && !this.meta) { let d = Math.atan2(this.mira.x - this.raiz.x, this.mira.z - this.raiz.z) - this.giro; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) > .75) this.girando = true; if (Math.abs(d) < .12) this.girando = false; if (this.girando) { this.giro += Math.sign(d) * Math.min(Math.abs(d), 2.4 * dt); camina = Math.max(camina, .6); } }
      }
      this.saludo = this.saludo > 0 && !lev ? Math.max(.0001, this.saludo - dt) : this.saludo;
    }
    const sal = (this.estado === 'depie' || this.flota && this.flota.t > .5) && this.saludo > .3 && !this.meta && !this.accion ? 1 : 0, meta = { Caminar: 0, Saludar: (1 - camina) * sal }; meta.Quieto = 1 - meta.Saludar;
    for (const n in meta) { this.peso[n] += (meta[n] - this.peso[n]) * Math.min(1, dt * 9); this.acc[n].setEffectiveWeight(this.peso[n]); }
    for (const [b, q] of this.base) b.quaternion.copy(q); this.gh.cadera.position.copy(this.baseY); this.mix.update(dt); for (const [b, q] of this.base) q.copy(b.quaternion); this.baseY.copy(this.gh.cadera.position); if (!enPie) return this.avanzarSuelto(dt);
    if (this.estado === 'levantando' && this.posar(dt)) { this.estado = 'depie'; this.clip = null; this.apoyo(true); if (!this.saludo) this.saludo = 2.4; }
    if (this.estado === 'depie') {
      const v = this.rapidez, k = paso(.6, .95, v), w = Math.max(camina, Math.min(1, v / .22), this.meta && this.dando ? .55 : 0), P = (this.paso_de()?.paso ?? 1) * (1 - k) + (this.ac.trotar?.paso ?? 1) * k; this.pc += (w - this.pc) * Math.min(1, dt * 9); this.fase += anda ? anda / P : w > .05 ? dt * 1.5 : 0; if (this.fase < 0) this.fase += 1e3;
      if (this.decaido > .01) { this.gh.cintura.quaternion.multiply(q1.setFromAxisAngle(v1.set(1, 0, 0), .14 * this.decaido)); this.gh.cabeza.quaternion.multiply(q1.setFromAxisAngle(v1.set(1, 0, 0), .16 * this.decaido)); } this.enfurecer(dt); this.marchar(this.pc, k); this.actuar(dt); this.postura?.(this.gh); if (this.asiento) this.enAire = this.sentar(dt); if (this.mastica) this.gh.cabeza.quaternion.multiply(q1.setFromAxisAngle(v1.set(1, 0, 0), this.mastica));
    }
    if (this.flota) { this.postura?.(this.gh); const t = this.flota.t, w = paso(.1, .7, t); for (const [s, m] of [['I', 1], ['D', -1]]) { const o = Math.sin(t * 1.9 + m) * .05; this.gh['muslo' + s].quaternion.multiply(q1.setFromEuler(e1.set((-.16 - .1 * m + o) * w, 0, .03 * m * w))); this.gh['pierna' + s].quaternion.multiply(q1.setFromEuler(e1.set((.34 + .16 * m - o) * w, 0, 0))); this.gh['pie' + s].quaternion.multiply(q1.setFromEuler(e1.set(.42 * w, 0, 0))); } } // en el aire: las piernas sueltas y los pies colgando
    // músculos: llevan cada parte hacia la pose, con fuerza limitada
    this.guia.position.copy(this.raiz); this.guia.quaternion.setFromAxisAngle(ARRIBA, this.giro); if (this.flota) this.guia.quaternion.premultiply(q1.setFromEuler(e1.set(this.flota.lz, 0, -this.flota.lx))); this.guia.updateMatrixWorld(true);
    this.apoyo(this.apoya, !!this.borde && this.borde(this.raiz.x, this.raiz.z) < .55); this.alzarManos(dt);
    for (const s of 'ID') { const a = this.alc[s]; a.w += Math.max(-dt * 4.5, Math.min(dt * 4.5, (this.estado === 'depie' ? a.meta : 0) - a.w)); if (a.w > .01) { this.brazoHacia(s, a.p, a.w * a.w * (3 - 2 * a.w)); this.guia.updateMatrixWorld(true); } }
    // ninguna postura pasa del piso
    if (this.estado === 'levantando' || this.accion || (this.asiento && this.enAire > 0)) { let b = 0; for (const [h, q, rad] of this.apoyos) b = Math.min(b, v1.copy(q).applyMatrix4(h.matrixWorld).y - rad - this.raiz.y); if (this.asiento) b *= this.enAire; if (b < 0) { this.guia.position.y -= b; this.guia.updateMatrixWorld(true); } } const f = this.fuerza;
    const solo = this.estado === 'depie' && !this.agarres.size && (!!this.asiento || !!this.intocable || !this.vecino()); if ((this.asiento || this.intocable && solo) && !this.sereno) this.serenar(); if (!solo) { this.despertar(); this.paz = 0; } let lejos = 0; if (solo && this.apoya && !this.asiento) this.despejar();
    for (const n of orden) {
      const o = p[n], b = o.b, h = this.gh[n]; h.matrixWorld.decompose(o.pT, o.qT, v1); if (n === 'cabeza' && this.mira && !this.asiento?.lecho) this.mirar(o, dt); if (this.sereno) { this.seguir(o, dt); continue; }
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
    v5.copy(this.mira).sub(o.pT).applyQuaternion(q3.setFromAxisAngle(ARRIBA, -this.giro)); const y = Math.max(-.95, Math.min(.95, Math.atan2(v5.x, v5.z))), x = Math.max(-.5, Math.min(.3, -Math.atan2(v5.y - .12, Math.hypot(v5.x, v5.z)))), r = 1 - Math.exp(-7.3 * dt), k = (this.estado !== 'depie' && !this.flota) || v5.z < -.2 * Math.abs(v5.x) ? 0 : 1; this.my = (this.my ?? 0) + (y * k - (this.my ?? 0)) * r; this.mx = (this.mx ?? 0) + (x * k - (this.mx ?? 0)) * r;
    q3.setFromAxisAngle(ARRIBA, this.giro); q4.setFromEuler(e1.set(this.mx, this.my, 0, 'YXZ')); o.qT.premultiply(q2.copy(q3).invert()).premultiply(q4).premultiply(q3);
  }
  avanzarSuelto(dt) { this.despertar(); this.apoyo(true, false); // sin equilibrio: cuelga o cae, con tono muscular y topes en las articulaciones
    const tom = this.estado === 'tomado', lu = tom && this.lucha || 0, ani = tom ? Math.max(.35 + .65 * Math.exp(-Math.max(0, this.reloj - 1.6) * .8), lu * 1.5) : 0, w = lu ? 15 : 9, s = Math.sin(this.t * w), c = Math.sin(this.t * w + 2.2), /* lucha: forcejea para soltarse; abraza: con los brazos cuida lo que lleva (tablet.js) */ lib = new Set([...this.agarres.values()].map(a => a.n));
    for (const n of this.orden) {
      const o = this.p[n], d = o.d; o.b.setGravityScale(1, false); if (!d.padre) continue; const pa = this.p[d.padre], qp = q1.copy(pa.b.rotation()), rel = q2.copy(qp).invert().multiply(q3.copy(o.b.rotation())); if (d.base) rel.premultiply(q4.copy(d.base).invert()).multiply(d.base);
      const r = aVector(rel.clone(), v5), m = n.endsWith('I') ? 1 : -1, z = V(Math.min(d.lim[0][1], Math.max(d.lim[0][0], r.x)), Math.min(d.lim[1][1], Math.max(d.lim[1][0], r.y)), Math.min(d.lim[2][1], Math.max(d.lim[2][0], r.z)));
      const pasado = z.distanceTo(r) > .01; let ritmo = 22, mx = 900; // topes: firmes
      if (!pasado) { // tono: patalea si lo tienes tomado, se protege un poco si cae
        mx = tom ? 1100 : n === 'cabeza' ? 200 : 40; ritmo = tom ? 14 : 9; if (lib.has(n)) continue;
        if (n === 'pecho') z.set(.12, 0, 0); else if (n === 'cabeza') z.set(tom ? .12 : .25, 0, 0); else if (tom && this.abraza && n.startsWith('brazo')) z.set(-.8, 0, m * -.05); else if (tom && this.abraza && n.startsWith('ante')) z.set(-1.35, 0, 0); else if (n.startsWith('brazo')) z.set(tom ? -.5 - .5 * ani * (m > 0 ? s : c) : -.5, 0, m * (tom ? .15 + .35 * ani * s * m : -.1)); else if (n.startsWith('ante')) z.set(tom ? -.8 - .5 * ani * c : -.7, 0, 0); else if (n.startsWith('muslo')) z.set(tom ? -.35 - .55 * ani * s * m : -.35, 0, m * .08); else z.set(tom ? .7 + .6 * ani * c * m : .5, 0, 0);
      }
      const falta = deVector(z, q3).multiply(rel.invert()); if (d.base) falta.premultiply(d.base).multiply(q4.copy(d.base).invert()); const e = aVector(falta, v3).applyQuaternion(qp), an = e.length(); if (an < 1e-4) continue; e.divideScalar(an);
      const wc = v2.copy(o.b.angvel()), wp = v4.copy(pa.b.angvel()), va = wc.dot(e) - wp.dot(e), q = Math.min(an * ritmo, 14) - va; let k = pasado ? Math.max(0, q) : q; k = Math.max(-mx * dt, Math.min(mx * dt, k)); k *= pasado ? .6 : tom ? .6 : .35;
      const br = v1.copy(d.brazo).applyQuaternion(q4.copy(o.b.rotation())), pe2 = br.lengthSq() - br.dot(e) ** 2, im = 1 / (1 / inercia(o.b, e) + o.b.mass() * pe2) + inercia(pa.b, e) * .5; // la parte gira en torno a su articulación, no a su centro
      if (globalThis.MIDE) globalThis.MIDE(n, r, d); if (im < 1e-9) continue; e.multiplyScalar(k / im); o.b.applyTorqueImpulse(e, true); pa.b.applyTorqueImpulse(e.negate(), true); // iguales y opuestas: no inventa energía
    }
    for (const a of this.agarres.values()) if (a.gira) for (const n of a.centro ? ['cadera', 'pecho'] : [a.n]) { /* dentro de la mano van juntos: si no, se le dobla la cintura */ const o = this.p[n]; this.girar(o, q1.copy(a.q).multiply(a.rel).multiply(q2.copy(o.b.rotation()).invert()), 16, 2600 * dt); }
    for (const n of this.orden) { const b = this.p[n].b, w = v2.copy(b.angvel()), v = v3.copy(b.linvel()); if (w.length() > 25) b.setAngvel(w.setLength(25), true); if (v.length() > 30) b.setLinvel(v.setLength(30), true); }
  }
  // ---- copia la física al modelo que se ve
  superficie() { let m = 1e9; for (const n of ['cadera', 'cabeza', 'antebrazoI', 'antebrazoD', 'piernaI', 'piernaD']) { const p = this.p[n].pos; m = Math.min(m, this.suelo(p.x, p.y, p.z)); } return m; } // la más baja que tiene debajo: si cuelga del borde de una mesa, vale el piso
  dibujar(dt) {
    const h = this.hueso, r = n => this.p[n].rot, local = (n, padre) => h[n].quaternion.copy(q1.copy(r(padre)).invert()).multiply(r(n)); for (const n of this.orden) this.leer(n);
    h.cadera.position.copy(this.p.cadera.pos); h.cadera.quaternion.copy(r('cadera')); h.cintura.quaternion.copy(q1.copy(r('cadera')).invert()).multiply(r('pecho')); h.pecho.quaternion.identity(); h.cuello.quaternion.identity(); local('cabeza', 'pecho');
    const bl = Math.min(1, dt * 8), abre = this.flota ? 1 : this.estado === 'tomado' ? 1.12 : this.estado === 'suelto' && this.reloj > .25 ? .3 : 1; this.ojo = (this.ojo ?? 1) + (abre - (this.ojo ?? 1)) * bl;
    for (const s of ['I', 'D']) { for (const [a, b] of [['brazo', 'pecho'], ['antebrazo', 'brazo' + s], ['muslo', 'cadera'], ['pierna', 'muslo' + s]]) local(a + s, b); for (const n of ['mano', 'dedos', 'pie']) h[n + s].quaternion.slerp(this.fuerza > .5 ? this.gh[n + s].quaternion : q1.setFromEuler(e1.set(n === 'pie' ? .35 : 0, 0, n === 'dedos' ? (s === 'I' ? -.5 : .5) : 0)), bl * 2 > 1 ? 1 : bl * 2); if (this.cierra[s] > .01) h['dedos' + s].quaternion.slerp(q1.setFromEuler(e1.set(0, 0, s === 'I' ? -1.15 : 1.15)), this.cierra[s]); h['ojo' + s].scale.set(1, Math.min(this.gh['ojo' + s].scale.y, 1) * this.ojo, 1); }
  }
}
