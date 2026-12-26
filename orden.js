// Ordenar y el final de la etapa 1 (entrega 4): «Mandar a ordenar», Humanito guarda su mitad, la persona la otra, el letrero cambia, ella le entrega la tablet y sale «Etapa 1 superada». Todo en "alturas de humanito".
import * as THREE from 'three';
import { G } from './cuerpo.js'; import { MESA, LETRERO } from './escuela.js'; import { BotonMesa } from './boton.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), ARRIBA = V(0, 1, 0), HX = MESA.ancho / 2, HZ = MESA.fondo / 2, hyp = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const suave = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
export const PIDE = [['Entrégale la ', '*tablet'], ['a Humanito']]; // lo que dice el letrero cuando está todo ordenado, y al terminar la tarea en la etapa 2
const DICE = [1.5, 6, 18], ATASCO = 12; // «Ayúdame a ordenar»: cuándo lo dice por primera vez, cuánto dura y cada cuánto lo repite. ATASCO: segundos sin guardar nada antes de mostrar con flechas lo que falta

export class Orden {
  // fase: nada → suya (él guarda su mitad) → persona (ella termina) → listo (falta entregarle la tablet) → recibe → final (sale el aviso) → hecha
  constructor({ vida, mesa, utiles, tablet, rabia, menu, suena, escena }) { // escena: donde se dibuja el botón, en metros
    Object.assign(this, { vida, yo: vida.yo, mesa, utiles, tablet, rabia, menu, suena, fase: 'nada', cupo: null, fallos: 0, ofrece: 0, aparte: false, k: 0, de: null, suyas: new Set() }); tablet.orden = this; mesa.ordena = () => this.fase === 'suya' && !!vida.tarea; this.bot = new BotonMesa({ escena, mesa, texto: 'Mandar a ordenar', an: 1.12, f: 96, donde: () => ({ b: utiles.letrero.position.z + .06, y: LETRERO.abajo + LETRERO.alto + .24 }) }); // el mismo «Mandar a ordenar» del menú, también encima del letrero: ahí no lo tapa ni estorba para tomar las cosas
    const f = this.flechas = new THREE.InstancedMesh(new THREE.ConeGeometry(.048, .1, 16).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: '#ffcf4a', toneMapped: false, depthTest: false, transparent: true }), 13); f.count = 0; f.visible = f.frustumCulled = false; f.renderOrder = 8; vida.capa.add(f); // muestran lo que falta guardar
  }
  get manda() { return ['suya', 'persona', 'listo', 'recibe'].includes(this.fase); } // mientras tanto no va solo por la tablet
  get entregando() { return this.fase === 'recibe' || this.fase === 'final' || this.fase === 'listo' && this.tablet.cosa?.en === 'tuya'; } // mientras le pasan la tablet y hasta que se sienta, no se le puede tocar ni botar (yo.intocable)
  get hecha() { return this.fase === 'final' || this.fase === 'hecha'; }
  get todo() { const U = this.utiles; return U.cosas.length === U.moldes.length && !U.cola.length && U.cosas.every(c => c.id === 'tablet' || c.guardada); }
  get faltan() { const U = this.utiles; return U.cosas.filter(c => c.id !== 'tablet' && !c.guardada && !c.entra); }
  boton(dt, manos, ojos, S) { this.bot.paso(dt, manos, ojos, S, this.puede, () => { if (this.mandar()) this.menu.cerrar(); }); } // sobre la mesa sale cuando se pone rojo, igual que en la etapa 2; en el menú se ve apagado hasta entonces
  partir() { this.fase = 'nada'; this.habia = -1; this.sin = this.avisa = this.dice = 0; this.suyas.clear(); this.cupo = null; this.fallos = this.ofrece = 0; this.menu.final(false); this.letrero(); } // al comenzar y al salir
  letrero(frase) { if (this.frase === frase) return; this.frase = frase; this.utiles.letreros[1].userData.escribir(frase); }
  // ---- la orden. REGLA DE DAVID: solo con la tablet en la mesa y antes de que él la tome. Y desde el 26/12, solo cuando ya se puso rojo: así la persona ve la animación. Vale para cualquier forma de darla (el botón, la voz): todas pasan por mandar()
  get puede() { const c = this.tablet.cosa; return this.utiles.etapa === 1 && this.mesa.hay && this.mesa.g >= 1 && this.fase === 'nada' && this.rabia.fase === 'furia' && !!c && this.tablet.libre(c); }
  get estado() { return this.puede ? 'si' : this.manda ? 'ya' : this.hecha ? 'fin' : this.rabia.fase === 'furia' ? 'mesa' : 'rojo'; } // cómo se ve el botón
  mandar() {
    if (!this.puede) return false; const { vida, rabia, utiles } = this; vida.cancelar(); if (rabia.activa) rabia.apagar(); // con rabia también obedece: se calma y va
    const faltan = n => utiles.cosas.filter(c => utiles.lugar[c.id]?.n === n && !c.guardada).length; this.cupo = { mochila: Math.ceil(faltan('mochila') / 2), caja: Math.ceil(faltan('caja') / 2) }; for (const c of utiles.cosas) c.falla = 0; // la mitad de lo que quede
    this.fase = 'suya'; this.suyas.clear(); this.fallos = 0; this.aparte = false; vida.piensa = .3; vida.decir('corazon', 1.6); this.suena('comenzar'); return true;
  }
  superada() { if (this.fase !== 'recibe') return; this.fase = 'final'; this.suena('etapa'); this.menu.final(true); }
  continuar() { if (this.tarea?.fase === 'final') return this.tarea.continuar(); if (this.fase !== 'final') return; this.fase = 'hecha'; this.menu.final(false); this.sigue2?.(); } // aquí parte la etapa 2 (consulta.segunda)
  // ---- qué hace ahora
  antojo() {
    const { yo, mesa, tablet } = this; if (!mesa.hay || mesa.llevada || yo.asiento) return null; if (yo.raiz.y - mesa.y > .3 && mesa.falta(yo.raiz.x, yo.raiz.z) < .1) { mesa.apartar(); return null; } if (!mesa.suelo) return null; let g = null; const c = tablet.cosa;
    if (this.fase === 'suya') g = this.guarda(); else if (this.fase === 'persona' && !this.aparte) { this.aparte = true; g = this.esperar(); } else if (this.fase === 'listo' && c.en === 'tuya' && this.ofrece > .5 && this.alcanza(c)) { this.fase = 'recibe'; g = tablet.guion(c, true); }
    return g && Object.assign(g, { cierra: true });
  }
  alcanza(c) { const { yo } = this, h = c.pos.y - yo.raiz.y; return hyp(c.pos, yo.raiz) < 1.1 && h > .1 && h < 1.05; } // se la están pasando
  *esperar() { // terminó lo suyo: se hace a un lado y espera
    const { yo, vida, tablet } = this; vida.avisos.push(['feliz', .6]); vida.decir('corazon', 2); yo.mira = vida.ojos; for (const p of tablet.rincones().slice(0, 2)) if (yield* vida.ir(() => ({ x: p.x, z: p.z, giro: tablet.haciaPersona(p) }), false, 9)) break;
  }
  // ---- guarda una cosa: la elige, la toma, la lleva y la guarda
  elige() { // la que tiene más a mano: primero las de adelante, y nunca una que tenga otra encima
    const { utiles: U, yo, vida, mesa } = this; let m = null, menos = 1e9, espera = false;
    for (const c of U.cosas) {
      const n = U.lugar[c.id]?.n; if (!n || !this.cupo?.[n] || c.guardada || c.en !== 'mundo' || c.falla > 1) continue; const v = c.b.linvel(); if (c.entra || Math.hypot(v.x, v.y, v.z) > 1) { espera = true; continue; } const en = U.enMesa(c); if (!en && !vida.puede(c)) continue;
      const [, b] = mesa.local(c.pos.x, c.pos.z), tapada = U.cosas.some(o => o !== c && o.en === 'mundo' && !o.guardada && o.pos.y > c.pos.y + .015 && hyp(o.pos, c.pos) < .12), s = hyp(c.pos, yo.raiz) * .5 + (en ? Math.max(0, .1 - b) * 5 : .6) + (tapada ? 3 : 0) + c.falla * 2; if (s < menos) { menos = s; m = c; }
    } return m ?? (espera ? 'espera' : null);
  }
  *guarda() {
    const { vida, yo, mesa, utiles } = this, c = this.elige(); if (c === 'espera') return yield* vida.esperar(.4); if (!c) { this.cupo = null; return; } const n = utiles.lugar[c.id].n, g = utiles.guarda[n];
    try {
      if (!(yield* this.toma(c))) { if (c.en === 'mundo') { c.falla++; if (++this.fallos > 4) this.cupo = null; } return void (yield* vida.esperar(.2)); } // si no puede con varias, las termina la persona: el juego nunca se queda pegado
      const tiene = () => c.en === 'suya', p = () => { if (!tiene()) return null; if (this.aMano(g)) { const m = utiles.mundo(g); return { x: yo.raiz.x, z: yo.raiz.z, giro: Math.atan2(m.x - yo.raiz.x, m.z - yo.raiz.z) }; } const q = this.frente(g); mesa.arrima = !g.suelta && !g.llevada && hyp(q, yo.raiz) < .5; g.arrima = g.suelta && hyp(q, yo.raiz) < .8; return q; }; let t = 0;
      while (t < .5 && tiene()) { this.brazos(c); t += yield; } mesa.arrima = false; yo.mira = null; t = 0;
      for (let n = 0; n < 1e4; n++) { // si ella la tiene en la mano, va hacia donde está; si se la acerca, la echa adentro ahí mismo
        const w = vida.ir(p, false, 14); let r; do { this.brazos(c); r = w.next(yield); } while (!r.done); if (!tiene()) return; if (g.llevada && !this.aMano(g)) continue;
        const m = yo.mira = V(); this.sobre = g; t = 0; while (t < .5 && tiene() && (!g.llevada || this.aMano(g, .15))) { m.copy(utiles.mundo(g)); this.brazos(c); t += yield; } if (!tiene()) return; if (t >= .5) break; this.sobre = null; yo.mira = null; // se la llevó justo antes: la sigue
      }
      vida.dejar(); vida.choca(c, G.cosa); c.b.setLinvel(V(), true); utiles.guardar(c); yo.alcanzar('I', null); yo.alcanzar('D', null); yield* vida.esperar(.25);
    } finally { this.sobre = null; mesa.arrima = g.arrima = false; yo.alcanzar('I', null); yo.alcanzar('D', null); yo.cierra.I = yo.cierra.D = 0; yo.terminar(); c.sigue = null; }
  }
  aMano(g, mas = 0) { // la persona tiene la mochila o la caja en la mano, y él la alcanza desde donde está
    if (!g.llevada) return false; const { yo } = this, m = this.utiles.mundo(g), h = m.y - yo.raiz.y; return hyp(m, yo.raiz) < .72 + mas && h > -.2 && h + g.alto < 1.05 + mas;
  }
  *toma(c) {
    const { vida, yo, mesa, utiles } = this, libre = () => c.en === 'mundo' && !c.guardada && !c.entra; yo.mira = c.pos;
    if (!utiles.enMesa(c)) { utiles.busca = c; try { const w = vida.conseguir(c); let r; do { if (c.en === 'tuya') { yo.meta = null; return false; } r = w.next(yield); } while (!r.done); if (!r.value) return false; this.asir(c); return true; } finally { utiles.busca = null; } } // está en el piso: la recoge como siempre
    const llego = yield* vida.ir(() => { if (!libre() || !utiles.enMesa(c)) return null; mesa.arrima = mesa.falta(yo.raiz.x, yo.raiz.z) < .45 && mesa.local(yo.raiz.x, yo.raiz.z)[1] > HZ; return this.tablet.alBorde(c); }, false, 14); if (!llego || !libre()) return false;
    const l = s => { const w = this.ancho(c); return c.pos.clone().add(V(Math.cos(yo.giro), 0, -Math.sin(yo.giro)).multiplyScalar(s * w)); }; yo.hacer('recoger', { arriba: true, hasta: yo.ac.recoger.marca - 8, vel: 1.9 }); let t = 0; // se inclina con la grabación de recoger y las manos van a la cosa
    while (t < .85) { if (!libre()) return false; yo.alcanzar('I', l(1)); yo.alcanzar('D', l(-1)); t += yield; if (t > .45 && yo.agarre('D').distanceTo(l(-1)) < .06) break; } this.asir(c); yo.terminar(); return true;
  }
  asir(c) { const { vida, yo } = this; this.de = { p: c.pos.clone(), q: c.rot.clone() }; this.k = 0; this.sobre = null; this.s = 0; c.sigue = dt => this.sigue(c, dt); c.quitable = false; this.suyas.add(c); if (c.en !== 'suya') vida.tomarla(c); yo.cierra.I = yo.cierra.D = .6; }
  ancho(c) { return Math.min(.135, Math.max(.05, c.caja[0] + .012)); }
  sigue(c, dt) { // delante del pecho; al llegar, la adelanta hacia la mochila o la caja
    const { yo, utiles, sobre } = this, pe = yo.leer('pecho'), y = Q().setFromAxisAngle(ARRIBA, yo.giro), p = V(0, .0, .21).applyQuaternion(y).add(pe.pos), q = c.clase === 'juguete' ? y : y.clone().multiply(Q().setFromAxisAngle(V(1, 0, 0), -.65)).multiply(Q().setFromAxisAngle(ARRIBA, Math.PI));
    this.s = Math.min(1, Math.max(0, this.s + (sobre ? dt : -dt) * 2.4)); if (this.s > 0 && sobre) { const m = utiles.mundo(sobre), f = m.setY(0).sub(V(yo.raiz.x, 0, yo.raiz.z)).clampLength(0, .36), a = V(yo.raiz.x, Math.max(p.y - .06, utiles.mundo(sobre).y + sobre.alto + .1), yo.raiz.z).add(f); p.lerp(a, suave(this.s)); }
    this.k = Math.min(1, this.k + dt * 2); const u = suave(this.k); c.pos.lerpVectors(this.de.p, p, u); c.rot.slerpQuaternions(this.de.q, q, u);
  }
  brazos(c) { const { yo } = this, d = V(Math.cos(yo.giro), 0, -Math.sin(yo.giro)).multiplyScalar(this.ancho(c)); yo.alcanzar('I', c.pos.clone().add(d)); yo.alcanzar('D', c.pos.clone().sub(d)); }
  frente(g) { // dónde se para a guardar: por delante si está al lado de la mesa; si no, por donde le quede más cerca
    const { mesa, utiles, yo } = this, m = utiles.mundo(g), hacia = p => ({ x: p.x, z: p.z, giro: Math.atan2(m.x - p.x, m.z - p.z) }); if (!g.suelta && !g.llevada && g.b < HZ) return hacia(mesa.punto(g.a, Math.max(HZ + .06, g.b + g.hz + .19)));
    const r = Math.hypot(g.hx, g.hz) * .85 + .2, a0 = Math.atan2(yo.raiz.x - m.x, yo.raiz.z - m.z); for (const d of [0, .5, -.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1]) { const p = { x: m.x + Math.sin(a0 + d) * r, z: m.z + Math.cos(a0 + d) * r }; if (mesa.falta(p.x, p.z) > .12 && mesa.holgado(p.x, p.z, .7)) return hacia(p); } return hacia({ x: m.x + Math.sin(a0) * r, z: m.z + Math.cos(a0) * r });
  }
  // ---- cada cuadro
  cuadro(dt) {
    const { mesa, vida, menu, tablet } = this; menu.orden(this.estado); this.senala(dt); if (!mesa.hay || this.utiles.etapa !== 1) return; this.ofrece = tablet.cosa?.en === 'tuya' ? this.ofrece + dt : 0;
    for (const c of this.suyas) if (c.guardada || c.entra && !c.entra.no) { this.suyas.delete(c); if (this.cupo) this.cupo[this.utiles.lugar[c.id].n]--; } // cuenta lo que él llevó, aunque se le haya caído adentro
    if (this.fase === 'suya' && !vida.tarea && !(this.cupo?.mochila > 0 || this.cupo?.caja > 0)) this.fase = 'persona';
    if (this.fase === 'persona' && this.todo) { this.fase = 'listo'; this.letrero(PIDE); this.suena('feliz'); } else if (this.fase === 'listo' && !this.todo) { this.fase = 'persona'; this.letrero(); } // sacó algo otra vez
    if (this.fase === 'persona') this.ayuda(dt); else { this.habia = -1; this.dice = DICE[0]; this.avisa = 0; }
  }
  ayuda(dt) { // la mitad de la persona: él se lo pide con un globo. Si se atasca o le pasa la tablet antes de tiempo, le muestra lo que falta: así la etapa siempre se puede terminar
    const n = this.faltan.length; if (n !== this.habia) { this.habia = n; this.sin = 0; } this.sin += dt; this.avisa = Math.max(0, this.avisa - dt); if ((this.dice -= dt) <= 0) { this.dice = DICE[2]; this.vida.decir('ayuda', DICE[1]); }
    const c = this.tablet.cosa; if (c.en === 'tuya' && this.ofrece > .5 && this.alcanza(c)) { if (!this.avisa) this.suena('no'); this.avisa = 6; this.dice = DICE[2]; this.vida.decir('falta', 3); }
  }
  senala(dt) { // las flechas amarillas, bajando sobre cada cosa que falta
    const f = this.flechas, L = this.mesa.hay && this.utiles.etapa === 1 && this.fase === 'persona' && (this.sin > ATASCO || this.avisa > 0) ? this.faltan.filter(c => c.en === 'mundo') : []; f.visible = L.length > 0; f.count = L.length; if (!L.length) return;
    this.late = (this.late ?? 0) + dt; const M = new THREE.Matrix4(); L.forEach((c, i) => f.setMatrixAt(i, M.makeTranslation(c.pos.x, c.pos.y + c.caja[1] + .13 + Math.abs(Math.sin(this.late * 3.4)) * .05, c.pos.z))); f.instanceMatrix.needsUpdate = true;
  }
}
