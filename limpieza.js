// Módulo 2: lo que se recoge, las herramientas, las moscas, la nube, el sol y los brillos. Las formas y los lugares son los de la imagen aprobada, con menos triángulos.
// En el visor manda la cantidad de dibujos: toda la ropa es uno, toda la basura es otro, y cada herramienta es una sola malla. En los cuadro() no se crea nada: la basura de memoria da tirones.
import * as THREE from 'three';
import { Junta, M4, V, PIEZA, azar, caja, cojin, material, nuevoU, malla } from './pieza.js';

// el material de los objetos: la misma lámina de la pieza, con sus propios números y sin mugre. Se hace al pedirlo, porque necesita la lámina
const limpio = () => Object.assign(nuevoU(), { uSucio: { value: 0 }, uTorc: { value: 0 } });
const MAT = new Map(), mat = (roughness = .8) => { if (!MAT.has(roughness)) MAT.set(roughness, material(limpio(), { side: THREE.DoubleSide, roughness })); return MAT.get(roughness); };
const cil = (a, b, h, n = 16, abierto = false) => new THREE.CylinderGeometry(a, b, h, n, 1, abierto), bola = (r, n = 10, m = 8, ...t) => new THREE.SphereGeometry(r, n, m, ...t), aro = (R, r, n = 6, m = 18, arco) => new THREE.TorusGeometry(R, r, n, m, arco);
const tubo = (pts, r, n = 12, m = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r, m);
// deja la geometría con la base en y = 0 y centrada; corrido: cuánto se movió, para no cambiar su lugar
const centrar = g => { g.computeBoundingBox(); const b = g.boundingBox, c = b.getCenter(V()), t = b.getSize(V()), corrido = V(c.x, b.min.y, c.z); g.translate(-corrido.x, -corrido.y, -corrido.z); g.computeBoundingBox(); g.computeBoundingSphere(); return { medio: [t.x / 2, t.y / 2, t.z / 2], corrido }; };
const pieza = (g, m) => { const d = centrar(g), o = malla(g, m); o.userData.medio = d.medio; o.userData.corrido = d.corrido; return o; };

// ---- la ropa tirada
const polera = (c, s) => J => { J.pon(cojin(.24, .055, .27, { arruga: .008, s, exp: .3, n: 18 }), c, M4(0, .026, 0)); J.pon(cojin(.17, .045, .11, { arruga: .007, s: s + 2, n: 14 }), c, M4(.15, .022, -.085, 0, -.55)); J.pon(cojin(.17, .045, .11, { arruga: .007, s: s + 4, n: 14 }), c, M4(-.15, .022, -.085, 0, .75)); J.pon(aro(.045, .011, 6, 16), c, M4(0, .05, -.105, Math.PI / 2 - .3)); };
const pantalon = (c, s) => J => { J.pon(cojin(.23, .06, .15, { arruga: .007, s, exp: .3, n: 16 }), c, M4(0, .028, -.12)); J.pon(cojin(.115, .055, .32, { arruga: .009, s: s + 1, exp: .3, n: 16 }), c, M4(.075, .026, .07, 0, .25)); J.pon(cojin(.115, .055, .3, { arruga: .009, s: s + 3, exp: .3, n: 16 }), c, M4(-.085, .026, .05, 0, -.45)); };
const calcetin = c => J => { J.pon(cojin(.062, .04, .13, { arruga: .003, s: 2, n: 12 }), c, M4(0, .02, 0)); J.pon(cojin(.062, .04, .1, { arruga: .003, s: 5, n: 12 }), c, M4(.025, .02, .065, 0, 1.1)); J.pon(cojin(.068, .044, .035, { exp: .25, n: 12 }), '#fff7e6', M4(0, .021, -.062)); };

// ---- la basura
const lata = (dib, acostada) => J => { const g = M4(0, 0, 0, 0, 0, acostada ? Math.PI / 2 : 0), pon = (f, c, y, o) => J.pon(f, c, g.clone().multiply(M4(0, y, 0)), o); pon(cil(.034, .034, .1, 16, true), '#ffffff', 0, { dib }); pon(cil(.028, .034, .008, 16), '#c9ced6', .054); pon(cil(.034, .028, .008, 16), '#c9ced6', -.054); };
const papel = (r, s) => J => { const g = new THREE.IcosahedronGeometry(r, 2), p = g.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + .2 * Math.sin(v.x * 95 + s) * Math.cos(v.y * 88 + s * 2) + .13 * Math.sin(v.z * 130 + s); p.setXYZ(i, v.x * k, v.y * k, v.z * k); } g.computeVertexNormals(); J.pon(g, '#f1ecdf', M4(0, r * .85, 0)); };
const pizza = J => { const c = '#c79a63'; J.pon(caja(.42, .012, .42, .005), c, M4(0, .008, 0)); for (const s of [-1, 1]) { J.pon(caja(.42, .05, .012, .004), c, M4(0, .03, s * .21)); J.pon(caja(.012, .05, .42, .004), c, M4(s * .21, .03, 0)); }
  const f = new THREE.Shape(); f.moveTo(0, 0); f.lineTo(.175, -.062); f.quadraticCurveTo(.2, 0, .175, .062); f.closePath();
  for (const [ang, x, z] of [[.4, 0, 0], [1.35, -.01, -.01], [3.5, -.02, .02]]) { const t = M4(x, .018, z, 0, ang), pon = (g, c, m) => J.pon(g, c, t.clone().multiply(m)); pon(new THREE.ExtrudeGeometry(f, { depth: .012, bevelThickness: .004, bevelSize: .004, bevelSegments: 1, curveSegments: 5 }), '#ffc64f', M4(0, 0, 0, -Math.PI / 2)); pon(new THREE.CapsuleGeometry(.014, .11, 3, 8), '#c57a35', M4(.183, .012, 0, Math.PI / 2)); for (const [a, b] of [[.13, .025], [.14, -.03], [.08, 0]]) pon(cil(.018, .018, .006, 10), '#c23a2c', M4(a, .018, b)); } };
