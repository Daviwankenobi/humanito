// Etapa 2, «Hacer la tarea»: el botón que flota sobre la mesa; Humanito que llega enojado y se calma; la silla que hay que ponerle frente al cuaderno; se sienta, pide el lápiz, se lo pasan, hace la tarea y sale «Etapa 2 superada». Todo en "alturas de humanito".
import * as THREE from 'three';
import { G } from './cuerpo.js'; import { MESA } from './escuela.js'; import { PUESTO, CUADERNO } from './utiles.js'; import { BotonMesa } from './boton.js'; import { PIDE as ENTREGA } from './orden.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), ARRIBA = V(0, 1, 0), HX = MESA.ancho / 2, HZ = MESA.fondo / 2, SOL = '#ffcf4a', corto = a => Math.atan2(Math.sin(a), Math.cos(a)), hyp = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const suave = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
const PIDE = 1.6, SERENO = 3.5; // segundos después de calmarse: cuándo sale el globo de la silla y cuándo vuelve a su cara de siempre
// Todo lo que sigue se mide desde su asiento: a, hacia su izquierda; b, hacia adelante. Es la mesa dada vuelta, porque se sienta del lado de la persona, frente al cartel (David, 26/12): ver local(), en(), lugar() y mundo()
const AFUERA = HX + .27, SILLA = -PUESTO.b, FILA = SILLA + .05, SENTADO = SILLA + .03; // la silla, por dónde pasa entre la mesa y ella, y dónde queda su cadera
const MANOS = { I: [.17, .42, -.24], D: [-.17, .42, -.24] }, TOMA = .085, LETRA = .042; // dónde descansan sus manos [a, alto, b]; a cuánto de la punta toma el lápiz; el ancho de lo que escribe
const ESCRIBE = V(.5, -.75, .1).normalize(), ACOSTADO = V(.35, 0, .94).normalize(); // hacia dónde apunta el lápiz al escribir (la pose que aprobó David) y al dejarlo en la mesa

