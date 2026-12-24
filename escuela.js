// Los objetos del juego para la consulta (fase 1). Medidas en "alturas de humanito", como todo lo demás. Todo está hecho aquí, sin archivos aparte.
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from './lib/BufferGeometryUtils.js';
const C = c => new THREE.Color(c), azar = n => { const s = Math.sin(n * 127.1) * 43758.5; return s - Math.floor(s); };

// ---- la mesa: tablero de tablas con esquinas redondas y patas con "calcetín" de color
export const MESA = { alto: .38, ancho: 1.3, fondo: .68 }; // el tablero le queda apenas bajo el codo, así alcanza lo que hay encima
export const PALETAS = { madera: { tablas: ['#d9a05f', '#cf9352', '#deaa6c'], canto: '#b87a40', pata: '#35618a', punta: '#e9a13b' }, crema: { tablas: ['#f3e7cd', '#eee0c3', '#f6ecd6'], canto: '#d8c49c', pata: '#35618a', punta: '#e9a13b' } };
const redondo = (a, f, r) => { const s = new THREE.Shape(), x = a / 2, y = f / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return s; };
// plancha acostada de esquinas redondas y bordes suaves: su cara de arriba queda en y
const plancha = (a, f, r, grueso, bisel, y) => { const g = new THREE.ExtrudeGeometry(redondo(a - bisel * 2, f - bisel * 2, r - bisel), { depth: grueso - bisel * 2, bevelThickness: bisel, bevelSize: bisel, bevelSegments: 3, curveSegments: 7 }); g.rotateX(-Math.PI / 2).translate(0, y - grueso + bisel, 0); return toCreasedNormals(g, .7); };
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
