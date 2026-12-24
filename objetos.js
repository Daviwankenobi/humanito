// Objetos nuevos de la fase 1 (para mayores de 12 años): dos figuras de acción, un control, un auto deportivo, la tablet delgada y la caja grande. Diseños propios, sin marcas. Medidas en "alturas de humanito".
// ORDEN_CAJA y ORDEN_MOCHILA dicen el lugar propio de cada cosa una vez guardada.
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from './lib/BufferGeometryUtils.js';
import { libro, cuaderno, lapiz, papel, AZUL, MOSTAZA, CORAL, VERDE } from './escuela.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = c => new THREE.Color(c); // usa el mismo material que todo lo demás (papel): se dibuja junto
const TINTA = '#232833', GRAFITO = '#343c4b', MARFIL = '#f3ecdc', AMBAR = '#ffb22e', PETROLEO = '#0f7f80';

// ---- con qué se arma todo
const unColor = (g, c) => { const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count, k = C(c), a = new Float32Array(n * 3), u = new Float32Array(n * 2); for (let i = 0; i < n; i++) { k.toArray(a, i * 3); u[i * 2] = .125; u[i * 2 + 1] = .875; } q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return q; }; // el uv cae en la casilla blanca del dibujo compartido
// cuerpo por anillos { y, a, f, x, z }: a y f son medio ancho y medio fondo; e: 2 redondo, 6 casi cuadrado
function anillos(L, color, { n = 16, e = 4, pliegue = .55 } = {}) {
  const P = [], I = [], m = L.length; L.forEach(({ y, a, f, x = 0, z = 0 }, j) => { for (let i = 0; i < n; i++) { const t = (i + .5) / n * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); P.push(x + Math.sign(c) * Math.abs(c) ** (2 / e) * a, y, z + Math.sign(s) * Math.abs(s) ** (2 / e) * f); if (j) { const q = (j - 1) * n + i, w = (j - 1) * n + (i + 1) % n; I.push(q, q + n, w, w, q + n, w + n); } } });
  for (let i = 1; i < n - 1; i++) I.push(0, i, i + 1, (m - 1) * n, (m - 1) * n + i + 1, (m - 1) * n + i); // tapas
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g = g.toNonIndexed(); return unColor(toCreasedNormals(g, pliegue), color);
}
// una pieza de esquinas suaves entre dos puntos; [ancho, fondo] en cada punta
function tramo(p, q, [w0, d0], [w1, d1], color, { b = .003, giro = 0, ...o } = {}) {
  const a = V(...p), d = V(...q).sub(a), l = d.length(); b = Math.min(b, l * .3); const g = anillos([{ y: 0, a: w0 / 2 - b, f: d0 / 2 - b }, { y: b, a: w0 / 2, f: d0 / 2 }, { y: l - b, a: w1 / 2, f: d1 / 2 }, { y: l, a: w1 / 2 - b, f: d1 / 2 - b }], color, { n: 12, ...o });
  if (giro) g.rotateY(giro); return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())).translate(a.x, a.y, a.z);
}
const bloque = (w, h, d, [x, y, z], color, [rx, ry, rz] = [0, 0, 0], o) => tramo([0, -h / 2, 0], [0, h / 2, 0], [w, d], [w, d], color, o).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
const bola = (r, [x, y, z], color, e = [1, 1, 1], a = 14, b = 10) => unColor(new THREE.SphereGeometry(r, a, b).scale(...e).translate(x, y, z), color);
const disco = (r, l, [x, y, z], color, eje = 'y', n = 18) => { const g = new THREE.CylinderGeometry(r, r, l, n); if (eje === 'z') g.rotateX(Math.PI / 2); if (eje === 'x') g.rotateZ(Math.PI / 2); return unColor(g.translate(x, y, z), color); };
function armar(partes) {
  const g = mergeGeometries(partes.map(q => { for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) q.deleteAttribute(k); return q; })); g.computeBoundingBox(); const { min, max } = g.boundingBox; g.translate(-(min.x + max.x) / 2, -min.y, -(min.z + max.z) / 2); g.computeBoundingBox(); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, papel()); m.castShadow = m.receiveShadow = true; m.userData.medio = [(max.x - min.x) / 2, (max.y - min.y) / 2, (max.z - min.z) / 2]; return m;
}
const LADOS = [-1, 1];

