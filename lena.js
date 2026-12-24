// La leña: el hacha, talar un árbol, el tocón que queda y los leños. Todo en "alturas de humanito".
// Él nunca se anima a mano: los golpes son la grabación "talar"; aquí solo se orienta el hacha y se corrige dónde pararse.
import * as THREE from 'three';
import { G } from './cuerpo.js'; import { piezasArbol, troncoEn, perfilTronco, madera, ALTO_LENO } from './cosas.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), hyp = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), suave = x => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const rota = (g, x, z) => [x * Math.cos(g) + z * Math.sin(g), z * Math.cos(g) - x * Math.sin(g)], ang = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))), ARRIBA = V(0, 1, 0);
const CHOQUE = ((32 | 1024) << 16) | 0xffff; // como los troncos en pie
const LENO = (32 << 16) | 8 | 16 | 32; // cuarto, manos, cosas y troncos; su cuerpo no
const GOLPES = 6, MAX = 6, PEND = .55; // golpes para botarlo, leños a la vez, abertura de la cuña
// cómo va el hacha en cada cuadro de la grabación: hacia dónde apunta el mango (d) y el filo (e), mirando desde él
const TABLA = [[0, [.1, -.05, 1], [.8, -.6, 0]], [4, [.1, -.05, 1], [.8, -.6, 0]], [8, [-.5, -.1, .85], [.4, .2, .6]], [12, [-.85, 0, .5], [.3, .5, .8]], [20, [-.8, .1, -.6], [.3, .6, .2]], [26, [-.72, .58, -.38], [.3, .6, .7]], [29, [-.68, .68, -.28], [.4, .5, .75]], [32, [-.6, .76, .25], [.7, .2, .7]], [34, [.1, 0, 1], [.9, -.25, 0]], [38, [.1, 0, 1], [.9, -.25, 0]]];
const PASEO = [[-.38, .8, .45], [.1, -.4, .9]]; // caminando: mango hacia adelante, arriba y un poco afuera
const FILO = V(.124, .39, 0), MANO34 = V(-.014, .388, .285); // punta del filo en el hacha; dónde queda su mano derecha al pegar
const orientacion = (d, e) => { const y = V(...d).normalize(), x = V(...e); x.addScaledVector(y, -x.dot(y)).normalize(); return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, V().crossVectors(x, y))); };
const GOLPE = (() => { const t = TABLA.find(x => x[0] === 34), filo = FILO.clone().applyQuaternion(orientacion(t[1], t[2])).add(MANO34), e = V(...t[2]).setY(0).normalize(); return { filo, e }; })(); // en su marco: dónde pega el filo y hacia dónde va

