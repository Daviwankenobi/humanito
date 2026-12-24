// Modo Cometa: junta polvo de estrellas a su alrededor, mira hacia arriba y su pelo se vuelve una ola azul. Mide todo en "alturas de humanito".
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), CEN = 'vec3(0., .80, -.01)', paso = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const LUZ = { transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }; // suma luz sin tapar tu cuarto

// marca qué puntos del modelo son pelo (las cejas también son oscuras, pero son piezas chicas)
const marcarPelo = g => {
  const n = g.attributes.position.count, P = g.attributes.position, C = g.attributes.color, I = g.index.array, pa = Int32Array.from({ length: n }, (_, i) => i), raiz = i => { while (pa[i] !== i) i = pa[i] = pa[pa[i]]; return i; }; for (let i = 0; i < I.length; i += 3) { pa[raiz(I[i])] = raiz(I[i + 1]); pa[raiz(I[i + 1])] = raiz(I[i + 2]); }
  const G = new Map(); for (let i = 0; i < n; i++) { const k = raiz(i), o = G.get(k) ?? { n: 0, c: 0, y: 0 }; o.n++; o.c += Math.max(C.getX(i), C.getY(i), C.getZ(i)); o.y += P.getY(i); G.set(k, o); }
  const a = new Float32Array(n); let t = 0; for (let i = 0; i < n; i++) { const o = G.get(raiz(i)); if (o.n > 120 && o.c / o.n < .09 && o.y / o.n > .7) { a[i] = 1; t++; } } g.setAttribute('aPelo', new THREE.BufferAttribute(a, 1)); return t;
};