const tapa = J => J.pon(caja(.42, .012, .42, .005), '#d9ad74', M4(0, .006, .21)); // la tapa de la pizza, aparte: así él la cierra antes de llevársela
const papas = J => { J.pon(cojin(.2, .09, .27, { arruga: .007, s: 6, exp: .3, n: 20 }), '#ffffff', M4(0, .045, 0), { dib: 'papas' }); };
const sueltas = J => { for (const [x, z, r] of [[.02, .19, .3], [-.05, .22, 1.2], [.08, .24, 2.1], [-.1, .17, .7]]) J.pon(bola(.032, 9, 3, 0, 6.3, 0, .9), '#f5c659', M4(x, -.012, z, .2, r, .25)); };
const vaso = J => { J.pon(cil(.045, .033, .13), '#f6efe0'); J.pon(cil(.0465, .042, .05, 16, true), '#dd5a45'); J.pon(cil(.049, .049, .012), '#ffffff', M4(0, .068, 0)); J.pon(cil(.005, .005, .13, 6), '#35a0c8', M4(.012, .12, 0, 0, 0, -.16)); };
const platano = J => { const g = tubo([V(0, .06, 0), V(.05, .062, 0), V(.1, .03, 0), V(.15, .006, 0)], .017, 10, 7), p = g.attributes.position; for (let j = 0; j < p.count; j++) p.setY(j, Math.max(.003, p.getY(j))); g.scale(1, .8, 1.3); g.computeVertexNormals(); for (let i = 0; i < 4; i++) J.pon(g, '#f2c93c', M4(0, 0, 0, 0, i * 1.57 + .3)); J.pon(cil(.009, .016, .05, 8), '#8a6a24', M4(0, .075, 0)); };
const corazon = J => { J.pon(new THREE.LatheGeometry([[.001, 0], [.026, .004], [.03, .016], [.014, .035], [.013, .05], [.03, .07], [.026, .082], [.001, .078]].map(p => new THREE.Vector2(...p)), 14), '#f0dfae'); J.pon(bola(.029, 12, 4, 0, 6.3, 0, .8), '#c8372d', M4(0, .058, 0)); J.pon(cil(.003, .003, .03, 6), '#5a3a1c', M4(0, .097, 0, 0, 0, .3)); };

// ---- las listas: dónde queda cada cosa. y: la base. r: lo que ocupa en el piso. inclina: [x, z] si está ladeada. cama: está sobre la cama (no se ve mientras él duerme)
const cosa = (id, forma, x, z, giro = 0, y = .014, mas = {}) => { let base = null; const geo = () => { if (!base) { const J = new Junta(); forma(J); const g = J.geo(); base = { g, ...centrar(g) }; } return base; }, { medio, corrido } = geo();
  const c = Math.cos(giro), s = Math.sin(giro); return { id, x: x + corrido.x * c + corrido.z * s, y, z: z - corrido.x * s + corrido.z * c, giro, r: Math.max(medio[0], medio[2]), ...mas, hacer: () => { const o = malla(geo().g.clone(), mat()); o.userData.medio = medio; return o; } }; };
export const ROPA = [
  cosa('polera-roja', polera('#c8452f', 1), -.95, .1, .5), cosa('pantalon-azul', pantalon('#2f5d8c', 2), -.35, .72, -.7), cosa('polera-amarilla', polera('#e0a83c', 5), .72, .62, -1), cosa('calcetin-verde', calcetin('#5b9a6b'), .28, .22, .9), cosa('calcetin-verde-2', calcetin('#5b9a6b'), .5, .02, 2.4),
  cosa('polera-verde', polera('#5a8f66', 8), -1.25, .72, 2.2), cosa('pantalon-morado', pantalon('#6a5a8c', 4), 1.12, -.02, .5), cosa('calcetin-rojo', calcetin('#dd5a45'), -.62, .42, .2),
  cosa('polera-cama', polera('#7d8fb8', 9), -1.35, -.5, .3, PIEZA.cama.alto + .029, { cama: true, inclina: [0, .08] }), cosa('pantalon-cama', pantalon('#8a5a3c', 6), -.75, -.4, 1.5, PIEZA.cama.alto - .006, { cama: true, inclina: [.35, 0] })];
