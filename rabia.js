// Modo Rabia (entrega 3): le quitan la tablet y se enoja. Cara de rabia, humo y rabieta en el piso; después se para, se transforma en rojo y se queda mirando. Cuando toma otra vez la tablet vuelve a la normalidad, feliz. Todo en "alturas de humanito".
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), N = 14, VIVE = 1.7; // N: las bocanadas de humo que puede haber a la vez; VIVE: lo que dura cada una

export class Rabia {
  // fase: calma → rabieta → parado (se está parando) → cambia (se transforma) → furia → calma
  constructor({ yo, vida, cometa, mesa, utiles, escena, caras, capa, suena }) {
    Object.assign(this, { yo, vida, cometa, mesa, utiles, suena, fase: 'calma', cara: null, feliz: 0, humo: [], sale: 0, lado: 1, listo: 3, t: 0 }); vida.enojado = () => this.activa;
    let cabeza = null; escena.traverse(o => { if (o.isBone && o.name === 'cabeza') cabeza = o; if (o.isSkinnedMesh && [o.material].flat()[0].name === 'ojos') this.ojos = o; }); this.cabeza = cabeza;
    // ---- las caras: piezas chicas pegadas a la cabeza; se ve una y se guardan las cejas, los ojos y la boca de siempre
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62 }); m.customProgramCacheKey = () => 'cara'; m.onBeforeCompile = s => { s.vertexShader = 'attribute float aLiso;\nvarying float vLiso;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLiso = aLiso;'); s.fragmentShader = 'varying float vLiso;\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .14, vLiso);'); };
    this.juegos = new Map(); this.arma = caras => { const juego = {}; for (const n in caras) { const c = caras[n], g = new THREE.BufferGeometry(), k = c.p.length / 3; for (const [a, x] of [['position', c.p], ['normal', c.n], ['color', c.c]]) g.setAttribute(a, new THREE.Float32BufferAttribute(x, 3)); g.setAttribute('aLiso', new THREE.Float32BufferAttribute(Float32Array.from({ length: k }, (_, i) => i >= k - c.brillo ? 1 : 0), 1)); g.setIndex(c.i); const o = juego[n] = new THREE.Mesh(g, m); o.receiveShadow = true; o.visible = false; cabeza.add(o); } return juego; }; this.deSiempre = caras; this.usar(caras);
    // ---- el humo: bocanadas de dibujo animado, todas en un solo dibujo
    const g = new THREE.InstancedBufferGeometry(), din = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }; g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.aP = din('aP', 4); this.aQ = din('aQ', 2); g.instanceCount = 1; this.uS = { value: 1 };
    this.nube = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { uS: this.uS }, vertexShader: 'attribute vec4 aP;\nattribute vec2 aQ;\nuniform float uS;\nvarying vec2 vQ, vA;\nvoid main() { vQ = position.xy * 1.15; vA = aQ; vec4 m = modelViewMatrix * vec4(aP.xyz, 1.); m.xy += position.xy * aP.w * 1.15 * uS; gl_Position = projectionMatrix * m; }',
      fragmentShader: 'varying vec2 vQ, vA;\nvoid main() { float d = length(vQ) - .6, hh = -1.; vec2 n = vQ / .75; { float z = .5 - dot(vQ, vQ); if (z > 0.) hh = sqrt(z); } for (int i = 0; i < 6; i++) { float a = float(i) * 1.047 + vA.y, R = .46 + .1 * sin(a * 2. + vA.y * 3.); vec2 c = vQ - vec2(cos(a), sin(a)) * .4; float q = dot(c, c), z = R * R - q; if (z > 0. && sqrt(z) > hh) { hh = sqrt(z); n = c / R; } d = min(d, sqrt(q) - R * (.9 + .22 * sin(a * 3. + vA.y))); } float al = smoothstep(.03, -.03, d) * vA.x; if (al < .01) discard; float luz = smoothstep(-.35, .75, dot(normalize(vec3(n, .75)), vec3(.348, .795, .497))); vec3 k = mix(vec3(.56, .55, .6), vec3(.985, .98, .97), luz); k = mix(k, vec3(.42, .4, .46), smoothstep(-.075, -.015, d) * .55); gl_FragColor = vec4(k, al); }' })); this.nube.frustumCulled = false; this.nube.renderOrder = 7; this.nube.visible = false; capa.add(this.nube);
  }
  usar(caras) { caras ??= this.deSiempre; if (!this.juegos.has(caras)) this.juegos.set(caras, this.arma(caras)); for (const n in this.caras) this.caras[n].visible = false; this.caras = this.juegos.get(caras); this.listo = Math.max(this.listo, 3); } // las caras de Humanito o las de Humanita; los primeros cuadros las dejan listas para que no salte después
  get activa() { return this.fase !== 'calma'; }
  antojo() { return this.fase === 'parado' ? Object.assign(this.transforma(), { cierra: true }) : this.saluda?.() ?? null; } // ya se paró después de la rabieta. saluda: en el inicio, le ofrecen la mano (genio.js)
  // ---- le quitaron la tablet
  *rabieta(rincones) {
    const { yo, vida } = this; this.fase = 'rabieta'; this.cara = 'rabia'; this.feliz = 0; this.sale = 0; yo.enojo = 1; yo.mira = yo.asiento ? null : vida.ojos; this.suena('rabia'); let t = 0, pata = 0; try {
      if (!yo.asiento) { // iba caminando con ella: si está pegado a la mesa se aleja, y se sienta de golpe
        while (t < .5) t += yield; if (this.mesa.falta(yo.raiz.x, yo.raiz.z) < .35) for (const p of rincones().slice(0, 2)) if (yield* vida.ir(() => ({ x: p.x, z: p.z }), false, 6)) break; yo.sentarse(); while (yo.asiento && yo.asiento.k < 1) yield; }
      const tiembla = s => { const a = yo.asiento; if (!a) return; a.cabeza += (-.42 - a.cabeza) * .12; /* levanta la cara */ a.vaiven.setFromAxisAngle(V(.6, 0, .8), Math.sin(this.t * 41) * .022 * s); }; t = 0; while (t < 1.3 && yo.asiento) { tiembla(Math.min(1, t * 2)); t += yield; } if (!yo.asiento) return;
      const l = this.dondeTirarse(); if (l) { this.cara = 'grito'; this.suena('rabia'); yo.tirarse(l); } t = 0; // se tira de espalda y patalea
      while (t < (l ? 5.6 : 2.4) && yo.asiento) { if (!l) tiembla(1); else if (t > .6 && pata <= t) { pata = t + .27; this.suena('pataleo'); } t += yield; }
    } finally { if (this.fase === 'rabieta') { this.fase = 'parado'; this.cara = 'rabia'; } }
  }
  enoja() { this.fase = 'parado'; this.cara = 'rabia'; this.feliz = 0; this.yo.enojo = 1; this.suena('rabia'); } // sin rabieta: lo tenían tomado y se soltó (tablet.js). Apenas está de pie, se transforma
  dondeTirarse() { // hacia dónde caben la cabeza y los pies: sin la mesa, una pared ni la caja encima
    const { yo, mesa, utiles } = this, o = yo.raiz, g0 = yo.asiento.mira, S = utiles.estorbos().map(g => utiles.mundo(g)), cabe = (x, z, r) => { const h = mesa.piso(x, mesa.y + .25, z); return h !== null && Math.abs(h - mesa.y) < .06 && mesa.falta(x, z) > r && mesa.holgado(x, z, .6) && !S.some(m => Math.hypot(m.x - x, m.z - z) < r + .3); };
    for (const da of [.35, -.35, 0, .8, -.8, 1.3, -1.3, 1.9, -1.9, 2.5, -2.5, 3.1]) for (const ade of [.12, 0, .28]) { const g = g0 + da, s = Math.sin(g), c = Math.cos(g), x = o.x + s * ade, z = o.z + c * ade; if ([[-.28, .12], [-.52, .24], [.3, .08], [0, .1]].every(([d, r]) => cabe(x + s * d, z + c * d, r))) return { x, z, giro: g }; } return null;
  }
  // ---- se para y se transforma: la agachada para juntar fuerza es la misma grabación del Modo Cometa
  *transforma() {
    const { yo, vida, cometa } = this; this.fase = 'cambia'; this.cara = 'rabia'; yo.meta = null; yo.mira = vida.ojos; try {
      yo.girando = true; for (let g = 0; g < 1.2 && yo.girando;) g += yield; cometa.enrojecer(true); this.suena('sube'); yo.hacer('saltar', { desde: 0, hasta: 13, vel: .9, ent: .35 }); const a = yo.accion; let t = 0;
      while (t < 1.7) { if (a.q >= 12.8) a.vel = 0; cometa.tiembla = Math.min(1, t * 1.2); t += yield; } yo.terminar(); this.estalla(); t = 0; while (t < 1.1) { const k = Math.min(1, t * 4); cometa.abre = k * (1 - Math.max(0, t - .7) / .4); t += yield; }
    } finally { cometa.abre = 0; if (this.fase === 'cambia') { if (cometa.fase !== 'rabia') this.estalla(); this.fase = 'furia'; } }
  }
  estalla() { this.cometa.enrojecer(); this.suena('furia'); this.sale = 0; }
  // ---- la tomó: vuelve a la normalidad
  calmar() { if (!this.activa) return; this.fase = 'calma'; this.cara = 'feliz'; this.feliz = 1; this.yo.enojo = 0; if (this.cometa.rojo) this.cometa.apagar(true); this.suena('feliz'); this.vida.decir('corazon', 2.4); this.vida.animo = Math.min(1, this.vida.animo + .1); }
  alegrar() { this.cara = 'feliz'; this.feliz = 1; this.suena('feliz'); this.vida.decir('corazon', 2.4); this.vida.animo = Math.min(1, this.vida.animo + .2); } // se la entregaron
  sereno() { if (this.cara === 'feliz') { this.cara = null; this.feliz = 0; } }
  apagar() { this.fase = 'calma'; this.cara = null; this.feliz = 0; this.humo.length = 0; this.yo.enojo = 0; if (this.cometa.rojo) this.cometa.apagar(true); } // terminó el juego
  // ---- cada cuadro
  cuadro(dt, S) {
    const { yo, vida, cometa, caras } = this; this.t += dt; const pre = this.listo > 0; if (pre) this.listo--; const c = this.cara;
    for (const n in caras) { const o = caras[n]; o.visible = n === c || pre; o.scale.setScalar(n === c ? 1 : .001); } if (this.ojos) this.ojos.visible = !c; cometa.U.uCara.value = c ? 1 : 0; const ar = this.activa ? 1 : 0; cometa.U.uArde.value += (ar - cometa.U.uArde.value) * Math.min(1, dt * 4);
    if (this.activa) { yo.saludo = Math.min(yo.saludo || .0001, .0001); if (yo.estado === 'depie' && !vida.suya) { yo.cierra.I = 1; if (!this.da) yo.cierra.D = 1; } } /* da: le está dando la mano */
    // el humo le sale de la cabeza, a los dos lados
    const L = this.humo, r = { rabieta: 7.5, parado: 4, cambia: 5, furia: 2.2 }[this.fase] ?? (this.bufa > 0 && (this.bufa -= dt * .25) > 0 ? 3 : 0); /* bufa: molesto, ya casi furioso */ if (r && (this.sale -= dt) <= 0 && L.length < N) { this.sale = 1 / r; this.lado *= -1; const p = this.cabeza.localToWorld(V(this.lado * (.07 + .05 * Math.random()), .36 + .06 * Math.random(), .02)).divideScalar(S); L.push({ p, v: V(this.lado * .07 + (Math.random() - .5) * .08, .34 + Math.random() * .12, (Math.random() - .5) * .1), t: 0, g: Math.random() * 6.28, r: .085 + Math.random() * .04 }); }
    let i = 0; for (const b of L) { b.t += dt; b.p.addScaledVector(b.v, dt); const u = b.t / VIVE; if (u >= 1) continue; this.aP.setXYZW(i, b.p.x, b.p.y, b.p.z, .028 + (b.r - .028) * (1 - (1 - u) ** 2)); this.aQ.setXY(i, Math.min(1, u * 9) * (1 - u ** 3), b.g + b.t * .35); L[i++] = b; } L.length = i; if (pre && !i) this.aQ.setXY(0, 0, 0);
    this.nube.visible = i > 0 || pre; if (this.nube.visible) { this.nube.geometry.instanceCount = Math.max(1, i); this.aP.needsUpdate = this.aQ.needsUpdate = true; this.uS.value = S; }
  }
}