// ---- figura 1: héroe con armadura. Visor de una sola pieza, cresta, hombreras anchas y alas cortas en la espalda
export function heroe() {
  const L = [], P = PETROLEO, H = '#0a5c62';
  for (const s of LADOS) {
    L.push(bloque(.036, .008, .066, [s * .04, .004, .009], TINTA), tramo([s * .04, .007, .008], [s * .04, .03, -.001], [.034, .06], [.03, .034], MARFIL)); // bota
    L.push(tramo([s * .04, .026, 0], [s * .033, .082, 0], [.027, .028], [.037, .037], P), bloque(.024, .024, .012, [s * .034, .084, .019], MARFIL, [-.1, 0, 0]), tramo([s * .033, .084, 0], [s * .024, .138, 0], [.031, .033], [.042, .043], GRAFITO), bloque(.012, .036, .034, [s * .047, .114, 0], P, [0, 0, s * .16]));
    L.push(tramo([s * .066, .214, -.002], [s * .088, .168, 0], [.025, .026], [.022, .024], GRAFITO), tramo([s * .088, .172, 0], [s * .097, .118, .008], [.026, .028], [.036, .036], P), bloque(.008, .05, .022, [s * .113, .146, .003], MARFIL, [0, 0, s * .16]), bloque(.021, .021, .025, [s * .099, .108, .011], TINTA)); // brazo con guantelete
    L.push(tramo([s * .05, .21, 0], [s * .098, .223, 0], [.046, .05], [.026, .04], MARFIL, { b: .005 }), tramo([s * .054, .226, 0], [s * .092, .234, 0], [.012, .032], [.008, .024], P)); // hombrera
    L.push(tramo([s * .008, .184, .0275], [s * .034, .212, .031], [.007, .006], [.01, .006], AMBAR, { b: .001 })); // la V de luz del pecho
    L.push(tramo([s * .022, .196, -.034], [s * .088, .262, -.062], [.036, .007], [.014, .004], P, { b: .002 }), tramo([s * .02, .182, -.034], [s * .078, .212, -.058], [.026, .006], [.008, .004], MARFIL, { b: .002 })); // alas
  }
  L.push(bloque(.066, .024, .046, [0, .143, 0], P), bloque(.022, .026, .01, [0, .14, .023], MARFIL), tramo([0, .15, 0], [0, .176, 0], [.052, .036], [.056, .038], GRAFITO), tramo([0, .17, 0], [0, .222, 0], [.06, .044], [.104, .056], P, { b: .006 }), bloque(.05, .04, .02, [0, .2, -.032], H), disco(.013, .014, [0, .228, 0], TINTA));
  const y = .232; L.push(anillos([[0, .013, .017, .004], [.005, .02, .024, .003], [.02, .026, .029, 0], [.036, .026, .029, -.002], [.048, .019, .022, -.005], [.054, .009, .012, -.007]].map(([h, a, f, z]) => ({ y: y + h, a, f, z })), P, { n: 20, e: 2.6, pliegue: .9 }));
  L.push(anillos([[.018, .017, .02, .0125], [.022, .0245, .0215, .0115], [.031, .0265, .0215, .0105], [.034, .023, .02, .0105]].map(([h, a, f, z]) => ({ y: y + h, a, f, z })), AMBAR, { n: 20, e: 2.6 })); // visor
  L.push(tramo([0, y + .037, .022], [0, y + .066, -.03], [.007, .012], [.004, .022], MARFIL, { b: .002 })); for (const s of LADOS) L.push(tramo([s * .026, y + .018, 0], [s * .029, y + .043, -.026], [.006, .018], [.003, .008], MARFIL, { b: .0015 })); return armar(L); // cresta y aletas
}
// ---- figura 2: ninja con capucha, bufanda al viento y dos bastones cruzados en la espalda
export function ninja() {
  const L = [], M = '#5a4394', O = '#2c2747', R = '#e2533f', PIEL = '#d79a6b', y = .222;
  for (const s of LADOS) {
    L.push(bloque(.029, .018, .054, [s * .042, .009, .009], O), tramo([s * .042, .012, 0], [s * .034, .078, .002], [.024, .025], [.031, .032], O), ...[.03, .044, .058].map(h => tramo([s * (.0425 - h * .11), h, 0], [s * (.0425 - h * .11), h + .005, 0], [.03 + h * .06, .031 + h * .06], [.03 + h * .06, .031 + h * .06], '#8b78c4', { b: .001 })));
    L.push(tramo([s * .034, .074, .002], [s * .021, .136, 0], [.034, .036], [.042, .042], M));
    L.push(bola(.0185, [s * .052, .2, 0], M, [1, 1, 1]), tramo([s * .054, .202, 0], [s * .083, .163, -.004], [.026, .027], [.022, .023], M), tramo([s * .083, .165, -.006], [s * .052, .137, .02], [.022, .022], [.018, .019], O), bola(.0115, [s * .046, .134, .023], PIEL)); // manos a la cintura
    L.push(tramo([s * -.036, .148, -.036], [s * .056, .262, -.03], [.009, .009], [.009, .009], TINTA, { e: 2 }), tramo([s * .046, .25, -.031], [s * .0565, .263, -.03], [.011, .011], [.011, .011], MOSTAZA, { e: 2 })); // bastones
  }
  L.push(bloque(.06, .024, .044, [0, .138, 0], M), tramo([0, .145, 0], [0, .212, 0], [.052, .038], [.084, .048], M, { b: .008 }), bloque(.06, .014, .048, [0, .152, 0], R), tramo([.012, .15, .026], [.018, .112, .03], [.012, .004], [.016, .004], R, { b: .001 }), tramo([-.03, .206, .021], [.024, .162, .0235], [.012, .005], [.012, .005], O, { b: .001 }), tramo([.03, .206, .021], [-.024, .162, .0225], [.012, .005], [.012, .005], O, { b: .001 }));
  L.push(anillos([[0, .017, .018, 0], [.006, .024, .026, 0], [.022, .029, .031, -.001], [.038, .029, .031, -.002], [.05, .022, .024, -.004], [.057, .009, .011, -.006]].map(([h, a, f, z]) => ({ y: y + h, a, f, z })), O, { n: 20, e: 2.2, pliegue: .9 }));
  L.push(anillos([[.02, .02, .02, .0118], [.0225, .025, .0205, .0118], [.033, .025, .0205, .011], [.0355, .021, .02, .0108]].map(([h, a, f, z]) => ({ y: y + h, a, f, z })), PIEL, { n: 20, e: 2.2, pliegue: .9 }), anillos([[.036, .029, .0305], [.037, .0305, .0325], [.044, .0285, .0305], [.045, .026, .028]].map(([h, a, f]) => ({ y: y + h, a, f, z: -.002 })), R, { n: 20, e: 2.2 }));
  for (const s of LADOS) L.push(bola(.0042, [s * .0105, y + .0275, .0302], '#ffffff', [1.15, .8, .6], 10, 8), bola(.0025, [s * .0098, y + .0273, .0325], TINTA, [1, 1.1, .5], 8, 6), bloque(.011, .0025, .003, [s * .011, y + .0325, .0308], TINTA, [0, 0, s * .22], { b: .0007 }));
  L.push(anillos([[-.012, .03, .026], [-.006, .038, .034], [.004, .035, .034], [.01, .027, .029]].map(([h, a, f]) => ({ y: y + h, a, f })), R, { n: 18, e: 2.3, pliegue: 1 })); // bufanda
  L.push(tramo([.018, y - .002, -.026], [.05, y - .012, -.05], [.022, .006], [.026, .005], R, { b: .002 }), tramo([.048, y - .011, -.049], [.088, y + .004, -.062], [.026, .005], [.03, .004], R, { b: .002 }), tramo([.014, y - .006, -.028], [.05, y - .04, -.052], [.02, .006], [.026, .004], '#c33f30', { b: .002 })); return armar(L);
}
// ---- control de videojuegos
export function control() {
  const L = [], s = new THREE.Shape(); s.moveTo(0, .034); s.lineTo(.036, .034); s.bezierCurveTo(.056, .036, .064, .026, .068, .008); s.bezierCurveTo(.074, -.016, .082, -.044, .072, -.054); s.bezierCurveTo(.06, -.064, .048, -.044, .038, -.028); s.bezierCurveTo(.032, -.021, .024, -.02, 0, -.02); s.bezierCurveTo(-.024, -.02, -.032, -.021, -.038, -.028); s.bezierCurveTo(-.048, -.044, -.06, -.064, -.072, -.054); s.bezierCurveTo(-.082, -.044, -.074, -.016, -.068, .008); s.bezierCurveTo(-.064, .026, -.056, .036, -.036, .034); s.lineTo(0, .034);
  const cuerpo = (alto, b, color, y) => { const g = new THREE.ExtrudeGeometry(s, { depth: alto, bevelThickness: b, bevelSize: b, bevelSegments: 4, curveSegments: 7 }); return unColor(toCreasedNormals(g.rotateX(-Math.PI / 2).translate(0, y, 0), 1.1), color); };
  const abajo = cuerpo(.008, .009, GRAFITO, .009), arriba = cuerpo(.006, .008, MARFIL, .021); L.push(abajo, arriba); const T = .035;
  for (const [x, z] of [[-.026, .012], [.026, .012]]) L.push(disco(.0135, .003, [x, T + .0005, z], '#c9c3b6'), disco(.0065, .01, [x, T + .005, z], TINTA), disco(.0105, .005, [x, T + .0115, z], TINTA), disco(.0075, .001, [x, T + .0143, z], '#4a5364'));
  L.push(bloque(.026, .005, .0085, [-.052, T + .001, -.012], GRAFITO, [0, 0, 0], { b: .001 }), bloque(.0085, .005, .026, [-.052, T + .001, -.012], GRAFITO, [0, 0, 0], { b: .001 })); // cruceta
  for (const [x, z, c] of [[0, -.0105, AMBAR], [.0105, 0, '#e2533f'], [0, .0105, '#2fb7a8'], [-.0105, 0, '#5a7fd6']]) L.push(disco(.0052, .006, [.052 + x, T + .001, -.012 + z], c, 'y', 14)); // los cuatro botones
  L.push(bloque(.04, .003, .02, [0, T + .0003, -.02], GRAFITO, [0, 0, 0], { b: .001 }), bloque(.03, .0035, .0022, [0, T + .001, -.0065], '#2fd3c4', [0, 0, 0], { b: .0005 })); for (const x of LADOS) L.push(bloque(.006, .003, .0035, [x * .027, T + .0008, -.022], GRAFITO, [0, 0, 0], { b: .0005 }), bloque(.034, .014, .014, [x * .046, .021, -.039], TINTA, [0, x * -.12, 0], { b: .004 }));
  for (const g of L) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i); if (z > .02) p.setY(i, p.getY(i) - (z - .02) ** 2 * 5); } } return armar(L); // las empuñaduras bajan
}
// ---- auto deportivo, mirando hacia +x
export function auto() {
  const L = [], V1 = '#b5d334', N = '#1c222c', largo = (R, color, o) => anillos(R.map(([x, arriba, abajo, hw]) => ({ y: x, a: (arriba - abajo) / 2, f: hw, x: -(arriba + abajo) / 2 })), color, { n: 20, e: 4, pliegue: .5, ...o }).rotateZ(-Math.PI / 2);
  L.push(largo([[-.112, .046, .024, .04], [-.106, .053, .016, .047], [-.07, .058, .012, .0525], [-.02, .05, .012, .0485], [.03, .047, .012, .0485], [.07, .043, .012, .0515], [.098, .034, .012, .047], [.113, .025, .013, .034]], V1), largo([[-.108, .02, .009, .044], [-.1, .02, .007, .05], [.095, .018, .007, .05], [.116, .016, .008, .038]], N));
  L.push(largo([[-.082, .057, .04, .03], [-.045, .072, .04, .036], [-.012, .079, .04, .0375], [.012, .076, .04, .038], [.058, .045, .036, .036]], N, { e: 3.2, pliegue: .8 }), largo([[-.066, .067, .06, .024], [-.04, .0775, .066, .0285], [-.012, .0835, .07, .03], [.008, .0805, .07, .029]], V1, { e: 3.2, pliegue: .8 }));
  for (const x of [-.068, .07]) for (const s of LADOS) { L.push(disco(.0255, .012, [x, .0245, s * .0467], '#0c0f14', 'z', 24), disco(.0225, .016, [x, .0225, s * .0462], '#2a303a', 'z', 24), disco(.0165, .0164, [x, .0225, s * .0464], '#c9d0d8', 'z', 20), disco(.0138, .0168, [x, .0225, s * .0465], '#39424f', 'z', 20)); for (let i = 0; i < 5; i++) L.push(unColor(new THREE.BoxGeometry(.004, .029, .002).rotateZ(i * Math.PI / 5).translate(x, .0225, s * .0547), '#dfe4ea')); }
  for (const s of LADOS) L.push(tramo([.088, .0355, s * .034], [.103, .0285, s * .026], [.004, .016], [.004, .009], '#ffffff', { b: .001 }), bloque(.004, .005, .026, [-.1115, .043, s * .022], '#ff3d32', [0, 0, 0], { b: .001 }), bloque(.032, .011, .004, [-.026, .036, s * .049], N, [0, 0, -.16], { b: .0015 }), bloque(.004, .02, .006, [-.095, .063, s * .03], N, [0, 0, .2], { b: .001 }), bloque(.012, .008, .012, [.026, .057, s * .046], V1, [0, 0, 0], { b: .002 }));
  L.push(bloque(.022, .004, .104, [-.1, .074, 0], N, [0, 0, .12], { b: .0015 })); return armar(L); // alerón
}
// ---- la tablet: delgada, de aluminio, bordes finos y pantalla de esquinas redondas
export const TABLET = { ancho: .3, fondo: .212, grueso: .011 };
const marco = (a, f, r) => { const s = new THREE.Shape(), x = a / 2, y = f / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return s; };
const placa = (a, f, r, h, b, y, c) => unColor(toCreasedNormals(new THREE.ExtrudeGeometry(marco(a - b * 2, f - b * 2, r - b), { depth: h - b * 2, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 6 }).rotateX(-Math.PI / 2).translate(0, y + b, 0), .7), c);
function juego(x, W, H) { // la pantalla: una aventura en tercera persona, con sus controles encima
  const cielo = x.createLinearGradient(0, 0, 0, H * .62); cielo.addColorStop(0, '#2b2a72'); cielo.addColorStop(.55, '#a24fa6'); cielo.addColorStop(1, '#ffab6b'); x.fillStyle = cielo; x.fillRect(0, 0, W, H);
  x.fillStyle = '#ffe9b0'; x.beginPath(); x.arc(W * .66, H * .4, 46, 0, 7); x.fill(); const poli = (c, ...p) => { x.fillStyle = c; x.beginPath(); for (let i = 0; i < p.length; i += 2) x.lineTo(p[i] * W, p[i + 1] * H); x.fill(); };
  poli('#6b4a9c', 0, .62, 0, .42, .1, .3, .2, .44, .3, .34, .42, .52, .56, .4, .7, .54, .84, .32, 1, .48, 1, .62); poli('#4a3d86', 0, .66, 0, .54, .14, .46, .28, .58, .46, .5, .62, .6, .8, .48, 1, .58, 1, .66);
  for (const [a, b, k] of [[.2, .24, 1], [.83, .22, .75]]) { poli('#3c2f63', a - .09 * k, b, a + .09 * k, b, a + .03 * k, b + .12 * k, a - .02 * k, b + .15 * k); poli('#59c98a', a - .1 * k, b, a - .07 * k, b - .03 * k, a + .07 * k, b - .03 * k, a + .1 * k, b, a + .06 * k, b + .02 * k, a - .06 * k, b + .02 * k); } // islas que flotan
  poli('#2f9c7a', 0, .62, 1, .62, 1, 1, 0, 1); poli('#3fb98a', 0, .62, 1, .62, 1, .68, 0, .74); poli('#e8c98a', .47, .62, .53, .62, .74, 1, .26, 1); poli('#f5dda6', .488, .62, .512, .62, .6, 1, .4, 1); // el camino
  for (const [a, b, k] of [[.12, .72, 1.1], [.3, .66, .6], [.72, .66, .65], [.9, .74, 1.2]]) { poli('#5b3d2e', a - .008 * k, b, a + .008 * k, b, a + .008 * k, b + .05 * k, a - .008 * k, b + .05 * k); poli('#1f7a68', a - .05 * k, b, a, b - .2 * k, a + .05 * k, b); poli('#2a9179', a - .05 * k, b, a, b - .2 * k, a, b); }
  x.save(); x.shadowColor = '#62f3ff'; x.shadowBlur = 24; x.fillStyle = '#b9fbff'; x.fillRect(W * .494, H * .3, W * .012, H * .34); x.lineWidth = 7; x.strokeStyle = '#62f3ff'; x.beginPath(); x.ellipse(W * .5, H * .64, 44, 13, 0, 0, 7); x.stroke(); x.restore(); // la meta
  x.fillStyle = 'rgba(20,20,50,.35)'; x.beginPath(); x.ellipse(W * .5, H * .925, 62, 14, 0, 0, 7); x.fill(); const pj = (c, a, b, w, h, r = 8) => { x.fillStyle = c; x.beginPath(); x.roundRect(W * .5 + a, H * .925 + b, w, h, r); x.fill(); }; // el personaje, de espaldas
  pj('#262b45', -26, -62, 22, 62); pj('#262b45', 5, -50, 22, 48); pj('#f0f0f5', -28, -12, 27, 14); pj('#f0f0f5', 4, -8, 27, 13); pj('#ff7a45', -36, -138, 72, 84, 18); pj('#ff7a45', -54, -132, 20, 62, 10); pj('#ff7a45', 34, -132, 20, 62, 10); pj('#31c7c0', -25, -128, 50, 60, 14); pj('#1d8f92', -17, -104, 34, 28, 8); pj('#f0b98c', -21, -182, 42, 46, 18); pj('#3a2450', -26, -192, 52, 42, 18);
  const vidrio = (a, b, r) => { x.fillStyle = 'rgba(255,255,255,.2)'; x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 4; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); x.stroke(); }; vidrio(112, H - 104, 66); x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.arc(126, H - 120, 28, 0, 7); x.fill();
  vidrio(W - 84, H - 82, 46); vidrio(W - 184, H - 62, 33); vidrio(W - 72, H - 184, 33); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(W - 84, H - 108); x.lineTo(W - 62, H - 78); x.lineTo(W - 106, H - 78); x.fill(); x.fillRect(W - 91, H - 80, 14, 20); for (const [a, b] of [[W - 184, H - 62], [W - 72, H - 184]]) { x.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 7 : 19, t = i * Math.PI / 4; x.lineTo(a + Math.sin(t) * r, b - Math.cos(t) * r); } x.fill(); }
  x.fillStyle = 'rgba(15,15,45,.6)'; x.beginPath(); x.roundRect(22, 20, 250, 58, 18); x.fill(); x.fillStyle = '#ff7a45'; x.beginPath(); x.arc(52, 49, 19, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.25)'; x.beginPath(); x.roundRect(84, 32, 172, 14, 7); x.roundRect(84, 54, 120, 10, 5); x.fill(); x.fillStyle = '#5ee27a'; x.beginPath(); x.roundRect(84, 32, 132, 14, 7); x.fill(); x.fillStyle = '#5cc8ff'; x.beginPath(); x.roundRect(84, 54, 84, 10, 5); x.fill();
  const mx = W - 78, my = 80; x.save(); x.beginPath(); x.arc(mx, my, 56, 0, 7); x.clip(); x.fillStyle = '#2b8f78'; x.fillRect(mx - 60, my - 60, 120, 120); x.strokeStyle = '#e8c98a'; x.lineWidth = 11; x.beginPath(); x.moveTo(mx - 50, my + 60); x.bezierCurveTo(mx, my + 10, mx - 30, my - 10, mx + 34, my - 60); x.stroke(); x.fillStyle = '#4db2e8'; x.beginPath(); x.arc(mx + 42, my + 30, 28, 0, 7); x.fill(); x.fillStyle = '#ff7a45'; x.beginPath(); x.arc(mx - 10, my + 8, 8, 0, 7); x.fill(); x.restore(); x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 5; x.beginPath(); x.arc(mx, my, 56, 0, 7); x.stroke(); // mapa
}
export function tablet() {
  const { ancho, fondo, grueso } = TABLET, borde = .0085, plata = '#aeb5bf', L = [placa(ancho, fondo, .017, grueso, .0025, 0, plata), placa(ancho - .005, fondo - .005, .0148, .0016, .0004, grueso - .0008, '#0b0d12')];
  L.push(bloque(.024, .002, .003, [ancho / 2 - .034, grueso * .55, -fondo / 2], '#8e96a2', [0, 0, 0], { b: .0005 }), disco(.0016, .0003, [0, grueso + .0009, -fondo / 2 + .0068], '#2c3a55', 'y', 10)); const o = armar(L), W = 1024, H = Math.round(W * (fondo - borde * 2 - .005) / (ancho - borde * 2 - .005));
  const c = document.createElement('canvas'); c.width = W; c.height = H; juego(c.getContext('2d'), W, H); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const a = ancho - borde * 2 - .005, f = fondo - borde * 2 - .005, g = new THREE.ShapeGeometry(marco(a, f, .008), 6), u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / a + .5, p.getY(i) / f + .5); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); m.position.y = o.userData.medio[1] * 2 + .0005; m.userData.sinSombra = true; o.add(m); o.userData.pantalla = m; return o;
}
// ---- la caja grande: abierta, de madera, con las manillas de siempre
export const CAJA = { ancho: .58, alto: .23, fondo: .4, pared: .02 };
export function caja() {
  const { ancho: a, alto: h, fondo: f, pared: g } = CAJA, M = ['#d9a05f', '#cf9352', '#deaa6c'], L = [placa(a - .004, f - .004, .012, g, .004, 0, M[1])];
  for (const s of LADOS) { for (let i = 0; i < 2; i++) { const y = h * (i + .5) / 2; L.push(bloque(a, h / 2 - .002, g, [0, y, s * (f - g) / 2], M[i ? 2 : 0], [0, 0, 0], { e: 14, n: 20, b: .003 }), bloque(g, h / 2 - .002, f - g * 2 + .002, [s * (a - g) / 2, y, 0], M[i ? 0 : 2], [0, 0, 0], { e: 14, n: 20, b: .003 })); } }
  L.push(bloque(a + .004, .044, .006, [0, h / 2, f / 2 + .001], AZUL, [0, 0, 0], { e: 14, n: 20, b: .0015 })); for (const s of LADOS) { L.push(unColor(new THREE.TorusGeometry(.044, .009, 8, 18, Math.PI).rotateZ(Math.PI).rotateY(Math.PI / 2).translate(s * (a / 2 + .006), h * .76, 0), MOSTAZA)); for (const z of LADOS) L.push(disco(.013, .01, [s * (a / 2 + .003), h * .76, z * .044], MOSTAZA, 'x', 14)); }
  const e = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .011 : .025, t = i * Math.PI / 5 + Math.PI / 2; e.lineTo(Math.cos(t) * r, Math.sin(t) * r); } L.push(disco(.038, .004, [0, h / 2, f / 2 + .005], MARFIL, 'z', 28), unColor(new THREE.ShapeGeometry(e).translate(0, h / 2, f / 2 + .0075), '#dd5a45')); return armar(L);
}
// ---- el lugar propio de cada cosa ya guardada, desde el centro del piso de la caja o de la mochila: [x, y de su base, z], y sus giros. Nada se toca con nada
const PARADO = [Math.PI / 2, 0, 0], ACOSTADA = [0, 0, 0];
export const ORDEN_CAJA = { heroe: { p: [-.135, .021, -.095], r: ACOSTADA }, ninja: { p: [.135, .021, -.095], r: ACOSTADA }, auto: { p: [-.135, .021, .095], r: ACOSTADA }, control: { p: [.145, .021, .095], r: ACOSTADA } };
export const ORDEN_MOCHILA = { // en la mochila, p es el centro de la cosa: van de pie, asomadas para tomarlas
  mate: { p: [-.045, .285, -.054], r: PARADO }, ciencias: { p: [-.045, .285, -.007], r: PARADO }, lenguaje: { p: [-.045, .285, .036], r: PARADO }, cuaderno: { p: [-.045, .285, .069], r: PARADO },
  ...Object.fromEntries([[.066, -.03], [.103, -.03], [.066, .018], [.103, .018]].map(([x, z], i) => ['lapiz' + (i + 1), { p: [x, .3 + (i % 2) * .012, z], r: [0, 0, Math.PI / 2] }])) };