const VEL = PIEZA.velador.alto; // lo que está sobre el velador
export const BASURA = [
  cosa('pizza', pizza, .05, .5, .35, .014, { tapa, bisagra: [0, .054, -.21], abre: 1.62 }), cosa('lata-roja', lata('lataR', true), -.18, .15, .6), cosa('lata-azul', lata('lataA'), .52, .36), cosa('lata-verde', lata('lataV', true), .95, .4, 2), cosa('papel-1', papel(.05, 1), -.6, .85), cosa('papel-2', papel(.042, 4), .75, .95), cosa('papel-3', papel(.046, 7), 1.25, .55),
  cosa('papel-4', papel(.04, 9), -.15, -.18), cosa('papas', papas, -1.05, .55, .7), cosa('papas-sueltas', sueltas, -1.05, .55, .7), cosa('vaso', vaso, .3, -.12), cosa('platano', platano, -.42, .42, .4), cosa('manzana', corazon, .28, .95), cosa('vaso-velador', vaso, .01, -.88, 0, VEL), cosa('papel-velador', papel(.036, 3), .18, -.84, 0, VEL)];

// ---- todas las cosas de una lista en un solo dibujo
export class Regadas {
  constructor(lista) {
    const tapas = lista.filter(d => d.tapa).map(d => { const J = new Junta(); d.tapa(J); return J.geo(); }), gs = [...lista.map(d => d.hacer().geometry), ...tapas], suma = f => gs.reduce((s, g) => s + f(g), 0), l = this.g = new THREE.BatchedMesh(gs.length, suma(g => g.attributes.position.count), suma(g => g.index.count), mat());
    l.castShadow = l.receiveShadow = true; l.frustumCulled = l.perObjectFrustumCulled = l.sortObjects = false; this.lista = lista; this.cosas = new Map(lista.map((d, i) => [d.id, { d, n: l.addInstance(l.addGeometry(gs[i])), visto: true }])); lista.filter(d => d.tapa).forEach((d, i) => Object.assign(this.cosas.get(d.id), { tapa: l.addInstance(l.addGeometry(tapas[i])), ang: d.abre })); gs.forEach(g => g.dispose());
    Object.assign(this, { van: lista.length, M: new THREE.Matrix4(), T: new THREE.Matrix4(), Q: new THREE.Quaternion(), P: V(), E: new THREE.Euler(), UNO: V(1, 1, 1) }); this.reponer();
  }
  mover(id, posicion, quaternion, tam = 1) { const c = this.cosas.get(id); this.g.setMatrixAt(c.n, this.M.compose(posicion, quaternion, this.UNO.setScalar(tam))); if (c.tapa !== undefined) this.g.setMatrixAt(c.tapa, this.M.multiply(this.T.makeRotationX(-c.ang).setPosition(...c.d.bisagra))); }
  cerrar(id, k) { const c = this.cosas.get(id); if (c.tapa !== undefined) c.ang = c.d.abre * (1 - k); } // la tapa, de abierta (0) a cerrada (1); se ve en el mover() siguiente
  ver(id, si) { const c = this.cosas.get(id); if (c.visto === si) return; c.visto = si; this.g.setVisibleAt(c.n, si); if (c.tapa !== undefined) this.g.setVisibleAt(c.tapa, si); this.van += si ? 1 : -1; this.g.visible = this.van > 0; }
  reponer() { for (const d of this.lista) { this.cerrar(d.id, 0); const [rx, rz] = d.inclina ?? [0, 0]; this.mover(d.id, this.P.set(d.x, d.y, d.z), this.Q.setFromEuler(this.E.set(rx, d.giro, rz))); this.ver(d.id, true); } }
}

// ---- las herramientas
// canasto: los calados son de verdad (franjas y parantes). La ropa de adentro va en la misma malla: hundida en el fondo hasta que se llena
export const canasto = (lleno = 0) => {
  const U = limpio(), J = new Junta(), celeste = '#46b8e8', oscuro = '#2b93c4', radio = y => .155 + .045 * (y - .005) / .24;
  const franja = (y0, y1) => J.pon(cil(radio(y1), radio(y0), y1 - y0, 52, true), celeste, M4(0, (y0 + y1) / 2, 0));
  const alto = v => .245 - v * .24 / 256; franja(alto(256), alto(216)); franja(alto(170), alto(148)); franja(alto(102), alto(80)); franja(alto(34), alto(0));
  for (const [a, b] of [[216, 170], [148, 102], [80, 34]]) for (let i = 0; i < 26; i++) { const y0 = alto(a), y1 = alto(b), t = i / 26 * Math.PI * 2; J.pon(new THREE.CylinderGeometry(radio(y1), radio(y0), y1 - y0, 1, 1, true, t, Math.PI / 26), celeste, M4(0, (y0 + y1) / 2, 0)); }
  J.pon(cil(.155, .15, .014, 28), celeste, M4(0, .008, 0)); J.pon(aro(.202, .014, 8, 36), oscuro, M4(0, .247, 0, Math.PI / 2)); for (const s of [-1, 1]) J.pon(aro(.05, .012, 6, 12, Math.PI), oscuro, M4(s * .212, .235, 0, Math.PI, Math.PI / 2));
  for (const [c, r, s, x, y, z] of [['#dd5a45', .11, 1, -.04, .12, .03], ['#35618a', .12, 3, .06, .1, -.03], ['#ffcf4a', .1, 5, .02, .16, .05], ['#5b9a6b', .11, 7, -.07, .18, -.03], ['#7b5ea7', .1, 9, .07, .2, .02], ['#f6efe0', .09, 11, -.02, .235, .02]]) J.pon(cojin(r * 2, r * 1.15, r * 1.7, { arruga: r * .13, s, n: 14 }), c, M4(x, y, z, .2 * Math.sin(s), s, .25 * Math.cos(s)), { torc: new THREE.Matrix4().makeScale(.001, .001, .001).setPosition(x * .3, .02, z * .3) });
  const o = pieza(J.geo(), material(U, { side: THREE.DoubleSide, roughness: .5 })); o.userData.mango = V(.215, .26, 0); o.userData.llenar = k => U.uTorc.value = 1 - Math.min(1, Math.max(0, k)); o.userData.llenar(lleno); return o; };

