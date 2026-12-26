// Apariencia: elige el personaje (Humanito o Humanita), su peinado y su ropa. Junta la tenida y el pelo en una sola malla, sobre el mismo esqueleto: se dibuja con las mismas llamadas de siempre.
// Los nombres son los de los archivos pelo-*.glb y ropa-*.glb. "puntas" con "suave" es el Humanito de siempre y usa su modelo original, sin cargar nada.
// Humanita tiene el mismo cuerpo, alto, movimientos y ojos; cambian su cara, su pelo y su ropa. Sus piezas se esculpen en ../humanita
import * as THREE from 'three';
import { GLTFLoader } from './lib/GLTFLoader.js';
import { marcarPelo } from './cometa.js';
export const PELOS = [['puntas', 'Puntas'], ['desordenado', 'Chasquilla'], ['tupe', 'Tupé'], ['melena', 'Melena']];
export const ROPAS = [['suave', 'Polera'], ['poleron', 'Polerón'], ['cargo', 'Cargo'], ['buzo', 'Buzo']];
export const COMETA = { melena: 'traje-cometa-melena' }; // peinados que levantan su propio pelo en Modo Cometa y en Modo Rabia. Los de Humanita lo hacen todos: ver levantar()
export const PERSONAJES = { // el primer peinado y la primera ropa son los de siempre de cada uno
  humanito: { nombre: 'Humanito', pelos: PELOS, ropas: ROPAS, caras: 'caras.json' },
  humanita: { nombre: 'Humanita', ella: true, pelos: [['cola', 'Cola'], ['trenza', 'Trenza'], ['monitos', 'Moñitos'], ['suelto', 'Suelto']], ropas: [['jardinera', 'Jardinera'], ['estrella', 'Estrella'], ['gamer', 'Gamer'], ['aventura', 'Aventura']], caras: 'caras-humanita.json' } };
export const quien = { id: 'humanito', nombre: 'Humanito', ella: false }; // con quién se está jugando
export const suyo = t => t.replaceAll('Humanito', quien.nombre).replace(/\{(.*?)\|(.*?)\}/g, (_, el, ella) => quien.ella ? ella : el); // los textos dicen su nombre; {él|ella} elige según quién sea
const vale = (lista, x) => lista.some(([id]) => id === x) ? x : lista[0][0], deQuien = x => Object.keys(PERSONAJES).find(k => [...PERSONAJES[k].pelos, ...PERSONAJES[k].ropas].some(([n]) => n === x));

// su propio pelo para Modo Cometa y Modo Rabia: lo suelto flota hacia arriba y se pinta azul de la raíz a la punta (Cometa lo vuelve rojo con Rabia)
// La trenza y los mechones de los moñitos no se abren: se curvan enteros hacia afuera. y: desde dónde; largo; giro: cuánto se curvan; x, z: por dónde pasan
const CURVA = { trenza: { y: .6, largo: .36, giro: 2.7, x: .107, z: -.1 }, monitos: { y: .7, largo: .126, giro: 1.9, x: .15, z: .07 } };
const CEN = [0, .8, -.01], AZUL = [[.1, .005, .025, .235], [.17, .008, .053, .49], [.22, .011, .078, .725], [.3, .023, .16, .825], [.38, .04, .29, .95], [.45, .1, .384, 1], [.55, .46, .72, 1]], paso = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const levantar = (pelo, cabeza, curva) => {
  const g = new THREE.BufferGeometry(), P = pelo.attributes.position, N = pelo.attributes.normal, C = pelo.attributes.color, n = P.count, p = new Float32Array(n * 3), m = new Float32Array(n * 3), c = new Float32Array(n * 3), h = new Uint16Array(n * 4), w = new Float32Array(n * 4), R = []; let luz = 0;
  for (let i = 0; i < n; i++) { R.push(Math.hypot(P.getX(i) - CEN[0], P.getY(i) - CEN[1], P.getZ(i) - CEN[2])); luz += C.getX(i) + C.getY(i) + C.getZ(i); } luz /= n; const lejos = [...R].sort((a, b) => a - b)[Math.floor(n * .98)];
  for (let i = 0; i < n; i++) { const x = P.getX(i) - CEN[0], y = P.getY(i) - CEN[1], z = P.getZ(i) - CEN[2], r = R[i], l = Math.hypot(x, z) || 1e-6, ux = x / l, uz = z / l, th = Math.atan2(l, y), t = curva ? 0 : paso(.19, .4, r), a = -t * Math.max(0, th - .35) * .62, r2 = r * (1 + .08 * t), s = Math.sin(a), k = Math.cos(a);
    p[i * 3] = CEN[0] + ux * r2 * Math.sin(th + a); p[i * 3 + 1] = CEN[1] + r2 * Math.cos(th + a); p[i * 3 + 2] = CEN[2] + uz * r2 * Math.sin(th + a);
    const nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i), nu = nx * ux + nz * uz, nt = -nx * uz + nz * ux, nu2 = nu * k + ny * s; m[i * 3] = nu2 * ux - nt * uz; m[i * 3 + 1] = ny * k - nu * s; m[i * 3 + 2] = nu2 * uz + nt * ux;
    if (curva && P.getY(i) < curva.y && P.getZ(i) > curva.z && Math.abs(P.getX(i)) > curva.x * .4) { const la = Math.sign(P.getX(i)), v = Math.min(1.1, (curva.y - P.getY(i)) / curva.largo) * curva.giro, R0 = curva.largo / curva.giro, o = P.getX(i) * la - curva.x, sv = Math.sin(v), cv = Math.cos(v), nl = nx * la; p[i * 3] = la * (curva.x + R0 * (1 - cv) + o * cv); p[i * 3 + 1] = curva.y - R0 * sv + o * sv; m[i * 3] = la * (nl * cv - ny * sv); m[i * 3 + 1] = nl * sv + ny * cv; }
    const q = .14 + (r - .14) / (lejos - .14) * .38; let j = 1; while (j < AZUL.length - 1 && AZUL[j][0] < q) j++; const [A, B] = [AZUL[j - 1], AZUL[j]], f = Math.max(0, Math.min(1, (q - A[0]) / (B[0] - A[0]))), so = Math.max(.72, Math.min(1.2, ((C.getX(i) + C.getY(i) + C.getZ(i)) / luz) ** .35)); for (let e = 0; e < 3; e++) c[i * 3 + e] = Math.min(1, (A[e + 1] + (B[e + 1] - A[e + 1]) * f) * so); // conserva las sombras de los mechones
    h[i * 4] = cabeza; w[i * 4] = 1; }
  for (const [a, x, k] of [['position', p, 3], ['normal', m, 3], ['color', c, 3], ['skinIndex', h, 4], ['skinWeight', w, 4]]) g.setAttribute(a, new THREE.BufferAttribute(x, k)); g.setIndex(pelo.index); return g;
};