// lo que queda desordenado sobre la mesa: a y b son su lugar en el tablero (ver mesa.punto), giro en radianes y sobre qué otra cosa está
export const DESORDEN = [
  { id: 'tablet', tipo: 'tablet', hacer: tablet, a: .02, b: .13, giro: .12 },
  { id: 'mate', tipo: 'escuela', hacer: () => libro('mate', AZUL, .042), a: -.42, b: -.12, giro: .35 }, { id: 'lenguaje', tipo: 'escuela', hacer: () => libro('lenguaje', CORAL, .034), a: -.38, b: -.1, giro: -.22, sobre: 'mate' }, { id: 'ciencias', tipo: 'escuela', hacer: () => libro('ciencias', VERDE, .038), a: .47, b: .1, giro: -.5 },
  { id: 'cuaderno', tipo: 'escuela', hacer: cuaderno, a: -.43, b: .17, giro: -.4 }, ...[[AZUL, -.2, .02, .9], [CORAL, .31, .25, -.25], [VERDE, .27, -.02, 2.3], [MOSTAZA, -.2, -.22, -.3]].map(([c, a, b, giro], i) => ({ id: 'lapiz' + (i + 1), tipo: 'escuela', hacer: () => lapiz(c), a, b, giro })),
  { id: 'auto', tipo: 'juguete', hacer: auto, a: .1, b: -.19, giro: .45 }, { id: 'heroe', tipo: 'juguete', hacer: heroe, a: .32, b: -.2, giro: -.25 }, { id: 'ninja', tipo: 'juguete', hacer: ninja, a: .54, b: -.17, giro: -.3 }, { id: 'control', tipo: 'juguete', hacer: control, a: -.222, b: .225, giro: .12 },
];