const NEGRO = '#23262e';
export const bolsa = (llena = 1) => { const J = new Junta(), g = new THREE.SphereGeometry(1, 34, 18), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), t = (y + 1) / 2; let r = Math.sqrt(Math.max(0, 1 - y * y)) ** .7 * (.17 + .05 * llena) * (t > .68 ? Math.max(.34, 1 - (t - .68) * 3.4) : 1); r *= 1 + (.05 + .09 * Math.max(0, t - .45)) * Math.sin(a * 13 + 2 * Math.sin(t * 7)) + .035 * Math.sin(a * 5 + t * 9); if (t > .94) r = .055 + .02 * Math.sin(a * 13); p.setXYZ(i, Math.cos(a) * r, t * .4, Math.sin(a) * r); }
  g.computeVertexNormals(); J.pon(g, NEGRO);
  { const q = new THREE.CylinderGeometry(.115, .05, .1, 44, 2, true), w = q.attributes.position; for (let i = 0; i < w.count; i++) { const a = Math.atan2(w.getZ(i), w.getX(i)), k = 1 + .16 * Math.sin(a * 11) * (w.getY(i) / .1 + .5); w.setX(i, w.getX(i) * k); w.setZ(i, w.getZ(i) * k); } q.computeVertexNormals(); J.pon(q, NEGRO, M4(0, .415, 0)); }
  J.pon(aro(.056, .012, 6, 20), '#ffcf4a', M4(0, .372, 0, Math.PI / 2)); J.pon(new THREE.CircleGeometry(.063, 20), NEGRO, M4(0, .3865, 0, -Math.PI / 2)); /* tapa: desde arriba asomaba el elástico */ const o = pieza(J.geo(), mat(.3)); o.userData.mango = V(0, .4, 0); return o; };

export const bolsaAbierta = () => { const J = new Junta(), pts = [[.001, .004], [.12, .006], [.17, .05], [.185, .13], [.175, .22], [.165, .29], [.185, .335], [.2, .345], [.19, .33], [.16, .28], [.15, .2], [.001, .17]].map(p => new THREE.Vector2(...p)), g = new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(26), 44), q = g.attributes.position;
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), a = Math.atan2(z, x), k = 1 + (.03 + .05 * y / .34) * Math.sin(a * 11 + 2 * Math.sin(y * 20)) + .04 * Math.sin(a * 3 + y * 8); q.setXYZ(i, x * k, y + (y > .3 ? .014 * Math.sin(a * 5) : 0), z * k); }
  g.computeVertexNormals(); J.pon(g, NEGRO); const o = pieza(J.geo(), mat(.3)); o.userData.mango = V(.19, .34, 0); return o; };

// la boca en el piso, hacia +z, y el tubo aparte, para que se incline al empujarla. userData.inclina(k): cuánto se echa hacia atrás el tubo; userData.asa(b, k, o): dónde va la mano, b más abajo del mango
export const aspiradora = (inc = .1) => { const B = new Junta(), J = new Junta(), rojo = '#dd4b39', gris = '#2b2f3a', metal = '#cfd6df', G = new THREE.Group(), LARGO = .72, y0 = .03;
  B.pon(caja(.27, .05, .12, .022), rojo, M4(0, .03, 0)); B.pon(caja(.27, .018, .035, .008), gris, M4(0, .013, .062)); B.pon(bola(.027), rojo, M4(0, .055, -.005));
  J.pon(cil(.017, .017, .628, 10), metal, M4(0, .354, 0)); J.pon(cil(.062, .056, .19, 20), rojo, M4(0, .26, .035)); J.pon(cil(.052, .052, .1, 20), '#9fe0f5', M4(0, .4, .035)); /* el depósito va sin transparencia: sería otro dibujo */ J.pon(bola(.0535, 20, 6, 0, 6.3, 0, 1.57), gris, M4(0, .45, .035)); J.pon(new THREE.CapsuleGeometry(.022, .11, 4, 10), gris, M4(0, .72, -.02, -.35)); J.pon(cil(.02, .02, .008, 12), '#ffcf4a', M4(0, .27, .097, Math.PI / 2));
  const tubo = malla(J.geo(), mat(.35)); tubo.position.y = y0; G.add(malla(B.geo(), mat(.35)), tubo); const U = G.userData; U.alto = y0; U.largo = LARGO; U.inclina = k => { U.inc = k; tubo.rotation.x = -k; }; U.asa = (b, k, o) => o.set(0, y0 + (LARGO - b) * Math.cos(k), -(LARGO - b) * Math.sin(k)); U.llenar = () => { }; U.inclina(inc); U.medio = [.135, .4, .08]; return G; };

