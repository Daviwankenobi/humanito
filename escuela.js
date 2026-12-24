// Los objetos del juego para la consulta (fase 1). Medidas en "alturas de humanito", como todo lo demás. Todo está hecho aquí, sin archivos aparte.
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from './lib/BufferGeometryUtils.js';
const C = c => new THREE.Color(c), azar = n => { const s = Math.sin(n * 127.1) * 43758.5; return s - Math.floor(s); };

// ---- la mesa: tablero de tablas con esquinas redondas y patas con "calcetín" de color
export const MESA = { alto: .38, ancho: 1.3, fondo: .68 }; // el tablero le queda apenas bajo el codo, así alcanza lo que hay encima
export const PALETAS = { madera: { tablas: ['#d9a05f', '#cf9352', '#deaa6c'], canto: '#b87a40', pata: '#35618a', punta: '#e9a13b' }, crema: { tablas: ['#f3e7cd', '#eee0c3', '#f6ecd6'], canto: '#d8c49c', pata: '#35618a', punta: '#e9a13b' } };
const redondo = (a, f, r) => { const s = new THREE.Shape(), x = a / 2, y = f / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return s; };
// plancha acostada de esquinas redondas y bordes suaves: su cara de arriba queda en y
const plancha = (a, f, r, grueso, bisel, y, fino = [3, 7]) => { const g = new THREE.ExtrudeGeometry(redondo(a - bisel * 2, f - bisel * 2, r - bisel), { depth: grueso - bisel * 2, bevelThickness: bisel, bevelSize: bisel, bevelSegments: fino[0], curveSegments: fino[1] }); g.rotateX(-Math.PI / 2).translate(0, y - grueso + bisel, 0); return toCreasedNormals(g, .7); };
const pinta = (g, f) => { const p = g.attributes.position, n = g.attributes.normal, a = new Float32Array(p.count * 3), k = C(0); for (let i = 0; i < p.count; i++) { f(k, p.getX(i), p.getY(i), p.getZ(i), n.getY(i)); k.toArray(a, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
// los azules, el mostaza y el corazón son los de su ropa (ropa/deportiva.mjs)
// un solo dibujo para toda la mesa: arriba van las tablas y, en la franja de abajo, blanco para lo que es de un solo color
const FRANJA = .06, lisa = g => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, .5, FRANJA / 2); return g; };
function vetas({ tablas, canto }) {
  const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), alto = H * (1 - FRANJA), N = 4; x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
  for (let i = 0; i < N; i++) { const y0 = alto * i / N, h = alto / N; x.fillStyle = tablas[i % tablas.length]; x.fillRect(0, y0, W, h + 1); x.save(); x.beginPath(); x.rect(0, y0, W, h); x.clip(); x.strokeStyle = canto;
    for (let j = 0; j < 9; j++) { const y = y0 + h * (j + .3 + azar(i * 9 + j) * .5) / 9, o = 3 + azar(i * 5 + j * 3) * 6, f = azar(i * 7 + j) * 6; x.globalAlpha = .1 + azar(i * 3 + j * 11) * .2; x.lineWidth = 1.5 + azar(i + j * 7) * 3; x.beginPath(); for (let q = 0; q <= W; q += 16) x.lineTo(q, y + Math.sin(q / 170 + f) * o); x.stroke(); }
    const nx = W * (.18 + .64 * azar(i * 13 + 2)), ny = y0 + h * (.35 + .3 * azar(i * 17 + 1)); for (let k = 3; k > 0; k--) { x.globalAlpha = .16; x.lineWidth = 3; x.beginPath(); x.ellipse(nx, ny, k * 13, k * 5.5, .05, 0, 7); x.stroke(); } // un nudo por tabla
    x.restore(); if (i) { x.globalAlpha = .55; x.fillStyle = canto; x.fillRect(0, y0 - 2, W, 4); x.globalAlpha = 1; } }
  x.save(); x.translate(W * .93, alto * .87); x.scale(1, alto * 1.91 / W); x.fillStyle = '#d2453a'; x.beginPath(); x.moveTo(0, 22); x.bezierCurveTo(-44, -6, -24, -36, 0, -15); x.bezierCurveTo(24, -36, 44, -6, 0, 22); x.fill(); x.restore(); // el corazón de su polera, en una esquina
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function mesa(paleta = PALETAS.madera) {
  const { alto, ancho, fondo } = MESA, canto = C(paleta.canto), pata = C(paleta.pata), punta = C(paleta.punta), blanco = C('#fff'), partes = [];
  const tabla = plancha(ancho, fondo, .1, .05, .014, alto), u = tabla.attributes.uv, p = tabla.attributes.position;   const ny = tabla.attributes.normal, arriba = i => { const j = i - i % 3; return ny.getY(j) + ny.getY(j + 1) + ny.getY(j + 2) > 1.5; }; let n = 0; pinta(tabla, k => k.copy(arriba(n++) ? blanco : canto)); // las tablas se ven solo por arriba, y se decide por triángulo entero para que en el borde no se cuele el blanco
  for (let i = 0; i < u.count; i++) if (arriba(i)) u.setXY(i, p.getX(i) / ancho + .5, FRANJA + (.5 - p.getZ(i) / fondo) * (1 - FRANJA)); else u.setXY(i, .5, FRANJA / 2); partes.push(tabla);
  partes.push(lisa(pinta(plancha(ancho - .16, fondo - .16, .06, .05, .008, alto - .049), k => k.copy(canto).multiplyScalar(.92)))); // faldón
  const largo = alto - .05, corte = .3, perfil = [[0, 0], [.024, 0], [.031, .006], [.034, .018], [.037, largo * corte], [.037, largo * corte + .0005], [.05, largo]].map(([r, y]) => new THREE.Vector2(r, y));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const g = new THREE.LatheGeometry(perfil, 16).toNonIndexed(); lisa(pinta(g, (k, x, y) => k.copy(y < largo * corte + .0002 ? punta : pata))); const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const k = 1 - q.getY(i) / largo; q.setX(i, q.getX(i) + sx * (ancho / 2 - .115 + k * .035)); q.setZ(i, q.getZ(i) + sz * (fondo / 2 - .115 + k * .03)); } partes.push(g); } // se abren un poco hacia abajo
  const g = mergeGeometries(partes); g.computeBoundingSphere(); g.computeBoundingBox(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: vetas(paleta), vertexColors: true, roughness: .62 })); m.castShadow = m.receiveShadow = true; return m;
}

