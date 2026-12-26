// Módulo 2, entrega 4: la aspiradora, el plumero y el brillo. Usa la clase del canasto (canasto.js) para la herramienta, los caminos y los saltos de la pieza; aquí ya no hay nada que recoger.
// Fases: aspiradora (de pie al medio, la pide: no hay que tomarlo a él), aspira, guarda (la apoya en la pared), plumero (ventana, telaraña, cama, lámpara y velador), brillo (3 segundos) y espera (al medio).
// Nada se limpia solo: el piso se aclara donde pasa la boca de la aspiradora, y el vidrio donde pasa el plumero (Rastro, en pieza.js). Las manos siguen las grabaciones 80_18 (aspirar) y 79_44 (limpiar una ventana).
import * as THREE from 'three';
import { Canasto, estorba, ruta } from './canasto.js';
import { PIEZA, V } from './pieza.js';

const ARRIBA = V(0, 1, 0), PI = Math.PI, corto = a => Math.atan2(Math.sin(a), Math.cos(a)), tope = (x, a, b) => Math.min(b, Math.max(a, x)), suave = k => { k = tope(k, 0, 1); return k * k * (3 - 2 * k); }, brinca = k => { k = tope(k, 0, 1) - 1; return 1 + 2.7 * k * k * k + 1.7 * k * k; };
const MEDIO = { x: -.02, z: .42 }, BORDE = -.2, SOBRE = -.78; // dónde espera; dónde se para junto a la cama y, arriba de ella, frente a la ventana
const QUIETOS = [[-1.42, -.02, .34], [-.95, .12, .36]], APOYADA = { x: .47, z: -.67, inc: -.66 }; // el canasto y la bolsa, junto a la cama; dónde queda la aspiradora, con el mango en la pared
// cómo la lleva: a qué altura van las manos, cuánto adelante del cuerpo y cuánto más las estira al empujar
const MANO = .53, ADELANTE = .13, EMPUJE = .15;
// el recorrido: dónde se para, hacia dónde empuja (0 es hacia la persona) y si va hasta ahí con la aspiradora levantada, para no chocar con la cama ni la bolsa
const RECORRIDO = [[-.5, .8, [-1.5, -2.1], true], [.1, .3, [-.3, -1.9, 2.75], true], [.6, .3, [.55, 1.4], false], [.6, -.15, [1.95, 2.9], true]], EMPUJONES = RECORRIDO.reduce((s, r) => s + r[2].length, 0);
const VENTANA = PIEZA.ventana, VEL = PIEZA.velador, FONDO = PIEZA.z0 + .075; // hasta dónde llega el centro del plumero, delante del vidrio
export const MODO = {
  mango: { x: .1, y: .5 }, alto: .38, lleva: { y: 0, z: 0 }, boca: 0, hondo: 0, donde: { x: 1.1, z: .8 }, final: APOYADA, punta: .56,
  vel: .5, animo: [.12, .1], seguido: false, pide: 'aspiradora', recoge: 'aspira', pasos: { aspira: 'aspira', guarda: 'guarda', plumero: 'limpia', brillo: 'brilla', espera: 'aguarda', fin: 'aguarda' }, globo: 'pasame', dormida: false };

export class Aspiradora extends Canasto {
  constructor(m, { aspiradora, plumero, brillos, chispa, polvo }) {
    super(m, { herramienta: aspiradora, lista: [], regadas: { reponer() { } }, modo: MODO }); Object.assign(this, { plumero, brillos, chispa, polvo, dir: V(0, 1, 0), hacia: V(), a: V(), b: V(), c: V(), d: V(), q3: new THREE.Quaternion(), hombro: V() }); this.largoPluma = .2;
  }
  get esquivo() { return this.activo; } // desde que aparece hasta el final nadie lo toma ni lo empuja: ya no hace falta
  get sinGanas() { const f = this.m.fase; return f === this.pide || f === 'aspira' ? super.sinGanas : f === 'guarda' || f === 'plumero' ? .05 : 0; } // en cada fase, un poco más normal
  estorbos() { return this.apoyada ? [...QUIETOS, [APOYADA.x, APOYADA.z, .22]] : QUIETOS; }