export const plumero = () => { const J = new Junta(), C = ['#ff7eb0', '#ffa0c6', '#ff96bd'], N = 56, plumon = bola(.027, 7, 5); plumon.scale(.8, 1.5, .8);
  J.pon(cil(.012, .015, .2, 10), '#e9a13b', M4(0, -.1, 0)); J.pon(bola(.018), '#dd5a45', M4(0, -.2, 0));
  for (let i = 0; i < N; i++) { const t = i / N, a = i * 2.4, r = .062 * Math.sin(Math.PI * (.12 + t * .82)); J.pon(plumon, C[i % 3], M4(Math.cos(a) * r, t * .19, Math.sin(a) * r, Math.sin(a) * .8, 0, -Math.cos(a) * .8)); }
  const o = pieza(J.geo(), mat(1)); o.userData.mango = V(0, -.12, 0).sub(o.userData.corrido); return o; };

// los lentes negros. El origen queda en el puente. userData.puesto: dónde van en el hueso «cabeza»; userData.mango: dónde los toma la mano
export const lentes = () => { const J = new Junta(), negro = '#0b0c10', marco = '#15161b';
  for (const m of [1, -1]) { const s = new THREE.Shape(); s.moveTo(-.046 * m, .024); s.lineTo(.046 * m, .028); s.quadraticCurveTo(.052 * m, -.012, .03 * m, -.03); s.quadraticCurveTo(0, -.04, -.026 * m, -.03); s.quadraticCurveTo(-.046 * m, -.016, -.046 * m, .024); // el izquierdo se dibuja en espejo, sin escalas negativas: no se dan vuelta las caras
    J.pon(new THREE.ExtrudeGeometry(s, { depth: .008, bevelThickness: .004, bevelSize: .005, bevelSegments: 2, curveSegments: 8 }), negro, M4(.057 * m, 0, -.004, 0, .3 * m));
    J.pon(new THREE.PlaneGeometry(.034, .006), '#ffffff', M4(.05 * m, .012, .0125, 0, .3 * m, .5), { luz: 2 }); J.pon(tubo([V(.106 * m, .018, -.018), V(.15 * m, .03, -.06), V(.165 * m, .05, -.15)], .0055, 10, 6), marco); }
  J.pon(new THREE.CapsuleGeometry(.0055, .016, 3, 8), marco, M4(0, .014, .004, 0, 0, Math.PI / 2));
  const g = J.geo(); g.scale(.94, .62, 1); g.computeBoundingBox(); const t = g.boundingBox.getSize(V()), o = malla(g, mat(.12)); Object.assign(o.userData, { medio: [t.x / 2, t.y / 2, t.z / 2], mango: V(-.127, -.0124, -.005), puesto: { posicion: V(0, .0835, .18), giro: new THREE.Euler(.3, 0, 0) } }); return o; };

// ---- las moscas: seis en un solo dibujo, con las alas batiendo en la tarjeta de video
const VUELOS = [[.05, .42, .5, .13, 0], [.2, .62, .45, .1, 2], [-.42, .3, .42, .09, 4], [.52, .3, .36, .08, 1], [-.95, .5, .5, .11, 3], [.95, .45, .35, .1, 5]];
const juntaSimple = () => { const L = []; return { L, pon(g, color, m, extra = {}) { g = g.index ? g.clone() : g.clone().setIndex([...Array(g.attributes.position.count).keys()]); if (m) g.applyMatrix4(m); g.deleteAttribute('uv'); const n = g.attributes.position.count, c = new THREE.Color(color), co = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(co, i * 3); g.setAttribute('color', new THREE.BufferAttribute(co, 3)); for (const k in extra) g.setAttribute(k, new THREE.BufferAttribute(Float32Array.from({ length: n }, () => extra[k]), 1)); L.push(g); } }; };
const unir = L => { const g = new THREE.BufferGeometry(), I = []; let base = 0; for (const k of Object.keys(L[0].attributes)) { const t = L[0].attributes[k].itemSize, a = new Float32Array(L.reduce((s, x) => s + x.attributes.position.count, 0) * t); let q = 0; for (const x of L) { a.set(x.attributes[k].array, q); q += x.attributes[k].array.length; } g.setAttribute(k, new THREE.BufferAttribute(a, t)); } for (const x of L) { for (const i of x.index.array) I.push(i + base); base += x.attributes.position.count; } g.setIndex(I); return g; };
const VUELO = Float64Array.from(VUELOS.flat()); // en una sola tira de números: recorrerla no pide memoria
export class Moscas {
  constructor() {
    const J = juntaSimple(), S = new THREE.Matrix4().makeScale(.85, .8, 1.25);
    J.pon(bola(.012, 8, 6), '#1b1c22', S, { aAla: 0 }); J.pon(bola(.0085, 8, 6), '#1b1c22', M4(0, .001, .0155), { aAla: 0 });
    for (const s of [-1, 1]) { J.pon(bola(.0042, 6, 4), '#c8372d', M4(s * .0055, .004, .02), { aAla: 0 }); const a = new THREE.CircleGeometry(.014, 9); a.scale(.7, 1.2, 1); J.pon(a, '#dbe7f7', M4(s * .015, .012, -.005, -Math.PI / 2 + .3, s * .5), { aAla: s }); }
    const g = unir(J.L); g.scale(1.15, 1.15, 1.15); const uT = this.uT = { value: 0 }, m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35, side: THREE.DoubleSide });
    m.customProgramCacheKey = () => 'mosca'; m.onBeforeCompile = s => { s.uniforms.uT = uT; s.vertexShader = 'attribute float aAla; uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nif (aAla != 0.) { float b = sin(uT * 95. + float(gl_InstanceID) * 2.1) * .8; vec2 q = transformed.xy - vec2(aAla * .006, .011); transformed.x = aAla * .006 + q.x * cos(b); transformed.y = .011 + q.y + q.x * aAla * sin(b); }'); };
    const o = this.g = new THREE.InstancedMesh(g, m, VUELOS.length); o.frustumCulled = false; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    Object.assign(this, { t: 0, fuera: 0, va: 0, M: new THREE.Matrix4(), P: V(), D: V(), E: V(1, 1, 1), CERO: V(), ARRIBA: V(0, 1, 0), Q: new THREE.Quaternion() }); this.cuadro(0);
  }
  irse() { this.va = 1; } // salen volando hacia arriba y desaparecen
  volver() { this.va = 0; this.g.visible = true; }
  cuadro(dt) {
    this.fuera += Math.max(-dt / 1.6, Math.min(dt / 1.6, this.va - this.fuera)); if (this.fuera >= 1) { this.g.visible = false; return; }
    this.t += dt; this.uT.value = this.t; const f = this.fuera, lejos = f * f, { M, P, D, E, Q } = this;
    for (let i = 0; i < VUELOS.length; i++) { const j = i * 5, x = VUELO[j], y = VUELO[j + 1], z = VUELO[j + 2], r = VUELO[j + 3], t = this.t * (1.9 + .25 * i) + VUELO[j + 4] + 4.2;
      P.set(x + Math.cos(t) * r + x * lejos * 2, y + Math.sin(t * 1.7) * r * .45 + lejos * (1.6 + .15 * i), z + Math.sin(t) * r * .6 + lejos * 1.2); D.set(-Math.sin(t) * r, Math.cos(t * 1.7) * r * .765, Math.cos(t) * r * .6);
      M.lookAt(D, this.CERO, this.ARRIBA); Q.setFromRotationMatrix(M); const k = 1 - f; this.g.setMatrixAt(i, M.compose(P, Q, E.set(k, k, k))); }
    this.g.instanceMatrix.needsUpdate = true;
  }
}