// ---- lo que se ordena, la mochila y el letrero. Cada cosa nace con su base en y = 0 y centrada; en userData.medio va la mitad de su ancho, alto y fondo (para tomarla y para que choque)
const placa = (...p) => plancha(...p, [2, 4]); // las piezas chicas llevan menos triángulos
const AZUL = '#35618a', HONDO = '#264a6b', MOSTAZA = '#e9a13b', CREMA = '#f6ecd8', CORAL = '#dd5a45', VERDE = '#5b9a6b', TINTA = '#2b2f3a', HOJA = '#fbf6ea';
const liso = (g, c) => { const k0 = C(c); return pinta(g.index ? g.toNonIndexed() : g, k => k.copy(k0)); };
const corazon = (x, a, b, s, c) => { x.save(); x.translate(a, b); x.scale(s, s); x.fillStyle = c; x.beginPath(); x.moveTo(0, .95); x.bezierCurveTo(-1.9, -.25, -1.05, -1.55, 0, -.65); x.bezierCurveTo(1.05, -1.55, 1.9, -.25, 0, .95); x.fill(); x.restore(); };
// un solo dibujo compartido para tapas, cubos y etiquetas: 4 × 4 casillas; la primera es blanca, para lo que es de un solo color
const LADO = 256, CASILLA = { blanco: 0, mate: 1, lenguaje: 2, ciencias: 3, cuaderno: 4, a: 5, b: 6, estrella: 7, parche: 8, juguetes: 9 };
let lamina = null; const materiales = {};
function dibujos() {
  const c = document.createElement('canvas'); c.width = c.height = LADO * 4; const x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const en = (n, f) => { x.save(); x.translate((CASILLA[n] % 4) * LADO, Math.floor(CASILLA[n] / 4) * LADO); x.beginPath(); x.rect(0, 0, LADO, LADO); x.clip(); f(); x.restore(); }, fondo = q => { x.fillStyle = q; x.fillRect(0, 0, LADO, LADO); };
  const texto = (s, a, b, f, q) => { x.font = `700 ${f}px Baloo, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = q; x.fillText(s, a, b + f * .07); };
  // las tapas son más altas que anchas: el dibujo se aprieta para que en el libro quede sin deformar
  const tapa = (n, q, borde, titulo, dibujo) => en(n, () => { fondo(q); x.scale(1, 155 / 210); const H = LADO * 210 / 155; x.strokeStyle = borde; x.lineWidth = 7; x.beginPath(); x.roundRect(15, 15, LADO - 30, H - 30, 18); x.stroke(); x.fillStyle = CREMA; x.beginPath(); x.roundRect(28, 34, LADO - 56, 62, 16); x.fill(); texto(titulo, LADO / 2, 65, titulo.length > 9 ? 37 : 44, TINTA); dibujo(H); });
  const pintar = () => {
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    tapa('mate', AZUL, '#7fa6c6', 'Matemática', H => { texto('1 2 3', LADO / 2, H * .5, 84, MOSTAZA); texto('+ − ×', LADO / 2, H * .77, 84, CREMA); });
    tapa('lenguaje', CORAL, '#f3a596', 'Lenguaje', H => { texto('Aa', LADO / 2, H * .62, 150, CREMA); });
    tapa('ciencias', VERDE, '#a9d1b2', 'Ciencias', H => { x.save(); x.translate(LADO / 2, H * .63); x.fillStyle = MOSTAZA; x.beginPath(); x.arc(0, 0, 50, 0, 7); x.fill(); x.fillStyle = '#d18a24'; for (const [a, b, r] of [[-18, -14, 11], [20, 12, 14], [-8, 24, 8]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } x.rotate(-.35); x.strokeStyle = CREMA; x.lineWidth = 11; x.beginPath(); x.ellipse(0, 0, 88, 25, 0, -.35, Math.PI + .35); x.stroke(); x.restore(); x.fillStyle = CREMA; for (const [a, b] of [[48, .44], [206, .46], [58, .84], [200, .82]]) { x.beginPath(); x.arc(a, H * b, 5, 0, 7); x.fill(); } });
    en('cuaderno', () => { fondo(MOSTAZA); x.scale(1, 155 / 210); const H = LADO * 210 / 155; x.strokeStyle = '#f3c178'; x.lineWidth = 9; for (let i = -6; i < 9; i++) { x.beginPath(); x.moveTo(i * 44, H); x.lineTo(i * 44 + H, 0); x.stroke(); } x.fillStyle = CREMA; x.beginPath(); x.roundRect(48, 92, LADO - 80, 138, 18); x.fill(); texto('Mi cuaderno', LADO / 2 + 8, 126, 31, TINTA); x.strokeStyle = '#8fb0c9'; x.lineWidth = 5; for (const y of [164, 194]) { x.beginPath(); x.moveTo(70, y); x.lineTo(LADO - 54, y); x.stroke(); } });
    const cara = (n, q, f) => en(n, () => { fondo('#f0d9ae'); x.fillStyle = q; x.beginPath(); x.roundRect(24, 24, LADO - 48, LADO - 48, 34); x.fill(); f(); }), m = LADO / 2;
    cara('a', AZUL, () => texto('A', m, m, 190, CREMA)); cara('b', MOSTAZA, () => texto('B', m, m, 190, CREMA)); const estrella = c => { x.fillStyle = c; x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 34 : 80, a = i * Math.PI / 5 - Math.PI / 2; x.lineTo(m + Math.cos(a) * r, m + 6 + Math.sin(a) * r); } x.fill(); }; cara('estrella', CORAL, () => estrella(CREMA)); en('juguetes', () => { fondo('#fff'); estrella(CORAL); });
    en('parche', () => { fondo('#fff'); corazon(x, m, m + 4, 74, CORAL); }); t.needsUpdate = true;
  };
  pintar(); document.fonts?.load('700 60px Baloo').finally(pintar); return t; // la letra puede llegar después
}
// todo lo de la escuela usa el mismo material: menos trabajo para el visor
const papel = () => materiales.papel ??= new THREE.MeshStandardMaterial({ map: lamina ??= dibujos(), vertexColors: true, roughness: .6 });
// deja cada triángulo en su casilla: elige(normal) dice en cuál va, o nada si es de un solo color; el dibujo se estira de punta a punta de la pieza
function calca(g, elige) {
  const p = g.attributes.position, uv = new Float32Array(p.count * 2), a = V3(), b = V3(), c = V3(), n = V3(); g.computeBoundingBox(); const { min, max } = g.boundingBox, f = (v, e) => (v[e] - min[e]) / (max[e] - min[e] || 1);
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); n.copy(b).sub(a).cross(c.clone().sub(a)).normalize(); const q = elige(n), k = q ? CASILLA[q] : 0;
    [a, b, c].forEach((v, j) => { let s = .5, t = .5; if (q) { const ay = Math.abs(n.y), ax = Math.abs(n.x), az = Math.abs(n.z); if (ay >= ax && ay >= az) { s = f(v, 'x'); t = 1 - f(v, 'z'); if (n.y < 0) s = 1 - s; } else if (ax >= az) { s = n.x > 0 ? 1 - f(v, 'z') : f(v, 'z'); t = f(v, 'y'); } else { s = n.z > 0 ? f(v, 'x') : 1 - f(v, 'x'); t = f(v, 'y'); } }
      const O = .012; s = O + s * (1 - O * 2); t = O + t * (1 - O * 2); uv[(i + j) * 2] = (k % 4 + s) / 4; uv[(i + j) * 2 + 1] = 1 - (Math.floor(k / 4) + 1 - t) / 4; });
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const mover = (g, x, y, z) => g.translate(x, y, z), sinDibujo = g => calca(g, () => null);
// junta las piezas en una sola malla apoyada en y = 0
function armar(partes, material = papel()) {
  const g = mergeGeometries(partes.map(p => { const q = p.index ? p.toNonIndexed() : p; for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) q.deleteAttribute(k); return q; })); g.computeBoundingBox(); const { min, max } = g.boundingBox; g.translate(-(min.x + max.x) / 2, -min.y, -(min.z + max.z) / 2); g.computeBoundingBox(); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, material); m.castShadow = m.receiveShadow = true; m.userData.medio = [(max.x - min.x) / 2, (max.y - min.y) / 2, (max.z - min.z) / 2]; return m;
}
const bolita = (r, x, y, z, c, e = [1, 1, 1], a = 13, b = 9) => sinDibujo(liso(new THREE.SphereGeometry(r, a, b).scale(...e).translate(x, y, z), c));

// un libro acostado, con el lomo a la izquierda
export function libro(dibujo, color, grueso = .038) {
  const w = .155, h = .21, t = .007, L = [];
  L.push(calca(liso(mover(placa(w, h, .01, t, .002, 0), 0, grueso, 0), '#ffffff'), n => n.y > .7 ? dibujo : null)); { const g = L[0], c = g.attributes.color, u = g.attributes.uv, k = C(color); for (let i = 0; i < c.count; i++) if (u.getX(i) < .25 && u.getY(i) > .75) k.toArray(c.array, i * 3); } // la tapa lleva su dibujo; los cantos, su color
  L.push(sinDibujo(liso(placa(w, h, .01, t, .002, t), color)));
  L.push(sinDibujo(liso(new THREE.BoxGeometry(w - .014, grueso - t * 2 + .002, h - .014).translate(.002, grueso / 2, 0), HOJA)));
  const lomo = new THREE.CylinderGeometry(grueso / 2, grueso / 2, h - .004, 12, 1, false, Math.PI, Math.PI).rotateX(Math.PI / 2); lomo.scale(.45, 1, 1); L.push(sinDibujo(liso(lomo.translate(-w / 2 + .006, grueso / 2, 0), color)));
  return armar(L);
}
// cuaderno con espiral
export function cuaderno() {
  const w = .155, h = .205, e = .02, L = [calca(liso(placa(w, h, .012, .005, .0015, e), '#ffffff'), n => n.y > .7 ? 'cuaderno' : null)]; { const c = L[0].attributes.color, u = L[0].attributes.uv, k = C(MOSTAZA); for (let i = 0; i < c.count; i++) if (u.getX(i) < .25 && u.getY(i) > .75) k.toArray(c.array, i * 3); }
  L.push(sinDibujo(liso(placa(w, h, .012, .005, .0015, .005), '#c97f22')), sinDibujo(liso(new THREE.BoxGeometry(w - .008, e - .01, h - .008).translate(0, e / 2, 0), HOJA)));
  for (let i = 0; i < 10; i++) L.push(sinDibujo(liso(new THREE.TorusGeometry(.0135, .0024, 5, 12).translate(-w / 2 + .004, e / 2, (i - 4.5) * .0195), '#5a6472')));
  return armar(L);
}
// lápiz grueso de seis caras, acostado, con la punta hacia +x
export function lapiz(color) {
  const r = .0135, L = [], tubo = (a, b, l, x, c, n = 6) => L.push(sinDibujo(liso(new THREE.CylinderGeometry(b, a, l, n).toNonIndexed().rotateZ(-Math.PI / 2).translate(x + l / 2, 0, 0), c)));
  tubo(r, r, .13, 0, color); tubo(r, r * .42, .03, .13, '#ecc98f'); tubo(r * .42, .0008, .012, .16, color); tubo(r * 1.02, r * 1.02, .014, -.014, '#b9c0c8', 12); tubo(r * .8, r * .98, .018, -.032, '#e58f86', 12); for (const g of L) g.computeVertexNormals(); const o = armar(L); o.castShadow = false; o.userData.sinSombra = true; return o;
}
export function autito() {
  const L = [], rueda = r => new THREE.CylinderGeometry(r, r, .024, 18).rotateX(Math.PI / 2);
  L.push(sinDibujo(liso(mover(placa(.205, .1, .04, .046, .014, .068), 0, 0, 0), CORAL)));
  const angosta = (g, y0, y1) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = (p.getY(i) - y0) / (y1 - y0); p.setX(i, p.getX(i) * (1.14 - .3 * k) - .014); p.setZ(i, p.getZ(i) * (1.04 - .12 * k)); } g.computeVertexNormals(); return toCreasedNormals(g, .7); }; // la cabina se angosta hacia el techo
  L.push(sinDibujo(liso(angosta(placa(.108, .08, .024, .046, .008, .106), .06, .106), '#a9d6e6')), sinDibujo(liso(mover(placa(.1, .078, .026, .018, .007, .117), -.014, 0, 0), CORAL)));
  for (const x of [-.062, .062]) for (const s of [-1, 1]) L.push(sinDibujo(liso(rueda(.028).translate(x, .028, s * .047), TINTA)), sinDibujo(liso(rueda(.014).translate(x, .028, s * .051), MOSTAZA)));
  for (const s of [-1, 1]) L.push(bolita(.0105, .1, .048, s * .029, '#fff3cf', [.6, 1, 1], 10, 8)); return armar(L);
}
export function osito() { // sentado, mirando hacia +z
  const miel = '#b77a3e', claro = '#ecd0a0', L = [bolita(.062, 0, .064, 0, miel, [1, 1.05, .9]), bolita(.043, 0, .062, .026, claro, [1, 1.05, .8]), bolita(.056, 0, .158, .004, miel, [1.06, .96, .95], 18, 12), bolita(.025, 0, .146, .05, claro, [1.15, .85, .8]), bolita(.009, 0, .155, .069, TINTA, [1.3, .9, .7], 10, 8)];
  for (const s of [-1, 1]) L.push(bolita(.021, s * .044, .203, 0, miel, [1, 1, .6]), bolita(.013, s * .044, .203, .009, claro, [1, 1, .5], 12, 8), bolita(.0072, s * .021, .171, .05, TINTA, [1, 1.15, .7], 10, 8), bolita(.025, s * .066, .088, .014, miel, [.85, 1.5, .9]), bolita(.029, s * .043, .026, .055, miel, [.95, .9, 1.45]), bolita(.018, s * .044, .028, .092, claro, [1, 1, .45], 12, 8));
  const nudo = [bolita(.02, -.021, .108, .055, AZUL, [1, .72, .5], 10, 8), bolita(.02, .021, .108, .055, AZUL, [1, .72, .5], 10, 8), bolita(.009, 0, .108, .062, HONDO, [1, 1, .8], 10, 8)]; return armar([...L, ...nudo]);
}
export function cubo(vuelta = 0) { const caras = ['a', 'b', 'estrella'], g = placa(.082, .082, .012, .082, .007, .082); return armar([calca(liso(g, '#ffffff'), n => { const e = Math.abs(n.y) > .9 ? 0 : Math.abs(n.x) > .9 ? 1 : Math.abs(n.z) > .9 ? 2 : -1; return e < 0 ? null : caras[(e + vuelta) % 3]; }).setAttribute('color', orilla(g))]); }
const orilla = g => { const c = g.attributes.color, u = g.attributes.uv, k = C('#f0d9ae'); if (u) for (let i = 0; i < c.count; i++) if (u.getX(i) < .25 && u.getY(i) > .75) k.toArray(c.array, i * 3); return c; };

// ---- la tablet: funda azul de goma y un juego en la pantalla. La pantalla va aparte para poder cambiarle el dibujo después
export const TABLET = { ancho: .3, fondo: .205, grueso: .024 };
export function tablet() {
  const { ancho, fondo, grueso } = TABLET, L = [sinDibujo(liso(placa(ancho, fondo, .03, grueso, .008, grueso), AZUL)), sinDibujo(liso(placa(ancho - .03, fondo - .03, .014, .007, .002, grueso + .005), TINTA)), bolita(.0045, -ancho / 2 + .0215, grueso + .005, 0, '#6d7788', [1, .3, 1], 10, 6)];
  for (const a of [-1, 1]) for (const b of [-1, 1]) L.push(sinDibujo(liso(placa(.05, .05, .02, grueso + .004, .007, grueso + .004).translate(a * (ancho / 2 - .021), 0, b * (fondo / 2 - .021)), MOSTAZA))); // esquinas que amortiguan
  const o = armar(L), W = 512, H = 336, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const pintar = () => { const s = x.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#59c3ee'); s.addColorStop(1, '#d3f2f5'); x.fillStyle = s; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; for (const [a, b, r] of [[90, 74, 24], [118, 66, 30], [148, 76, 22], [372, 108, 18], [394, 100, 25], [420, 110, 17]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }
    x.fillStyle = '#8fd07a'; x.beginPath(); x.ellipse(120, 300, 190, 92, 0, 0, 7); x.ellipse(430, 310, 170, 80, 0, 0, 7); x.fill(); x.fillStyle = '#57a84f'; x.fillRect(0, 268, W, 68); x.fillStyle = '#3f8a3f'; x.fillRect(0, 268, W, 10); x.fillStyle = '#c98645'; for (const [a, b, l] of [[250, 190, 110], [392, 206, 84]]) { x.beginPath(); x.roundRect(a, b, l, 24, 9); x.fill(); }
    for (const [a, b] of [[282, 158], [326, 158], [434, 174]]) { x.fillStyle = '#e59a1c'; x.beginPath(); x.arc(a, b, 16, 0, 7); x.fill(); x.fillStyle = '#ffd75e'; x.beginPath(); x.arc(a, b, 11, 0, 7); x.fill(); } // monedas
    x.fillStyle = '#ef6a4f'; x.beginPath(); x.roundRect(146, 204, 60, 64, 22); x.fill(); x.fillStyle = '#fff'; for (const a of [168, 190]) { x.beginPath(); x.arc(a, 228, 9, 0, 7); x.fill(); } x.fillStyle = TINTA; for (const a of [171, 193]) { x.beginPath(); x.arc(a, 229, 4.5, 0, 7); x.fill(); } // el personaje
    x.fillStyle = 'rgba(20,40,60,.55)'; x.beginPath(); x.roundRect(W - 150, 14, 134, 44, 22); x.fill(); x.fillStyle = '#ffd75e'; x.beginPath(); x.arc(W - 124, 36, 13, 0, 7); x.fill(); x.font = '700 32px Baloo, sans-serif'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText('250', W - 100, 39); t.needsUpdate = true; };
  pintar(); document.fonts?.load('700 32px Baloo').finally(pintar);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(ancho - .052, fondo - .046).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); p.position.y = grueso + .0056; o.add(p); p.userData.sinSombra = true; o.userData.pantalla = p; return o;
}

// ---- la mochila, abierta por arriba y mirando hacia +z
export const MOCHILA = { ancho: .38, alto: .43, fondo: .23 };
// cuerpo por anillos: cada uno { y, a, f, r, z } es un rectángulo redondo a esa altura; lados(ángulo) da su contorno
function anillos(L, color, n = 44) {
  const P = [], I = [], col = [], k = C(0); L.forEach(({ y, a, f, z = 0, e = 3.4 }, j) => { for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); P.push(Math.sign(c) * Math.abs(c) ** (2 / e) * a, y, z + Math.sign(s) * Math.abs(s) ** (2 / e) * f); color(k, j, t); k.toArray(col, (j * n + i) * 3); if (j) { const q = (j - 1) * n + i, w = (j - 1) * n + (i + 1) % n; I.push(q, q + n, w, w, q + n, w + n); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(I); g.computeVertexNormals(); return sinDibujo(g.toNonIndexed());
}
function tira(curva, ancho, grueso, color, n) { // correa plana que sigue una curva en el plano y–z
  const P = [], I = [], m = 12; for (let j = 0; j <= n; j++) { const p = curva.getPoint(j / n), t = curva.getTangent(j / n), l = V3(1, 0, 0), h = V3().crossVectors(t, l).normalize(); for (let i = 0; i < m; i++) { const a = i / m * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), u = Math.sign(c) * Math.abs(c) ** .5 * ancho / 2, v = s * grueso / 2; P.push(p.x + u, p.y + h.y * v, p.z + h.z * v); if (j) { const q = (j - 1) * m + i, w = (j - 1) * m + (i + 1) % m; I.push(q, w, q + m, w, w + m, q + m); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return sinDibujo(liso(g.toNonIndexed(), color));
}
export function mochila() {
  const { ancho, alto, fondo } = MOCHILA, A = ancho / 2, F = fondo / 2, L = [], azul = C(AZUL), hondo = C(HONDO), dentro = C('#1c3247'), mos = C(MOSTAZA);
  const fuera = [[0, .8], [.004, .88], [.02, .955], [.055, 1], [.14, 1.03], [.24, 1.02], [.31, .97], [.355, .92]].map(([y, k]) => ({ y, a: A * k, f: F * k })), boca = { y: .366, a: A * .9, f: F * .88 };
  L.push(anillos([{ y: 0, a: .001, f: .001 }, ...fuera, boca, { y: .366, a: A * .84, f: F * .78 }, { y: .34, a: A * .84, f: F * .78 }, { y: .03, a: A * .84, f: F * .8 }, { y: .028, a: .001, f: .001 }], (k, j) => k.copy(j < 4 ? hondo : j < 9 ? azul : j < 11 ? mos : dentro)));
  L.push(anillos([{ y: .05, a: .001, f: .001 }, ...[[.05, .84], [.056, .93], [.075, 1], [.13, 1.04], [.185, 1], [.203, .93], [.208, .84]].map(([y, k]) => ({ y, a: A * .7 * k, f: .052 * k })), { y: .208, a: .001, f: .001 }].map(q => ({ ...q, z: F * .93 })), k => k.copy(mos))); // bolsillo
  const cierre = new THREE.CapsuleGeometry(.0042, A * 1.05, 4, 8).rotateZ(Math.PI / 2).translate(0, .176, F * .93 + .0515); L.push(sinDibujo(liso(cierre, HONDO)), bolita(.0075, A * .42, .165, F * .93 + .0555, CREMA, [.8, 1.6, .6], 10, 8));
  const par = new THREE.CircleGeometry(.036, 28).translate(0, .112, F * .93 + .0555); L.push(calca(liso(par, '#ffffff'), () => 'parche')); // el corazón
  for (const s of [-1, 1]) L.push(tira(new THREE.CatmullRomCurve3([V3(s * A * .5, .335, -F * .8), V3(s * A * .58, .385, -F - .03), V3(s * A * .74, .3, -F - .095), V3(s * A * .84, .13, -F - .075), V3(s * A * .78, .04, -F * .9)]), .056, .016, MOSTAZA, 22)); // tirantes, por atrás
  const asa = new THREE.TorusGeometry(.045, .01, 8, 18, Math.PI).translate(0, .352, -F * .84); L.push(sinDibujo(liso(asa, HONDO))); const o = armar(L, materiales.tela ??= new THREE.MeshStandardMaterial({ map: papel().map, vertexColors: true, roughness: .85, side: THREE.DoubleSide })); return o;
}
export function caja() { // la caja de los juguetes: madera con asas y una franja azul
  const a = .42, f = .3, h = .2, g = .02, L = [], M = ['#d9a05f', '#cf9352', '#deaa6c']; L.push(sinDibujo(liso(placa(a, f, .02, g, .004, g), M[1])));
  for (const s of [-1, 1]) { L.push(sinDibujo(liso(placa(a, h, .014, g, .005, 0).rotateX(Math.PI / 2).translate(0, h / 2, s * (f / 2 - g / 2) + g / 2), M[0])), sinDibujo(liso(placa(f - g * 2, h, .01, g, .005, 0).rotateX(Math.PI / 2).rotateY(Math.PI / 2).translate(s * (a / 2 - g / 2) + g / 2, h / 2, 0), M[2]))); }
  L.push(sinDibujo(liso(placa(a + .006, .05, .01, .006, .002, 0).rotateX(Math.PI / 2).translate(0, h * .5, f / 2 + .004), AZUL))); for (const s of [-1, 1]) L.push(sinDibujo(liso(new THREE.TorusGeometry(.034, .008, 8, 18, Math.PI).rotateZ(Math.PI).rotateY(Math.PI / 2).translate(s * (a / 2 + .006), h * .72, 0), MOSTAZA)));
  L.push(calca(liso(new THREE.CircleGeometry(.036, 28).translate(0, h * .5, f / 2 + .0055), '#ffffff'), () => 'juguetes')); return armar(L);
}

// ---- el letrero, de pie detrás de la mesa y echado hacia atrás para leerlo desde arriba
export const LETRERO = { ancho: 1.24, alto: .56, abajo: .6, inclina: .2, atras: .36 }, FRASE = [['No puedes jugar con la ', '*tablet'], ['hasta no ordenar tu ', '*mochila'], ['para el colegio y la ', '*mesa', '.']];
export function letrero(frase = FRASE) {
  const { ancho, alto, abajo, inclina } = LETRERO, o = new THREE.Group(), L = [], marco = '#cf9352';
  const tabla = placa(ancho, alto, .06, .04, .01, 0).rotateX(Math.PI / 2).translate(0, 0, .02); L.push(sinDibujo(liso(tabla, marco)));
  for (const s of [-1, 1]) L.push(bolita(.013, s * (ancho / 2 - .034), alto / 2 - .034, .021, MOSTAZA, [1, 1, .5], 12, 8), bolita(.013, s * (ancho / 2 - .034), -alto / 2 + .034, .021, MOSTAZA, [1, 1, .5], 12, 8));
  const cara = new THREE.Group(), g = mergeGeometries(L.map(p => { const q = p.index ? p.toNonIndexed() : p; return q; })), t = new THREE.Mesh(g, papel()); t.castShadow = t.receiveShadow = true; cara.add(t);
  const W = 1024, H = Math.round(W * (alto - .06) / (ancho - .06)), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  const pintar = () => { x.clearRect(0, 0, W, H); x.fillStyle = CREMA; x.beginPath(); x.roundRect(0, 0, W, H, 44); x.fill(); x.font = '700 72px Baloo, sans-serif'; x.textAlign = 'left'; x.textBaseline = 'middle'; const e = H / (frase.length + .7); frase.forEach((l, i) => { const an = l.reduce((s, p) => s + x.measureText(p.replace('*', '')).width, 0); let a = (W - an) / 2; for (const p of l) { const s = p.replace('*', ''); x.fillStyle = p[0] === '*' ? '#c8442f' : '#21405c'; x.fillText(s, a, e * (i + .85) + 5); a += x.measureText(s).width; } }); tx.needsUpdate = true; };
  pintar(); document.fonts?.load('700 72px Baloo').finally(pintar); const h = new THREE.Mesh(new THREE.PlaneGeometry(ancho - .06, alto - .06), new THREE.MeshStandardMaterial({ map: tx, transparent: true, roughness: .8 })); h.position.z = .0215; h.receiveShadow = true; cara.add(h);
  cara.position.set(0, abajo + alto / 2, 0); cara.rotation.x = -inclina; o.add(cara);
  const pies = []; for (const s of [-1, 1]) { const x0 = s * (ancho / 2 - .2); pies.push(sinDibujo(liso(new THREE.CylinderGeometry(.024, .028, abajo + alto * .7, 14).translate(x0, (abajo + alto * .7) / 2, -.052), '#b87a40')), sinDibujo(liso(placa(.075, .28, .03, .028, .008, .028).translate(x0, 0, -.052), '#cf9352'))); }
  const p = new THREE.Mesh(mergeGeometries(pies.map(q => q.index ? q.toNonIndexed() : q)), papel()); p.castShadow = p.receiveShadow = true; o.add(p); o.userData.cara = cara; return o;
}
// lo que queda desordenado sobre la mesa: a y b son su lugar en el tablero (ver mesa.punto), giro en radianes y sobre qué otra cosa está
export const DESORDEN = [
  { id: 'tablet', tipo: 'tablet', hacer: tablet, a: .02, b: .13, giro: .12 },
  { id: 'mate', tipo: 'escuela', hacer: () => libro('mate', AZUL, .042), a: -.42, b: -.12, giro: .35 }, { id: 'lenguaje', tipo: 'escuela', hacer: () => libro('lenguaje', CORAL, .034), a: -.38, b: -.1, giro: -.22, sobre: 'mate' }, { id: 'ciencias', tipo: 'escuela', hacer: () => libro('ciencias', VERDE, .038), a: .47, b: .1, giro: -.5 },
  { id: 'cuaderno', tipo: 'escuela', hacer: cuaderno, a: -.43, b: .17, giro: -.4 }, ...[[AZUL, -.2, .02, .9], [CORAL, .27, .24, -.25], [VERDE, .27, -.02, 2.3], [MOSTAZA, -.12, -.2, -.3]].map(([c, a, b, giro], i) => ({ id: 'lapiz' + (i + 1), tipo: 'escuela', hacer: () => lapiz(c), a, b, giro })),
  { id: 'autito', tipo: 'juguete', hacer: autito, a: .1, b: -.2, giro: .5 }, { id: 'osito', tipo: 'juguete', hacer: osito, a: .34, b: -.19, giro: -.25 }, { id: 'cubo1', tipo: 'juguete', hacer: () => cubo(0), a: .54, b: -.15, giro: .3 }, { id: 'cubo2', tipo: 'juguete', hacer: () => cubo(1), a: -.18, b: .24, giro: -.55 },
];
