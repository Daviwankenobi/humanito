// Módulo 2: la ropa negra del principio, el polerón turquesa del final y la capucha. La tela se reconoce por color: piel, labios y uñas no se tiñen.
import * as THREE from 'three';
import { marcarPelo } from './cometa.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// la piel va de su color al del rubor o al de las uñas (los mismos de crear-humanito.mjs): es piel lo que queda cerca de esas dos líneas
const PIEL = new THREE.Color('#d8925f'), LADOS = ['#cf5f48', '#f0bfa0'].map(c => { const q = new THREE.Color(c), a = V(PIEL.r, PIEL.g, PIEL.b); return new THREE.Line3(a, V(q.r, q.g, q.b)); }), P = V(), Q = V();
export const esPiel = (r, g, b) => LADOS.some(l => l.closestPointToPoint(P.set(r, g, b), true, Q).distanceTo(P) < .075);
const tenir = (g, f) => {
  if (!g.attributes.aPelo) marcarPelo(g); // el Humanito de siempre trae el pelo sin marcar
  const p = g.attributes.position, c = g.attributes.color, pelo = g.attributes.aPelo, n = p.count, sale = new Float32Array(n * 3), t = new THREE.Color();
  for (let i = 0; i < n; i++) { t.setRGB(c.getX(i), c.getY(i), c.getZ(i)); const x = p.getX(i), y = p.getY(i), cabeza = y > .668 && Math.abs(x) < .2; if (!(pelo.getX(i) > .5) && !cabeza && !esPiel(t.r, t.g, t.b)) f(t, .3 * t.r + .55 * t.g + .15 * t.b, x, y); sale[i * 3] = t.r; sale[i * 3 + 1] = t.g; sale[i * 3 + 2] = t.b; }
  return new THREE.BufferAttribute(sale, 3);
};
// devuelven los colores nuevos; la geometría no se toca: quien llama hace g.setAttribute('color', ...) sobre una copia
export const ropaNegra = g => tenir(g, (t, luz, x, y) => { const k = y < .075 ? .034 : .026; t.setRGB(k * (.55 + luz * 1.1), k * (.57 + luz * 1.1), k * (.68 + luz * 1.2)); }); // los zapatos, apenas más claros
export const turquesa = g => tenir(g, (t, luz, x, y) => { if (y < .075) return; if (y < .4 && t.b > t.r) t.setRGB(.06 + luz * .25, .2 + luz * .6, .62 + luz * .5); else if (t.r > t.b * 1.6) { const f = luz / .42; t.setRGB(.05 * f, .52 * f, .47 * f); } }); // sobre la tenida «poleron»

// ---- la capucha: se cuelga del hueso «cabeza» (y, ya abajo, del «cuello»). Mientras está puesta, el pelo se junta en un punto dentro de la cabeza: no se ve ni asoma, con cualquier peinado
const suave = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const EJE = V(0, -.02, -.12); // por detrás y abajo: sobre ese punto se echa hacia atrás al bajarla
const armar = (d, m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(d.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(d.c, 3)); g.setIndex(d.i); const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; return o; };
export class Capucha {
  static async cargar(escena) { return new Capucha(escena, await (await fetch(new URL('capucha.json', import.meta.url))).json()); }
  constructor(escena, datos) {
    let cabeza, cuello; escena.traverse(o => { if (o.isBone && o.name === 'cabeza') cabeza = o; if (o.isBone && o.name === 'cuello') cuello = o; if (o.isSkinnedMesh && [o.material].flat()[0].name === 'cuerpo') this.piel = o; });
    const U = this.U = { uOculta: { value: 0 }, uCara_m2: { value: 0 } }; // uCara_m2: guarda las cejas y la boca de siempre cuando lleva otra cara (en el juego ya lo hace Cometa)
    const parchar = (m, clave) => { const antes = m.onBeforeCompile, k = m.customProgramCacheKey(); m.customProgramCacheKey = () => k + clave; m.onBeforeCompile = (s, r) => { antes.call(m, s, r); Object.assign(s.uniforms, U); s.vertexShader = 'attribute float aPelo_m2, aCara_m2; uniform float uOculta, uCara_m2;\n' /* nombres propios: Cometa ya declara aPelo y aCara en el mismo material */ + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = mix(transformed, vec3(0., .8, -.01), aPelo_m2 * uOculta); transformed = mix(transformed, vec3(0., .76, 0.), aCara_m2 * uCara_m2);'); }; m.needsUpdate = true; };
    parchar(this.piel.material, '-capucha'); const sombra = this.piel.customDepthMaterial ??= new THREE.MeshDepthMaterial(); parchar(sombra, '-capucha-sombra'); // la sombra tampoco muestra el pelo
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, side: THREE.DoubleSide });
    this.puesta = armar(datos.puesta, m); this.abajo = armar(datos.abajo, m); this.giro = new THREE.Group(); this.giro.position.copy(EJE); this.puesta.position.copy(EJE).negate(); this.giro.add(this.puesta); cabeza.add(this.giro); cuello.add(this.abajo);
    this.giro.visible = this.abajo.visible = false; this.k = 1; this.va = 1; this.dura = 1; this.ver(); this.marca();
  }
  marca() { const g = this.piel.geometry; if (g.attributes.aCara_m2) return; if (!g.attributes.aPelo) marcarPelo(g); g.setAttribute('aPelo_m2', g.attributes.aPelo); g.setAttribute('aCara_m2', g.attributes.aCara); } // cambió de tenida o de peinado
  poner(segundos = 0) { this.va = 0; this.dura = segundos; if (!segundos) this.k = 0; this.puesto = true; this.ver(); }
  bajar(segundos = 1.2) { this.va = 1; this.dura = segundos; if (!segundos) this.k = 1; this.puesto = true; this.ver(); }
  quitar() { this.puesto = false; this.k = this.va = 1; this.ver(); } // sin capucha de ninguna clase (ya salió del baño)
  ver() { const k = this.k; this.giro.visible = !!this.puesto && k < .6; this.giro.rotation.x = -1.9 * k; this.giro.scale.setScalar(1 - .6 * k); this.abajo.visible = !!this.puesto && k > .45; this.abajo.scale.setScalar(.7 + .3 * suave((k - .45) / .55)); this.U.uOculta.value = this.puesto ? 1 - suave(k / .2) : 0; /* el pelo sale a medida que la capucha se corre: si esperaba al final, se veía calvo */ }
  cuadro(dt) { this.marca(); if (this.k === this.va) return; const paso = dt / Math.max(.001, this.dura); this.k += Math.max(-paso, Math.min(paso, this.va - this.k)); this.ver(); }
}