// ---- la nube: las bolas en una sola malla, sin los triángulos que quedan escondidos adentro
const BOLAS = [[0, .02, 0, .13], [-.13, -.005, .01, .1], [.13, 0, 0, .105], [-.06, .07, -.02, .1], [.065, .08, .01, .105], [-.215, -.03, 0, .065], [.215, -.028, .01, .07], [.03, -.02, .07, .1], [-.08, -.03, .07, .08], [.12, -.03, .06, .075]];
const bolasNube = (n = 18, m = 12) => unir(BOLAS.map(([x, y, z, r], k) => {
  const g = bola(r, n, m); g.scale(1, .86, 1); g.translate(x, y, z); g.deleteAttribute('uv'); const p = g.attributes.position, en = (i, [a, b, c, q]) => ((p.getX(i) - a) / q) ** 2 + ((p.getY(i) - b) / (q * .86)) ** 2 + ((p.getZ(i) - c) / q) ** 2 < .93, tapado = (...v) => BOLAS.some((o, j) => j !== k && v.every(i => en(i, o))) /* las tres puntas dentro de la misma bola: con bolas distintas se abría un agujero */, I = g.index.array, queda = [];
  for (let i = 0; i < I.length; i += 3) if (!tapado(I[i], I[i + 1], I[i + 2])) queda.push(I[i], I[i + 1], I[i + 2]);
  const mapa = new Map(); for (const i of queda) if (!mapa.has(i)) mapa.set(i, mapa.size); const s = new THREE.BufferGeometry(); for (const a of ['position', 'normal']) { const d = new Float32Array(mapa.size * 3); for (const [i, j] of mapa) d.set(g.attributes[a].array.subarray(i * 3, i * 3 + 3), j * 3); s.setAttribute(a, new THREE.BufferAttribute(d, 3)); } s.setIndex(queda.map(i => mapa.get(i))); return s; }));
