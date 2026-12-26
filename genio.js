// El genio de Humanito en el inicio, sin el juego de la consulta (David, 25/12): no le gusta que lo empujen ni que lo tiren. Pone cara de molesto y al rato vuelve a ser amigable.
// Con más de 5 empujones o más de 5 lanzamientos seguidos entra en «cometa furioso» (el mismo rojo del Modo Rabia, rabia.js) y solo se le pasa si le ofrecen la mano y se la aprietan. Todo en "alturas de humanito".
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), hyp = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), v = V(), w = V();
export const GENIO = {
  seguidos: 5, olvida: 14, // cuántos aguanta seguidos, y los segundos de calma, de pie, en que se le olvidan
  molesto: 4.5, alegre: 2.4, // cuánto le dura la cara de molesto (de pie) y después la sonrisa
  empujon: .035, separa: .6, lanzado: .85, // cuánto lo tienen que correr para que cuente; segundos quieto entre un empujón y otro; metros por segundo para que sea un lanzamiento
  ofrece: .4, pierde: .9, aprieta: 1.7 }; // segundos con la mano quieta para ofrecérsela; cuánto espera si la mano se pierde; lo que dura el apretón

export class Genio {
  // humor: null → molesto → alegre → null; furia: está en cometa furioso y espera la mano; fase del apretón: nada → va → toma → aprieta
  constructor({ yo, vida, rabia, consulta, suena }) {
    Object.assign(this, { yo, vida, rabia, consulta, suena, t: 0, humor: null, falta: 0, furia: false, fase: 'nada', mano: null, quieto: 9, calma: 0, toco: 9, comidas: vida.comidas, n: { empujon: 0, lanzamiento: 0 } });
    rabia.saluda = () => this.furia && this.mano && rabia.fase === 'furia' ? Object.assign(this.saludar(), { cierra: true }) : null; // le ofrecen la mano: va a dársela
  }
  get activo() { return !this.consulta.jugando; }
  get saludando() { return this.fase === 'toma' || this.fase === 'aprieta'; } // mientras se dan la mano nada lo empuja ni lo toma
  get espera() { return this.furia && this.rabia.fase === 'furia' && this.yo.estado === 'depie' && !this.yo.agarres.size; } // listo para que le ofrezcan la mano
  partir() { // al comenzar o salir del juego, y al irse del cuarto: como nuevo
    if (this.furia) this.rabia.apagar(); else if (this.humor) this.rabia.cara = null; this.humor = null; this.furia = false; this.mano = null; this.n.empujon = this.n.lanzamiento = 0; this.calma = 0; this.comidas = this.vida.comidas;
  }
  // ---- lo que le hacen. q: 'empujon' o 'lanzamiento'
  cuenta(q) {
    if (!this.activo || this.rabia.activa) return; this.calma = 0; if (++this.n[q] > GENIO.seguidos) return this.explota();
    this.humor = 'molesto'; this.falta = GENIO.molesto; this.rabia.cara = 'molesto'; this.rabia.bufa = Math.max(0, this.n[q] - 3) * .5; this.suena('molesto'); // del cuarto en adelante ya le sale humo: avisa que queda poco
  }
  lanzado(vel) { if (vel > GENIO.lanzado) this.cuenta('lanzamiento'); } // vel: metros por segundo, de verdad
  empujado(dt, toca) { // toca: ¿una mano lo está tocando ahora?
    this.toco = toca ? 0 : this.toco + dt; const { yo } = this, si = yo.estado === 'depie' ? yo.corrido > GENIO.empujon && this.toco < .15 : yo.estado === 'suelto' && yo.reloj < .1 && this.toco < .3;
    if (si && this.quieto > GENIO.separa) this.cuenta('empujon'); this.quieto = si ? 0 : this.quieto + dt;
  }
  explota() { // junta fuerza y se pone rojo en cuanto está de pie (rabia.transforma)
    const { yo, vida, rabia } = this; this.n.empujon = this.n.lanzamiento = 0; this.humor = null; this.furia = true; this.mano = null; if (yo.estado === 'depie') vida.cancelar(); vida.piensa = .2; rabia.bufa = 0; rabia.fase = 'parado'; rabia.cara = 'rabia'; yo.enojo = 1; this.suena('rabia');
  }
  amigable() { this.humor = 'alegre'; this.falta = GENIO.alegre; this.rabia.bufa = 0; this.rabia.cara = 'feliz'; this.yo.saludo = 2.2; } // se le pasó: sonríe y saluda
  // ---- la mano que le ofrecen: abierta, quieta, cerca y con los dedos hacia él. m: lo que se sabe de esa mano (cuarto.js); punta y muneca, en alturas de humanito
  ofrecen(m, dt, punta, muneca, S) {
    const { yo } = this, r = yo.raiz, mia = this.mano === m; if (!punta || !this.espera && !mia) { m.ofrece = 0; if (mia && !punta) this.falto(dt); return; }
    const d = hyp(punta, r), h = punta.y - r.y, f = v.copy(punta).sub(muneca), l = f.length(); f.y = 0; const plano = f.length() / l, hacia = w.set(r.x - muneca.x, 0, r.z - muneca.z).normalize().dot(f.normalize()), cerca = d < Math.max(Math.min(1.7, 1.1 / S), .5 / S) && h > .02 && h < Math.max(1.15, .28 / S);
    if (mia) { if (cerca && m.vel < 1.4) { this.perdida = 0; this.pone(punta); } else this.falto(dt); return; } // ya se la está dando: puede cerrar los dedos o moverla un poco
    const si = cerca && !this.mano && !m.tiene && !m.menu && !m.pinza && !m.puno && m.abre > 1.5 && m.junta > .035 && m.vel < .3 && plano > .55 && hacia > .8; m.ofrece = si ? (m.ofrece ?? 0) + dt : Math.max(0, (m.ofrece ?? 0) - dt * 3); if (m.ofrece > GENIO.ofrece) this.recibe(m, punta);
  }
  recibe(m, punta) { this.mano = m; this.punta = V(); this.perdida = 0; this.pone(punta); this.vida.piensa = 0; }
  pone(punta) { this.punta.copy(punta); }
  falto(dt) { if ((this.perdida += dt) > GENIO.pierde) this.mano = null; }
  // ---- le da la mano: camina hasta ella, la toma, la mueven y se le pasa
  *saludar() {
    const { yo, vida, rabia } = this, sitio = { x: -.085, z: .265 }, cerca = () => hyp(this.punta, yo.raiz) < .36, meta = V(), sube = k => meta.copy(this.punta).setY(Math.min(yo.raiz.y + .82, Math.max(yo.raiz.y + .2, this.punta.y)) + k); this.fase = 'va'; rabia.da = true; try {
      for (let i = 0; i < 6 && this.mano; i++) {
        this.fase = 'va'; if (!(yield* vida.ir(() => { if (!this.mano) return null; yo.mira = this.punta; return vida.parado(this.punta, sitio); }, false, 7))) { if (!this.mano) return; break; }
        this.fase = 'toma'; let t = 0, junto = false; while (this.mano && cerca() && t < 4 && !junto) { yo.mira = this.punta; yo.alcanzar('D', sube(0)); yo.cierra.D = .1; t += yield; junto = t > .35 && yo.agarre('D').distanceTo(this.punta) < .13; }
        if (!junto) { yo.alcanzar('D', null); if (t >= 4) vida.decir('mano', 2); continue; } // la movió o está muy alta: vuelve a acercarse
        this.fase = 'aprieta'; this.suena('apreton'); yo.mira = vida.ojos; t = 0; while (this.mano && t < GENIO.aprieta && hyp(this.punta, yo.raiz) < .5) { const k = Math.min(1, t * 4) * Math.min(1, (GENIO.aprieta - t) * 4); yo.alcanzar('D', sube(Math.sin(t * 13) * .045 * k)); yo.cierra.D = Math.min(.8, .1 + t * 4); t += yield; }
        if (t > GENIO.aprieta * .5) return void this.paz(); yo.alcanzar('D', null);
      }
    } finally { const bien = !this.furia; this.fase = 'nada'; rabia.da = false; yo.alcanzar('D', null); yo.cierra.D = 0; if (this.mano) this.mano.descansa = .8; this.mano = null; if (bien) vida.piensa = .6; }
  }
  paz() { this.furia = false; this.rabia.calmar(); this.humor = 'alegre'; this.falta = GENIO.alegre + 1.2; this.yo.saludo = 2.6; this.n.empujon = this.n.lanzamiento = 0; this.calma = 0; } // vuelve a la normalidad, feliz
  // ---- cada cuadro
  cuadro(dt) {
    const { yo, vida, rabia } = this; this.t += dt; if (this.antes !== this.activo) { this.antes = this.activo; this.partir(); } if (!this.activo) return;
    if (this.furia) { if (!rabia.activa) { this.furia = false; return; } if (rabia.fase === 'furia' && this.fase !== 'aprieta') vida.decir('mano', .4); return; } // sobre su cabeza se ve una mano: eso es lo que hay que darle
    const libre = yo.estado === 'depie' && !yo.agarres.size; if (libre && (this.calma += dt) > GENIO.olvida) this.n.empujon = this.n.lanzamiento = 0;
    if (this.humor === 'molesto') { yo.saludo = Math.min(yo.saludo || .0001, .0001); const mimos = vida.cariño > .5 || vida.comidas > this.comidas; if (mimos) this.n.empujon = this.n.lanzamiento = 0; if (libre && ((this.falta -= dt) <= 0 || mimos)) this.amigable(); } // con cariño o comida se le pasa antes
    else if (this.humor === 'alegre' && (this.falta -= dt) <= 0) { this.humor = null; rabia.sereno(); } this.comidas = vida.comidas;
  }
}
