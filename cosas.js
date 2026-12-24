// Las cosas del humanito: manzana, pan, carne, canasto y pelota. Medidas en "alturas de humanito". Todo está hecho aquí, sin archivos aparte.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = c => new THREE.Color(c), paso = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mat = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, ...o });
const azar = n => { const s = Math.sin(n * 127.1) * 43758.5; return s - Math.floor(s); }, ruido = (x, y, z) => Math.sin(x * 3.1 + 1.3) * Math.sin(y * 2.7 + .4) * Math.sin(z * 3.3 + 2.1);
// cuerpo redondo deformado: forma(dirección) → distancia al centro; color(dirección, punto) → color
function bola(forma, color, a = 36, b = 26) {
  const g = new THREE.SphereGeometry(1, a, b), p = g.attributes.position, c = new Float32Array(p.count * 3), d = V(), k = C(0); for (let i = 0; i < p.count; i++) { d.fromBufferAttribute(p, i).normalize(); const r = forma(d); color(d, k); k.toArray(c, i * 3); if (r.isVector3) p.setXYZ(i, r.x, r.y, r.z); else p.setXYZ(i, d.x * r, d.y * r, d.z * r); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); const n = g.attributes.normal; for (let j = 0; j <= b; j++) { const i0 = j * (a + 1), i1 = i0 + a, x = d.set(n.getX(i0) + n.getX(i1), n.getY(i0) + n.getY(i1), n.getZ(i0) + n.getZ(i1)).normalize(); n.setXYZ(i0, x.x, x.y, x.z); n.setXYZ(i1, x.x, x.y, x.z); } return g;
}
const pinta = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = C(c); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }, malla = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
export function manzana(r) {
  const o = new THREE.Group(), rojo = C('#c8201c'), osc = C('#8e1015'), verde = C('#c9b23c'), f = d => { const l = Math.hypot(d.x, d.z), hoyo = d.y > 0 ? .3 * Math.exp(-((l / .3) ** 2)) : .16 * Math.exp(-((l / .24) ** 2)), an = Math.atan2(d.z, d.x); return r * (1 - hoyo + l * (.055 * paso(-.5, .7, d.y) - .07 * paso(0, -.9, d.y)) + .022 * Math.cos(an * 5) * paso(.3, -.9, d.y)); };
  const m = malla(bola(f, (d, k) => { const l = Math.hypot(d.x, d.z), an = Math.atan2(d.z, d.x); k.copy(rojo).lerp(osc, .35 + .3 * Math.sin(an * 2 + 1)).lerp(verde, d.y > 0 ? paso(.42, .05, l) * .9 : paso(.3, .02, l) * .6); k.lerp(verde, .1 * Math.max(0, ruido(d.x * 5, d.y * 1.5, d.z * 5))); }), mat({ roughness: .28 })); o.add(m);
  const t = malla(pinta(new THREE.CylinderGeometry(r * .035, r * .055, r * .5, 7).translate(0, r * .9, 0).rotateZ(-.18), '#5b3a1e'), mat({ roughness: .8 })), h = new THREE.PlaneGeometry(r * .62, r * .3, 8, 4), p = h.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / (r * .31), v = p.getY(i) / (r * .15); p.setXYZ(i, p.getX(i), (Math.abs(v) - .1) * r * .05 + Math.sin((u + 1) * 1.4) * r * .1, v * r * .16 * Math.sqrt(Math.max(0, 1 - u * u))); } h.computeVertexNormals(); const ho = malla(pinta(h, '#4f8a2c'), mat({ roughness: .55, side: THREE.DoubleSide })); ho.position.set(r * .38, r * .97, 0); ho.rotation.y = .4; o.add(t, ho); o.userData = { masa: m, pulpa: C('#f6e7bd'), extra: [t, ho] }; return o;
}
export function pan(r) {
  const o = new THREE.Group(), dor = C('#c57a30'), cla = C('#eccb8c'), osc = C('#8a4a1a'), corte = d => { const u = d.x * 3.4; return Math.exp(-(((u - Math.round(u) + d.z * .3) / .15) ** 2)) * paso(.8, .55, Math.abs(d.x)) * paso(.3, .6, d.y); };
  const m = malla(bola(d => { const c = corte(d); return V(d.x * r * 1.35, (d.y > 0 ? d.y * .82 : d.y * .52) * r * (1 - .1 * c), d.z * r * .86).multiplyScalar(1 + .02 * ruido(d.x * 4, d.y * 4, d.z * 4)); }, (d, k) => k.copy(dor).lerp(osc, .6 * paso(.1, .95, d.y) + .15 * azar(Math.round(d.x * 40) + Math.round(d.z * 40) * 7)).lerp(cla, Math.max(corte(d) * .85, paso(-.1, -.8, d.y) * .5)), 44, 24), mat({ roughness: .82 })); o.add(m); o.userData = { masa: m, pulpa: C('#f7e4b8'), extra: [] }; return o;
}
export function carne(r) {
  const o = new THREE.Group(), cafe = C('#9a4a1f'), osc = C('#5f2710'), bril = C('#c9762f');
  const m = malla(bola(d => { const k = paso(-1, 1, d.x); return V(d.x * r * 1.25 + r * .25, d.y * r * (.45 + .5 * k), d.z * r * (.45 + .5 * k)).multiplyScalar(1 + .035 * ruido(d.x * 3, d.y * 5, d.z * 5)); }, (d, k) => k.copy(cafe).lerp(osc, .55 + .5 * ruido(d.x * 5, d.y * 6, d.z * 6)).lerp(bril, .35 * paso(.2, 1, d.y))), mat({ roughness: .36 })); const hu = new THREE.Group(), hm = mat({ roughness: .5 }), v = malla(pinta(new THREE.CapsuleGeometry(r * .15, r * 1.3, 6, 12).rotateZ(Math.PI / 2).translate(-r * 1.15, 0, 0), '#efe4cc'), hm); hu.add(v); for (const z of [-1, 1]) { const b = malla(pinta(new THREE.SphereGeometry(r * .23, 14, 10).translate(-r * 1.85, 0, z * r * .15), '#f3ead6'), hm); hu.add(b); } o.add(m, hu); o.userData = { masa: m, pulpa: C('#d98a72'), extra: [], hueso: hu }; return o;
}
export function pelota(r) { // cuero de seis gajos con costuras
  const col = [C('#e9a42a'), C('#1f8d86'), C('#f4ead2')], hilo = C('#4b2d18'); return malla(bola(d => { const an = Math.atan2(d.z, d.x) / Math.PI * 3, s = Math.abs(an - Math.round(an)), l = Math.hypot(d.x, d.z); return r * (1 - .03 * Math.exp(-((s * l / .035) ** 2))); }, (d, k) => { const an = (Math.atan2(d.z, d.x) / Math.PI + 1) * 3, l = Math.hypot(d.x, d.z), s = Math.abs(an - Math.round(an)) * l; k.copy(col[Math.floor(an + 1e-4) % 3]).multiplyScalar(.95 + .05 * ruido(d.x * 6, d.y * 6, d.z * 6)).lerp(hilo, .85 * Math.exp(-((s / .035) ** 2))); if (l < .16) k.copy(hilo).lerp(col[0], .35); }, 54, 26), mat({ roughness: .55 }));
}
export function canasto(R, H) { // mimbre tejido, boca arriba
  const N = 66, F = 9, K = 4, g = new THREE.BufferGeometry(), P = [], col = [], I = [], c = C(0), cl = C('#d8a55c'), os = C('#6e431b'), ra = t => R * (.78 + .22 * Math.sin(t * Math.PI / 2)); for (const cara of [1, -1]) { const b0 = P.length / 3; for (let j = 0; j <= F * K; j++) for (let i = 0; i <= N; i++) { const t = j / (F * K), fila = Math.min(F - 1, Math.floor(j / K)), u = (j / K) - fila, a = i / N * Math.PI * 2, on = Math.cos(a * 11 + (fila % 2) * Math.PI), al = Math.sin(Math.min(1, u) * Math.PI), rr = ra(t) + (cara > 0 ? 1 : -1) * R * .035 + R * .055 * on * al * (cara > 0 ? 1 : -.3) - (cara < 0 ? R * .03 : 0); P.push(Math.cos(a) * rr, t * H, Math.sin(a) * rr); c.copy(os).lerp(cl, .15 + .85 * al * (.55 + .45 * on * cara)); if (cara < 0) c.multiplyScalar(.45 + .35 * t); col.push(c.r, c.g, c.b); if (i < N && j < F * K) { const q = b0 + j * (N + 1) + i, w = q + N + 1; if (cara > 0) I.push(q, w, q + 1, q + 1, w, w + 1); else I.push(q, q + 1, w, q + 1, w + 1, w); } } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(I); g.computeVertexNormals(); const m = mat({ roughness: .75 }), o = new THREE.Group(); o.add(malla(g, m)); const trenza = (rad, gr, y, arco, giro, pie) => { const t = new THREE.TorusGeometry(rad, gr, 10, 72, arco), p = t.attributes.position, n = t.attributes.normal, q = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const an = Math.atan2(p.getY(i), p.getX(i)), tor = Math.atan2(p.getZ(i), Math.hypot(p.getX(i), p.getY(i)) - rad), s = Math.sin(an * 30 + tor * 2); p.setXYZ(i, p.getX(i) + n.getX(i) * gr * .22 * s, p.getY(i) + n.getY(i) * gr * .22 * s, p.getZ(i) + n.getZ(i) * gr * .22 * s); c.copy(os).lerp(cl, .5 + .5 * s); q.set([c.r, c.g, c.b], i * 3); } t.setAttribute('color', new THREE.BufferAttribute(q, 3)); t.computeVertexNormals(); if (!pie) t.rotateX(Math.PI / 2); else t.rotateY(giro); t.translate(0, y, 0); o.add(malla(t, m)); };
  trenza(R * 1.02, R * .085, H, Math.PI * 2, 0, false); trenza(R * .8, R * .07, R * .06, Math.PI * 2, 0, false); const fondo = malla(pinta(new THREE.CircleGeometry(R * .8, 32).rotateX(-Math.PI / 2).translate(0, H * .1, 0), '#5a3818'), m); o.add(fondo);
  const partes = o.children.map(x => x.geometry), total = f => partes.reduce((s, q) => s + f(q), 0), un = new THREE.BufferGeometry(), nv = total(q => q.attributes.position.count); for (const at of ['position', 'normal', 'color']) { const a = new Float32Array(nv * 3); let i = 0; for (const q of partes) { a.set(q.attributes[at].array, i); i += q.attributes[at].count * 3; } un.setAttribute(at, new THREE.BufferAttribute(a, 3)); }
  const ix = []; let base = 0; for (const q of partes) { for (const j of q.index.array) ix.push(j + base); base += q.attributes.position.count; } un.setIndex(ix); o.clear(); o.add(malla(un, m)); o.traverse(x => { x.castShadow = false; }); const som = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.05, R * .82, H, 20, 1), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); som.position.y = H / 2; som.castShadow = true; o.add(som); return o; // la sombra la da una forma simple
}
// una mordida: aplasta la masa hacia adentro con la forma de la boca y deja ver la pulpa
export function morder(cosa, p, rad) {
  const { masa, pulpa, extra } = cosa.userData, g = masa.geometry, a = g.attributes.position, c = g.attributes.color, cen = g.userData.cen ??= (g.computeBoundingBox(), g.boundingBox.getCenter(V())), v = V(), u = V(), w = cen.clone().sub(p), k = C(0); let n = 0; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); if (v.distanceTo(p) > rad) continue; u.copy(v).sub(cen); const l = u.length() || 1e-6; u.divideScalar(l); const b = u.dot(w), dis = b * b - w.lengthSq() + rad * rad; const t = Math.max(l * .12, -b - Math.sqrt(Math.max(0, dis))); if (t < l) { v.copy(cen).addScaledVector(u, t * (1 + .05 * ruido(i, i * 2, i * 3))); a.setXYZ(i, v.x, v.y, v.z); k.copy(pulpa).multiplyScalar(.9 + .12 * azar(i)); k.toArray(c.array, i * 3); n++; } }
  a.needsUpdate = c.needsUpdate = true; g.computeVertexNormals(); for (const e of extra) if (e.getWorldPosition && p.y > 0) e.visible = false; return n;
}