  // ---- partir y cerrar
  partir() {
    const { pieza } = this.m.cosas; Object.assign(this, { apoyada: false, arriba: false, corre: 0, puesto: 0, giro_: 0, hechos: 0, paso: 0, porta: 1, estira: 0, inc: .1, motor: 0, zumba: 0, resto: false, limpiando: null, saca: 0, pluma: false, desde: 0 });
    super.partir(); this.sinCapucha = true; pieza.aparte({ mugre: pieza.meta.sucio, vidrio: pieza.meta.sucio, torc: pieza.U.uTorc.value, pant: pieza.U.uPant.value, alm: pieza.U.uAlm.value }); // desde aquí, cada cosa se limpia por su cuenta
  }
  cerrar() {
    if (!this.activo && !this.guardado) return; const p = this.m.cosas.pieza; super.cerrar(); this.cuna.removeFromParent(); this.plumero.removeFromParent(); this.pluma = this.arriba = false; this.corre = 0; this.brillos.g.visible = this.chispa.g.visible = false; this.polvo.callar(); this.forma(p.camas.revuelta, 1); this.forma(p.camas.hecha, 1); p.ensuciar();
  }
  crear() { // de pie, sola: se toma del tubo
    const { m, vida } = this, R = m.R, p = m.punto(this.donde.x, this.alto + .002, this.donde.z, V()), c = this.cosa = vida.crear('util', p, 'mundo', { m: this.cuna, r: .07, eje: [V(0, -.12, 0), V(0, .38, -.02)], col: [R.ColliderDesc.cuboid(.135, .03, .08).setTranslation(0, .03 - this.alto, 0), R.ColliderDesc.cuboid(.05, .3, .05).setTranslation(0, .06, 0)], duerme: true, perdida: () => this.volver() });
    c.b.setEnabledRotations(false, true, false, true); c.rot.setFromAxisAngle(ARRIBA, m.giro); c.b.setRotation(c.rot, true); this.choca_(c); c.era = 'mundo'; c.fuera = 0; c.l = { x: this.donde.x, y: this.alto + .002, z: this.donde.z }; this.herramienta.userData.inclina(this.inc = .1);
  }
  choca_(c) { this.vida.choca(c, (32 << 16) | 8 | 16 | 32); }

  // ---- la aspiradora en sus manos. porta: 1, levantada y derecha junto a él, para caminar; 0, en el piso. estira: cuánto empuja, de 0 a 1
  get medidas() { const { porta: p, estira: e } = this, L = this.herramienta.userData.largo - .2 * p, y = MANO + .02 * p - .03 * e, inc = Math.acos(tope((y - .03) / L, -1, 1)) * (1 - p) + .02 * p, o = this.med ??= {}; o.L = L; o.y = y; o.inc = inc; return o; }
  lleva(o) { const { yo } = this, { L, y, inc } = this.medidas, r = ADELANTE + .1 * this.porta + EMPUJE * this.estira + L * Math.sin(inc); /* derecha va más lejos del cuerpo: si no, el mango le tapa la cara */ return o.set(Math.sin(yo.giro) * r, Math.max(0, y - .03 - L * Math.cos(inc)) + this.alto, Math.cos(yo.giro) * r).add(yo.raiz); }
  asa(b, o) { const u = this.herramienta.userData; u.asa(b, this.inc, o); o.y -= this.alto; return o.applyQuaternion(this.cosa.rot).add(this.cosa.pos); } // un punto del tubo, b más abajo del mango
  agarra(b) { // la derecha arriba y la izquierda más abajo, como en la grabación
    const { yo } = this, x = Math.cos(yo.giro) * .025, z = -Math.sin(yo.giro) * .025; this.asa(b, this.v); this.v.x -= x; this.v.z -= z; yo.alcanzar('D', this.v); this.asa(b + .12, this.v); this.v.x += x; this.v.z += z; yo.alcanzar('I', this.v); yo.cierra.D = yo.cierra.I = .85;
  }
  brazos() { if (this.cargada && this.yo.estado === 'depie') this.agarra(.2 * this.porta); }

