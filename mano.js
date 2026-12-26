// Tu mano completa: el modelo de mano que Meta publicó para la web, movido por los 25 puntos que entrega el visor. Reemplaza a las 25 bolas que recortaban a Humanito.
// Se ajusta sola a la mano de cada persona: el largo de cada hueso sale de la distancia entre sus puntos, y el grosor, del radio que da el visor.
import * as THREE from 'three';
import { GLTFLoader } from './lib/GLTFLoader.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), a = V(), b = V(), p = V(), e = V(), q = new THREE.Quaternion(), M = new THREE.Matrix4();
const DEDOS = ['thumb', 'index-finger', 'middle-finger', 'ring-finger', 'pinky-finger'], FALANGES = d => (d === 'thumb' ? ['metacarpal', 'phalanx-proximal', 'phalanx-distal', 'tip'] : ['metacarpal', 'phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip']).map(x => d + '-' + x);
const SIGUE = Object.fromEntries(DEDOS.flatMap(d => { const f = FALANGES(d); return f.slice(1).map((n, i) => [f[i], n]); })); // cada punto y el que viene hacia la yema
// la mano de tamaño normal del Quest, en milímetros: [radio, distancia al punto que sigue]. Medida en las manos grabadas que trae el visor simulado; con ella el modelo calza a escala 1
export const NORMAL = {"wrist": [21.46,0],"thumb-metacarpal": [19.38,32.5],"thumb-phalanx-proximal": [12.28,33.8],"thumb-phalanx-distal": [9.77,24.6],"thumb-tip": [8.77,0],"index-finger-metacarpal": [21.23,59.7],"index-finger-phalanx-proximal": [10.3,37.9],"index-finger-phalanx-intermediate": [8.54,24.3],"index-finger-phalanx-distal": [7.64,22.4],"index-finger-tip": [6.64,0],"middle-finger-metacarpal": [21.23,61.6],"middle-finger-phalanx-proximal": [11.17,42.9],"middle-finger-phalanx-intermediate": [8.03,27.5],"middle-finger-phalanx-distal": [7.63,25],"middle-finger-tip": [6.63,0],"ring-finger-metacarpal": [19.09,54],"ring-finger-phalanx-proximal": [9.92,39],"ring-finger-phalanx-intermediate": [7.61,26.6],"ring-finger-phalanx-distal": [7.23,24.4],"ring-finger-tip": [6.23,0],"pinky-finger-metacarpal": [18.09,45.7],"pinky-finger-phalanx-proximal": [8.48,30.7],"pinky-finger-phalanx-intermediate": [6.76,20.3],"pinky-finger-phalanx-distal": [6.43,22],"pinky-finger-tip": [5.43,0]};
export const LIM = { min: .55, max: 1.5, rapido: 6, lento: .8, estable: 1.5 }; // tope del ajuste; al aparecer la mano se ajusta rápido y después de a poco, para que no tiemble