// ---- árboles
// junta varias geometrías con color por vértice en una sola (un solo dibujo)
const unir = partes => { const g = new THREE.BufferGeometry(), nv = partes.reduce((s, q) => s + q.attributes.position.count, 0), ix = []; for (const at of ['position', 'normal', 'color']) { const a = new Float32Array(nv * 3); let i = 0; for (const q of partes) { a.set(q.attributes[at].array, i); i += q.attributes[at].count * 3; } g.setAttribute(at, new THREE.BufferAttribute(a, 3)); } let base = 0; for (const q of partes) { for (const j of q.index.array) ix.push(j + base); base += q.attributes.position.count; q.dispose(); } g.setIndex(ix); return g; };
// tubo a lo largo de una curva: radio(t, ángulo, punto) y color(t, ángulo, punto, k); un radio casi cero cierra la punta
function tubo(puntos, radio, color, lados, anillos, ref, junto = 1) {
  const curva = new THREE.CatmullRomCurve3(puntos), P = [], col = [], I = [], k = C(0), n = V(), b = V(), p = V();
  for (let j = 0; j <= anillos; j++) { const t = (j / anillos) ** junto, c = curva.getPoint(t), tg = curva.getTangent(t); n.crossVectors(tg, ref).normalize(); b.crossVectors(tg, n);
    for (let i = 0; i < lados; i++) { const a = i / lados * Math.PI * 2, r = radio(t, a, c); p.copy(c).addScaledVector(n, Math.cos(a) * r).addScaledVector(b, Math.sin(a) * r); P.push(p.x, p.y, p.z); color(t, a, p, k); col.push(k.r, k.g, k.b); if (j < anillos) { const q = j * lados + i, s = j * lados + (i + 1) % lados; I.push(q, s, q + lados, s, s + lados, q + lados); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// puntos repartidos parejo sobre una esfera: los centros de los "copos" de hojas
const COPOS = Array.from({ length: 20 }, (_, i) => { const y = 1 - (i + .5) / 10, r = Math.sqrt(1 - y * y), a = i * 2.39996; return V(Math.cos(a) * r, y, Math.sin(a) * r); });
function armar(v) { // las piezas del árbol sin unir: "tallo" (tronco), "raices" y el resto (ramas y copa)
  const az = i => azar(v * 31 + i * 7 + 1), partes = [], raices = [], madera = C('#8a5430'), surco = C('#54301a'), raiz = C('#3d2313'), AR = V(0, 1, 0), ADE = V(0, 0, 1), giro = az(0) * 6.28;
  const corteza = (t, a, p, k) => { const s = paso(.3, .95, Math.cos(a * 5 + Math.sin(p.y * 5 + v) * 1.1)); k.copy(madera).lerp(surco, s * .8).lerp(raiz, .7 * paso(.55, 0, p.y)); };
  const comba = (v - 1) * .05 + .03; // tronco algo curvado, distinto en cada variante
  partes.push(tubo([V(0, 0, 0), V(comba, .5, .01), V(-comba * .5, 1.1, -.01), V(comba * .3, 1.75, 0)],
    (t, a, c) => (.14 - .045 * t) * (1 - .09 * paso(.3, .95, Math.cos(a * 5 + Math.sin(c.y * 5 + v) * 1.1))) + .09 * Math.exp(-c.y / .11), corteza, 16, 11, ADE, 1.5));
  for (let i = 0; i < 5; i++) { const g = i / 5 * 6.28 + giro + (az(i + 3) - .5) * .4, l = .3 + az(i + 9) * .07, x = Math.cos(g), z = Math.sin(g); // raíces redondeadas
    raices.push(tubo([V(comba * .6 + x * .03, .25, z * .03), V(x * .19, .08, z * .19), V(x * l, .012, z * l)], t => t > .99 ? .002 : .078 * Math.sqrt(1 - t * .8), corteza, 7, 4, AR)); }
  for (const [i, s] of [[0, 1], [1, -1]]) { const g = giro + (s > 0 ? 0 : Math.PI) + (az(i + 14) - .5) * .5, x = Math.cos(g), z = Math.sin(g), y = 1.02 + i * .16; // dos ramas gruesas
    partes.push(tubo([V(0, y, 0), V(x * .2, y + .24, z * .2), V(x * .38, y + .55, z * .38)], t => .085 - .045 * t, corteza, 8, 4, ADE)); }
  // copa: siete masas de hojas montadas unas sobre otras
  const hondo = C(['#1f5c2c', '#2a5f22', '#1b5a38'][v % 3]), medio = C(['#4f9a35', '#63992b', '#3f9645'][v % 3]), nuevo = C(['#b9d94a', '#d2d843', '#a0d957'][v % 3]);
  const masas = [[0, 1.9, 0, .46], [0, 2.17, 0, .36]]; for (let i = 0; i < 5; i++) { const g = giro + .6 + i / 5 * 6.28 + (az(i + 20) - .5) * .35, d = .35 + az(i + 25) * .05; masas.push([Math.cos(g) * d, 1.73 + (i % 2) * .15 + (az(i + 30) - .5) * .1, Math.sin(g) * d, .32 + az(i + 35) * .05]); }
  // color de la hoja según la altura: verde hondo abajo, amarillo verdoso arriba
  const verdor = (y, c, k) => { const h = paso(1.4, 2.45, y); return k.copy(hondo).lerp(medio, paso(0, .5, h + (c - .5) * .35)).lerp(nuevo, paso(.4, 1, h) * (.4 + .6 * c)); };
  const formas = masas.map(([cx, cy, cz, R], m) => {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(az(m + 40) * 6, az(m + 50) * 6, az(m + 60) * 6)), copos = COPOS.map(c => c.clone().applyQuaternion(q));
    const copo = d => { let c = -1; for (const o of copos) c = Math.max(c, d.dot(o)); return Math.sqrt(Math.max(0, 1 - (Math.acos(Math.min(1, c)) / .52) ** 2)); };
    const forma = d => { const r = R * (.8 + .26 * copo(d)); return V(d.x * r, d.y * r * (d.y > 0 ? .9 : .72), d.z * r); }, centro = V(cx, cy, cz);
    partes.push(bola(forma, (d, k) => { const c = copo(d); verdor(cy + d.y * R * .85, c, k).lerp(hondo, (1 - c) * .5).multiplyScalar(.93 + .14 * az(m + 70)); }, 12, 9).translate(cx, cy, cz));
    return { forma, centro, R, copo };
  });
  // hojitas sueltas en la superficie: cada una es una cuña cerrada de 4 caras, iluminada como la masa que la lleva
  const P = [], N = [], col = [], I = [], k = C(0), d = V(), t = V(), l = V(), e = V(), dentro = (p, yo) => formas.some(f => f !== yo && p.distanceTo(f.centro) < f.R * .86);
  let hojas = 0; for (let i = 0; hojas < 118 && i < 400; i++) {
    const f = formas[i % formas.length], y = 1 - 2 * azar(v * 13 + i * 3 + 2), a = azar(v * 17 + i * 5 + 3) * 6.283, r = Math.sqrt(1 - y * y); d.set(Math.cos(a) * r, y, Math.sin(a) * r); if (y < -.55) continue;
    const base = f.forma(d).add(f.centro); if (dentro(base, f)) continue; hojas++;
    t.set(az(i + 80) - .5, -.55 - az(i + 90) * .4, az(i + 100) - .5).addScaledVector(d, -t.dot(d)).normalize(); l.crossVectors(d, t).normalize(); const largo = .13 + az(i + 110) * .06;
    const raiz = base.clone().addScaledVector(d, -.025).addScaledVector(t, -largo * .35), punta = base.clone().addScaledVector(t, largo * .65).addScaledVector(d, largo * .42), iz = base.clone().addScaledVector(l, largo * .4).addScaledVector(d, .02), de = base.clone().addScaledVector(l, -largo * .4).addScaledVector(d, .02), lomo = base.clone().addScaledVector(d, largo * .36);
    const c = f.copo(d); verdor(base.y, c, k); k.lerp(nuevo, .02 + az(i + 120) * .2); e.copy(d).addScaledVector(AR, .25).normalize();
    for (const cara of [[raiz, lomo, iz], [raiz, de, lomo], [lomo, punta, iz], [lomo, de, punta]]) for (const p of cara) { P.push(p.x, p.y, p.z); N.push(e.x, e.y, e.z); const s = p === punta ? 1.1 : p === raiz ? .72 : .95; col.push(k.r * s, k.g * s, k.b * s); I.push(I.length); }
  }
  const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); h.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); h.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); h.setIndex(I); partes.push(h);
  const tallo = partes.shift(), ramas = partes; let alto = 0; for (const q of [tallo, ...ramas]) { q.computeBoundingBox(); alto = Math.max(alto, q.boundingBox.max.y); }
  for (const q of [tallo, ...raices, ...ramas]) { const p = q.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, 0); q.scale(1, 2.5 / alto, 1); } // todo parado en y = 0 y de 2,5 de alto
  return { tallo, raices, ramas };
}
const cerrar = g => { g.computeBoundingBox(); g.computeBoundingSphere(); return g; };
export function arbol(v = 0) { const { tallo, raices, ramas } = armar(v); return cerrar(unir([tallo, ...raices, ...ramas])); } // árbol de juguete de 2,5 de alto

