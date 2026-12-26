// Con qué lo empujas: tu mano entera, hueso por hueso (palma, dorso, costado y todo el largo de los dedos). Antes eran 9 bolas sueltas y él se colaba entre ellas.
// Los límites de siempre siguen en agarre.js: hay una rapidez máxima de empuje, y si la mano va más rápido pasa de largo sin pegarle.
import * as THREE from 'three';
import { NORMAL } from './mano.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Y = V(0, 1, 0), v1 = V(), v2 = V(), v3 = V(), q1 = new THREE.Quaternion();
const CUATRO = ['index-finger', 'middle-finger', 'ring-finger', 'pinky-finger'];
// cada tramo: desde qué punto, hasta cuál, y su radio en metros en una mano normal. dedo: se apaga con la mano cerrada, para no apretarlo contra la palma
export const TRAMOS = [
  { de: 'wrist', a: 'middle-finger-metacarpal', r: .022 },
  ...CUATRO.map((d, i) => ({ de: d + '-metacarpal', a: d + '-phalanx-proximal', r: [.0155, .016, .015, .014][i] })),
  ...CUATRO.map((d, i) => ({ de: d + '-phalanx-proximal', a: d + '-phalanx-intermediate', r: [.011, .0115, .0105, .0095][i] })),
  ...CUATRO.map((d, i) => ({ de: d + '-phalanx-intermediate', a: d + '-tip', r: [.0095, .0095, .009, .0085][i], dedo: true })),
  { de: 'thumb-metacarpal', a: 'thumb-phalanx-proximal', r: .0145 },
  { de: 'thumb-phalanx-proximal', a: 'thumb-tip', r: .0105, dedo: true }];
export const LIM = { cerrada: 1.5, abierta: 1.6, aire: .004, // con la mano más cerrada que esto los dedos no empujan, solo el puño; aire: metros libres que necesita para aparecer
  apretado: { vel: 1.5, sube: .25, descansa: .35 } }; // ningún empujón pasa de 1,2 m/s: si de golpe va más rápido, está apretado entre tu mano y el piso (o tus dos manos). Se frena y la mano lo suelta un instante

// ¿esta cercanía es del dorso o del canto? Ahí no es cariño: lo empuja aunque vayas despacio. o: el punto de la mano; c: lo más cerca de él; lado: a lo ancho de la palma
export const empujaDespacio = (o, c, normal, lado) => { v1.subVectors(c, o); const l = v1.length(); if (l < 1e-6) return false; v1.divideScalar(l); return v1.dot(normal) < -.35 || Math.abs(v1.dot(lado)) > .7; };
// antes y después de cada paso de la física
const rapidez = h => { let v = 0; for (const n of ['cadera', 'pecho', 'cabeza']) { const u = h.p[n].b.linvel(); v = Math.max(v, Math.hypot(u.x, u.y, u.z)); } return v; };
export const antesDe = h => { h.iba = h.sereno || h.estado === 'tomado' ? -1 : rapidez(h); };
export const despuesDe = (h, manos, S) => {
  if (!(h.iba >= 0) || h.estado === 'tomado' || !manos.some(m => m.empuje.activa)) return false; const L = LIM.apretado, v = rapidez(h) * S, iba = h.iba * S; if (v < L.vel || v < iba + L.sube) return false;
  const tocan = manos.filter(m => m.empuje.toca(p => h.masCercano(p), S, .03)); if (!tocan.length) return false; h.frenar(Math.max(iba, L.vel * .5) / S); for (const m of tocan) m.empuje.descansar(); return true;
};