export class Apariencia {
  constructor({ escena, guardado, cometa }) { this.cometa = cometa; // créala después de Cometa: usa la malla que Cometa ya marcó
    escena.traverse(o => { if (o.isSkinnedMesh && [o.material].flat()[0].name === 'cuerpo') this.piel = o; });
    this.original = this.piel.geometry; this.piezas = new Map(); this.turno = 0; this.actual = { quien: 'humanito', pelo: 'puntas', ropa: 'suave' }; this.pedida = this.actual; // actual: lo que lleva puesto; pedida: lo último que eligieron, mientras se carga
    this.deCada = {}; for (const k in PERSONAJES) { const { pelos, ropas } = PERSONAJES[k], d = guardado?.deCada?.[k]; this.deCada[k] = { pelo: vale(pelos, d?.pelo), ropa: vale(ropas, d?.ropa) }; } // lo último que llevó cada uno: al volver a él o a ella, sigue igual
    this.avisos = []; this.lista = guardado ? this.poner(guardado.pelo, guardado.ropa, guardado.quien).catch(() => { }) : Promise.resolve(); // para que aparezca ya vestido. Si falta un archivo, se queda con la de siempre
  }
  get guardar() { return { ...this.actual, deCada: this.deCada }; }
  // ---- ropa prestada (módulo 2: de negro): se pone y se devuelve sin tocar lo que la persona eligió ni lo que se guarda
  async prestada(ropa, tenir) { // una malla aparte, con la ropa pedida y su peinado, teñida
    const [r, p] = await Promise.all([this.pieza('ropa-' + ropa), this.pieza('pelo-' + this.actual.pelo)]), g = this.juntar(r, p); g.setAttribute('color', tenir(g)); return g;
  }
  ponerPrestada(g) { this.propia ??= this.piel.geometry; this.piel.geometry = g; }
  devolver() { if (!this.propia) return; this.piel.geometry = this.propia; this.propia = null; }
  avisa(f) { this.avisos.push(f); f(this.actual, this.cara); } // f se llama ahora y cada vez que cambia
  una(f, trae) { if (!this.piezas.has(f)) { const p = trae(); p.catch(() => this.piezas.delete(f)); this.piezas.set(f, p); } return this.piezas.get(f); } // se carga una vez y queda lista
  pieza(f) { return this.una(f, () => new GLTFLoader().loadAsync(f + '.glb').then(g => { let m = null; g.scene.traverse(o => { if (o.isSkinnedMesh && (!m || [o.material].flat()[0].name === 'cuerpo')) m = o; }); return this.ordenar(m); })); } // las tenidas de Humanita traen además los ojos, que son los mismos: no se usan
  caras(id) { return this.una(PERSONAJES[id].caras, () => fetch(PERSONAJES[id].caras).then(r => { if (!r.ok) throw new Error('faltan sus caras'); return r.json(); })); }
  azul(pelo, id) { return COMETA[pelo] ? this.pieza(COMETA[pelo]) : PERSONAJES[id].ella ? this.una('cometa-' + pelo, () => this.pieza('pelo-' + pelo).then(p => levantar(p, this.piel.skeleton.bones.findIndex(b => b.name === 'cabeza'), CURVA[pelo]))) : Promise.resolve(null); }
  async preparar(id = this.pedida.quien) { const { pelos, ropas } = PERSONAJES[id]; for (const f of [() => this.caras(id), ...pelos.map(([n]) => () => this.pieza('pelo-' + n)), ...ropas.map(([n]) => () => this.pieza('ropa-' + n)), ...pelos.map(([n]) => () => this.azul(n, id))]) await f().catch(() => { }); } // al abrir la pantalla «Apariencia»: deja todo cargado, de a una, para que el cambio sea inmediato
  ordenar(m) { // los huesos de la pieza, en el orden de los de Humanito
    const aca = this.piel.skeleton.bones.map(b => b.name), va = m.skeleton.bones.map(b => aca.indexOf(b.name)); if (va.includes(-1)) throw new Error('la pieza trae otro esqueleto');
    const s = m.geometry.attributes.skinIndex; if (va.some((x, i) => x !== i)) for (let i = 0; i < s.array.length; i++) s.array[i] = va[s.array[i]]; return m.geometry;
  }
  async poner(pelo, ropa, id) { // cambia de una vez, cuando todas sus piezas están listas; devuelve lo que quedó puesto. Sin id, lo dice el peinado o la ropa: cada uno tiene los suyos
    id = PERSONAJES[id] ? id : deQuien(pelo) ?? deQuien(ropa) ?? this.pedida.quien; const { pelos, ropas } = PERSONAJES[id], tenia = id === this.pedida.quien ? this.pedida : this.deCada[id]; pelo = vale(pelos, pelo ?? tenia.pelo); ropa = vale(ropas, ropa ?? tenia.ropa);
    const turno = ++this.turno; let g = this.original, azul = null, cara = null; this.pedida = { quien: id, pelo, ropa };
    try { if (id !== 'humanito') cara = await this.caras(id); if (pelo !== 'puntas' || ropa !== 'suave') { const [r, p] = await Promise.all([this.pieza('ropa-' + ropa), this.pieza('pelo-' + pelo)]); azul = await this.azul(pelo, id); if (turno !== this.turno) return this.actual; g = this.juntar(r, p); } else if (turno !== this.turno) return this.actual; } catch (e) { if (turno === this.turno) this.pedida = this.actual; throw e; } // si ya pidió otra cosa, gana la última; si no se pudo cargar, sigue con lo que tenía
    this.devolver(); const antes = this.piel.geometry; this.piel.geometry = g; if (antes !== this.original) antes.dispose(); this.cometa?.usar(azul); this.actual = { quien: id, pelo, ropa }; this.deCada[id] = { pelo, ropa }; this.cara = cara; Object.assign(quien, { id, nombre: PERSONAJES[id].nombre, ella: !!PERSONAJES[id].ella }); for (const f of this.avisos) f(this.actual, cara); return this.actual;
  }
  juntar(ropa, pelo) {
    if (!ropa.attributes.aCara) marcarPelo(ropa); // cejas, pestañas y boca: Rabia las guarda cuando pone otra cara
    const g = new THREE.BufferGeometry(), a = ropa.attributes.position.count, b = pelo.attributes.position.count;
    for (const n of ['position', 'normal', 'color', 'skinIndex', 'skinWeight']) { const x = ropa.attributes[n], y = pelo.attributes[n], t = new x.array.constructor(x.array.length + y.array.length); t.set(x.array); t.set(y.array, x.array.length); g.setAttribute(n, new THREE.BufferAttribute(t, x.itemSize, x.normalized)); }
    const cara = new Float32Array(a + b), marca = new Float32Array(a + b); cara.set(ropa.attributes.aCara.array); marca.fill(1, a); g.setAttribute('aCara', new THREE.BufferAttribute(cara, 1)); g.setAttribute('aPelo', new THREE.BufferAttribute(marca, 1)); // el pelo se marca aquí, sin mirar su color
    const i = ropa.index.array, j = pelo.index.array, k = new Uint32Array(i.length + j.length); k.set(i); for (let q = 0; q < j.length; q++) k[i.length + q] = j[q] + a; g.setIndex(new THREE.BufferAttribute(k, 1)); return g;
  }
}