// ---- tala
// corta una geometría por el plano y = c y se queda con lo de abajo (s = -1) o lo de arriba (s = 1); anota los puntos del corte
function rebanar(g, c, s, borde) {
  const P = [], N = [], C3 = [], p = g.attributes.position, n = g.attributes.normal, col = g.attributes.color, ix = g.index.array;
  const vert = i => [p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), col.getX(i), col.getY(i), col.getZ(i)], mete = a => { P.push(a[0], a[1], a[2]); N.push(a[3], a[4], a[5]); C3.push(a[6], a[7], a[8]); };
  for (let t = 0; t < ix.length; t += 3) {
    const tri = [vert(ix[t]), vert(ix[t + 1]), vert(ix[t + 2])], sale = [];
    for (let i = 0; i < 3; i++) { const a = tri[i], b = tri[(i + 1) % 3], da = (a[1] - c) * s, db = (b[1] - c) * s; if (da >= 0) sale.push(a); if ((da >= 0) !== (db >= 0)) { const k = da / (da - db), m = a.map((x, j) => x + (b[j] - x) * k); sale.push(m); borde?.push(V(m[0], c, m[2])); } }
    for (let i = 1; i + 1 < sale.length; i++) { mete(sale[0]); mete(sale[i]); mete(sale[i + 1]); }
  }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(C3, 3)); o.setIndex([...Array(P.length / 3).keys()]); return o;
}
const redondel = pts => { const c = pts.reduce((s, p) => s.add(p), V()).divideScalar(pts.length || 1), r = pts.reduce((s, p) => s + Math.hypot(p.x - c.x, p.z - c.z), 0) / (pts.length || 1); pts.sort((a, b) => Math.atan2(a.z - c.z, a.x - c.x) - Math.atan2(b.z - c.z, b.x - c.x)); return { x: c.x, z: c.z, r, pts: pts.filter((p, i) => !i || p.distanceTo(pts[i - 1]) > 1e-4) }; };
const formas = [], cortes = new Map();
// dónde está y cuánto mide el tronco a la altura h (coordenadas del árbol)
export function troncoEn(v, h) { const k = v + ':' + h.toFixed(3); let o = cortes.get(k); if (!o) { const borde = []; rebanar((formas[v] ??= armar(v)).tallo, h, -1, borde).dispose(); cortes.set(k, o = redondel(borde)); } return o; }
// lo mismo a cualquier altura, leído de una tabla: calcular el corte exacto en cada golpe daba un tirón
const perfiles = [], PASO = .03; export function perfilTronco(v, y) {
  const L = perfiles[v] ??= Array.from({ length: 36 }, (_, i) => { const t = redondel((b => (rebanar((formas[v] ??= armar(v)).tallo, .01 + i * PASO, -1, b).dispose(), b))([])); return [t.x, t.z, t.r]; });
  const q = Math.max(0, Math.min(34.999, (y - .01) / PASO)), i = Math.floor(q), k = q - i, m = j => L[i][j] + (L[i + 1][j] - L[i][j]) * k; return { x: m(0), z: m(1), r: m(2) };
}
export const ALTO_LENO = 1.3; // hasta dónde llega el leño
export function piezasArbol(v, h) { // tocón (hasta h), leño (de h a 1,3) y copa (de ahí para arriba, con ramas y hojas)
  const { tallo, raices, ramas } = formas[v] ??= armar(v), bajo = [], alto = [], abajo = rebanar(tallo, h, -1, bajo), resto = rebanar(tallo, h, 1), leno = rebanar(resto, ALTO_LENO, -1, alto), punta = rebanar(resto, ALTO_LENO, 1); resto.dispose();
  return { tocon: cerrar(unir([abajo, ...raices])), leno: cerrar(leno), copa: cerrar(unir([punta, ...ramas])), bajo: redondel(bajo), alto: redondel(alto) };
}
// ---- madera al descubierto: cara con anillos, a partir de triángulos sueltos que miran hacia "hacia"
const CLARA = C('#eecb8f'), ANILLO = C('#b98a52'), ORILLA = C('#8a5a32');
export function madera(lista) { // lista de { pts: [a, b, c, ...de a tres], centro, r, hacia }
  const P = [], col = [], k = C(0), u = V(), w = V();
  for (const { pts, centro, r, hacia } of lista) for (let t = 0; t + 2 < pts.length; t += 3) {
    let [a, b, c] = [pts[t], pts[t + 1], pts[t + 2]]; if (u.copy(b).sub(a).cross(w.copy(c).sub(a)).dot(hacia) < 0) [b, c] = [c, b];
    for (const p of [a, b, c]) { P.push(p.x, p.y, p.z); const f = Math.hypot(p.x - centro.x, p.z - centro.z) / r; k.copy(CLARA).lerp(ANILLO, paso(.2, .9, Math.sin(f * 13))).lerp(ORILLA, paso(.86, 1, f)); col.push(k.r, k.g, k.b); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
}
export function hacha(r) { // de piedra: mango curvo, cabeza de pedernal tallado y amarras de cuero. Origen donde la toma la mano derecha; +Y hacia la cabeza, filo hacia +X
  const az = i => azar(i * 3 + 5), palo = C('#9a6a3a'), veta = C('#6d4523'), cuero = C('#6a3d1e'), cuero2 = C('#8d5a2e'), partes = [];
  partes.push(tubo([V(0, -.17, 0), V(.008, 0, 0), V(-.006, .22, 0), V(0, .44, 0)], t => t < .001 || t > .999 ? .001 : (t < .05 ? .026 : .0225 - .006 * t + .003 * Math.max(0, .15 - t) * 8), (t, a, p, k) => k.copy(palo).lerp(veta, .5 + .5 * Math.sin(a * 3 + t * 17)), 8, 12, V(0, 0, 1)));
  // cabeza: contorno en el plano del filo y dos lomos, con caras planas como piedra golpeada
  const borde = [[-.068, .362], [-.072, .418], [-.028, .436], [.03, .44], [.082, .466], [.114, .448], [.126, .398], [.116, .34], [.088, .312], [.05, .338], [-.02, .346]].map(([x, y]) => V(x, y, 0)), P = [], col = [], k = C(0), gris = C('#6f747b'), oscuro = C('#474b52'), filo = C('#c9ced6');
  const tri = (a, b, c, n) => { let t = [a, b, c]; const u = V().copy(b).sub(a).cross(V().copy(c).sub(a)); if (u.z * n < 0) t = [a, c, b]; const x = (a.x + b.x + c.x) / 3; k.copy(gris).lerp(oscuro, az(P.length) * .9).lerp(filo, paso(.055, .11, x) * (.6 + .4 * az(P.length + 7))); for (const p of t) { P.push(p.x, p.y, p.z); col.push(k.r, k.g, k.b); } };
  for (const n of [-1, 1]) { const med = borde.map((p, i) => V(.012 + (p.x - .012) * .58, .392 + (p.y - .392) * .58, n * (.028 + .006 * az(i + n + 3)) * (p.x > .06 ? .45 : 1))), c = V(.0, .394, n * .032); borde.forEach((p, i) => { const j = (i + 1) % borde.length; tri(p, borde[j], med[i], n); tri(borde[j], med[j], med[i], n); tri(med[i], med[j], c, n); }); }
  const cab = new THREE.BufferGeometry(); cab.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); cab.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); cab.computeVertexNormals(); cab.setIndex([...Array(P.length / 3).keys()]); partes.push(cab);
  // amarras cruzadas por delante y por atrás de la piedra, y dos vueltas bajo la cabeza
  for (const s of [-1, 1]) partes.push(tubo([V(-.03, .392 - s * .05, 0), V(-.012, .392 - s * .03, .034), V(.018, .392 + s * .03, .034), V(.03, .392 + s * .05, 0), V(.018, .392 + s * .03, -.034), V(-.012, .392 - s * .03, -.034), V(-.03, .392 - s * .05, 0)], () => .0085, (t, a, p, q) => q.copy(cuero).lerp(cuero2, .5 + .5 * Math.sin(t * 90)), 5, 18, V(.3, 1, .2)));
  for (const y of [.29, .308]) partes.push(tubo(Array.from({ length: 9 }, (_, i) => V(-.004 + Math.cos(i * Math.PI / 4) * .022, y + i * .0015, Math.sin(i * Math.PI / 4) * .022)), () => .008, (t, a, p, q) => q.copy(cuero2).lerp(cuero, .5 + .5 * Math.sin(t * 40)), 5, 10, V(0, 1, 0)));
  const o = new THREE.Group(), m = malla(unir(partes), mat({ roughness: .62 })); o.add(m); o.userData = { masa: m, pulpa: C('#eecb8f'), extra: [] }; return o;
}