  // ---- cada cuadro
  cuadro(dt) {
    super.cuadro(dt); if (!this.activo) return; const { m, yo } = this, { pieza } = m.cosas, c = this.cosa, S = m.tamano.ahora;
    if (this.corre) this.aplana(this.corre); // la frazada, corrida para pisar la cama
    if (c) { const meta = this.cargada && !this.apoya ? this.medidas.inc : this.apoya ? APOYADA.inc : .1; this.inc += (meta - this.inc) * Math.min(1, dt * (this.cargada ? 16 : 8)); this.herramienta.userData.inclina(this.inc); }
    const anda = m.fase === 'aspira' && this.cargada && this.hechos < EMPUJONES; this.motor += ((anda ? 1 : 0) - this.motor) * Math.min(1, dt * 5);
    if (anda && (this.zumba -= dt) <= 0) { this.zumba = .4; m.suena('aspiradora'); }
    if (anda && this.porta < .35) { // limpia donde está la boca, y se traga las motas de delante
      const l = c.l, u = (l.x - PIEZA.x0) / (PIEZA.x1 - PIEZA.x0), v = (l.z - PIEZA.z0) / (PIEZA.z1 - PIEZA.z0); pieza.piso.borrar(u, v, .56 / 3.2, .56 / 2.35, dt * 900); if (this.resto) pieza.piso.gastar(dt * 200);
      if ((this.desde -= dt) <= 0) { this.desde = .07; const g = this.giro() + (Math.random() - .5) * 2.2, r = .16 + Math.random() * .16; this.a.set(tope(l.x + Math.sin(g) * r, -1.65, 1.45), .02, tope(l.z + Math.cos(g) * r, -1.1, 1.15)); this.b.set(l.x, .02, l.z); this.polvo.echar(this.a, this.b, .34, .022 + Math.random() * .016); }
    }
    this.ponerPluma(dt); this.brillos.uS.value = this.chispa.uS.value = this.polvo.uS.value = S; this.brillos.cuadro(dt); this.chispa.cuadro(dt); this.polvo.cuadro(dt);
  }
  rescatar(dt) { return this.arriba ? false : super.rescatar(dt); } // está sobre la cama a propósito
  destello(x, y, z) { this.chispa.g.position.set(x, y, z); this.chispa.lanzar(1.1); }

  // ---- moverse con calma
  gira_a(g) { const { yo, m } = this; this.eje ??= {}; this.local(this.eje); m.punto(this.eje.x, 0, this.eje.z, this.c); yo.meta = { x: this.c.x, z: this.c.z, giro: m.giro + g, gira: 2.6 }; }
  *voltea(g, mas) { const { yo, m } = this; let t = 0; while (t < 2.5 && Math.abs(corto(m.giro + g - yo.giro)) > .05) { this.gira_a(g); yo.mira = null; this.brazos(); const dt = yield; t += dt; mas?.(dt); } yo.meta = null; }
  *acerca(x, z, porta = 0, mas) { // va hasta (x, z): primero mira hacia allá y después camina derecho, para que la aspiradora no dé latigazos
    const l = this.local({}), { p } = ruta([l.x, l.z], [x, z]), poner = k => dt => { this.porta += tope(k - this.porta, -dt * 3.2, dt * 3.2); mas?.(dt); };
    for (const [px, pz] of p) { const q = this.local({}), d = Math.hypot(px - q.x, pz - q.z); if (d < .05) continue; const g = Math.atan2(px - q.x, pz - q.z); if (Math.abs(corto(g - this.giro())) > .25) yield* this.voltea(g, poner(Math.max(.6, porta))); yield* this.derecho(px, pz, g, poner(porta)); }
  }
  *derecho(x, z, g, mas, vel = this.vel) { // en línea recta
    const { yo, m } = this, p = V(); let t = 0; yo.bloqueado = 0; yo.llego = false; for (;;) { m.punto(x, 0, z, p); yo.meta = { x: p.x, z: p.z, giro: m.giro + g, vel }; yo.mira = null; this.brazos(); const dt = yield; t += dt; mas?.(dt); if (yo.llego && t > .05) break; if (yo.bloqueado > .6 || t > 7) { this.saltos++; m.punto(x, 0, z, p); yo.despertar(); yo.mover(p.x - yo.raiz.x, 0, p.z - yo.raiz.z); yo.giro = m.giro + g; break; } } yo.meta = null; // sin paso: se corre hasta ahí, para que el juego nunca se quede pegado
  }
  *hasta(k, v = 3) { while (Math.abs(k - this.porta) > .01) { this.brazos(); const dt = yield; this.porta += tope(k - this.porta, -dt * v, dt * v); } this.porta = k; }