export class Tarea {
  // fase: nada → va (le mandaron: sigue enojado hasta llegar a la mesa) → silla (se calmó y pide la silla) → puesta (la silla está en su lugar: va y se sienta) → lapiz (sentado, pide el lápiz) → escribe → sale (se para) → pide (la tablet) → recibe → final (sale el aviso) → hecha
  constructor({ vida, mesa, utiles, tablet, rabia, orden, menu, trazos, suena, escena }) { // trazos: cómo se mueve de verdad una mano al escribir (acciones.json); escena: donde se dibuja el botón, en metros
    Object.assign(this, { vida, yo: vida.yo, mesa, utiles, tablet, rabia, menu, trazos, suena, activa: true, t: 0, punta: V(), dir: V(), de: null, k: 0 }); tablet.tarea = orden.tarea = this; this.hoja = utiles.cuaderno.userData.tarea; this.partir();
    this.bot = new BotonMesa({ escena, mesa, texto: 'Hacer la tarea', an: 1, f: 112, donde: () => ({ b: -.25, y: .74 }) });
    const a = this.aro = new THREE.Mesh(new THREE.RingGeometry(.19, .216, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: SOL, transparent: true, depthWrite: false, toneMapped: false })); a.position.set(PUESTO.a, .006, PUESTO.b); a.visible = false; mesa.m.add(a); // el círculo en el piso: ahí va la silla
  }
  partir() { this.fase = 'nada'; this.fallos = this.ofrece = 0; this.aparte = false; this.utiles.letreros[2].userData.escribir(); this.otra = 0; this.t = 0; this.n = 0; this.hoja.borrar(); } // al comenzar, al pasar a la etapa 2 y al salir. n: cuántas respuestas lleva
  get manda() { return this.fase !== 'nada'; } // desde que se lo mandan ya no va por la tablet
  get entregando() { return ['sale', 'recibe', 'final'].includes(this.fase) || this.fase === 'pide' && this.tablet.cosa?.en === 'tuya'; } // nada lo toca ni lo bota mientras se para de la silla y le pasan la tablet
  get globo() { return this.yo.asiento?.silla ? this.lugar(.56, .8, SENTADO) : null; } // dónde sale su globo mientras está en la silla: al lado, para que no tape el cartel
  get lapiz() { return this.utiles.cosas.find(c => c.id === 'lapiz4'); }
  // ---- la orden. Misma REGLA DE DAVID que en la etapa 1: solo con la tablet en la mesa y sin que él la tenga. Y desde el 26/12, solo cuando ya se puso rojo: así la persona ve la animación. Vale para cualquier forma de darla: todas pasan por mandar()
  get puede() { const { mesa, utiles, tablet } = this, c = tablet.cosa; return utiles.etapa === 2 && mesa.hay && mesa.g >= 1 && !mesa.llevada && this.fase === 'nada' && this.rabia.fase === 'furia' && !!c && tablet.libre(c); }
  mandar() {
    if (!this.puede) return false; this.tablet.arisco = false; this.fase = 'va'; this.fallos = 0; this.suena('comenzar');
    this.vida.cancelar(); this.vida.piensa = .1; return true;
  }
  boton(dt, manos, ojos, S) { this.bot.paso(dt, manos, ojos, S, this.puede, () => this.mandar()); }
  superada() { if (this.fase !== 'recibe') return; this.fase = 'final'; this.suena('etapa'); this.menu.final(true, 2); } // ya tiene su tablet y juega
  continuar() { if (this.fase !== 'final') return; this.fase = 'hecha'; this.menu.final(false); } // la etapa 3 todavía no existe: el aviso se cierra y él sigue jugando
  // ---- qué hace ahora
  antojo() {
    const { yo, mesa } = this, s = this.utiles.guarda.silla; if (!mesa.hay || mesa.llevada || yo.asiento) return null; if (yo.raiz.y - mesa.y > .3 && mesa.falta(yo.raiz.x, yo.raiz.z) < .1) { mesa.apartar(); return null; } if (!mesa.suelo) return null; let g = null; const c = this.tablet.cosa;
    if (this.fase === 'pide') { if (c?.en === 'tuya' && this.ofrece > .5 && this.tablet.orden.alcanza(c)) { this.fase = 'recibe'; g = this.tablet.guion(c, true); } else if (!this.aparte || mesa.falta(yo.raiz.x, yo.raiz.z) > .8 && this.t > this.otra) { this.aparte = true; g = this.llegar(); } }
    else if (this.fase === 'puesta' && s?.puesta && !s.llevada && this.activa) { if (this.t > 1.4) g = this.trabaja(); } else if (this.fase === 'va' || ['silla', 'puesta'].includes(this.fase) && mesa.falta(yo.raiz.x, yo.raiz.z) > .8 && this.t > this.otra) g = this.llegar(); // si lo dejan lejos, vuelve a la mesa
    return g && Object.assign(g, { cierra: true });
  }
  sitios() { // dónde se para, en medidas de la mesa: por delante y hacia el lado donde no estorba para tomar la silla
    const { mesa, tablet, utiles } = this, s = utiles.guarda.silla, L = tablet.rincones([.36, .44, .3, .55, .72]).map(p => { const [a, b] = mesa.local(p.x, p.z); return { a, b, costo: p.costo + (!s.puesta && Math.abs(s.a) > .5 && a * s.a > 0 ? .8 : 0) + (Math.abs(a) < .5 ? 1 : 0) }; }).sort((p, q) => p.costo - q.costo);
    return [...L.slice(0, 3), { a: -Math.sign(s.a || 1) * .6, b: HZ + .2 }]; // si no hay dónde, pegado a la mesa
  }
  *llegar() {
    const { vida, yo, mesa, tablet, rabia } = this, primera = this.fase === 'va'; let ya = false; yo.mira = null; this.otra = this.t + 8;
    for (const s of this.sitios()) { ya = yield* vida.ir(() => { if (mesa.llevada) return null; const p = mesa.punto(s.a, s.b); return { x: p.x, z: p.z, giro: tablet.haciaPersona(p) }; }, false, 20); if (ya) break; if (mesa.llevada) return; } yo.mira = vida.ojos; if (!primera) return;
    if (!ya && mesa.falta(yo.raiz.x, yo.raiz.z) > .5 && ++this.fallos < 4) return void (yield* vida.esperar(.4)); // no pudo: prueba de nuevo; a la cuarta se calma donde esté, para que el juego nunca se quede pegado
    yield* vida.esperar(.5); this.fase = 'silla'; this.fallos = 0; this.t = 0; this.otra = 2; if (rabia.activa) rabia.calmar(); else rabia.alegrar(); // llegó: se le pasa el enojo y mira a la persona
  }
  // ---- va a la silla, se sienta, pide el lápiz y hace la tarea. Si lo interrumpen (mueven la mesa, lo sacan), se para, conserva las respuestas que lleva y después vuelve a empezar desde la silla
  *trabaja() {
    const { vida, yo, mesa, utiles, rabia } = this, s = utiles.guarda.silla, vale = () => s.puesta && !s.llevada && !mesa.llevada; yo.mira = null; try {
      const [a0, b0] = this.local(yo.raiz.x, yo.raiz.z); let ya = vale() && Math.abs(a0) < HX && b0 < -HZ + .02 && b0 > SILLA - .18, lado = a0 < 0 ? -1 : 1; /* lo pararon recién: ya está entre la mesa y la silla, se sienta desde ahí */ if (!ya) for (lado of this.lados()) { ya = yield* vida.ir(() => vale() ? this.en(lado * AFUERA, FILA, -lado * Math.PI / 2) : null, false, 16); if (ya) break; if (!vale()) return; }
      if (!ya && ++this.fallos < 3) return void (yield* vida.esperar(.4)); this.fallos = 0; // por ningún lado hay paso, después de tres intentos: aparece al lado de la silla, para que el juego nunca se quede pegado
      mesa.entra = true; utiles.ocupar(s, true); if (!ya) { const p = this.en(lado * .4, FILA, 0); yo.despertar(); yo.mover(p.x - yo.raiz.x, 0, p.z - yo.raiz.z); }
      yo.ensillarse(); const a = yo.asiento, d = this.fondo(), corre = b => { s.b = -b; utiles.colocar(s); }; yield* this.pasea(lado * .37, FILA, -lado * Math.PI / 2);
      const m = lado > 0 ? 'D' : 'I'; let t = 0; while (t < 1 && d > 0) { yo.alcanzar(m, this.lugar(lado * .11, .38, -s.b - .12)); corre(SILLA - d * suave((t - .3) / .7)); t += yield; } yo.alcanzar(m, null); // corre la silla para atrás
      yield* this.pasea(0, FILA, 0); a.baja = true; while (a.k < 1) { a.en = this.en(0, FILA + (SENTADO - d - FILA) * a.va, 0); yield; } // se sienta
      t = 0; while (t < .6 && d > 0) { t += yield; const u = suave(t / .6); corre(SILLA - d * (1 - u)); a.en = this.en(0, SENTADO - d * (1 - u), 0); this.manos(); } corre(SILLA); // y la acerca a la mesa
      this.fase = 'lapiz'; this.t = 0; const c = yield* this.pide(a, vale); if (!c) return; this.fase = 'escribe'; this.t = 0; yield* this.escribe(a, c);
      rabia.alegrar(); a.fiesta = 1; yo.mira = null; yo.alcanzar('I', null); yo.alcanzar('D', null); t = 0; while (t < 2.6) t += this.firme(a, yield); a.fiesta = 0; this.fase = 'sale'; this.t = 0; utiles.letreros[2].userData.escribir(ENTREGA); this.suena('feliz'); // terminó: el cartel cambia y él se para a pedir su tablet
      t = 0; while (t < .6 && d > 0) { t += yield; const u = suave(t / .6); corre(SILLA - d * u); a.en = this.en(0, SENTADO - d * u, 0); this.manos(); } yo.alcanzar('I', null); yo.alcanzar('D', null);
      yo.levantarse(); while (yo.accion) yield; yo.ensillarse(); yield* this.pasea(lado * AFUERA, FILA, 0); this.fase = 'pide'; this.t = 0; this.otra = 2; this.aparte = false; // sale por el mismo lado por donde entró
    } finally {
      mesa.entra = false; if (['lapiz', 'escribe'].includes(this.fase)) { this.fase = 'puesta'; this.t = 0; } if (this.fase === 'sale') { this.fase = 'pide'; this.aparte = false; } if (s.ocupada) { utiles.ocupar(s, false); if (s.puesta && !s.llevada) { Object.assign(s, PUESTO); utiles.colocar(s); } }
      yo.alcanzar('I', null); yo.alcanzar('D', null); yo.cierra.I = yo.cierra.D = 0; yo.mira = vida.ojos; const c = this.lapiz; if (c && vida.suya === c) this.suelta(c); if (yo.asiento) yo.levantarse();
    }
  }
  local(x, z) { const [a, b] = this.mesa.local(x, z); return [-a, -b]; }
  get gira() { return this.mesa.giro + Math.PI; }
  en(a, b, giro) { const p = this.mesa.punto(-a, -b); return { x: p.x, z: p.z, giro: this.gira + giro }; }
  lugar(a, y, b) { return this.mesa.punto(-a, -b).setY(this.mesa.y + y); }
  firme(a, dt) { a.en = this.en(0, SENTADO, 0); return dt; } // sigue en su silla aunque el visor corrija el lugar de la mesa
  lados() { // por dónde entra: el lado sin la mochila, con espacio, y el que le quede más cerca
    const { mesa, yo, utiles } = this, L = [1, -1].map(l => { const p = this.en(l * AFUERA, FILA, 0); return { l, costo: hyp(p, yo.raiz) + (Object.values(utiles.guarda).some(g => !g.puesta && hyp(utiles.mundo(g), p) < .5) ? 9 : 0) + (mesa.holgado(p.x, p.z, .7) ? 0 : 5) }; }); return L.sort((p, q) => p.costo - q.costo).map(p => p.l);
  }
  fondo() { // cuánto puede correr la silla hacia atrás sin meterla en una pared
    const { mesa } = this, c = V(0, 0, -1).applyAxisAngle(ARRIBA, this.gira); for (const d of [.2, .13, .06]) { let ok = true; for (const x of [-.14, .14]) { const p = this.lugar(x, 0, SILLA), h = mesa.piso(p.x + c.x * (d + .17), mesa.y + .25, p.z + c.z * (d + .17)); if (h === null || Math.abs(h - mesa.y) > .06 || mesa.mundo.castRay(new mesa.R.Ray({ x: p.x, y: mesa.y + .2, z: p.z }, c), d + .19, true, undefined, G.rayoCuarto, undefined, mesa.cuerpo ?? undefined)) ok = false; } if (ok) return d; } return 0;
  }
  *pasea(a1, b1, giro) { // camina entre la mesa y la silla, en medidas de la mesa, y termina mirando hacia giro
    const { yo } = this; let [a, b] = this.local(yo.raiz.x, yo.raiz.z), g = corto(yo.giro - this.gira), v = 0, t = 0; while (t < 6) {
      const dt = yield, da = a1 - a, db = b1 - b, d = Math.hypot(da, db), dg = corto((d > .07 ? Math.atan2(da, db) : giro) - g); t += dt; g += Math.sign(dg) * Math.min(Math.abs(dg), 5 * dt); v = Math.min(.45, v + dt * 1.8, d * 5 + .05) * (d > .07 ? Math.max(.1, Math.cos(dg)) : 1); const k = d > 1e-5 ? Math.min(1, v * dt / d) : 0; a += da * k; b += db * k; yo.asiento.en = this.en(a, b, g); if (d < .006 && Math.abs(dg) < .03) return; }
  }
  manos(menos) { for (const s of 'ID') if (s !== menos) { this.yo.alcanzar(s, this.lugar(...MANOS[s])); this.yo.cierra[s] = 0; } } // apoyadas en la mesa
  // ---- el lápiz
  alcance(c) { // ¿se lo están pasando, o se lo dejaron en la mesa a mano? Con qué mano lo toma
    const { mesa, utiles } = this; if (!c || c.guardada || c.entra) return null; const [a, b] = this.local(c.pos.x, c.pos.z), y = c.pos.y - mesa.y, d = Math.hypot(a, b - SENTADO); if (y < .2 || y > 1.35) return null; if (c.en === 'tuya' ? d > .85 : /* se lo pueden pasar también desde atrás o por encima del hombro: la persona está a su espalda */ c.en !== 'mundo' || d > .62 || !utiles.enMesa(c) || c.b.linvel().y ** 2 + c.b.linvel().x ** 2 + c.b.linvel().z ** 2 > .02) return null; return a > .04 ? 'I' : 'D';
  }
  hasta(c, m) { // hasta dónde estira la mano: si el lápiz viene desde atrás, la deja al costado y ahí lo recibe
    const [a, b] = this.local(c.pos.x, c.pos.z); return b > SENTADO + .02 && Math.abs(a) < .5 ? c.pos : this.lugar((m === 'I' ? 1 : -1) * Math.max(.26, Math.min(.42, Math.abs(a))), Math.max(.4, Math.min(.78, c.pos.y - this.mesa.y)), Math.max(b, SENTADO + .1));
  }
  hombro() { const o = this.vida.ojos, [a] = this.local(o.x, o.z); return this.lugar(Math.sign(a || 1) * 1.2, .95, SENTADO + .8); } // la persona queda a su espalda: gira la cabeza hacia el lado donde está
  *pide(a, vale) {
    const { vida, yo } = this; let cerca = 0, mano = null; for (;;) {
      const dt = this.firme(a, yield), c = this.lapiz; if (!vale()) return null; if (this.t > SERENO) this.rabia.sereno(); const m = this.alcance(c); if (!m) { cerca = 0; mano = null; a.escribe = 0; this.manos(); yo.mira = this.hombro(); if (this.t > .5) vida.decir('lapiz', .2); continue; }
      mano ??= m; cerca += dt; a.escribe = .7; const q = this.hasta(c, mano); yo.mira = q; this.manos(mano); yo.alcanzar(mano, q); this.rodea = q === c.pos ? 0 : mano === 'I' ? .2 : -.2; if (!(cerca > .35 && yo.agarre(mano).distanceTo(c.pos) < .09 || cerca > 1)) continue;
      this.de = { p: c.pos.clone(), q: c.rot.clone() }; this.k = 0; this.punta.set(.02, .56, -.2); this.dir.copy(ESCRIBE); c.sigue = dt => this.sigue(c, dt); c.quitable = false; vida.tomarla(c); yo.cierra.D = 0; yo.cierra[mano] = .8; vida.decir('corazon', 1.6); let t = 0; // lo tomó
      while (t < (mano === 'I' ? .95 : .5)) { t += this.firme(a, yield); this.manos(mano); this.agarra(mano); if (mano === 'I' && t > .45) { yo.alcanzar('D', this.empuna()); yo.cierra.D = .8; } } this.manos('D'); return c; // con la izquierda lo recibe y lo pasa a la derecha
    }
  }
  mundo(d) { return d.clone().applyAxisAngle(ARRIBA, this.gira); }
  empuna() { return this.lugar(this.punta.x, this.punta.y, this.punta.z).addScaledVector(this.mundo(this.dir), -TOMA); } // dónde lo toma la mano
  agarra(s) { this.yo.alcanzar(s, this.empuna()); this.yo.cierra[s] = .8; }
  sigue(c, dt) { // la punta manda: el lápiz queda donde tiene que escribir y la mano lo sigue
    this.k = Math.min(1, this.k + dt * 2.4); const u = suave(this.k), d = this.mundo(this.dir), p = this.lugar(this.punta.x, this.punta.y, this.punta.z).addScaledVector(d, -(this.largo ??= c.molde.malla.geometry.boundingBox?.max.x ?? .11)); c.pos.lerpVectors(this.de.p, p, u); if (this.rodea && u < 1) c.pos.add(this.mundo(V(this.rodea * Math.sin(Math.PI * u), 0, 0))); /* viene desde atrás: pasa por el costado, no a través de él */ c.rot.slerpQuaternions(this.de.q, Q().setFromUnitVectors(V(1, 0, 0), d), u);
  }
  suelta(c) { const { vida } = this; vida.dejar(); vida.choca(c, G.cosa); c.b.setLinvel(V(), true); c.b.setAngvel(V(), true); c.sigue = null; }
  // ---- escribe las cuatro respuestas: la punta sigue el camino real de una mano y el número va apareciendo
  *escribe(a, c) {
    const { yo, hoja, punta, dir, trazos } = this, mira = V(), centro = i => { const p = hoja.donde(i); return V(-CUADERNO.a - p.x, MESA.alto + p.y, -CUADERNO.b - p.z); }, paso = dt => { this.firme(a, dt); this.manos('D'); this.agarra('D'); mira.copy(this.lugar(punta.x, punta.y, punta.z)); return dt; };
    const lleva = function* (p, s, alza, d1) { const p0 = punta.clone(), d0 = dir.clone(); let t = 0; while (t < s) { t += paso(yield); const u = suave(t / s); punta.lerpVectors(p0, p, u); punta.y += Math.sin(Math.PI * u) * alza; if (d1) dir.lerpVectors(d0, d1, u).normalize(); } };
    a.escribe = 1; yo.mira = mira; for (; this.n < hoja.cuantas; this.n++) {
      const i = this.n, T = trazos[i % trazos.length], n = T.length / 2 - 1, o = centro(i), en = x => { const j = Math.min(n - 1, Math.floor(x)), w = x - j; return V(o.x + (T[j * 2] + (T[j * 2 + 2] - T[j * 2]) * w) * LETRA, o.y, o.z + (T[j * 2 + 1] + (T[j * 2 + 3] - T[j * 2 + 1]) * w) * LETRA); }, dura = Math.max(1.1, n / 30 * 1.3);
      yield* lleva(en(0), i ? .5 : .7, .04); let t = 0, raya = 0; while (t < dura) { const dt = paso(yield); t += dt; const u = Math.min(1, t / dura); punta.copy(en(u * n)); hoja.escribir(i, suave(u * 1.05)); if ((raya -= dt) < 0) { raya = .17; this.suena('lapiz', u); } } hoja.escribir(i, 1);
      yield* lleva(en(n).add(V(-.03, .035, -.02)), .45, 0); // levanta el lápiz y mira la que sigue
    }
    yield* lleva(V(-.25, MESA.alto + .02, -.06), .6, .06, ACOSTADO); this.suelta(c); yo.cierra.D = 0; a.escribe = 0; // lo deja en la mesa
  }
  // ---- cada cuadro
  cuadro(dt) {
    const { mesa, utiles, vida, rabia, aro } = this, s = utiles.guarda.silla; this.t += dt; if (!mesa.hay || !s) { aro.visible = false; return; } this.ofrece = this.tablet.cosa?.en === 'tuya' ? this.ofrece + dt : 0; if (['sale', 'pide'].includes(this.fase) && vida.globo !== 'corazon') { rabia.sereno(); vida.decir('puedo', .2); }
    if (this.fase === 'silla') { if (this.t > SERENO) rabia.sereno(); if (s.puesta) { if (this.t > .8) { this.fase = 'puesta'; this.fallos = 0; this.t = 0; rabia.alegrar(); } } else if (this.t > PIDE) vida.decir('silla', .2); }
    else if (this.fase === 'puesta') { if (this.t > SERENO) rabia.sereno(); if (!s.puesta) { this.fase = 'silla'; this.t = PIDE; this.otra = 0; } } // se la sacaron: la pide otra vez
    aro.visible = mesa.g >= 1 && !s.puesta && (this.fase === 'silla' || !!s.llevada); if (aro.visible) { const ahi = s.llevada && utiles.enPuesto(s); aro.scale.setScalar(ahi ? 1.12 : 1); aro.material.opacity = ahi ? 1 : .72 + Math.sin(this.t * 4.5) * .24; }
  }
}