export function brote(r) { // arbolito recién sacado, con su pan de tierra; el origen es el centro de la tierra
  const tierra = C('#5a3720'), osc = C('#37210f'), verde = C('#4f9a35'), claro = C('#b3d84a');
  const partes = [bola(d => r * .8 * (1 + .13 * ruido(d.x * 4, d.y * 4, d.z * 4) + .05 * azar(Math.round(d.x * 9) + Math.round(d.y * 9) * 13 + Math.round(d.z * 9) * 71)), (d, k) => k.copy(tierra).lerp(osc, .5 + .6 * ruido(d.x * 7, d.y * 7, d.z * 7)), 16, 11)];
  partes.push(tubo([V(0, r * .55, 0), V(r * .08, r * 1.2, 0), V(0, r * 1.75, 0)], t => r * (.14 - .05 * t), (t, a, p, k) => k.set('#7a5a2c'), 7, 4, V(0, 0, 1)));
  const hoja = (largo, y, g, sube) => { const h = bola(d => V(d.x * largo / 2, d.y * r * .12 * (1 - .3 * Math.abs(d.x)), d.z * largo * .34), (d, k) => { k.copy(verde).lerp(claro, paso(-.6, 1, d.x) * .7 + .15 * paso(0, 1, d.y)); if (Math.abs(d.z) < .15 && d.y > 0) k.lerp(claro, .6); }, 10, 7); h.translate(largo / 2, 0, 0).rotateZ(sube).rotateY(g).translate(0, y, 0); partes.push(h); };
  hoja(r * 1.5, r * 1.1, .2, .35); hoja(r * 1.4, r * 1.35, 2.4, .4); hoja(r * 1.25, r * 1.55, 4.4, .5); for (let i = 0; i < 3; i++) hoja(r * .8, r * 1.72, i * 2.1 + 1.2, 1); // tres hojas y el penacho
  const o = new THREE.Group(), m = malla(unir(partes), mat({ roughness: .7 })); o.add(m); o.userData = { masa: m, pulpa: claro, extra: [] }; return o;
}