  // ---- la pide, de pie al medio
  *vuelve() {
    const { yo, vida, m } = this, c = this.cosa; try { for (;;) { this.alMedio(); if (c?.en === 'tuya') yo.mira = c.pos; yield; } } finally { yo.meta = null; }
  }
  alMedio() { // si la pieza saltó de lugar o de tamaño, vuelve al medio; siempre de frente a la persona
    const { yo, vida, m } = this, p = m.punto(MEDIO.x, 0, MEDIO.z, this.c), g = Math.atan2(vida.ojos.x - yo.raiz.x, vida.ojos.z - yo.raiz.z), d = corto(g - yo.giro), lejos = Math.hypot(p.x - yo.raiz.x, p.z - yo.raiz.z); yo.mira = vida.ojos;
    yo.meta = Math.abs(d) > .6 || lejos > .14 || (yo.meta && (Math.abs(d) > .1 || lejos > .06)) ? { x: p.x, z: p.z, giro: g, vel: .5 } : null; return lejos < .15;
  }
  *recibe() { // va hacia ella y la toma del tubo con las dos manos
    const { yo, m } = this, c = this.cosa, p = V(); this.recibiendo = true; let t = 0;
    try {
      while (c.en === 'tuya') {
        this.asa(.2, p); yo.mira = p; const dx = p.x - yo.raiz.x, dz = p.z - yo.raiz.z, d = Math.hypot(dx, dz), g = Math.atan2(dx, dz);
        if (d > .44) { t = 0; this.soltarBrazos(); yo.meta = { x: p.x - Math.sin(g) * .3, z: p.z - Math.cos(g) * .3, vel: .6 }; yield; continue; }
        yo.meta = d > .1 ? { x: yo.raiz.x, z: yo.raiz.z, giro: g } : null; this.agarra(.2); t += yield;
        if (t > .8 || (t > .35 && yo.agarre('D').distanceTo(this.asa(.2, this.w)) < .1)) { yo.meta = null; this.porta = 1; this.estira = 0; this.toma(.5); this.recibido = true; m.fase = this.alRecibir; m.suena('tomar'); return; }
      }
    } finally { this.recibiendo = false; yo.meta = null; this.soltarBrazos(); }
  }

  // ---- aspirar
  *aspira() {
    const { yo, m } = this, { pieza } = m.cosas;
    try {
      let t = 0; while (t < .55) { this.brazos(); t += yield; }
      for (; this.puesto < RECORRIDO.length; this.puesto++, this.giro_ = 0) {
        const [x, z, L, alzada] = RECORRIDO[this.puesto]; yield* this.acerca(x, z, alzada ? 1 : 0);
        for (; this.giro_ < L.length; this.giro_++) { yield* this.voltea(L[this.giro_], dt => { this.porta += tope(.6 - this.porta, -dt * 3.2, dt * 3.2); }); yield* this.hasta(0); yield* this.empuja(); this.hechos++; this.resto = this.hechos >= EMPUJONES - 2; const k = this.hechos / EMPUJONES; pieza.ir({ sucio: .42 - .16 * k, cortina: .45 - .13 * k }); }
      }
      pieza.piso.llenar(0); m.fase = 'guarda';
    } finally { yo.meta = null; yo.terminar(); this.soltarBrazos(); this.estira = 0; if (this.cargada) this.carga(); }
  }
  *empuja() { // dos vaivenes seguidos, con el cuerpo entero como en la grabación: la aspiradora sigue a las manos
    const { yo } = this, A = yo.ac.aspirar, n = A.vaiven, i = this.hechos % (n.length - 2); yo.hacer('aspirar', { desde: n[i], hasta: n[i + 2], vel: 1.3, ent: .22, sal: .2 }); const a = yo.accion;
    while (yo.accion === a) { const q = Math.min(A.f - 1, Math.round(a.q)); this.estira += (A.empuje[q] * (1 - suave(a.s / .2)) - this.estira) * .35; this.brazos(); yield; } this.estira = 0;
  }
  *guarda() { // la apoya en la pared, al lado de la puerta
    const { yo, m, vida } = this;
    try {
      yield* this.acerca(.68, -.58, 1); yield* this.voltea(PI); const c = this.cosa, de = c.pos.clone(), q0 = c.rot.clone(), fin = V(), q1 = new THREE.Quaternion(), b0 = .2 * this.porta; let k = 0; this.apoya = true;
      c.sigue = dt => { k = Math.min(1, k + dt / .9); const u = suave(k); m.punto(APOYADA.x, this.alto + .002, APOYADA.z, fin); q1.setFromAxisAngle(ARRIBA, m.giro + PI); c.pos.lerpVectors(de, fin, u); c.rot.slerpQuaternions(q0, q1, u); }; yo.mira = c.pos;
      let t = 0; while (k < 1 || t < 1) { this.agarra(b0 + (.32 - b0) * suave(k)); if (k > .45) yo.alcanzar('D', null); t += yield; } /* la suelta de a una mano */
      this.soltarBrazos(); m.suena('agarrar'); this.apoyada = true; this.queda(); m.fase = 'plumero'; this.paso = 0; t = 0; while (t < .3) t += yield;
    } finally { this.apoya = false; yo.meta = null; this.soltarBrazos(); if (this.cargada && !this.apoyada) this.carga(); }
  }
  queda() { // ya cumplió: es un mueble más, apoyado en la pared
    const c = this.cosa; this.vida.suya = null; c.pegada = false; this.vida.quitar(c); this.cosa = null; this.cuna.position.set(APOYADA.x, this.alto + .002, APOYADA.z); this.cuna.quaternion.setFromAxisAngle(ARRIBA, PI); this.cuna.scale.setScalar(1); this.herramienta.userData.inclina(this.inc = APOYADA.inc); this.m.cosas.g.add(this.cuna); estorba(this.estorbos());
  }

