// La mesa del juego dentro del cuarto: busca dónde cabe, es firme, él la rodea al caminar y crece con él. Todo en "alturas de humanito".
import * as THREE from 'three';
import { G } from './cuerpo.js'; import { mesa, MESA, PALETAS } from './escuela.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), HX = MESA.ancho / 2, HZ = MESA.fondo / 2, ALTO = MESA.alto, PI2 = Math.PI * 2, corto = a => Math.atan2(Math.sin(a), Math.cos(a));
const grupo = (soy, choco) => (soy << 16) | choco;
// el tablero son dos piezas: una la ven solo los rayos que buscan piso (así él puede pararse encima) y la otra es la que choca. Así estar al lado de la mesa no le quita la calma, igual que con los árboles
const PISABLE = grupo(8, 256), FIRME = grupo(32 | 1024, 0xffff), SOLO_EL = grupo(32, 1 | 2 | 4 | 64 | 128 | 512); // SOLO_EL: bajo la mesa caben las cosas, pero él no
const SOLA = { a0: -HX, a1: HX, b0: -HZ, b1: HZ }; // la huella: el rectángulo que él rodea y que tiene que caber en la pieza. Con el letrero atrás y las cosas a los lados, crece (ver utiles.js)
const PASO = .1, RODEA = .2, ESQUINA = .3; // cuánto se le acerca, desde dónde ve que le estorba y por dónde dobla las esquinas

