// Etapa 2, «Hacer la tarea» (entrega 2): el botón que flota sobre la mesa, Humanito que llega enojado y se calma, y la silla que hay que ponerle frente al cuaderno. Todo en "alturas de humanito", menos lo que toca el dedo, que va en metros.
import * as THREE from 'three';
import { MESA } from './escuela.js'; import { PUESTO } from './utiles.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), HX = MESA.ancho / 2, HZ = MESA.fondo / 2, SOL = '#ffcf4a', OSCURO = '#0d4f50';
const BOTON = { an: .8, al: .24, b: -.25, y: .8 }; // tamaño del botón y dónde flota: sobre la mesa, donde en la etapa 1 está el letrero
const PIDE = 1.6, SERENO = 3.5; // segundos después de calmarse: cuándo sale el globo de la silla y cuándo vuelve a su cara de siempre

export class Tarea {
  // fase: nada → va (le mandaron: sigue enojado hasta llegar a la mesa) → silla (se calmó y pide la silla) → puesta (la silla está frente al cuaderno)
  constructor({ vida, mesa, utiles, tablet, rabia, suena, escena }) { // escena: donde se dibuja el botón, en metros
    Object.assign(this, { vida, yo: vida.yo, mesa, utiles, tablet, rabia, suena, e: 0, t: 0, mira: null, listos: new Set() }); tablet.tarea = this; this.partir();
    const c = document.createElement('canvas'), x = c.getContext('2d'), t = new THREE.CanvasTexture(c); c.width = 1000; c.height = 300; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const pintar = () => { x.clearRect(0, 0, 1000, 300); x.fillStyle = OSCURO; x.beginPath(); x.roundRect(4, 4, 992, 292, 90); x.fill(); x.fillStyle = SOL; x.beginPath(); x.roundRect(26, 26, 948, 248, 72); x.fill(); x.fillStyle = OSCURO; x.font = '700 128px Baloo, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Hacer la tarea', 500, 160); t.needsUpdate = true; }; pintar(); document.fonts?.load('700 128px Baloo').finally(pintar);
    const b = this.b = new THREE.Mesh(new THREE.PlaneGeometry(BOTON.an, BOTON.al), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, fog: false })); b.rotation.order = 'YXZ'; b.renderOrder = 6; b.visible = false; escena.add(b);
    const a = this.aro = new THREE.Mesh(new THREE.RingGeometry(.19, .216, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: SOL, transparent: true, depthWrite: false, toneMapped: false })); a.position.set(PUESTO.a, .006, PUESTO.b); a.visible = false; mesa.m.add(a); // el círculo en el piso: ahí va la silla
  }
  partir() { this.fase = 'nada'; this.tuvo = false; this.fallos = 0; this.otra = 0; this.t = 0; } // al comenzar, al pasar a la etapa 2 y al salir
  get manda() { return this.fase !== 'nada'; } // desde que se lo mandan ya no va por la tablet
  // ---- la orden. Misma REGLA DE DAVID que en la etapa 1: solo con la tablet en la mesa y sin que él la tenga. Vale para cualquier forma de darla: todas pasan por mandar(). El botón sale desde que él se llevó la tablet una vez
  get puede() { const { mesa, utiles, tablet } = this, c = tablet.cosa; return utiles.etapa === 2 && mesa.hay && mesa.g >= 1 && !mesa.llevada && this.fase === 'nada' && this.tuvo && !!c && tablet.libre(c); }
  mandar() {
    if (!this.puede) return false; this.fase = 'va'; this.fallos = 0; this.suena('comenzar');
    if (['calma', 'furia'].includes(this.rabia.fase)) { this.vida.cancelar(); this.vida.piensa = .1; } return true; // si está en plena rabieta, la termina y después va
  }
  // ---- qué hace ahora
  antojo() {
    const { yo, mesa } = this; if (!mesa.hay || mesa.llevada || yo.asiento) return null; if (yo.raiz.y - mesa.y > .3 && mesa.falta(yo.raiz.x, yo.raiz.z) < .1) { mesa.apartar(); return null; } if (!mesa.suelo) return null;
    return this.fase === 'va' || mesa.falta(yo.raiz.x, yo.raiz.z) > .8 && this.t > this.otra ? Object.assign(this.llegar(), { cierra: true }) : null; // si después lo dejan lejos, vuelve a la mesa
  }
  sitios() { // dónde se para, en medidas de la mesa: por delante y hacia el lado donde no estorba para tomar la silla
    const { mesa, tablet, utiles } = this, s = utiles.guarda.silla, L = tablet.rincones([.36, .44, .3, .55, .72]).map(p => { const [a, b] = mesa.local(p.x, p.z); return { a, b, costo: p.costo + (!s.puesta && Math.abs(s.a) > .5 && a * s.a > 0 ? .8 : 0) + (Math.abs(a) < .3 ? 1 : 0) }; }).sort((p, q) => p.costo - q.costo);
    return [...L.slice(0, 3), { a: -Math.sign(s.a || 1) * .4, b: HZ + .2 }]; // si no hay dónde, pegado a la mesa
  }
  *llegar() {
    const { vida, yo, mesa, tablet, rabia } = this, primera = this.fase === 'va'; let ya = false; yo.mira = null; this.otra = this.t + 8;
    for (const s of this.sitios()) { ya = yield* vida.ir(() => { if (mesa.llevada) return null; const p = mesa.punto(s.a, s.b); return { x: p.x, z: p.z, giro: tablet.haciaPersona(p) }; }, false, 20); if (ya) break; if (mesa.llevada) return; } yo.mira = vida.ojos; if (!primera) return;
    if (!ya && mesa.falta(yo.raiz.x, yo.raiz.z) > .5 && ++this.fallos < 4) return void (yield* vida.esperar(.4)); // no pudo: prueba de nuevo; a la cuarta se calma donde esté, para que el juego nunca se quede pegado
    yield* vida.esperar(.5); this.fase = 'silla'; this.t = 0; this.otra = 2; if (rabia.activa) rabia.calmar(); else rabia.alegrar(); // llegó: se le pasa el enojo y mira a la persona
  }
  // ---- el botón: queda de frente a la persona y se aprieta con el índice de cualquiera de las dos manos
  boton(dt, manos, ojos, S) { // después del menú: una mano que está en el menú no lo toca. ojos, en metros
    const { b, mesa, listos } = this, si = this.puede; this.e += ((si ? 1 : 0) - this.e) * Math.min(1, dt * 12); b.visible = this.e > .03; if (!b.visible) { this.mira = null; listos.clear(); return; }
    const p = mesa.punto(0, BOTON.b).setY(mesa.y + BOTON.y).multiplyScalar(S), u = ojos.clone().sub(p), k = S * this.e; let cerca = false; b.position.copy(p);
    const m = this.mira ??= { y: Math.atan2(u.x, u.z), x: Math.min(.8, Math.max(0, Math.atan2(u.y, Math.hypot(u.x, u.z)))) }; b.rotation.set(-m.x, m.y, 0); b.scale.setScalar(k); b.updateMatrixWorld(true);
    if (si) for (const h of manos) {
      if (!h.ok || h.tiene || h.menu || !h.mano?.joints?.['index-finger-tip']) { listos.delete(h); continue; } const l = b.worldToLocal(h.mano.joints['index-finger-tip'].getWorldPosition(V())).multiplyScalar(k), x = Math.abs(l.x) - BOTON.an / 2 * S, y = Math.abs(l.y) - BOTON.al / 2 * S;
      if (x > .04 || y > .04 || l.z > .1 || l.z < -.07) { listos.delete(h); continue; } cerca = h.menu = true; // con el dedo en el botón, esa mano no toma ni empuja nada
      if (l.z > .016) listos.add(h); else if (l.z < .009 && listos.delete(h) && x < .006 && y < .006 && this.e > .9) { this.mandar(); break; }
    }
    if (!cerca) { const d = Math.atan2(u.x, u.z) - m.y, q = Math.min(1, dt * 5); m.y += Math.atan2(Math.sin(d), Math.cos(d)) * q; m.x += (Math.min(.8, Math.max(0, Math.atan2(u.y, Math.hypot(u.x, u.z)))) - m.x) * q; } // mientras lo vas a tocar, no se mueve
  }
  // ---- cada cuadro
  cuadro(dt) {
    const { mesa, utiles, vida, rabia, aro } = this, s = utiles.guarda.silla; this.t += dt; if (!mesa.hay || !s) { aro.visible = false; return; } if (this.tablet.cosa?.en === 'suya') this.tuvo = true;
    if (this.fase === 'silla') { if (this.t > SERENO) rabia.sereno(); if (s.puesta) { if (this.t > .8) { this.fase = 'puesta'; this.t = 0; this.otra = 2; rabia.alegrar(); } } else if (this.t > PIDE) vida.decir('silla', .2); }
    else if (this.fase === 'puesta') { if (this.t > SERENO) rabia.sereno(); if (!s.puesta) { this.fase = 'silla'; this.t = PIDE; this.otra = 0; } } // se la sacaron: la pide otra vez
    aro.visible = mesa.g >= 1 && !s.puesta && (this.fase === 'silla' || !!s.llevada); if (aro.visible) { const ahi = s.llevada && utiles.enPuesto(s); aro.scale.setScalar(ahi ? 1.12 : 1); aro.material.opacity = ahi ? 1 : .72 + Math.sin(this.t * 4.5) * .24; }
  }
}