export class Lena {
  constructor({ R, mundo, yo, vida, bosque, capa, suena }) {
    Object.assign(this, { R, mundo, yo, vida, bosque, capa, suena, hacha: null, lenos: [], tocones: [], caidas: [], espera: 25, olvido: 45, t: 0, S: .3, job: null });
    this.matMadera = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide });
    vida.faena = c => this.job = this.talar(c); vida.enMano = (c, dt) => this.llevarHacha(c, dt); bosque.otros = () => this.circulos();
    for (let v = 0; v < 3; v++) perfilTronco(v, .1); // se calcula al cargar y no en el primer hachazo
  }
  // ---- el hacha
  sacar(p) { // como el arbolito: queda flotando junto al menú; si ya está afuera, te la trae. false si la tiene él
    let h = this.hacha; if (h && h.c.en === 'nada') h = this.hacha = null; if (h?.c.en === 'suya') return false; if (h?.c.en === 'tuya') return true;
    const origen = V().copy(p).setY(p.y - .12);
    if (!h) h = this.hacha = { c: this.vida.crear('hacha', origen), p: V() };
    const c = h.c; c.b.setTranslation(origen, true); c.pos.copy(origen); c.rot.setFromAxisAngle(V(0, 0, 1), .18); c.b.setRotation(c.rot, true); c.usada = c.tocada = false; c.imp = null; h.p.copy(origen); h.flota = true; h.t = 0; return true;
  }
  guardarHacha() { if (this.hacha) this.vida.quitar(this.hacha.c); this.hacha = null; }
  pasoHacha(dt) {
    const h = this.hacha; if (!h) return; const c = h.c; if (c.en === 'nada') { this.hacha = null; return; }
    if (c.en !== 'mundo') { h.flota = false; h.t = 0; return; }
    if ((h.t += dt) > (h.flota ? this.espera : this.olvido)) return this.guardarHacha();
    if (h.flota) { this.vida.choca(c, (32 << 16) | 8 | 16); this.vida.flotar(c, h.p); }
  }
  llevarHacha(c, dt) { // en su mano: el mango sigue a la derecha y la orientación sale de la tabla
    const { yo } = this, a = yo.accion; c.mano = Math.min(1, c.mano + .02 * dt * 180); c.pos.lerp(yo.agarre('D'), 1 - (1 - c.mano) ** (dt * 180));
    let d = PASEO[0], e = PASEO[1];
    if (a?.n === 'talar' && a.hasta >= 0) { let i = 0; while (i < TABLA.length - 2 && TABLA[i + 1][0] <= a.q) i++; const [q0, d0, e0] = TABLA[i], [q1, d1, e1] = TABLA[i + 1], k = Math.min(1, Math.max(0, (a.q - q0) / (q1 - q0))), mezcla = (x, y) => V(...x).normalize().lerp(V(...y).normalize(), k).toArray(); d = mezcla(d0, d1); e = mezcla(e0, e1); }
    c.rot.slerp(Q().setFromAxisAngle(ARRIBA, yo.giro).multiply(orientacion(d, e)), 1 - Math.exp(-dt * 30)); yo.cierra.D = .95;
  }
  // ---- el corte de un árbol
  altura(a) { return Math.min(.36 / a.k, .8); }
  // el tronco a la altura del corte, en la pieza: centro y radio
  tronco(a) { const h = this.altura(a), t = troncoEn(a.v, h), [x, z] = rota(a.m.rotation.y, t.x * a.k, t.z * a.k); return { x: a.x + x, z: a.z + z, y: a.y + h * a.k, r: t.r * a.k, h }; }
  // medidas del corte en coordenadas del árbol: u apunta hacia el lado del hacha, s0 es el fondo de la cuña
  medidas(a) { const h = this.altura(a), t = troncoEn(a.v, h), g = a.corte - a.m.rotation.y, [x, z] = rota(g, GOLPE.e.x, GOLPE.e.z), u = V(-x, 0, -z); return { h, t, u, v: a.v, s0: t.r - a.golpes / GOLPES * .7 * 2 * t.r }; }
  // el contorno real del tronco a esa altura, recortado por la recta s = s0: "lado" 1 deja lo que sacó el hacha y -1 lo que quedó
  recorte(borde, y, m, lado) {
    let pts = borde.pts.map(p => V(p.x, y, p.z)); if (!lado) return pts;
    const s = p => (p.x - m.t.x) * m.u.x + (p.z - m.t.z) * m.u.z, sale = []; pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length], da = lado * (s(a) - m.s0), db = lado * (s(b) - m.s0); if (da >= 0) sale.push(a); if ((da >= 0) !== (db >= 0)) sale.push(a.clone().lerp(b, da / (da - db))); }); return sale;
  }
  abanico(pts) { // triángulos desde el centro, en varias coronas para que se vean los anillos
    const c = pts.reduce((s, p) => s.add(p), V()).divideScalar(pts.length || 1), tri = [], K = 4, en = (p, k) => c.clone().lerp(p, k / K);
    pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; for (let k = 0; k < K; k++) { tri.push(en(a, k), en(a, k + 1), en(b, k + 1)); if (k) tri.push(en(a, k), en(b, k + 1), en(b, k)); } });
    return tri;
  }
  // una de las dos caras de la cuña (lado = -1 la de abajo, 1 la de arriba)
  cara(m, lado) {
    const { h, t, u, s0 } = m, pts = this.abanico(this.recorte(t, h, m, 1));
    for (const p of pts) { const x = p.x - t.x, z = p.z - t.z; for (let i = 0; i < 4; i++) { p.y = h + lado * Math.max(0, (p.x - t.x) * u.x + (p.z - t.z) * u.z - s0) * PEND; if (p.y === h) break; const q = perfilTronco(m.v, p.y), k = q.r / t.r * 1.012; p.x = q.x + x * k; p.z = q.z + z * k; } } // el tronco cambia de grosor con la altura: cada punto queda a la vez en la cuña y en la corteza
    return { pts, centro: t, r: t.r, hacia: V(0, -lado, 0) };
  }
  // la tapa plana a la altura del corte: solo la parte que el hacha no sacó
  tapa(borde, y, hacia, m) { return { pts: this.abanico(this.recorte(borde, y, m, m && m.s0 < m.t.r ? -1 : 0)), centro: borde, r: borde.r, hacia: V(0, hacia, 0) }; }
  ponerCorte(a) {
    const m = this.medidas(a);
    if (!a.mat) { // este árbol pasa a tener su propio material, que no dibuja lo que está dentro de la cuña
      const U = a.U = { uC: { value: new THREE.Vector2() }, uU: { value: new THREE.Vector2() }, uH: { value: 0 }, uS0: { value: 1 } }; a.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, side: THREE.DoubleSide }); // por dos lados: si queda una rendija se ve madera, no el cuarto
      a.mat.onBeforeCompile = s => { this.bosque.mat.onBeforeCompile(s); Object.assign(s.uniforms, U); s.vertexShader = 'varying vec3 vObj;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;'); s.fragmentShader = 'varying vec3 vObj; uniform vec2 uC, uU; uniform float uH, uS0;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n{ vec2 q = vObj.xz - uC; float s = dot(q, uU); if (length(q) < .24 && s > uS0 && abs(vObj.y - uH) < (s - uS0) * ${PEND}) discard; }`); };
      a.mat.customProgramCacheKey = () => 'corte'; a.m.material = a.mat;
    }
    a.U.uC.value.set(m.t.x, m.t.z); a.U.uU.value.set(m.u.x, m.u.z); a.U.uH.value = m.h; a.U.uS0.value = m.s0;
    if (a.caras) { a.m.remove(a.caras); a.caras.geometry.dispose(); }
    a.caras = new THREE.Mesh(madera([this.cara(m, -1), this.cara(m, 1)]), this.matMadera); a.caras.receiveShadow = true; a.m.add(a.caras);
  }
  astillas(p, n, colores, fuerza, tam) {
    for (let i = 0; i < n; i++) { const g = Math.random() * 6.283; this.vida.mig.push({ p: V().copy(p), v: V(Math.cos(g) * fuerza * Math.random(), .3 + Math.random() * fuerza * 1.3, Math.sin(g) * fuerza * Math.random()), t: 0, s: tam * (.7 + Math.random() * .6), col: new THREE.Color(colores[i % colores.length]) }); }
    while (this.vida.mig.length > 96) this.vida.mig.shift();
  }
  hojas(a, n) { for (let i = 0; i < n; i++) { const g = Math.random() * 6.283, r = .25 + Math.random() * .5; this.astillas(V(a.x + Math.cos(g) * r * a.k, a.y + (1.5 + Math.random() * .7) * a.k, a.z + Math.sin(g) * r * a.k), 1, ['#8fcf45', '#c6e255', '#5aa838'].slice(i % 3), .4, .018); } }
  golpear(a) {
    a.golpes = Math.min(GOLPES, a.golpes + 1); this.ponerCorte(a); this.suena('hachazo'); a.tiembla = .5;
    const t = this.tronco(a), u = V(this.yo.raiz.x - t.x, 0, this.yo.raiz.z - t.z).normalize(); this.astillas(V(t.x, t.y, t.z).addScaledVector(u, t.r), 6, ['#f0d29a', '#8a5a32', '#e3b877'], .9, .013); this.hojas(a, 4);
  }
  // ---- dónde pararse y hacia dónde va a caer
  libreEn(x, z, a) { // ¿se puede parar ahí a talar?
    const { yo, vida, bosque, mundo, R } = this, y = a.y, s = bosque.superficie(x, y + .25, z, .5); if (!s || Math.abs(s.y - y) > .05) return false;
    for (const [i, j] of [[.12, 0], [-.12, 0], [0, .12], [0, -.12]]) { const q = bosque.superficie(x + i, y + .25, z + j, .5); if (!q || Math.abs(q.y - y) > .06) return false; }
    if (bosque.circulos().some(o => o !== a && Math.hypot(x - o.x, z - o.z) < bosque.radio(o) + .24) || (vida.can.b && vida.can.m.visible && hyp(vida.can.pos, { x, z }) < .34)) return false;
    for (let i = 0; i < 8; i++) { const g = i * Math.PI / 4; if (mundo.castRay(new R.Ray({ x, y: y + .5, z }, { x: Math.cos(g), y: 0, z: Math.sin(g) }), .36, true, undefined, G.rayoCuarto)) return false; }
    return true;
  }
  // cuánto camino libre tiene el árbol para caer hacia el rumbo g (0 si no le cabe)
  camino(a, t, g) {
    const { mundo, R, bosque, vida } = this, dx = Math.sin(g), dz = Math.cos(g), L = 2.6 * a.k; let libre = L;
    for (const l of [-.35, 0, .35]) for (const h of [.25, 1.1]) { const r = mundo.castRay(new R.Ray({ x: t.x + dz * l * a.k, y: a.y + h, z: t.z - dx * l * a.k }, { x: dx, y: 0, z: dz }), L, true, undefined, G.rayoCuarto); if (r) libre = Math.min(libre, r.timeOfImpact); }
    for (const o of bosque.arboles) if (o !== a) { const k = (o.x - t.x) * dx + (o.z - t.z) * dz; if (k > 0 && k < L && Math.abs((o.x - t.x) * dz - (o.z - t.z) * dx) < .4) libre = Math.min(libre, k); }
    const cx = vida.ojos.x - t.x, cz = vida.ojos.z - t.z; if (Math.hypot(cx, cz) < 3 && ang(Math.atan2(cx, cz), g) < .8) libre = Math.min(libre, Math.hypot(cx, cz) * .3); // tu cabeza
    return libre;
  }
  rumbo(a, t, px, pz, giro) { // lejos del corte: a su izquierda y adelante; si ahí hay algo, lo más despejado, nunca hacia él
    const [fx, fz] = rota(giro, 1, .45), quiere = Math.atan2(fx, fz), el = Math.atan2(px - t.x, pz - t.z); let mejor = null;
    for (let i = 0; i <= 12; i++) for (const s of i ? [1, -1] : [1]) { const g = quiere + s * i * .262; if (ang(g, el) < 1.31) continue; const libre = this.camino(a, t, g); if (libre >= 2.6 * a.k - 1e-3) return { g, libre: true }; if (!mejor || libre > mejor.l) mejor = { g, l: libre, libre: false }; }
    return mejor ?? { g: el + Math.PI, libre: false };
  }
  sitio(a) { // el punto y el giro desde donde el filo llega justo al tronco
    const { yo } = this, t = this.tronco(a), e = GOLPE.e, lx = GOLPE.filo.x + e.x * (t.r - .015), lz = GOLPE.filo.z + e.z * (t.r - .015), recto = Math.atan2(t.x - yo.raiz.x, t.z - yo.raiz.z) - Math.atan2(lx, lz);
    const giros = [...(a.corte === undefined ? [] : [a.corte]), ...[0, .4, -.4, .8, -.8, 1.2, -1.2, 1.6, -1.6, 2.1, -2.1, 2.6, -2.6, Math.PI].map(d => recto + d)]; let apurado = null;
    for (const giro of giros) { const [x, z] = rota(giro, lx, lz), px = t.x - x, pz = t.z - z; if (!this.libreEn(px, pz, a)) continue; const c = this.rumbo(a, t, px, pz, giro), s = { a, x: px, z: pz, giro, cae: c.g }; if (c.libre || giro === a.corte) return s; apurado ??= s; }
    return apurado;
  }
  buscar(salvo) { const { yo, bosque } = this; for (const a of bosque.arboles.filter(a => a.listo && !a.cae && bosque.alNivel(a) && !salvo?.has(a)).sort((p, q) => hyp(p, yo.raiz) - hyp(q, yo.raiz))) { const s = this.sitio(a); if (s) return s; } return null; }
  // ---- el guion: corre como tarea de vida, así que cualquier cosa lo puede interrumpir
  *talar(c) {
    const { yo, vida } = this; if (c.en !== 'suya' && !(yield* vida.conseguir(c))) return;
    vida.avisos.push(['feliz', 1]); yo.mira = c.pos; for (let t = 0; t < .8;) { yo.alcanzar('D', V().copy(yo.raiz).add(V(0, .55, 0)).addScaledVector(yo.frente(), .24).add(V(-Math.cos(yo.giro) * .14, 0, Math.sin(yo.giro) * .14))); t += yield; } yo.alcanzar('D', null); // la mira contento
    const salvo = new Set(); let s = null;
    while ((s = this.buscar(salvo))) { // si a uno no logra llegar, prueba con otro
      yo.mira = s.a.mira; if (yield* vida.ir(() => s.a.fuera ? null : { x: s.x, z: s.z, giro: s.giro }, hyp(yo.raiz, s) > 1.4, 12)) break; salvo.add(s.a);
    }
    if (!s) { vida.decir('arbol', 2.8); vida.avisos.push(['no', 1]); c.usada = true; yo.mira = vida.ojos; yo.saludo = 0; yield* vida.esperar(1.2); vida.dejar(); return; }
    const a = s.a; a.corte = s.giro; if (a.golpes) this.ponerCorte(a);
    const firme = dt => { const k = Math.min(1, dt * 10), dg = Math.atan2(Math.sin(s.giro - yo.giro), Math.cos(s.giro - yo.giro)); yo.raiz.x += (s.x - yo.raiz.x) * k; yo.raiz.z += (s.z - yo.raiz.z) * k; yo.giro += dg * k; const t = this.tronco(a); yo.mira = V(t.x, t.y + .25, t.z); if (c.en === 'suya') { yo.alcanzar('I', V(0, -.11, 0).applyQuaternion(c.rot).add(c.pos)); yo.cierra.I = .9; } };
    for (let t = 0; t < .2;) { const dt = yield; firme(dt); t += dt; }
    while (a.golpes < GOLPES) {
      if (a.fuera) return; yo.hacer('talar', { desde: 0, ent: .22, vel: 1.1 }); const ac = yo.accion; ac.alMarca = () => { ac.q = ac.m.marca; ac.vel = 0; };
      while (yo.accion === ac && ac.vel) firme(yield); if (yo.accion !== ac) return;
      let dio = false; for (let t = 0; t < .2;) { const dt = yield; firme(dt); t += dt; if (!dio && t > .09) { dio = true; this.golpear(a); } } // el hacha queda un momento clavada
    }
    yo.terminar(); yo.alcanzar('I', null); yo.cierra.I = 0; c.usada = true; const caida = this.derribar(a, s.cae);
    while (!caida.tirado && !caida.fuera) { yo.mira = caida.mira; yield; } if (caida.fuera) return;
    vida.animo = Math.min(1, vida.animo + .2); vida.decir('corazon', 2.6); vida.avisos.push(['feliz', 1]); yo.mira = vida.ojos; yield* vida.accion('fiesta', { vel: 1.1 }); vida.dejar();
  }
  // ---- la caída: desde que cruje, ya no depende de él
  derribar(a, cae) {
    if (a.cae) return a.cae; if (a.golpes < GOLPES || a.corte === undefined) { a.golpes = GOLPES; a.corte ??= Math.atan2(a.x - this.yo.raiz.x, a.z - this.yo.raiz.z); this.ponerCorte(a); }
    if (cae === undefined) { const t = this.tronco(a); cae = this.rumbo(a, t, this.yo.raiz.x, this.yo.raiz.z, a.corte).g; }
    this.suena('cruje'); const c = a.cae = { a, g: cae, fase: 'cruje', t: 0, tirado: false, fuera: false, mira: V().copy(a.mira), h: this.altura(a), P: piezasArbol(a.v, this.altura(a)) }; this.caidas.push(c); return c; // las piezas se hacen mientras cruje, no en el momento de caer
  }
  partir(c) { // cambia el árbol por sus tres piezas, hechas con las mismas funciones: no se nota
    const { a } = c, m = this.medidas(a), P = c.h === m.h ? c.P : piezasArbol(a.v, m.h), yaw = a.m.rotation.y, k = a.k, t = this.tronco(a);
    const pieza = (g, mat, padre) => { const o = new THREE.Mesh(g, mat); o.castShadow = o.receiveShadow = true; padre.add(o); return o; }, grupo = () => { const g = new THREE.Group(); g.userData.lena = true; return g; };
    const toc = grupo(); toc.position.set(a.x, a.y, a.z); toc.rotation.y = yaw; toc.scale.setScalar(k); pieza(P.tocon, a.mat, toc); pieza(madera([this.tapa(P.bajo, m.h, 1, m), this.cara(m, -1)]), this.matMadera, toc); this.capa.add(toc, a.sombra);
    this.bosque.quitar(a); this.capa.add(a.sombra); if (a.caras) { a.caras.geometry.dispose(); a.caras = null; }
    const tocon = { g: toc, sombra: a.sombra, x: t.x, z: t.z, y: a.y, r: t.r, h: m.h * k, k, t: 0, e: 1 }; tocon.cuerpo = this.mundo.createRigidBody(this.R.RigidBodyDesc.fixed().setTranslation(t.x, a.y, t.z)); this.mundo.createCollider(this.R.ColliderDesc.cylinder(tocon.h / 2, t.r).setTranslation(0, tocon.h / 2, 0).setCollisionGroups(CHOQUE), tocon.cuerpo); this.tocones.push(tocon);
    // lo que cae gira sobre el borde del corte
    const F = grupo(), H = new THREE.Group(), dir = V(Math.sin(c.g), 0, Math.cos(c.g)), pivote = V(t.x, t.y, t.z).addScaledVector(dir, t.r); F.position.copy(pivote); H.position.set(a.x, a.y, a.z).sub(pivote); H.rotation.y = yaw; H.scale.setScalar(k); F.add(H); this.capa.add(F);
    const leno = new THREE.Group(); pieza(P.leno, a.mat, leno); pieza(madera([this.tapa(P.bajo, m.h, -1, m), this.cara(m, 1), this.tapa(P.alto, ALTO_LENO, 1)]), this.matMadera, leno); H.add(leno);
    // la copa se aplasta contra el piso en vez de atravesarlo
    const piso = { value: -99 }, mc = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78 }); mc.onBeforeCompile = s => { s.uniforms.uPisoCopa = piso; s.vertexShader = 'uniform float uPisoCopa;\n' + s.vertexShader.replace('#include <project_vertex>', 'vec4 w = modelMatrix * vec4(transformed, 1.); w.y = max(w.y, uPisoCopa); vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;'); }; mc.customProgramCacheKey = () => 'copa';
    const centro = V(0, 1.9, 0), copa = new THREE.Group(), dentro = new THREE.Group(); copa.position.copy(centro); dentro.position.copy(centro).negate(); copa.add(dentro); pieza(P.copa, mc, dentro); H.add(copa);
    Object.assign(c, { fase: 'cae', P: null, F, H, leno, copa, mc, piso, dir, pivote, eje: V().crossVectors(ARRIBA, dir).normalize(), ang: .05, w: .25, h: m.h * k, k, yaw, y: a.y, radio: (P.bajo.r + P.alto.r) / 2 * k, medio: (ALTO_LENO - m.h) / 2 * k, centro: V((P.bajo.x + P.alto.x) / 2, (m.h + ALTO_LENO) / 2, (P.bajo.z + P.alto.z) / 2), revienta: -1 });
  }
  pose(c) { const b = suave((c.ang - .75) / .82); c.F.quaternion.setFromAxisAngle(c.eje, c.ang); c.F.position.copy(c.pivote).addScaledVector(c.dir, .04 * b); c.F.position.y -= c.h * b; } // al final resbala del tocón al piso
  crearLeno(c) { // el leño pasa a ser una cosa más, justo donde quedó
    this.pose(c); const q = c.F.quaternion.clone().multiply(Q().setFromAxisAngle(ARRIBA, c.yaw)), pos = c.centro.clone().multiplyScalar(c.k).applyAxisAngle(ARRIBA, c.yaw).add(c.H.position).applyQuaternion(c.F.quaternion).add(c.F.position);
    pos.y = Math.max(pos.y, c.y + c.radio);
    const m = new THREE.Group(), dentro = c.leno; m.userData = { propio: true, lena: true }; c.H.remove(dentro); dentro.scale.setScalar(c.k); dentro.position.copy(c.centro).multiplyScalar(-c.k); m.add(dentro); this.capa.add(m);
    const l = this.vida.crear('leno', pos, 'mundo', { m, r: c.radio, grupos: LENO, eje: [V(0, -c.medio, 0), V(0, c.medio, 0)], col: [this.R.ColliderDesc.cylinder(c.medio, c.radio)] });
    l.rot.copy(q); l.b.setRotation(q, true); l.b.setAngularDamping(5); l.escala = 1; l.medio = c.medio; m.position.copy(pos); m.quaternion.copy(q); this.lenos.push(l);
    const vivos = this.lenos.filter(x => x.hasta === Infinity); for (let i = 0; i < vivos.length - MAX; i++) vivos[i].hasta = this.vida.t; // el más antiguo se va
  }
  pasoCaida(c, dt) {
    c.t += dt;
    if (c.fase === 'cruje') { const a = c.a; if (a.fuera) { c.fuera = true; return false; } a.m.rotation.x = Math.sin(c.t * 37) * .006 * c.t; if (c.t >= 1) { a.m.rotation.x = a.m.rotation.z = 0; this.partir(c); this.pose(c); } return true; }
    c.piso.value = (c.y + .01) * this.S;
    if (c.fase === 'cae') {
      for (let i = 0; i < 4; i++) { const d = dt / 4; c.w += 4.5 * Math.sin(c.ang) * d; c.ang += c.w * d; if (c.ang < Math.PI / 2) continue; c.ang = Math.PI / 2;
        if (c.revienta < 0) { c.revienta = 0; this.suena('caida'); c.copa.getWorldPosition(c.mira); this.capa.worldToLocal(c.mira); this.astillas(V(c.mira.x, c.y + .2, c.mira.z), 50, ['#8fcf45', '#c6e255', '#5aa838', '#3f8a2e'], 1.6, .028); }
        if (c.w > .5) c.w *= -.24; else { c.w = 0; c.fase = 'quieto'; break; } }
      this.pose(c);
      if (c.fase === 'quieto') { this.crearLeno(c); c.tirado = true; }
    }
    if (c.revienta >= 0) { c.revienta += dt; const e = 1 - suave(c.revienta / .6); c.copa.scale.setScalar(Math.max(.001, e)); c.copa.visible = e > .01; if (c.fase === 'cae') this.capa.updateMatrixWorld(); }
    if (c.fase === 'quieto' && c.revienta > .6) { this.capa.remove(c.F); this.soltarMallas(c.F); c.mc.dispose(); return false; }
    return true;
  }
  soltarMallas(o) { o.traverse(x => x.geometry?.dispose()); }
  // ---- cada cuadro
  cuadro(dt, S) {
    this.t += dt; this.S = S; this.pasoHacha(dt);
    for (const a of this.bosque.arboles) if (a.tiembla > 0) { a.tiembla = Math.max(0, a.tiembla - dt); const x = Math.sin((.5 - a.tiembla) * 34) * .05 * a.tiembla; a.m.rotation.x = x * Math.cos(a.corte); a.m.rotation.z = -x * Math.sin(a.corte); }
    this.caidas = this.caidas.filter(c => this.pasoCaida(c, dt));
    this.tocones = this.tocones.filter(o => { o.t += dt; if (o.t < 40) return true; o.e = Math.max(0, 1 - (o.t - 40) / .8); o.g.scale.setScalar(Math.max(.001, o.k * o.e)); o.sombra.scale.setScalar(Math.max(.001, o.k * o.e)); if (o.e > 0) return true; this.quitarTocon(o); return false; });
    this.lenos = this.lenos.filter(l => { if (l.en === 'mundo') { const v = l.b.linvel(), w = l.b.angvel(); if (Math.abs(v.y) < .02 && Math.hypot(v.x, v.z) < .2 && Math.hypot(w.x, w.y, w.z) < 1.6) { l.b.setLinvel(V(0, v.y, 0), true); l.b.setAngvel(V(), true); } } // casi quieto en el piso: se frena, el cilindro de Rapier no para solo
      if (l.en !== 'nada') return true; this.soltarMallas(l.m); return false; });
  }
  // tocones y leños que estorban al caminar y al plantar: un círculo por tocón y tres a lo largo de cada leño
  circulos() {
    const L = this.tocones.slice();
    for (const l of this.lenos) { if (l.en !== 'mundo' || l.pos.y - this.yo.raiz.y > .45) continue; const g = l.grupo ??= {}, eje = V(0, 1, 0).applyQuaternion(l.rot), n = Math.hypot(eje.x, eje.z), largo = n * l.medio; Object.assign(g, { x: l.pos.x, z: l.pos.z, y: l.pos.y - l.r, ux: n > 1e-3 ? eje.x / n : 1, uz: n > 1e-3 ? eje.z / n : 0, medio: largo, radio: l.r });
      l.circ ??= [0, 1, 2].map(() => ({ grupo: g })); l.circ.forEach((c, i) => { c.x = l.pos.x + eje.x * l.medio * (i - 1) * .75; c.z = l.pos.z + eje.z * l.medio * (i - 1) * .75; c.y = g.y; c.r = l.r; L.push(c); }); }
    return L;
  }
  // ---- cambios del cuarto
  quitarTocon(o) { this.capa.remove(o.g, o.sombra); this.soltarMallas(o.g); this.mundo.removeRigidBody(o.cuerpo); }
  reescala(f, S) {
    this.S = S; if (this.vida.tarea && this.vida.tarea === this.job) this.vida.cancelar(); this.vida.piensa = Math.max(this.vida.piensa, .6); // suelta el hacha y la retoma cuando el tamaño quede quieto
    if (this.hacha) this.hacha.p.multiplyScalar(f);
    for (const o of this.tocones) { o.x *= f; o.z *= f; o.y *= f; o.g.position.multiplyScalar(f); o.sombra.position.multiplyScalar(f); o.cuerpo.setTranslation({ x: o.x, y: o.y, z: o.z }, true); }
    for (const c of this.caidas) if (c.F) { c.pivote.multiplyScalar(f); c.y *= f; this.pose(c); } // las piezas que caen no cambian de tamaño
    for (const a of this.bosque.arboles) if (a.golpes) this.ponerCorte(a); // en árboles recortados el corte se mueve con el tamaño
  }
  mudar(M) { // el visor recentró la pieza
    const giro = Math.atan2(M.elements[8], M.elements[10]), q = Q().setFromAxisAngle(ARRIBA, giro), mueve = c => { c.pos.applyMatrix4(M); c.rot.premultiply(q); c.b.setTranslation(c.pos, true); c.b.setRotation(c.rot, true); };
    if (this.vida.tarea && this.vida.tarea === this.job) this.vida.cancelar();
    if (this.hacha) { this.hacha.p.applyMatrix4(M); mueve(this.hacha.c); } for (const l of this.lenos) mueve(l);
    for (const a of this.bosque.arboles) if (a.corte !== undefined) a.corte += giro;
    for (const o of this.tocones) { const p = V(o.x, o.y, o.z).applyMatrix4(M); o.x = p.x; o.y = p.y; o.z = p.z; o.g.position.applyMatrix4(M); o.g.rotation.y += giro; o.sombra.position.applyMatrix4(M); o.cuerpo.setTranslation(p, true); }
    for (const c of this.caidas) { c.g += giro; if (!c.F) continue; c.pivote.applyMatrix4(M); c.dir.applyQuaternion(q); c.eje.applyQuaternion(q); c.yaw += giro; c.H.rotation.y = c.yaw; c.H.position.applyQuaternion(q); c.y = V(0, c.y, 0).applyMatrix4(M).y; this.pose(c); }
  }
  vaciar() {
    this.guardarHacha(); for (const l of this.lenos) { this.vida.quitar(l); this.soltarMallas(l.m); } this.lenos.length = 0;
    for (const o of this.tocones) this.quitarTocon(o); this.tocones.length = 0;
    for (const c of this.caidas) { c.fuera = true; if (c.F) { this.capa.remove(c.F); this.soltarMallas(c.F); c.mc.dispose(); } } this.caidas.length = 0;
  }
}
