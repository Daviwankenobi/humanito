// Humanito y la tablet (entrega 2): cuando la ve en la mesa va por ella, se aleja un poco, se sienta en el suelo y juega. Si se la quitas se para, y vuelve por ella cuando está otra vez en la mesa. Todo en "alturas de humanito".
import * as THREE from 'three';
import { MESA } from './escuela.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), ARRIBA = V(0, 1, 0), HX = MESA.ancho / 2, HZ = MESA.fondo / 2;
const suave = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
const ROJO = 8, AGUANTA = 3; // ROJO: segundos que espera rojo, con la tablet en la mesa: el rato para ver y apretar el botón. AGUANTA: lo más que lo pueden tener tomado cuando va a jugar
const ESPERA = 4; // segundos que la tablet está en la mesa antes de que vaya por ella: el rato que hay para mandarlo a ordenar
const INCLINA = .65, DEPIE = V(0, -.02, .19), SENTADO = V(0, .22, .205), COSTADO = .135; // cómo la sostiene: desde el pecho al caminar y, sentado, desde el piso (la pose que aprobó David)

export class Tablet {
  constructor({ vida, mesa, utiles, manos, suena, rabia, soltarlo }) { // soltarlo(): las manos que lo tienen lo sueltan; // manos(): los dedos de la persona que están empujando
    Object.assign(this, { vida, yo: vida.yo, mesa, utiles, manos, suena, rabia, soltarlo, zafa: null, arisco: false, activa: true, espera: ESPERA, k: 0, de: null, fase: 'nada', brillo: 0 });
    vida.antojo = () => this.antojo(); this.yo.alTomar = () => this.agarrado();
  }
  partir() { const c = this.cosa; if (c) c.pegada = false; this.zafa = null; this.arisco = false; this.yo.lucha = 0; this.yo.abraza = false; } // al comenzar, al cambiar de etapa y al salir
  // ---- etapa 2 (David, 26/12): si lo toman cuando va por la tablet o cuando ya la lleva, no la pierde: forcejea, a los 3 segundos se suelta, se para, se pone rojo y sigue a lo suyo. Desde ahí no se le puede tomar ni tocar; la tablet se le quita solo cuando está jugando
  get intocable() { return this.mesa.hay && this.utiles.etapa === 2 && (this.arisco || ['cambia', 'furia'].includes(this.rabia.fase)); }
  agarrado() {
    const c = this.cosa; if (!c || this.zafa || !this.mesa.hay || this.utiles.etapa !== 2 || !['va', 'lleva'].includes(this.fase)) return;
    this.zafa = { t: 0, s: 0 }; c.pegada = c.en === 'suya'; c.quitable = false; this.yo.lucha = 1; this.yo.abraza = c.pegada; this.rabia.cara = 'rabia'; this.rabia.feliz = 0;
  }
  forcejeo(dt) {
    const { zafa: z, yo, rabia } = this; if (!z) return; const c = this.cosa;
    if (yo.estado === 'tomado') { z.t += dt; rabia.bufa = 1; if (c?.pegada) yo.cierra.I = yo.cierra.D = .6; if ((z.s -= dt) <= 0) { z.s = .75; this.suena('molesto'); } if (z.t < AGUANTA) return; this.soltarlo(); yo.flotar(null); for (const id of [...yo.agarres.keys()]) yo.soltar(id); yo.frenar(1.5); }
    this.arisco = yo.intocable = true; if (yo.estado !== 'depie') return; // se soltó, o lo soltaron antes: se para
    this.zafa = null; yo.lucha = 0; yo.abraza = false; rabia.bufa = 0; rabia.enoja(); this.espera = 0; this.vida.piensa = .1;
  }
  *retoma(c) { // rojo y con la tablet todavía en las manos: se transforma y sigue su camino a jugar
    c.pegada = false; const g = this.rabia.fase === 'parado' ? this.rabia.transforma() : null; if (g) try { let r = g.next(0); while (!r.done && c.en === 'suya') { this.brazos(c); r = g.next(yield); } } finally { g.return(); } if (c.en === 'suya') yield* this.guion(c, false, true);
  }
  get cosa() { return this.utiles.cosas.find(c => c.id === 'tablet'); }
  get jugando() { return !!this.yo.asiento; }
  libre(c) { return c.en === 'mundo' && !c.entra && !this.utiles.cola.length && this.utiles.donde(c) === 'mesa'; } // se puede ir a buscar
  antojo() { if (this.orden?.manda) return this.orden.antojo(); /* le mandaron a ordenar (orden.js) */ const { mesa, yo } = this, c = this.cosa; if (this.zafa) return null; if (this.arisco && c?.en === 'suya' && !yo.asiento) return Object.assign(this.retoma(c), { cierra: true }); const r = this.rabia.antojo(); if (this.tarea?.manda) return r ?? this.tarea.antojo(); /* le mandaron a hacer la tarea (tarea.js): antes termina de pararse y transformarse */ if (!r && this.activa && c && this.espera <= 0 && mesa.hay && this.libre(c) && !yo.asiento && yo.raiz.y - mesa.y > .3 && mesa.falta(yo.raiz.x, yo.raiz.z) < .1) { mesa.apartar(); return null; } /* está parado arriba de la mesa: desde ahí no llega, así que baja al lado */ return r ? r : this.activa && mesa.hay && c && this.espera <= 0 && mesa.suelo && this.libre(c) && !yo.asiento ? Object.assign(this.guion(c), { cierra: true }) : null; }
  // ---- dónde se para a tomarla y dónde se sienta
  alBorde(c) { const [a] = this.mesa.local(c.pos.x, c.pos.z), p = this.mesa.punto(Math.max(-HX + .1, Math.min(HX - .1, a)), HZ + .15); return { x: p.x, z: p.z, giro: this.mesa.giro + Math.PI }; }
  rincones(B = [.72, .9, .6, 1.1]) { // B: a cuánto del borde, primero lo que más conviene; por delante de la mesa, a un costado para no taparla, donde quepa sentado y a la vista de la persona
    const { mesa, vida, utiles, yo } = this, o = mesa.persona().ojos, L = [];
    for (const b of B) for (const a of [-.62, .62, -.35, .35, -.9, .9, 0]) {
      const p = mesa.punto(a, HZ + b).setY(mesa.y), lejosO = Math.hypot(p.x - o.x, p.z - o.z), h = mesa.piso(p.x, mesa.y + .25, p.z); if (lejosO < .75 || h === null || Math.abs(h - mesa.y) > .06 || !mesa.holgado(p.x, p.z) || mesa.oculto(p.x, p.z) || vida.estorba?.(p.x, p.z, .3)) continue;
      if (utiles.estorbos().some(g => { const m = utiles.mundo(g); return Math.hypot(m.x - p.x, m.z - p.z) < .75; }) || utiles.cosas.some(c => c.en === 'mundo' && !c.guardada && c.pos.y < mesa.y + .25 && Math.hypot(c.pos.x - p.x, c.pos.z - p.z) < .34)) continue;
      p.costo = Math.hypot(p.x - yo.raiz.x, p.z - yo.raiz.z) * .5 + Math.abs(b - B[0]) + (Math.abs(a) < .5 ? .3 : 0); L.push(p);
    } return L.sort((p, q) => p.costo - q.costo);
  }
  lejos() { // etapa 2: se va a jugar bien lejos de la mesa, para el lado, donde quepa y la persona lo vea
    const { mesa, vida, utiles } = this, { ojos: o, dir } = mesa.persona(), mira = Math.atan2(dir.x, dir.z), c = V(mesa.x, 0, mesa.z), L = [];
    for (const a of [-2.2, 2.2, -1.9, 1.9, -1.6, 1.6, -1.3, 1.3]) for (const b of [0, .5, -.5, 1]) {
      const p = mesa.punto(a * 1.02, b).setY(mesa.y), d = Math.hypot(p.x - o.x, p.z - o.z), h = mesa.piso(p.x, mesa.y + .25, p.z), g = Math.atan2(p.x - o.x, p.z - o.z) - mira; if (d < .75 || mesa.falta(p.x, p.z) < .36 || h === null || Math.abs(h - mesa.y) > .06 || !mesa.holgado(p.x, p.z) || mesa.oculto(p.x, p.z) || mesa.oculto(p.x, p.z, .2) || mesa.tapado(c, p, mesa.y) || vida.estorba?.(p.x, p.z, .3) || utiles.estorbos().some(g => { const m = utiles.mundo(g); return Math.hypot(m.x - p.x, m.z - p.z) < .75; })) continue;
      p.costo = (2.2 - Math.abs(a)) * 1.6 + Math.abs(b) * .25 + Math.max(0, Math.abs(Math.atan2(Math.sin(g), Math.cos(g))) - .7) * 1.5 + Math.hypot(p.x - this.yo.raiz.x, p.z - this.yo.raiz.z) * .08; L.push(p);
    } L.sort((p, q) => p.costo - q.costo); return [...L.slice(0, 2), ...this.rincones().slice(0, 2)]; // en una pieza chica, donde se pueda
  }
  // ---- cómo la lleva
  puesto() { // dónde va la tablet en sus manos
    const { yo } = this, a = yo.asiento, k = a ? suave((a.k - .2) / .8) : 0, pe = yo.leer('pecho'), q = pe.rot.clone(), p = DEPIE.clone().applyQuaternion(q).add(pe.pos), inc = Q().setFromAxisAngle(V(1, 0, 0), -INCLINA), vuelta = Q().setFromAxisAngle(ARRIBA, Math.PI);
    if (k > 0) { const g = Q().setFromAxisAngle(ARRIBA, a.mira).premultiply(a.vaiven); p.lerp(SENTADO.clone().applyQuaternion(g).add(yo.raiz), k); q.slerp(g, k); }
    return { p, q: q.multiply(inc).multiply(vuelta) };
  }
  sigue(c, dt) { const m = this.puesto(); this.k = Math.min(1, this.k + dt * 2.2); const u = suave(this.k); c.pos.lerpVectors(this.de.p, m.p, u); c.rot.slerpQuaternions(this.de.q, m.q, u); }
  brazos(c) { // las dos manos, una a cada lado
    const { yo } = this, a = yo.asiento, d = V(1, 0, 0).applyQuaternion(c.rot); d.multiplyScalar(COSTADO * Math.sign(d.x * Math.cos(yo.giro) - d.z * Math.sin(yo.giro) || 1)); if (a && a.k > .55) { yo.alcanzar('I', null); yo.alcanzar('D', null); yo.cierra.I = yo.cierra.D = 0; return; } yo.alcanzar('I', c.pos.clone().add(d)); yo.alcanzar('D', c.pos.clone().sub(d));
  }
  // ---- el guion
  *guion(c, dada = false, ya = false) { // dada: la persona se la entrega en la mano (entrega 4); ya: la tiene en las manos y sigue su camino
    const { vida, yo, mesa } = this; this.fase = 'va'; if (!this.rabia.activa) this.rabia.sereno(); yo.mira = ya ? null : c.pos; const cerca = () => mesa.falta(yo.raiz.x, yo.raiz.z) < .45 && mesa.local(yo.raiz.x, yo.raiz.z)[1] > HZ;
    let descansa = ESPERA, t = 0; try {
      if (ya) { } else if (dada) { if (!(yield* this.recibe(c))) return; } else {
      const llego = yield* vida.ir(() => { if (!this.libre(c)) return null; mesa.arrima = cerca(); return this.alBorde(c); }, false, 20);
      if (!llego) { if (this.libre(c)) { yield* vida.noLlego(c); c.imp = null; } return; }
      // estira los brazos y la toma
      const lado = s => c.pos.clone().add(V(Math.cos(yo.giro), 0, -Math.sin(yo.giro)).multiplyScalar(s * .13)).add(V(0, .015, 0)); while (t < .75) { if (!this.libre(c)) return; yo.alcanzar('I', lado(1)); yo.alcanzar('D', lado(-1)); t += yield; if (t > .4 && yo.agarre('D').distanceTo(lado(-1)) < .06) break; } }
      const quitable = !dada; /* al entregársela no se le puede volver a quitar sin querer */ if (!ya) { this.de = { p: c.pos.clone(), q: c.rot.clone() }; this.k = 0; c.sigue = dt => this.sigue(c, dt); vida.tomarla(c); } c.quitable = quitable && this.utiles.etapa !== 2; /* en la etapa 2 se le quita solo cuando ya está jugando */ if (!this.arisco) this.rabia.calmar(); if (dada) this.rabia.alegrar(); yo.cierra.I = yo.cierra.D = .6; this.fase = 'lleva'; const tiene = () => c.en === 'suya';
      t = 0; while (t < .75 && tiene()) { this.brazos(c); t += yield; } mesa.arrima = false;
      // se aleja un poco
      const lejos = this.utiles.etapa === 2 && !dada; for (const p of lejos ? this.lejos() : this.rincones().slice(0, 3)) { const giro = this.haciaPersona(p) - yo.giroAsiento(), g = vida.ir(() => tiene() ? { x: p.x, z: p.z, giro } : null, false, lejos ? 18 : 9); let r; do { this.brazos(c); yo.mira = null; r = g.next(yield); } while (!r.done); if (r.value || !tiene()) break; }
      if (!tiene()) return yield* this.quitada(); if (!dada && mesa.falta(yo.raiz.x, yo.raiz.z) < .3) { vida.dejar(); this.utiles.volver(c); descansa = 15; return; } // no hay dónde sentarse
      // se sienta y juega hasta que se la quiten
      this.fase = 'sienta'; yo.mira = null; yo.sentarse(); while (tiene() && yo.asiento) { this.brazos(c); if (yo.asiento.k === 1 && this.fase !== 'juega') { this.fase = 'juega'; this.t = 0; c.quitable = quitable; this.arisco = false; this.rabia.calmar(); } if (this.fase === 'juega') { this.jugar(yield, c); if (dada && this.t > 1.2) (this.tarea?.manda ? this.tarea : this.orden).superada(); if (this.t > 5) this.rabia.sereno(); } else yield; } if (!tiene()) yield* this.quitada();
    } finally { if (this.orden?.fase === 'recibe') this.orden.fase = 'listo'; if (this.tarea?.fase === 'recibe') this.tarea.fase = 'pide'; mesa.arrima = false; this.fase = 'nada'; yo.alcanzar('I', null); yo.alcanzar('D', null); yo.cierra.I = yo.cierra.D = 0; if (yo.asiento) yo.levantarse(); this.espera = descansa; }
  }
  *recibe(c) { // va hacia la tablet que le pasan y la toma con las dos manos. Si está muy alta, estira los brazos y espera
    const { yo, vida } = this, h = () => Math.hypot(c.pos.x - yo.raiz.x, c.pos.z - yo.raiz.z), vale = () => c.en === 'tuya' && h() < 1.7, lado = s => c.pos.clone().add(V(Math.cos(yo.giro), 0, -Math.sin(yo.giro)).multiplyScalar(s * COSTADO)); let t = 0; yo.mira = c.pos;
    while (vale()) {
      if (h() > .43 || h() < .14) { yo.alcanzar('I', null); yo.alcanzar('D', null); t = 0; yield* vida.ir(() => vale() ? vida.parado(c.pos, { x: 0, z: .29 }) : null, false, 4); if (vale() && h() > .5) yield* vida.esperar(.3); else yield; continue; }
      yo.alcanzar('I', lado(1)); yo.alcanzar('D', lado(-1)); const y = c.pos.y - yo.raiz.y; t += yield; if (y < .15 || y > 1.05) t = 0; if (t > .9 || t > .35 && yo.agarre('D').distanceTo(lado(-1)) < .09) return c.en === 'tuya';
    } return false;
  }
  *quitada() { const { yo, mesa } = this; mesa.arrima = false; this.fase = 'nada'; yo.alcanzar('I', null); yo.alcanzar('D', null); if (this.orden?.manda || this.orden?.hecha) return; /* ya ordenaron: sin rabieta */ yield* this.rabia.rabieta(() => this.rincones()); } // se la quitaron de las manos: rabieta (rabia.js)
  haciaPersona(p) { const o = this.mesa.persona().ojos; return Math.atan2(o.x - p.x, o.z - p.z); }
  jugar(dt, c) { // mueve los pulgares y la cabeza apenas; si lo empujan, casi no se mueve
    const { yo } = this, a = yo.asiento; if (!a) return; this.t += dt; const t = this.t, pe = yo.leer('pecho').pos, e = V(); for (const m of this.manos()) for (const b of m.bolas) if (b.on) { const d = V(pe.x - b.a.x, 0, pe.z - b.a.z), l = d.length(), y = b.a.y - pe.y; if (l < .24 && l > .01 && y > -.25 && y < .55) e.addScaledVector(d, (1 - l / .24) / l * .1); } if (e.length() > .1) e.setLength(.1);
    a.empuje.lerp(e, Math.min(1, dt * 9)); const n = a.empuje.length(); if (n > 1e-4) a.vaiven.setFromAxisAngle(V(a.empuje.z / n, 0, -a.empuje.x / n), n); else a.vaiven.identity();
    a.dedoI = Math.max(0, Math.sin(t * 7)) * (Math.sin(t * 1.3) > -.4 ? .22 : 0); a.dedoD = Math.max(0, Math.sin(t * 9.2 + 1)) * (Math.sin(t * .9 + 2) > -.5 ? .26 : 0); a.cabeza = Math.sin(t * .8) * .03 + Math.max(0, Math.sin(t * .37)) ** 6 * .05; a.gira = Math.sin(t * .53) * .035;
    const luz = c.molde.m.userData.pantalla?.material.color; if (luz && (this.brillo -= dt) <= 0) { this.brillo = .12; luz.setScalar(.93 + .07 * Math.sin(t * 5) * Math.sin(t * 2.1)); }
  }
  cuadro(dt) { const c = this.cosa; if (!c || !this.mesa.hay) { this.espera = ESPERA; return; } this.forcejeo(dt); if (c.en !== 'suya') c.quitable = false; const rojo = this.rabia.fase === 'furia'; if (rojo && !this.rojo) this.espera = Math.max(this.espera, ROJO); this.rojo = rojo; if (this.fase === 'nada') { if (this.libre(c)) this.espera -= dt; else this.espera = rojo ? ROJO : this.arisco ? .3 : ESPERA; } } // cada vez que vuelve a la mesa, la cuenta parte de nuevo
}