export class Empuje {
  constructor({ RAPIER, mundo, grupo, cuerpos, punto }) { // cuerpos: el grupo que mira si él está ahí; punto(m, nombre, v): dónde está ese punto de la mano, en metros
    Object.assign(this, { RAPIER, mundo, cuerpos, punto, pausa: 0 }); this.forma = new RAPIER.Capsule(.01, .01);
    this.tramos = TRAMOS.map((t, i) => { const b = mundo.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -50 - i, 0)), c = mundo.createCollider(RAPIER.ColliderDesc.capsule(.01, .01).setCollisionGroups(grupo).setFriction(.6), b); c.setEnabled(false); return { t, b, c, on: false, r: t.r, p: [V(), V()], de: [V(), V()], va: [V(), V()], a: V() /* su centro */, q: new THREE.Quaternion(), dir: V(0, 1, 0) }; });
  }
  get activa() { return this.tramos.some(x => x.on); }
  descansar() { this.pausa = LIM.apretado.descansa; for (const x of this.tramos) this.apagar(x); }
  apagar(x) { if (x.on) { x.c.setEnabled(false); x.on = false; } }
  // hay: esta mano puede empujar ahora. S: su tamaño. paso: lo más que avanza en este cuadro. atrasa: cuánto puede quedarse atrás antes de pasar de largo. Todo en alturas de humanito, menos los radios
  cuadro(dt, m, hay, S, paso, atrasa, rapida) {
    this.pausa = Math.max(0, this.pausa - dt); if (!hay || this.pausa) { this.dedos = false; for (const x of this.tramos) this.apagar(x); return; }
    this.dedos = m.abre > (this.dedos ? LIM.cerrada : LIM.abierta); const j = m.mano.joints;
    for (const x of this.tramos) {
      const { t } = x; if (t.dedo && !this.dedos) { this.apagar(x); continue; } this.punto(m, t.de, x.p[0]).divideScalar(S); this.punto(m, t.a, x.p[1]).divideScalar(S); if (!isFinite(x.p[0].x + x.p[0].y + x.p[0].z + x.p[1].x + x.p[1].y + x.p[1].z)) { this.apagar(x); continue; }
      if (x.on && !m.nueva) { let lejos = false; for (let i = 0; i < 2; i++) { v1.copy(x.p[i]).sub(x.de[i]); const l = v1.length(); if (l > atrasa + paso) { lejos = true; break; } x.va[i].copy(x.p[i]); if (l > paso) x.va[i].copy(x.de[i]).addScaledVector(v1, paso / l); } if (!lejos) { x.a.addVectors(x.va[0], x.va[1]).multiplyScalar(.5); continue; } this.apagar(x); continue; } // empuja hasta cierta rapidez; si la mano va más rápido, pasa de largo sin pegarle
      this.apagar(x); if (rapida) continue; // nunca aparece dentro de él: eso también lo disparaba
      const g = n => Math.min(1.4, Math.max(.6, (j[n]?.jointRadius || NORMAL[n][0] / 1000) * 1000 / NORMAL[n][0])); x.r = t.r * (g(t.de) + g(t.a)) / 2; // el grosor de esta persona
      v1.subVectors(x.p[1], x.p[0]); const l = v1.length(); if (l < 1e-5) continue; x.dir.copy(v1).divideScalar(l); x.q.setFromUnitVectors(Y, x.dir); x.a.addVectors(x.p[0], x.p[1]).multiplyScalar(.5);
      this.forma.halfHeight = l / 2; this.forma.radius = (x.r + LIM.aire) / S; if (this.mundo.intersectionWithShape(x.a, x.q, this.forma, undefined, this.cuerpos)) continue;
      for (let i = 0; i < 2; i++) { x.va[i].copy(x.p[i]); x.de[i].copy(x.p[i]); } x.b.setTranslation(x.a, true); x.b.setRotation(x.q, true); x.c.setHalfHeight(l / 2); x.c.setRadius(x.r / S); x.c.setEnabled(true); x.on = true;
    }
  }
  // en cada paso de la física avanza una parte. Gira sin rodar sobre sí mismo: si rodara, el roce lo lanzaría
  paso(f) { for (const x of this.tramos) if (x.on) { v1.lerpVectors(x.de[0], x.va[0], f); v2.lerpVectors(x.de[1], x.va[1], f); v3.subVectors(v2, v1); const l = v3.length(); if (l > 1e-5) { v3.divideScalar(l); x.q.premultiply(q1.setFromUnitVectors(x.dir, v3)).normalize(); x.dir.copy(v3); } x.b.setNextKinematicTranslation(v1.add(v2).multiplyScalar(.5)); x.b.setNextKinematicRotation(x.q); } }
  fin() { for (const x of this.tramos) if (x.on) { x.de[0].copy(x.va[0]); x.de[1].copy(x.va[1]); } }
  // lo más cerca que está de un punto, descontando el grosor de la mano
  hasta(p, S) { let d = 9; for (const x of this.tramos) if (x.on) { v1.subVectors(x.va[1], x.va[0]); const k = Math.max(0, Math.min(1, v2.subVectors(p, x.va[0]).dot(v1) / Math.max(1e-9, v1.lengthSq()))); d = Math.min(d, v2.copy(x.va[0]).addScaledVector(v1, k).distanceTo(p) - x.r / S); } return d; }
  // ¿está tocando a alguien? masCercano(p): distancia de ese punto a él
  toca(masCercano, S, aire) { return this.tramos.some(x => x.on && [x.va[0], x.a, x.va[1]].some(p => (masCercano(p)?.d ?? 9) * S < x.r + aire)); }
}