export class Mano {
  constructor({ escena, lado }) { Object.assign(this, { escena, lado, lista: false, visto: 0, escala: 1, modo: 'real' }); this.largo = {}; this.grosor = {}; }
  async cargar() {
    const g = await new GLTFLoader().loadAsync(`mano-${this.lado === 'left' ? 'izquierda' : 'derecha'}.glb`); let s; g.scene.traverse(o => { if (o.isSkinnedMesh) s = o; });
    const nombres = s.skeleton.bones.map(x => x.name), inv = s.skeleton.boneInverses.map(m => m.clone()); this.huesos = nombres.map(n => { const o = new THREE.Bone(); o.name = n; o.matrixAutoUpdate = o.matrixWorldAutoUpdate = false; return o; }); this.i = Object.fromEntries(nombres.map((n, i) => [n, i]));
    const reposo = inv.map(m => V().setFromMatrixPosition(m.clone().invert())); this.modelo = Object.fromEntries(Object.entries(SIGUE).map(([n, s]) => [n, /distal/.test(n) ? NORMAL[n][1] / 1000 : reposo[this.i[n]].distanceTo(reposo[this.i[s]])])); // en la última falange, el punto de la yema del modelo no está en la punta: vale la medida del visor
    const esq = new THREE.Skeleton(this.huesos, inv), malla = (mat, orden) => { const m = new THREE.SkinnedMesh(s.geometry, mat); m.bind(esq, new THREE.Matrix4()); m.frustumCulled = false; m.renderOrder = orden; m.visible = false; m.matrixAutoUpdate = false; this.escena.add(m); return m; };
    this.tapa = malla(new THREE.MeshBasicMaterial({ colorWrite: false }), -10); // no se ve: solo deja pasar tu mano de verdad por delante del juego
    this.piel = malla(PIEL(), 9); this.lista = true; return this;
  }
  // mide la mano de esta persona. dt lento: el visor ya la conoce y solo se corrige de a poco
  medir(j, dt) {
    const k = this.visto ? 1 - Math.exp(-dt * (this.visto < LIM.estable ? LIM.rapido : LIM.lento)) : 1 /* recién aparece: toma su medida al tiro */, lim = x => Math.min(LIM.max, Math.max(LIM.min, x)), va = (o, n, x) => { if (isFinite(x)) o[n] = o[n] === undefined ? lim(x) : o[n] + (lim(x) - o[n]) * k; };
    let suma = 0, total = 0; for (const n in SIGUE) { const l = a.setFromMatrixPosition(j[n].matrixWorld).distanceTo(b.setFromMatrixPosition(j[SIGUE[n]].matrixWorld)); va(this.largo, n, l / this.modelo[n]); if (!/metacarpal/.test(n)) { suma += l; total += NORMAL[n][1] / 1000; } }
    va(this, 'escala', suma / total); for (const n in this.i) { const r = j[n]?.jointRadius; va(this.grosor, n, r > .003 ? r * 1000 / NORMAL[n][0] : this.escala); } this.visto += dt;
  }
  cuadro(dt, m, activa) {
    if (!this.lista) return; const si = activa && m.ok, j = m.mano.joints; if (!m.ok && m.perdida > 2) this.visto = 0; /* puede ser otra persona: vuelve a medir */ this.tapa.visible = si; this.piel.visible = si && this.modo === 'dibujada'; if (!si) return; m.mano.updateMatrixWorld(true); /* si no, unos dedos quedan un cuadro atrás de otros */ this.medir(j, dt);
    for (const n in this.i) { const h = this.huesos[this.i[n]], de = j[n]; if (!de) continue; const s = this.escala, dedo = !/metacarpal|wrist/.test(n), r = dedo ? this.grosor[n] : s, l = this.largo[n] ?? r; de.matrixWorld.decompose(p, q, e); h.matrixWorld.compose(p, q, e.set(r, r, l)); }
  }
}
// la mano dibujada: casi transparente al centro y con el borde claro, y se borra hacia la muñeca
const PIEL = () => { const m = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false, toneMapped: false }); m.onBeforeCompile = s => { s.uniforms.uBorde = { value: new THREE.Color('#fff6e0') }; s.uniforms.uFondo = { value: new THREE.Color('#0d4f50') };
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vN; varying vec3 vO; varying float vM;').replace('#include <skinning_vertex>', '#include <skinning_vertex>\nvec4 nP = skinMatrix * bindMatrix * vec4(normal, 0.); vN = normalize((modelViewMatrix * bindMatrixInverse * nP).xyz); vO = -(modelViewMatrix * vec4(transformed, 1.)).xyz; vM = position.y;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vN; varying vec3 vO; varying float vM; uniform vec3 uBorde; uniform vec3 uFondo;').replace('#include <opaque_fragment>', 'float f = pow(1. - clamp(dot(normalize(vN), normalize(vO)), 0., 1.), 1.7); float fin = 1. - smoothstep(.035, .075, vM); diffuseColor.a = mix(.1, .96, smoothstep(.12, .7, f)) * fin; outgoingLight = mix(uFondo, uBorde, smoothstep(.05, .4, f));\n#include <opaque_fragment>'); }; return m; };