  // ---- el plumero
  ponerPluma(dt) { // sigue a su mano derecha; mientras limpia, apunta a lo que está limpiando
    const o = this.plumero, { yo, m } = this; if (!this.pluma) { if (o.parent) o.removeFromParent(); return; } if (!o.parent) m.capa.add(o); const mano = yo.agarre('D', this.a), f = yo.frente(this.b);
    if (this.limpiando) this.hacia.copy(this.limpiando).sub(mano).normalize(); else this.hacia.set(f.x * .45, 1, f.z * .45).normalize(); this.dir.lerp(this.hacia, Math.min(1, dt * 14)).normalize(); this.q3.setFromUnitVectors(ARRIBA, this.dir); o.quaternion.copy(this.q3); const s = Math.max(.001, this.saca); o.scale.setScalar(s); o.position.copy(this.d.copy(o.userData.mango).multiplyScalar(-s).applyQuaternion(this.q3)).add(mano); yo.cierra.D = .9;
  }
  toca(p) { // lleva el plumero hasta p (en el mundo)
    const { yo } = this, f = yo.frente(this.b), h = this.hombro.set(yo.raiz.x - f.z * .12, yo.raiz.y + .58, yo.raiz.z + f.x * .12), d = this.d.copy(p).sub(h).normalize(); (this.limpiando ??= V()).copy(p); yo.alcanzar('D', this.w.copy(p).addScaledVector(d, -this.largoPluma));
  }
  enAlto(x = -.2, y = .62, z = .2) { const { yo } = this, g = yo.giro; return this.v.set(Math.cos(g) * x + Math.sin(g) * z, y, -Math.sin(g) * x + Math.cos(g) * z).add(yo.raiz); } // un punto junto a él: x a su izquierda, y arriba, z adelante
  *espalda(sale) { // lo saca de atrás suyo, o lo vuelve a guardar: así aparece y se va, nunca de la nada a la vista
    const { yo, vida } = this, de = V(), a = V(); let t = 0; const atras = () => a.copy(this.enAlto(-.13, .36, -.17)), arriba = () => de.copy(this.enAlto(-.24, .66, .19)); this.limpiando = null;
    if (sale) { while (t < .55) { yo.alcanzar('D', atras()); yo.mira = vida.ojos; t += yield; } this.saca = .001; this.pluma = true; this.dir.set(0, 1, 0); this.m.suena('plumero'); t = 0; while (t < .75) { yo.alcanzar('D', atras().lerp(arriba(), suave(t / .4))); this.saca = Math.max(.001, brinca(t / .45)); t += yield; } this.saca = 1; const l = this.m.aLocal(this.plumero.position, {}); this.destello(l.x, l.y + .1, l.z + .06); t = 0; while (t < .55) { yo.alcanzar('D', arriba()); t += yield; } }
    else { while (t < .6) { yo.alcanzar('D', arriba().lerp(atras(), suave(t / .5))); this.saca = 1 - suave((t - .3) / .3); t += yield; } this.pluma = false; this.m.suena('agarrar'); }
    yo.alcanzar('D', null);
  }
  // pasa el plumero como la mano de la grabación 79_44. donde(x, y, p): deja en p el lugar que toca, en medidas de la pieza, con x hacia su izquierda e y hacia arriba, de -1 a 1; cada: qué hace en cada cuadro
  *pasa(desde, hasta, donde, cada, vel = 1.15) {
    const { yo, m } = this, A = yo.ac.limpiar, p = V(), l = V(), en = q => { const i = Math.min(A.f - 2, Math.floor(q)), t = q - i, k = j => A.pasada[i * 2 + j] + (A.pasada[i * 2 + 2 + j] - A.pasada[i * 2 + j]) * t; donde(k(0), k(1), l); return m.punto(l.x, l.y, l.z, p); };
    let t = 0, ruido = 0; while (t < .22) { this.toca(en(desde)); yo.mira = p; t += yield; } yo.hacer('limpiar', { desde, hasta, vel, ent: .25, sal: .25 }); const a = yo.accion, n = hasta - desde;
    while (yo.accion === a) { this.toca(en(a.q)); yo.mira = p; const dt = yield; cada?.(l, dt, (a.q - desde) / n); if ((ruido -= dt) <= 0) { ruido = .3; m.suena('plumea'); } if ((this.desde -= dt) <= 0) { this.desde = .11; this.a.set(l.x + (Math.random() - .5) * .14, l.y - .02, l.z + .03); this.b.set(this.a.x + (Math.random() - .5) * .08, this.a.y - .22 - Math.random() * .12, this.a.z + .05); this.polvo.echar(this.a, this.b, .7, .018 + Math.random() * .014); } }
    this.limpiando = null; yo.alcanzar('D', null);
  }
  *salta(x, z) { // un brinco de verdad ('saltar'), del piso a la cama o al revés
    const { yo, m } = this, l = this.local({}), p = V(), S = yo.ac.saltar; this.arriba = true; yo.meta = null; yo.mira = null; yo.hacer('saltar', { desde: 14, vel: 1.25, ent: .2, sal: .25 }); const a = yo.accion;
    while (yo.accion === a) { const u = suave((a.q - 24) / 17); m.punto(l.x + (x - l.x) * u, 0, l.z + (z - l.z) * u, p); yo.raiz.x = p.x; yo.raiz.z = p.z; yield; } this.m.suena('pisa'); this.arriba = z < -.4;
  }
  *limpia() {
    const { yo, vida, m } = this, { pieza } = m.cosas, V1 = [];
    try {
      const hago = [
        function* () { yield* this.acerca(.5, .12, 0); yield* this.voltea(.2); yield* this.espalda(true); },
        function* () { // corre la frazada con la otra mano y se sube a la cama
          yield* this.acerca(-.66, BORDE); yield* this.voltea(PI); let t = 0; const p = V(); while (t < .75) { const u = suave((t - .2) / .5); m.punto(-.86 - .1 * u, PIEZA.cama.alto + .1 - .06 * u, -.48, p); yo.alcanzar('I', p); yo.mira = p; this.corre = Math.max(this.corre, u); t += yield; } yo.alcanzar('I', null); this.corre = 1; yield* this.salta(-.74, SOBRE);
        },
        function* () { // la ventana, de a una mitad
          for (const [x, a, b] of [[-.76, 8, 66], [-1.14, 60, 118]]) { yield* this.derecho(x, SOBRE, PI); yield* this.pasa(a, b, (i, j, o) => o.set(x - .035 - i * .155, VENTANA.y + j * .27, FONDO), (l, dt) => pieza.vidrio.borrar((l.x - VENTANA.x) / VENTANA.a + .5, (l.y - VENTANA.y) / VENTANA.h + .5, .27 / VENTANA.a, .27 / VENTANA.h, dt * 1100)); }
        },
        function* () { // la telaraña del rincón
          yield* this.derecho(-1.36, SOBRE, PI - .12); yield* this.pasa(62, 100, (i, j, o) => o.set(-1.5 - i * .1, 1.4 + j * .1, FONDO), (l, dt, u) => { pieza.uTela.value = Math.min(pieza.uTela.value, 1 - suave(u * 1.15)); }); pieza.uTela.value = 0; pieza.vidrio.llenar(0); pieza.ir({ sucio: .18, cortina: .18 }); this.destello(VENTANA.x, VENTANA.y, PIEZA.z0 + .06); m.suena('llena');
        },
        function* () { yield* this.derecho(-.66, SOBRE, PI / 2); yield* this.voltea(0); yield* this.salta(-.62, BORDE); },
        function* () { // estira la colcha con las dos manos, de los pies a la almohada
          if (pieza.camaEs !== 'hecha') { yield* this.voltea(PI); const { hecha, revuelta } = pieza.camas, p = V(), alm = pieza.sueltos.alm; let t = 0; hecha.visible = true; while (t < 1.5) { const k = suave(t / 1.4), x = tope(-1.6 + 1.02 * k, -1.02, -.36); this.forma(hecha, k); for (const [s, o] of [['I', -.07], ['D', .09]]) { m.punto(x + o, PIEZA.cama.alto + .06, -.47, p); yo.alcanzar(s, p); } yo.mira = p; pieza.aparte({ alm: alm * (1 - suave((t - 1) / .45)) }); t += yield; } this.forma(hecha, 1); this.corre = 0; pieza.cama('hecha'); pieza.aparte({ alm: 0 }); this.aplana(0); this.soltarBrazos(); m.suena('agarrar'); }
        },
        function* () { // la lámpara: queda derecha y se enciende
          yield* this.acerca(.12, -.47); yield* this.voltea(PI); const de = pieza.sueltos.pant; yield* this.pasa(66, 108, (i, j, o) => o.set(VEL.x + .03 - i * .1, .575 + j * .06, VEL.z + .125 - Math.abs(i) * .04), (l, dt, u) => pieza.aparte({ pant: de * (1 - suave(u * 1.3)) }), 1); pieza.aparte({ pant: 0 }); pieza.ir({ lampara: 1, sucio: .13 }); this.destello(VEL.x + .03, .6, VEL.z + .13); m.suena('llena');
        },
        function* () { yield* this.pasa(10, 52, (i, j, o) => o.set(VEL.x - .01 - i * .14, VEL.alto + .055, VEL.z + .11 + j * .035), null, 1); pieza.ir({ sucio: .08 }); this.destello(VEL.x, VEL.alto + .04, VEL.z + .15); m.suena('llena'); },
        function* () { yield* this.acerca(MEDIO.x, MEDIO.z); m.punto(MEDIO.x, 0, MEDIO.z, this.c); yield* this.voltea(Math.atan2(vida.ojos.x - this.c.x, vida.ojos.z - this.c.z) - m.giro); yield* this.espalda(false); },
      ]; for (; this.paso < hago.length; this.paso++) yield* hago[this.paso].call(this);
      m.fase = 'brillo';
    } finally { yo.meta = null; yo.terminar(); this.limpiando = null; this.soltarBrazos(); }
  }

  // ---- todo brilla 3 segundos, y espera al medio
  *brilla() {
    const { yo, m } = this, { pieza } = m.cosas, torc = pieza.sueltos.torc; let t = 0; m.cara = 'feliz'; m.alivia = 2; pieza.ir({ sucio: 0, cortina: 0, lampara: 1 }); this.brillos.lanzar(3); m.suena('etapa');
    try { while (t < 3) { this.alMedio(); pieza.aparte({ torc: torc * (1 - suave(t / .9)), mugre: 0, vidrio: 0 }); if (t < 2.4) { yo.alcanzar('I', this.enAlto(.3, .6, .12)); yo.alcanzar('D', this.enAlto(-.3, .6, .12)); } else this.soltarBrazos(); t += yield; } m.fase = 'espera'; this.espero = 0; }
    finally { yo.meta = null; this.soltarBrazos(); }
  }
  *aguarda() { try { for (;;) { this.alMedio(); this.espero = (this.espero ?? 0) + (yield); } } finally { this.yo.meta = null; } }
}
