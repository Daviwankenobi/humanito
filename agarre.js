// Cuándo una mano quiere tomar de verdad, cuánto puede empujar y con cuánta fuerza puede lanzarlo. Todo en metros y segundos reales.
// Existe por esto (25/12): al mover la mano rápido, el visor creía ver una pinza; el rayo lo tomaba de lejos y salía volando a 8,5 m/s.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), v1 = V();
export const LIM = {
  rapida: .8, // más rápido que esto, juntar los dedos o cerrar la mano no toma nada
  pinza: .03, // la pinza de cerca tiene que durar esto; así un parpadeo del visor no cuenta
  lejos: { vel: .45, quieta: .2, apunta: .2, pinza: .12 }, // tomar de lejos: mano lenta, apuntándole desde antes y pinza sostenida
  cierra: { abre: 1.6, baja: .16, en: .45, cerca: .045 }, // mano completa: se cerró hace un instante alrededor de algo que está junto a la palma. No hace falta llegar a puño
  salto: { vel: 4, lejos: .04, dura: .15 }, // la palma aparece de golpe a más de 4 cm: es un salto del visor, y por un instante esa mano no empuja. Mide las dos cosas: con solo la rapidez también frenaba empujones de verdad
  suelta: .03, // la mano tiene que estar abierta esto para soltar
  lanza: { minimo: .9, tope: 3.4, dura: .3 }, // menos que «minimo» cae solo; el tope baja con su tamaño; si lo tuviste menos de «dura», no se lanza
  empuja: u => Math.min(1.2, 2.4 * u), atrasa: .07 }; // rapidez máxima con que los dedos lo empujan (u: su tamaño). Si la mano va más rápido, pasa sin pegarle

// se llama en cada cuadro, después de medir la mano
export const sentir = (m, dt, cercaPalma) => {
  m.lenta = m.vel < LIM.lejos.vel ? (m.lenta ?? 0) + dt : 0; const c = LIM.cierra, l = m.nueva || !m.abres ? m.abres = [] : m.abres; for (const x of l) x[1] += dt; while (l.length && l[0][1] > c.en) l.shift(); l.push([m.abre, 0]);
  return !m.tiene && !m.menu && m.vel < LIM.rapida && m.abre < c.abre && l.some(x => x[0] - m.abre > c.baja) && cercaPalma() < c.cerca; // ¿se está cerrando alrededor de él o de una cosa?
};
// lo que lleva apuntándole a lo mismo: apuntar suma, dejar de apuntar resta
export const apuntar = (m, q, dt) => { if (q && q !== m.blanco) { m.blanco = q; m.fijo = 0; } m.fijo = Math.max(0, Math.min(.4, (m.fijo ?? 0) + (q ? dt : -2 * dt))); };
export const puedeLejos = m => m.nuevo === 'pinza' && m.desde >= LIM.lejos.pinza && m.lenta >= LIM.lejos.quieta && m.fijo >= LIM.lejos.apunta;
// la velocidad al soltar: el mejor promedio de tres cuadros seguidos, para que un salto del seguimiento no lo dispare
export const pico = h => { const o = V(); if (h.length < 3) return o; for (let i = 2; i < h.length; i++) { v1.copy(h[i]).add(h[i - 1]).add(h[i - 2]).divideScalar(3); if (v1.lengthSq() > o.lengthSq()) o.copy(v1); } return o; };
export const topeLanzar = S => LIM.lanza.tope * Math.sqrt(Math.min(1, S / .44));