export class Nube {
  constructor(k = .95) {
    this.k = k; const G = this.g = new THREE.Group(), m = this.m = new THREE.MeshStandardMaterial({ color: '#565a6b', roughness: 1, transparent: true }); this.bolas = malla(bolasNube(), m); G.add(this.bolas); G.scale.setScalar(k);
    const gota = new THREE.CylinderGeometry(.0032, .0032, .036, 3, 1, true), L = [];
    for (let i = 0; i < 16; i++) { const g = gota.clone(); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g.translate((azar(i) - .5) * .4, 0, (azar(i + 40) - .4) * .16); const n = g.attributes.position.count; g.setAttribute('aFase', new THREE.BufferAttribute(new Float32Array(n).fill(azar(i + 20)), 1)); L.push(g); }
    const uT = this.uT = { value: 0 }, ml = this.ml = new THREE.MeshBasicMaterial({ color: '#8fb4dc', transparent: true, opacity: .75, depthWrite: false }); ml.customProgramCacheKey = () => 'lluvia'; ml.onBeforeCompile = s => { s.uniforms.uT = uT; s.vertexShader = 'attribute float aFase; uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y -= .13 + fract(aFase + uT * 1.3) * .19;'); };
    this.lluvia = new THREE.Mesh(unir(L), ml); this.lluvia.frustumCulled = false; G.add(this.lluvia);
    Object.assign(this, { t: 0, fuera: 0, va: 0, puesta: false, oscura: new THREE.Color('#565a6b'), clara: new THREE.Color('#e8ecf4') });
  }
  irse() { this.va = 1; }
  volver() { this.va = 0; this.g.visible = true; }
  cuadro(dt, punto) { // sigue al punto con un poco de retraso; al irse se aclara, se achica y se apaga
    this.t += dt; this.uT.value = this.t; if (punto) { if (this.puesta) this.g.position.lerp(punto, 1 - Math.exp(-dt * 4)); else { this.g.position.copy(punto); this.puesta = true; } }
    this.fuera += Math.max(-dt / 2, Math.min(dt / 2, this.va - this.fuera)); const f = this.fuera; if (f >= 1) { this.g.visible = false; return; }
    this.m.color.copy(this.oscura).lerp(this.clara, Math.min(1, f * 1.6)); this.m.opacity = 1 - f * f; this.g.scale.setScalar(this.k * (1 - .55 * f)); this.ml.opacity = .75 * Math.max(0, 1 - f * 3); this.lluvia.visible = this.ml.opacity > .01;
  }
}

// ---- el final: sol, dos nubes blancas que se separan, el haz y el círculo de luz. Todo en dos dibujos y sin luces nuevas
export class Sol {
  constructor(centro = V(PIEZA.centro.x, 0, PIEZA.centro.z)) {
    const G = this.g = new THREE.Group(); G.position.copy(centro); G.visible = false;
    const J = juntaSimple(), cielo = M4(0, 2.12, -.13); J.pon(bola(.17, 28, 18), '#ffc928', cielo, { aLado: 0, aSol: 1 });
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; J.pon(new THREE.ConeGeometry(.035, .1, 10), '#ff9f1c', M4(Math.sin(a) * .25, 2.12 + Math.cos(a) * .25, -.13, 0, 0, -a), { aLado: 0, aSol: 1 }); }
    for (const [s, k] of [[-1, 1.15], [1, 1.1]]) { const g = bolasNube(); g.scale(k, k, k); g.translate(0, 2.05, .01); J.pon(g, '#ffffff', null, { aLado: s, aSol: 0 }); }
    const uAbre = this.uAbre = { value: 0 }, uA = this.uA = { value: 0 };
    const cuerpo = new THREE.Mesh(unir(J.L), new THREE.ShaderMaterial({ transparent: true, vertexColors: true, toneMapped: false, uniforms: { uAbre, uA },
      vertexShader: 'attribute float aLado, aSol; uniform float uAbre; varying vec3 vC, vN; varying float vSol; void main(){ vC = color; vSol = aSol; vN = normal; vec3 p = position; p.x += aLado * mix(.14, .52, uAbre); p.z += abs(aLado) * .02; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }',
      fragmentShader: 'uniform float uA; varying vec3 vC, vN; varying float vSol; void main(){ float l = smoothstep(-.6, .9, dot(normalize(vN), vec3(.35, .75, .56))); gl_FragColor = vec4(mix(vC * mix(.56, .86, l), vC, vSol), uA);\n#include <colorspace_fragment>\n}' })); cuerpo.renderOrder = 6; cuerpo.frustumCulled = false;
    const L = juntaSimple(), h = new THREE.CylinderGeometry(.15, .52, 1.93, 40, 1, true); L.pon(h, '#ffd873', M4(0, .965, 0), { aHaz: 1 }); const c = new THREE.CircleGeometry(.53, 40); L.pon(c, '#fff3b8', M4(0, .018, 0, -Math.PI / 2), { aHaz: 0 });
    const gl = unir(L.L), alto = new Float32Array(gl.attributes.position.count); for (let i = 0; i < alto.length; i++) alto[i] = gl.attributes.position.getY(i) / 1.93; gl.setAttribute('aAlto', new THREE.BufferAttribute(alto, 1));
    const luz = new THREE.Mesh(gl, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexColors: true, toneMapped: false, uniforms: { uA },
      vertexShader: 'attribute float aHaz, aAlto; varying vec3 vC, vN, vQ; varying float vHaz, vAlto; void main(){ vC = color; vHaz = aHaz; vAlto = aAlto; vN = normalize(normalMatrix * normal); vec4 m = modelViewMatrix * vec4(position, 1.); vQ = -m.xyz; gl_Position = projectionMatrix * m; }',
      fragmentShader: 'uniform float uA; varying vec3 vC, vN, vQ; varying float vHaz, vAlto; void main(){ float k = pow(abs(dot(normalize(vN), normalize(vQ))), 1.6); gl_FragColor = vec4(vC, uA * mix(.16, .3 * k * (.25 + .75 * vAlto), vHaz)); if (vHaz < .5) {\n#include <colorspace_fragment>\n} }' })); luz.renderOrder = 8; luz.frustumCulled = false;
    G.add(cuerpo, luz); this.k = 0; this.va = 0;
  }
  abrir() { this.va = 1; this.g.visible = true; }
  cerrar() { this.va = 0; }
  cuadro(dt) { if (!this.g.visible) return; this.k += Math.max(-dt / 1.8, Math.min(dt / 1.8, this.va - this.k)); const k = this.k, s = k * k * (3 - 2 * k); this.uAbre.value = s; this.uA.value = Math.min(1, k * 2.5); if (!k && !this.va) this.g.visible = false; }
}