export class Cometa {
  constructor({ yo, vida, escena, capa, modelo, vestir, nivel, suena }) {
    Object.assign(this, { yo, vida, suena, t: 0, fase: 'nada', n: 0, junta: 0, cambio: 0, brillo: 0, tiembla: 0, abre: 0, onda: 9, listo: 3 });
    const U = this.U = { uT: { value: 0 }, uCambio: { value: 0 }, uCrece: { value: 0 }, uBrillo: { value: 0 }, uN: { value: 0 }, uJunta: { value: 0 }, uOnda: { value: 9 }, uS: { value: 1 } };
    let piel = null; escena.traverse(o => { if (o.isSkinnedMesh && [o.material].flat()[0].name === 'cuerpo') piel = o; }); this.marcados = marcarPelo(piel.geometry);
    const m = piel.material, antes = m.onBeforeCompile; m.customProgramCacheKey = () => 'piel-cometa'; m.onBeforeCompile = s => { // el pelo de siempre se guarda dentro de la cabeza y la luz le bordea el cuerpo
      antes(s); s.uniforms.uCambio = U.uCambio; s.uniforms.uBrillo = U.uBrillo; s.vertexShader = 'attribute float aPelo;\nuniform float uCambio;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed = mix(transformed, ${CEN} + (transformed - ${CEN}) * .26, aPelo * uCambio);`);
      s.fragmentShader = 'uniform float uBrillo;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(.06, .28, .95) * uBrillo * pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 2.4);');
    };
    // ---- el pelo nuevo, sobre el mismo esqueleto
    let g = null; modelo.traverse(o => { if (o.isSkinnedMesh) g = o.geometry; }); const mp = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .34, name: 'cometa' }), pelo = this.pelo = new THREE.SkinnedMesh(g, mp); pelo.bind(piel.skeleton, piel.bindMatrix); piel.parent.add(pelo); vestir(pelo, nivel); pelo.visible = false; const base = mp.onBeforeCompile; mp.customProgramCacheKey = () => 'pelo-cometa';
    mp.onBeforeCompile = s => {
      base(s); Object.assign(s.uniforms, { uT: U.uT, uCrece: U.uCrece, uBrillo: U.uBrillo }); s.vertexShader = 'uniform float uT, uCrece;\nvarying vec3 vP0;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvP0 = position; { vec3 d = transformed - ${CEN}; float l = length(d), k = max(0., l - .17); d.x += sin(uT * 2.1 + l * 5.) * k * k * .22; d.y += sin(uT * 1.6 + l * 4.) * k * k * .1; transformed = ${CEN} + d * uCrece; }`);
      s.fragmentShader = 'uniform float uT, uBrillo;\nvarying vec3 vP0;\nfloat az(vec3 p) { return fract(sin(dot(p, vec3(12.7, 78.2, 37.7))) * 43758.5); }\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float l = length(vP0 - ${CEN}), ola = pow(.5 + .5 * sin(l * 15. - uT * 4.2), 6.); totalEmissiveRadiance += vColor.rgb * (.22 + .5 * ola * smoothstep(.16, .4, l)) * uBrillo;
          vec3 c = floor(vP0 * 34.), f = fract(vP0 * 34.) - .5; float h = az(c), d = length(f - (vec3(az(c + 1.), az(c + 2.), az(c + 3.)) - .5) * .5); if (h > .8) totalEmissiveRadiance += vec3(.75, .9, 1.) * smoothstep(.2, .02, d) * (.5 + .5 * sin(uT * (2. + h * 5.) + h * 60.)) * uBrillo; }`); // olas de luz que corren hacia la punta y estrellitas
    };
    // ---- la energía: cintas que giran, polvo de estrellas y anillos en el suelo
    const G = this.g = new THREE.Group(); G.visible = false; capa.add(G); const luz = (geo, vs, fs, orden) => { const o = new THREE.Mesh(geo, new THREE.ShaderMaterial({ ...LUZ, uniforms: U, vertexShader: vs, fragmentShader: fs })); o.frustumCulled = false; o.renderOrder = orden; G.add(o); return o; };
    luz(new THREE.CylinderGeometry(1, 1, 1, 40, 14, true).translate(0, .5, 0), 'uniform float uT, uN, uJunta;\nvarying vec2 vU;\nvoid main() { vU = uv; float y = uv.y, r = mix(.3 + .2 * sin(y * 2.6 + .25), .62 - .3 * y, uJunta) * (1. + .06 * sin(uv.x * 18.85 + uT * 3. + y * 7.)); gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x * r, .01 + y * (1.1 + .4 * uN), position.z * r, 1.); }',
      `uniform float uT, uN, uJunta;\nvarying vec2 vU;\nvoid main() { float a = vU.x * 3. + vU.y * mix(1.25, 2.1, uJunta) - uT * mix(.42, .75, uJunta), c = abs(fract(a) - .5) * 2., d = abs(fract(a * 2. + .3 + sin(vU.y * 9. + uT) * .08) - .5) * 2.; float cinta = smoothstep(.62, 1., c) * .8 + smoothstep(.86, 1., d) * .45; float al = smoothstep(0., .12, vU.y) * smoothstep(1., .35, vU.y); vec3 k = mix(vec3(.07, .2, .95), vec3(.35, .75, 1.), smoothstep(.75, 1., c)); gl_FragColor = vec4(k, (cinta + .07) * al * uN * .75); }`, 5);
    luz(new THREE.CircleGeometry(1.25, 48).rotateX(-Math.PI / 2).translate(0, .006, 0), 'varying vec2 vP;\nvoid main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      'uniform float uT, uN, uJunta, uOnda;\nvarying vec2 vP;\nvoid main() { float r = length(vP), g = atan(vP.y, vP.x), a = fract(r * 3.2 + uT * mix(-.35, .9, uJunta)); float an = smoothstep(.8, 1., a) * smoothstep(1.2, .5, r) * smoothstep(.12, .3, r) * (.55 + .45 * sin(g * 5. + uT * 1.4 + r * 6.)); float on = exp(-pow((r - uOnda) * 14., 2.)) * smoothstep(1.25, .8, r) * 1.4; gl_FragColor = vec4(mix(vec3(.1, .3, 1.), vec3(.6, .88, 1.), on), an * uN * .6 + on); }', 4);
    const N = 54, q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); q.setIndex([0, 1, 2, 0, 2, 3]); let sem = 7; const az = () => (sem = (sem * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 9; i++) az(); q.setAttribute('aS', new THREE.InstancedBufferAttribute(Float32Array.from({ length: N * 4 }, az), 4)); q.instanceCount = N;
    luz(q, `attribute vec4 aS;\nuniform float uT, uN, uJunta, uS;\nvarying vec2 vQ;\nvarying float vB;\nvoid main() { float f = fract(aS.x + uT * (.22 + .2 * aS.w)); vec3 a, b; float ga = aS.z * 6.283 + f * 2.2 + uT * .3, gb = aS.z * 6.283 + f * f * 5.; a = vec3(sin(ga), 0., cos(ga)) * (.34 + .24 * f + .1 * aS.w); a.y = f * 1.45 * (.5 + .6 * aS.y); b = vec3(sin(gb), 0., cos(gb)) * mix(1.2, .1, f * (2. - f)); b.y = mix(aS.y * 1.5, .5 + .12 * aS.y, f);
      vB = sin(3.1416 * f) * uN; vQ = position.xy; vec4 m = modelViewMatrix * vec4(mix(a, b, uJunta), 1.); m.xy += position.xy * (.018 + .022 * aS.w) * uS * (.5 + .5 * vB); gl_Position = projectionMatrix * m; }`, 'varying vec2 vQ;\nvarying float vB;\nvoid main() { float d = length(vQ), e = exp(-9. * d * d) + .55 * exp(-26. * abs(vQ.x * vQ.y) - 2.6 * d) * smoothstep(1., .4, d); gl_FragColor = vec4(mix(vec3(.25, .55, 1.), vec3(.92, .98, 1.), exp(-14. * d * d)), e * vB); }', 6);
    yo.postura = h => this.postura(h);
  }
  get activo() { return this.fase !== 'nada'; }
  alternar() { if (this.fase === 'nada') this.espera = true; else if (this.fase === 'cometa') this.apagar(); else this.espera = false; } // botón del reloj
  apagar() { this.fase = 'nada'; this.suena('cometaFin'); }
  punto(s, x, y, z) { const { raiz, giro } = this.yo, m = s === 'I' ? 1 : -1, c = Math.cos(giro), n = Math.sin(giro); return V(raiz.x + x * m * c + z * n, raiz.y + y, raiz.z - x * m * n + z * c); }
  *guion() { // junta energía, mira hacia arriba y cambia
    const { yo, vida } = this; yo.meta = null; yo.mira = vida.ojos; vida.globo = null; vida.globoHasta = vida.t; yo.girando = true; for (let g = 0; g < 1.4 && yo.girando;) g += yield; this.fase = 'junta'; // primero queda de frente a ti
    this.suena('juntar'); yo.hacer('saltar', { desde: 0, hasta: 13, vel: .55, ent: .5 }); const a = yo.accion; let t = 0; // la agachada es de una grabación real
    while (t < 3.4) { if (a.q >= 12.8) a.vel = 0; const k = paso(.2, 3.2, t); this.tiembla = k; yo.cierra.I = yo.cierra.D = paso(0, .5, t); for (const s of 'ID') yo.alcanzar(s, this.punto(s, .2, .345 + .02 * k, .11)); t += yield; }
    this.fase = 'arriba'; const cielo = V(), f = yo.frente(); cielo.copy(yo.raiz).addScaledVector(f, 1.1).setY(yo.raiz.y + 4); yo.mira = cielo; t = 0; yo.terminar(); let ya = false;
    while (t < 2.9) { this.tiembla = t < .75 ? 1 : Math.max(0, 1.6 - t) * .6; if (t > .75 && !ya) { ya = true; this.cambiar(); } const k = paso(.6, 1, t); this.abre = k * (1 - paso(2.2, 2.9, t)); yo.cierra.I = yo.cierra.D = 1 - paso(2.2, 2.8, t); for (const s of 'ID') yo.alcanzar(s, t < 2.3 ? this.punto(s, .2 + .09 * k, .36 + .02 * k, .11 - .1 * k) : null); t += yield; }
    this.fase = 'cometa'; yo.mira = vida.ojos; vida.animo = Math.min(1, vida.animo + .1);
  }
  cambiar() { this.cambio = 1; this.onda = .1; this.suena('cometa'); }
  postura(h) { // va encima de la pose de siempre: tiembla por el esfuerzo y abre el pecho al mirar hacia arriba
    const k = this.tiembla, t = this.t, a = this.abre; if (k < .01 && a < .01) return; const g = (n, x, y, z) => h[n].quaternion.multiply(Q.setFromEuler(E.set(x, y, z))), s = (f, o) => Math.sin(t * f + o) * .016 * k; g('pecho', .1 * k * (1 - a) - .16 * a + s(43, 0), s(51, 1), s(39, 2)); g('cabeza', s(47, 3) * .7 - .08 * a, s(41, 4) * .7, 0); g('cintura', s(37, 5) * .6, 0, s(45, 6) * .6);
  }
  cuadro(dt, S) {
    const { yo, vida, U } = this; this.t += dt; if (this.espera && yo.estado === 'depie' && !yo.agarres.size && !vida.suya) { this.espera = false; vida.empezar(this.tarea = this.guion()); }
    if ((this.fase === 'junta' || this.fase === 'arriba') && vida.tarea !== this.tarea) { this.fase = this.cambio ? 'cometa' : 'nada'; this.tiembla = this.abre = 0; yo.cierra.I = 0; yo.alcanzar('I', null); yo.alcanzar('D', null); } // lo tomaste o se cayó a medio camino
    if (this.fase === 'nada') { this.cambio = 0; this.tiembla = this.abre = 0; } if (this.fase === 'cometa') this.tiembla = this.abre = 0;
    const va = (n, m, r) => this[n] += (m - this[n]) * (1 - Math.exp(-dt * r)), f = this.fase; va('n', f === 'junta' ? .95 : f === 'arriba' ? 1 : f === 'cometa' ? .42 : 0, f === 'junta' ? 1.1 : 2.2); va('junta', f === 'junta' || (f === 'arriba' && !this.cambio) ? 1 : 0, 5); va('brillo', f === 'junta' ? .45 : f === 'arriba' ? 1.5 : f === 'cometa' ? .8 : 0, 3.5); this.onda = Math.min(9, this.onda + dt * 1.7);
    this.c = Math.max(0, Math.min(1, (this.c ?? 0) + (this.cambio ? dt * 2.2 : -dt * 2.2))); const c = this.c, rebote = 1 + Math.sin(c * Math.PI) * .16 * this.cambio; U.uCambio.value = paso(0, .55, c); U.uCrece.value = (.3 + .7 * paso(.12, 1, c)) * rebote; // el pelo sale de a poco, con un pequeño rebote
    U.uT.value = this.t % 1000; U.uBrillo.value = this.brillo; U.uN.value = this.n; U.uJunta.value = this.junta; U.uOnda.value = this.onda; U.uS.value = S; const calienta = this.listo > 0; if (calienta) this.listo--; this.pelo.visible = c > .05 || calienta; this.pelo.castShadow = c > .9; this.g.visible = this.n > .01 || this.onda < 1.4 || calienta; // los primeros cuadros preparan los dibujos para que no salte después
    const q = yo.cadera; this.g.position.set(q.x, yo.estado === 'depie' ? yo.raiz.y : q.y - .3, q.z);
  }
}
const Q = new THREE.Quaternion(), E = new THREE.Euler();