export class Mesa {
  constructor({ R, mundo, yo, vida, bosque, capa, persona, dentro }) { // persona(): { ojos, dir, lejos, piso }; dentro(x, z): ¿es piso de esta pieza?
    Object.assign(this, { R, mundo, yo, vida, bosque, persona, dentro, hay: false, g: 0, x: 0, y: 0, z: 0, giro: 0, yBien: 0, revisa: 0, t: 0, cuerpo: null, veto: null, colgado: 0, tumbado: 0, h: SOLA, lleva: null }); // lleva: lo que se mueve con la mesa (utiles.js)
    const m = this.m = new THREE.Group(); m.add(mesa(PALETAS.madera)); m.visible = false; capa.add(m);
    const c = document.createElement('canvas'); c.width = 256; c.height = 160; const x = c.getContext('2d'); x.filter = 'blur(13px)'; x.fillStyle = 'rgba(0,0,0,.42)'; x.beginPath(); x.roundRect(34, 34, 188, 92, 20); x.fill(); // sombra suave en el piso: se ve aunque él esté lejos
    const s = new THREE.Mesh(new THREE.PlaneGeometry(MESA.ancho * 256 / 188, MESA.fondo * 160 / 92).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); s.position.y = .004; m.add(s);
    yo.bordeAlto = ALTO; yo.borde = (x, z) => this.hay && this.suelo ? this.falta(x, z) : 9; // para que levante las manos antes de llegar (cuerpo.js, alzarManos)
    const frena = yo.evita, desvio = vida.desvio; yo.evita = (x, z) => frena?.(x, z) || this.frena(x, z); vida.desvio = q => desvio?.(q) ?? this.desvio(q); bosque.ocupado = (x, z) => this.hay && (this.falta(x, z) < .3 || !this.holgado(x, z) || this.oculto(x, z));
  }
  // ---- medidas
  local(x, z) { const c = Math.cos(this.giro), s = Math.sin(this.giro), a = x - this.x, b = z - this.z; return [a * c - b * s, a * s + b * c]; }
  punto(a, b) { const c = Math.cos(this.giro), s = Math.sin(this.giro); return V(this.x + a * c + b * s, this.y + ALTO, this.z - a * s + b * c); } // un lugar sobre el tablero: a, a lo ancho; b, hacia la persona
  falta(x, z, k = 1, h = this.h) { const [a, b] = this.local(x, z); return Math.hypot(Math.max(0, a - h.a1 * k, h.a0 * k - a), Math.max(0, b - h.b1 * k, h.b0 * k - b)); } // distancia hasta el borde de la huella; 0 si está dentro
  get suelo() { return Math.abs(this.yo.raiz.y - this.y) < .2; } // él está en el mismo piso que la mesa, no encima
  // ---- dónde va
  piso(x, y, z) { const h = this.mundo.castRayAndGetNormal(new this.R.Ray({ x, y, z }, { x: 0, y: -1, z: 0 }), .6, true, undefined, G.rayoCuarto, undefined, this.cuerpo ?? undefined); return h && h.normal.y > .9 ? y - h.timeOfImpact : null; }
  cabe({ x, z, giro }, y, k, aire, ojos, orilla = 0) { // k: cuánto más grande va a quedar; aire: espacio libre alrededor; ojos: para que la persona la vea; orilla: cuánta superficie tiene que sobrar alrededor
    const { R, mundo, dentro, h: H } = this, am = (H.a0 + H.a1) / 2 * k, bm = (H.b0 + H.b1) / 2 * k, am2 = (H.a1 - H.a0) / 2 * k, bm2 = (H.b1 - H.b0) / 2 * k, c = Math.cos(giro), s = Math.sin(giro), propio = this.cuerpo ?? undefined;
    for (const a of [0, -1, 1]) for (const b of [0, -1, 1]) { const hx = am + a * (am2 + orilla), hz = bm + b * (bm2 + orilla), px = x + hx * c + hz * s, pz = z + hz * c - hx * s, h = this.piso(px, y + .25, pz); if (h === null || Math.abs(h - y) > .06 || !dentro(px, pz)) return false; }
    const alto = 1.2 * k; if (mundo.intersectionWithShape({ x: x + am * c + bm * s, y: y + .08 + alto, z: z + bm * c - am * s }, { x: 0, y: Math.sin(giro / 2), z: 0, w: Math.cos(giro / 2) }, new R.Cuboid(am2 + aire, alto, bm2 + aire), undefined, G.rayoCuarto, undefined, propio)) return false; // paredes, muebles y nada encima
    if (!ojos) return true; const v = V(x, y + ALTO * k + .06, z).sub(ojos), l = v.length(); return !mundo.castRay(new R.Ray(ojos, v.divideScalar(l)), l, true, undefined, G.rayoCuarto, undefined, propio);
  }
  sitio(k = 1) { // delante de la persona y al lado de él; si no cabe, lo más cerca que se pueda
    const { yo } = this, { ojos, dir, lejos, piso } = this.persona(), c = yo.cadera, dx = c.x - ojos.x, dz = c.z - ojos.z, d = Math.hypot(dx, dz), mira = Math.atan2(dir.x, dir.z), a = Math.atan2(dx, dz), tomado = yo.estado === 'tomado';
    const g0 = !tomado && d < lejos * 2.4 && Math.abs(corto(a - mira)) < .6 ? a : mira, suyo = yo.suelo(c.x, c.y, c.z), niveles = Math.abs(suyo - piso) < .1 ? [suyo] : [suyo, piso], antes = { x: this.x, z: this.z, giro: this.giro }; let L;
    for (const frente of [true, false]) for (const { h, aires } of this.lleva?.huellas ?? [{ h: SOLA, aires: [.35, .12, 0] }]) { // primero con todo a su alrededor; si no cabe, más apretado; y solo si adelante no hay lugar, al costado o detrás de la persona
      this.h = h; L = []; for (let i = -17; i <= 18; i++) for (const r of [.85, 1, 1.15, 1.3, 1.5, 1.75, 2.1, 2.5]) { const g = g0 + i * Math.PI / 18; if ((Math.abs(corto(g - mira)) < 1.2) !== frente) continue; const q = { x: ojos.x + Math.sin(g) * lejos * r, z: ojos.z + Math.cos(g) * lejos * r, giro: g + Math.PI }; Object.assign(this, q); q.pisa = !tomado && this.falta(c.x, c.z, k) < .3 * k; q.costo = Math.abs(r - 1) * 1.3 + Math.abs(i) * .09 + (q.pisa ? this.lleva ? .15 : 1.3 : 0); L.push(q); } // con todo a su alrededor conviene de frente a la persona, aunque él tenga que hacerse a un lado
      Object.assign(this, antes); L.sort((p, q) => p.costo - q.costo);
      for (const aire of aires) for (const y of niveles) { const q = L.find(q => this.cabe(q, y, k, aire * k, ojos, y === piso || Math.abs(y - piso) < .1 ? 0 : .7 * k) && this.conTodo(q, y, k)); if (q) return { ...q, y, aire, detras: !frente, pisa: q.pisa || (!tomado && (y !== suyo || this.tapado(q, c, y))) }; } // sobre un mueble real solo si es grande: él también necesita lugar
    }
    return null; // no cabe en ninguna parte
  }
  conTodo(q, y, k) { // ¿ahí caben también la mochila y la caja?
    if (!this.lleva) return true; const { x, z, giro } = this, y0 = this.y; Object.assign(this, { x: q.x, z: q.z, giro: q.giro, y }); const si = !!this.lleva.lugares(k); Object.assign(this, { x, z, giro, y: y0 }); return si;
  }
  // ---- cuando la persona la lleva con la mano (mover.js)
  puede(q) { // ¿puede quedar en q { x, y, z, giro }? Sin tocar paredes, muebles ni lo que ella dejó aparte
    if (!this.cabe(q, q.y, 1, 0, null, Math.abs(q.y - this.persona().piso) < .1 ? 0 : .06)) return false; if (!this.lleva) return true; const S = this.lleva.sueltas().map(g => [g, this.lleva.mundo(g)]), antes = { x: this.x, z: this.z, giro: this.giro }; Object.assign(this, { x: q.x, z: q.z, giro: q.giro });
    const si = S.every(([g, p]) => Math.abs(p.y - q.y) > .4 || !this.pisa(g, p)); Object.assign(this, antes); return si;
  }
  pisa(g, p, h = { ...this.h, b0: -HZ }) { const c = Math.cos(p.giro), s = Math.sin(p.giro); for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const x = a * g.hx, z = b * g.hz + g.dz; if (this.falta(p.x + x * c + z * s, p.z + z * c - x * s, 1, h) < .01) return true; } return false; } // ¿la caja o la mochila g, puesta en p, se mete en la mesa?
  tapado(q, c, y) { const v = V(c.x - q.x, 0, c.z - q.z), l = v.length(); return l > .1 && !!this.mundo.castRay(new this.R.Ray({ x: q.x, y: y + .6, z: q.z }, v.divideScalar(l)), l, true, undefined, G.rayoCuarto); } // ¿hay una pared o un mueble entre la mesa y él?
  holgado(x, z, k = 1) { return this.dentro(x, z) && !this.mundo.intersectionWithShape({ x, y: this.y + .75, z }, { x: 0, y: 0, z: 0, w: 1 }, new this.R.Cylinder(.6, .3 * k), undefined, G.rayoCuarto, undefined, this.cuerpo ?? undefined); } // ¿puede pararse ahí él, sin una pared ni un mueble encima?
  oculto(x, z, alto = .6) { const { ojos } = this.persona(), v = V(x, this.y + alto, z).sub(ojos), l = v.length(); return !!this.mundo.castRay(new this.R.Ray(ojos, v.divideScalar(l)), l, true, undefined, G.rayoCuarto, undefined, this.cuerpo ?? undefined); } // detrás de una pared o de un mueble
  // ---- aparece y se va
  poner(k = 1) { // k: cuánto más grande va a quedar él, si está por cambiar de tamaño. false: no cabe en ninguna parte y todo queda como estaba
    const h = this.h, q = this.sitio(k); if (!q) { this.h = h; return false; } this.soltar(); this.x = q.x; this.z = q.z; this.y = this.yBien = q.y; this.giro = corto(q.giro); this.aire = q.aire; this.detras = q.detras; this.movida = false; this.edad = 0; this.mal = 0; this.hay = true; this.g = 0; this.veto = null; this.lleva?.acomodar(k); this.armar(); this.colocar(); if (q.pisa) this.apartar(k); return true;
  }
  quitar() { this.hay = false; this.lleva?.quitar(); this.soltar(); this.h = SOLA; } // se achica y desaparece; deja de chocar al tiro
  soltar() { if (this.cuerpo) this.mundo.removeRigidBody(this.cuerpo); this.cuerpo = null; }
  armar() {
    const { R, mundo } = this, b = this.cuerpo = mundo.createRigidBody(R.RigidBodyDesc.fixed()), pieza = (g, x, y, z, a, h, f) => mundo.createCollider(R.ColliderDesc.cuboid(a, h, f).setTranslation(x, y, z).setFriction(1).setCollisionGroups(g), b);
    for (const g of [PISABLE, FIRME]) pieza(g, 0, ALTO - .025, 0, HX, .025, HZ); pieza(SOLO_EL, 0, (ALTO - .05) / 2, 0, HX - .06, (ALTO - .05) / 2, HZ - .06); for (const a of [-1, 1]) for (const f of [-1, 1]) pieza(FIRME, a * (HX - .1), (ALTO - .05) / 2, f * (HZ - .1), .035, (ALTO - .05) / 2, .035); this.lleva?.armar(b, FIRME);
  }
  colocar() { const { m, x, y, z, giro, cuerpo } = this; m.position.set(x, y, z); m.rotation.y = giro; cuerpo?.setTranslation({ x, y, z }, true); cuerpo?.setRotation({ x: 0, y: Math.sin(giro / 2), z: 0, w: Math.cos(giro / 2) }, true); }
  apartar(k = 1, entero = true) { // él estaba justo ahí, o en otra superficie: pasa al lado de la mesa. Si estaba de pie, sigue de pie
    const { yo } = this, { ojos } = this.persona(), c = yo.cadera.clone(), { a0, a1, b0, b1 } = this.h, am = (a0 + a1) / 2, bm = (b0 + b1) / 2, L = [.4, .6, .9].flatMap(d => [[a1 + d, bm], [a0 - d, bm], [a1 + d * .75, b1 + d * .5], [a0 - d * .75, b1 + d * .5], [a1 + d * .75, b0 - d * .5], [a0 - d * .75, b0 - d * .5], [am, b0 - d], [am, b1 + d]].map(([a, b]) => { const p = this.punto(a * k, b * k); p.costo = d * 4 + Math.hypot(p.x - c.x, p.z - c.z) + (b < b0 && this.lleva ? 2 : 0); return p; })).sort((p, q) => p.costo - q.costo); // pegado a la mesa antes que lejos, y por el lado donde estaba
    const libre = p => { const h = this.piso(p.x, this.y + .25, p.z); return h !== null && Math.abs(h - this.y) < .06 && this.holgado(p.x, p.z, k) && !this.oculto(p.x, p.z); }, p = L.find(libre) ?? L[0];
    this.vida.cancelar(); if (entero && (yo.estado === 'depie' || yo.estado === 'levantando')) { const d = { x: p.x - yo.raiz.x, y: this.y - yo.raiz.y, z: p.z - yo.raiz.z }; yo.despertar(); yo.mover(d.x, d.y, d.z); for (const n of yo.orden) yo.p[n].pT.add(d); return; }
    yo.aparecer(p.x, this.y, p.z, Math.atan2(ojos.x - p.x, ojos.z - p.z), .25);
  }
  // ---- él la rodea
  frena(x, z) { if (!this.hay || !this.suelo || this.arrima || this.entra) return false; /* entra: pasa por detrás de la mesa a sentarse en la silla */ /* arrima: va a tomar algo de la mesa y se para pegado al borde */ const d = this.falta(x, z); return d < PASO && d < this.falta(this.yo.raiz.x, this.yo.raiz.z) - .004; } // acercarse demasiado no vale; alejarse siempre vale
  cruza(p, q, aire) { // ¿el camino recto de p a q pasa por la mesa, agrandada en aire?
    const [ax, az] = this.local(p.x, p.z), [bx, bz] = this.local(q.x, q.z), dx = bx - ax, dz = bz - az; let t0 = 0, t1 = 1;
    const h = this.h; for (const [a, d, lo, hi] of [[ax, dx, h.a0 - aire, h.a1 + aire], [az, dz, h.b0 - aire, h.b1 + aire]]) { if (Math.abs(d) < 1e-6) { if (a <= lo || a >= hi) return false; continue; } let u = (lo - a) / d, v = (hi - a) / d; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 >= t1) return false; } return true;
  }
  desvio(q) { // si la mesa está en el camino, la esquina por la que conviene pasar (null: seguir derecho)
    if (!this.hay || !this.suelo || this.entra) return null; const [qa, qb] = this.local(q.x, q.z), { a0, a1, b0, b1 } = this.h; if (qa > a0 - .02 && qa < a1 + .02 && qb > b0 - .02 && qb < b1 + .02) q = this.afuera(qa, qb); // quiere algo que está en la mesa: llega hasta el borde
    const p = this.yo.raiz, aire = (...L) => Math.max(0, Math.min(RODEA, ...L.map(p => this.falta(p.x, p.z) - .01))); if (!this.cruza(p, q, aire(p, q))) { this.va = this.lado = undefined; return null; }
    if (this.yo.bloqueado > .3 && this.va !== undefined && this.t - (this.veto?.t ?? -9) > 1) this.veto = { i: this.va, t: this.t }, this.yo.bloqueado = 0; // por esa esquina no hay paso: prueba la otra
    const E = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => this.punto(a > 0 ? a1 + ESQUINA : a0 - ESQUINA, b > 0 ? b1 + ESQUINA : b0 - ESQUINA)), hyp = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), malo = i => this.veto?.i === i && this.t - this.veto.t < 5 ? 6 : 0;
    const hasta = (i, paso, n) => !this.cruza(E[i], q, aire(E[i], q)) ? hyp(E[i], q) : n ? hyp(E[i], E[(i + paso) % 4]) + malo((i + paso) % 4) + hasta((i + paso) % 4, paso, n - 1) : 99; let va = null, menos = 1e9;
    let lado; for (let i = 0; i < 4; i++) { const d = hyp(p, E[i]); if (d < .03 || this.cruza(p, E[i], aire(p, E[i]))) continue; for (const paso of [1, 3]) { const c = d + malo(i) + hasta(i, paso, 3) - (this.lado === paso ? .15 : 0); if (c < menos) { menos = c; va = i; lado = paso; } } } // sigue dando la vuelta por el lado que eligió
    if (va === null) return null; this.va = va; this.lado = lado; return { x: E[va].x, z: E[va].z };
  }
  // ---- cada cuadro
  cuadro(dt) {
    this.t += dt; const { m, yo } = this; if (!this.hay) { if (m.visible && (this.g = Math.max(0, this.g - dt * 4)) === 0) m.visible = false; if (m.visible) m.scale.setScalar(Math.max(.01, this.g)); return; }
    if (this.g < 1) { this.g = Math.min(1, this.g + dt * 2); const u = this.g; m.visible = true; m.scale.setScalar(Math.max(.01, 1 - (1 - u) ** 3 + Math.sin(Math.PI * u) * .1)); }
    this.edad += dt; if ((this.revisa -= dt) <= 0) { this.revisa = .5; if (!this.movida && !this.llevada && this.g === 1 && this.edad < 12) { this.mal = this.cabe(this, this.yBien, 1, 0) ? 0 : this.mal + 1; if (this.mal === 3) { this.acomodar(); this.g = 1; } } /* el visor reconoció una pared o un mueble después de ponerla: busca otro lugar */ const h = this.piso(this.x, this.y + .3, this.z); if (h !== null) this.yBien = h; } if (!this.llevada && Math.abs(this.yBien - this.y) > .001) this.mueve(() => { this.y += (this.yBien - this.y) * Math.min(1, dt * 6); }); // el visor va corrigiendo la altura del piso
    if (this.suelo && !this.ordena?.() && this.falta(yo.raiz.x, yo.raiz.z) < .36) yo.molesta = yo.t + .15; // con la mesa al alcance del brazo, sus manos chocan de verdad y no la atraviesan. Menos cuando está ordenando (orden.js): ahí va y viene tan pegado que se le trababan las piernas
    if (yo.estado === 'suelto' && yo.cadera.y > this.y + .3) { // quedó colgando del borde, con la cadera afuera, o encima de la mochila o la caja: así no se puede parar. Se resbala hasta el piso
      const p = yo.cadera, [a, b] = this.local(p.x, p.z), v = yo.p.cadera.b.linvel(), d = this.falta(p.x, p.z, 1, SOLA), g = d > 0 && this.lleva && Object.values(this.lleva.guarda).find(g => Math.abs(a - g.a) < g.hx + .15 && Math.abs(b - g.b) < g.hz + .15), borde = !!g || d < .2 && (d > 0 || Math.min(HX - Math.abs(a), HZ - Math.abs(b)) < .04); this.colgado = borde && Math.hypot(v.x, v.y, v.z) < .5 ? this.colgado + dt : Math.max(0, this.colgado - dt * 2);
      if (this.colgado > 1.2) { this.colgado = .7; const s = g ? this.punto(g.a + Math.sign(g.a) * .3, g.b + (g.b < -HZ ? -.3 : .3)) : Math.abs(a) - HX > Math.abs(b) - HZ ? this.punto(Math.sign(a), 0) : this.punto(0, Math.sign(b)), u = V(s.x - this.x, 0, s.z - this.z).normalize(); yo.golpe('cadera', u, 1.1); yo.golpe('pecho', u, .9); }
    } else this.colgado = 0;
    this.tumbado = yo.estado === 'tomado' ? 0 : Math.max(0, this.tumbado + (yo.estado === 'depie' ? -2 : 1) * dt); if (this.tumbado > 14) { this.tumbado = 0; this.apartar(1, false); } // seguro: si pasa mucho rato sin poder pararse, reaparece al lado de la mesa
    if (this.suelo && !this.llevada && this.g === 1 && yo.estado !== 'tomado' && !yo.asiento && !this.entra && yo.raiz.y - this.y < .3 && this.falta(yo.cadera.x, yo.cadera.z) === 0 && yo.cadera.y - this.y < ALTO + .1) { if ((this.trabado = (this.trabado ?? 0) + dt * (yo.estado === 'depie' ? 1 : .5)) > 1.2) { this.trabado = 0; this.apartar(); } } else this.trabado = 0; // quedó trabado dentro de la mesa y no alcanza a salir solo: pasa al lado
    if (yo.estado === 'depie' && !yo.meta && !yo.accion && !this.entra && this.suelo) { const { x, z } = yo.raiz, d = this.falta(x, z); if (d < .13) { const [a, b] = this.local(x, z), p = d > 0 ? { x: 2 * x - this.cerca(a, b).x, z: 2 * z - this.cerca(a, b).z } : this.afuera(a, b), l = Math.hypot(p.x - x, p.z - z) || 1, k = Math.min(1, dt * .6 / l); yo.mover((p.x - x) * k, 0, (p.z - z) * k); } } // quedó metido en la mesa: se hace a un lado
  }
  cerca(a, b) { const h = this.h; return this.punto(Math.max(h.a0, Math.min(h.a1, a)), Math.max(h.b0, Math.min(h.b1, b))); } // el punto del borde más cercano
  afuera(a, b) { const h = this.h, L = [[h.a1 - a, h.a1 + .2, b], [a - h.a0, h.a0 - .2, b], [h.b1 - b, a, h.b1 + .2], [b - h.b0, a, h.b0 - .2]].sort((p, q) => p[0] - q[0])[0]; return this.punto(L[1], L[2]); } // desde un lugar de la mesa, el más cercano afuera
  reescala(f) { if (!this.hay) return; this.lleva?.reescala?.(f); this.x *= f; this.y *= f; this.z *= f; this.yBien *= f; this.colocar(); } // sigue en su lugar real y crece con él
  mueve(f) { const L = this.lleva?.tomar(); f(); this.colocar(); this.lleva?.poner(L); } // lo que tiene encima, en la mochila o en la caja se va con ella
  acomodar() { if (!this.hay || this.cabe(this, this.y, 1, 0) && (!this.lleva || this.lleva.sueltas().every(g => this.lleva.hueco(g, [g.a, g.b], 1, g.y)))) return true; let si; this.mueve(() => { si = this.poner(); this.g = 1; }); return si; } // creció y ya no cabe ahí: busca otro lugar. false: no hay
  mudar(M) { if (!this.hay) return; const p = V(this.x, this.y, this.z).applyMatrix4(M); this.x = p.x; this.z = p.z; this.y = this.yBien = p.y; this.giro = corto(this.giro + Math.atan2(M.elements[8], M.elements[10])); this.colocar(); } // el visor recentró la pieza
}