// ---- los destellos de cuando todo reluce: estrellas de cuatro puntas en un solo dibujo, siempre mirando a la persona
const DESTELLOS = [[-1.2, .55, -.4, .2], [-.6, .36, -.38, .15], [.12, .72, -.75, .2], [1.1, .5, -1.05, .2], [-1.5, 1.35, -.2, .18], [-.98, 1.35, -1, .24], [.75, .05, .7, .2], [-.75, .06, .55, .22], [.45, 1.3, -1.05, .16], [1.25, .06, .1, .16], [-1.55, .9, .7, .16], [-.2, .05, .95, .16]];
export class Brillos {
  constructor(puntos = DESTELLOS) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(puntos.flat()), 4)); g.instanceCount = puntos.length;
    const uT = this.uT = { value: 0 }, uA = this.uA = { value: 0 }, uS = this.uS = { value: 1 }; // uS: la escala de la pieza en el juego
    const o = this.g = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { uT, uA, uS },
      vertexShader: 'attribute vec4 aP; uniform float uT, uS; varying vec2 v; void main(){ v = position.xy * 2.; float k = .66 + .34 * sin(uT * 6. + aP.x * 11. + aP.y * 17.); vec4 m = modelViewMatrix * vec4(aP.xyz, 1.); m.xy += position.xy * aP.w * k * uS; gl_Position = projectionMatrix * m; }',
      fragmentShader: 'uniform float uA; varying vec2 v; void main(){ float r = length(v), a = atan(v.y, v.x), t = abs(fract(a / 1.5708 + .5) - .5) * 1.5708; float borde = .0788 / (.953 * sin(t) + .117 * sin(.7854 - t)); float punta = 1. - smoothstep(borde * .8, borde, r); float halo = max(0., 1. - r / .47); float al = max(punta, halo * .9) * uA; if (al < .01) discard; gl_FragColor = vec4(mix(vec3(1., .86, .45), vec3(1., .965, .745), punta), al);\n#include <colorspace_fragment>\n}' }));
    o.frustumCulled = false; o.renderOrder = 15; o.visible = false; this.t = 0; this.dura = 0;
  }
  lanzar(segundos = 3) { this.t = 0; this.dura = segundos; this.g.visible = true; }
  cuadro(dt) { if (!this.g.visible) return; this.t += dt; this.uT.value = this.t; this.uA.value = Math.max(0, Math.min(1, this.t * 4, (this.dura - this.t) * 2.5)); if (this.t >= this.dura) this.g.visible = false; }
}

// ---- el polvo: motas que caen del plumero o que se traga la aspiradora. Todas en un solo dibujo, y sin pedir memoria en cada cuadro
export class Polvo {
  constructor(n = 22) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.aP = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.aA = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); this.aP.setUsage(THREE.DynamicDrawUsage); this.aA.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aP', this.aP); g.setAttribute('aA', this.aA); g.instanceCount = n; const uS = this.uS = { value: 1 };
    const o = this.g = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { uS }, vertexShader: 'attribute vec4 aP; attribute float aA; uniform float uS; varying vec2 v; varying float vA; void main(){ v = position.xy * 2.; vA = aA; vec4 m = modelViewMatrix * vec4(aP.xyz, 1.); m.xy += position.xy * aP.w * uS; gl_Position = projectionMatrix * m; }', fragmentShader: 'varying vec2 v; varying float vA; void main(){ float a = (1. - smoothstep(.35, 1., length(v))) * vA; if (a < .01) discard; gl_FragColor = vec4(.36, .29, .22, a);\n#include <colorspace_fragment>\n}' }));
    o.frustumCulled = false; o.renderOrder = 7; o.visible = false; this.n = n; this.i = 0; this.L = Array.from({ length: n }, () => ({ de: V(), a: V(), t: 1, dura: 1, r: 0 }));
  }
  echar(de, a, dura, r) { const p = this.L[this.i = (this.i + 1) % this.n]; p.de.copy(de); p.a.copy(a); p.t = 0; p.dura = dura; p.r = r; this.g.visible = true; } // una mota, desde aquí hasta allá
  callar() { for (const p of this.L) p.t = p.dura; this.g.visible = false; }
  cuadro(dt) { if (!this.g.visible) return; let hay = false; for (let i = 0; i < this.n; i++) { const p = this.L[i]; p.t = Math.min(p.dura, p.t + dt); const u = p.t / p.dura; if (u < 1) hay = true; const k = u * u; this.aP.setXYZW(i, p.de.x + (p.a.x - p.de.x) * k, p.de.y + (p.a.y - p.de.y) * k, p.de.z + (p.a.z - p.de.z) * k, p.r); this.aA.setX(i, u < 1 ? Math.min(1, u * 8) * Math.min(1, (1 - u) * 3) * .75 : 0); } this.aP.needsUpdate = this.aA.needsUpdate = true; this.g.visible = hay; }
}
