// La mesa del juego dentro del cuarto: busca dónde cabe, es firme, él la rodea al caminar y crece con él. Todo en "alturas de humanito".
import * as THREE from 'three';
import { G } from './cuerpo.js'; import { mesa, MESA, PALETAS } from './escuela.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), HX = MESA.ancho / 2, HZ = MESA.fondo / 2, ALTO = MESA.alto, PI2 = Math.PI * 2, corto = a => Math.atan2(Math.sin(a), Math.cos(a));
const grupo = (soy, choco) => (soy << 16) | choco;
// el tablero son dos piezas: una la ven solo los rayos que buscan piso (así él puede pararse encima) y la otra es la que choca. Así estar al lado de la mesa no le quita la calma, igual que con los árboles
const PISABLE = grupo(8, 256), FIRME = grupo(32 | 1024, 0xffff), SOLO_EL = grupo(32, 1 | 2 | 4 | 64 | 128 | 512); // SOLO_EL: bajo la mesa caben las cosas, pero él no
const PASO = .1, RODEA = .2, ESQUINA = .3; // cuánto se le acerca, desde dónde ve que le estorba y por dónde dobla las esquinas

export class Mesa {
  constructor({ R, mundo, yo, vida, bosque, capa, persona, dentro }) { // persona(): { ojos, dir, lejos, piso }; dentro(x, z): ¿es piso de esta pieza?
    Object.assign(this, { R, mundo, yo, vida, bosque, persona, dentro, hay: false, g: 0, x: 0, y: 0, z: 0, giro: 0, yBien: 0, revisa: 0, t: 0, cuerpo: null, veto: null, colgado: 0, tumbado: 0 });
    const m = this.m = new THREE.Group(); m.add(mesa(PALETAS.madera)); m.visible = false; capa.add(m);
    const c = document.createElement('canvas'); c.width = 256; c.height = 160; const x = c.getContext('2d'); x.filter = 'blur(13px)'; x.fillStyle = 'rgba(0,0,0,.42)'; x.beginPath(); x.roundRect(34, 34, 188, 92, 20); x.fill(); // sombra suave en el piso: se ve aunque él esté lejos
    const s = new THREE.Mesh(new THREE.PlaneGeometry(MESA.ancho * 256 / 188, MESA.fondo * 160 / 92).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); s.position.y = .004; m.add(s);
    const frena = yo.evita, desvio = vida.desvio; yo.evita = (x, z) => frena?.(x, z) || this.frena(x, z); vida.desvio = q => desvio?.(q) ?? this.desvio(q); bosque.ocupado = (x, z) => this.hay && (this.falta(x, z) < .3 || !this.holgado(x, z) || this.oculto(x, z));
  }
  // ---- medidas
  local(x, z) { const c = Math.cos(this.giro), s = Math.sin(this.giro), a = x - this.x, b = z - this.z; return [a * c - b * s, a * s + b * c]; }
  punto(a, b) { const c = Math.cos(this.giro), s = Math.sin(this.giro); return V(this.x + a * c + b * s, this.y + ALTO, this.z - a * s + b * c); } // un lugar sobre el tablero: a, a lo ancho; b, hacia la persona
  falta(x, z, k = 1) { const [a, b] = this.local(x, z); return Math.hypot(Math.max(0, Math.abs(a) - HX * k), Math.max(0, Math.abs(b) - HZ * k)); } // distancia hasta el borde; 0 si está dentro
  get suelo() { return Math.abs(this.yo.raiz.y - this.y) < .2; } // él está en el mismo piso que la mesa, no encima
  // ---- dónde va
  piso(x, y, z) { const h = this.mundo.castRayAndGetNormal(new this.R.Ray({ x, y, z }, { x: 0, y: -1, z: 0 }), .6, true, undefined, G.rayoCuarto, undefined, this.cuerpo ?? undefined); return h && h.normal.y > .9 ? y - h.timeOfImpact : null; }
  cabe({ x, z, giro }, y, k, aire, ojos, orilla = 0) { // k: cuánto más grande va a quedar; aire: espacio libre alrededor; ojos: para que la persona la vea; orilla: cuánta superficie tiene que sobrar alrededor
    const { R, mundo, dentro } = this, c = Math.cos(giro), s = Math.sin(giro), propio = this.cuerpo ?? undefined;
    for (const a of [0, -1, 1]) for (const b of [0, -1, 1]) { const hx = a * (HX * k + orilla), hz = b * (HZ * k + orilla), px = x + hx * c + hz * s, pz = z + hz * c - hx * s, h = this.piso(px, y + .25, pz); if (h === null || Math.abs(h - y) > .06 || !dentro(px, pz)) return false; }
    const alto = 1.2 * k; if (mundo.intersectionWithShape({ x, y: y + .08 + alto, z }, { x: 0, y: Math.sin(giro / 2), z: 0, w: Math.cos(giro / 2) }, new R.Cuboid(HX * k + aire, alto, HZ * k + aire), undefined, G.rayoCuarto, undefined, propio)) return false; // paredes, muebles y nada encima
    if (!ojos) return true; const v = V(x, y + ALTO * k + .06, z).sub(ojos), l = v.length(); return !mundo.castRay(new R.Ray(ojos, v.divideScalar(l)), l, true, undefined, G.rayoCuarto, undefined, propio);
  }
  sitio(k = 1) { // delante de la persona y al lado de él; si no cabe, lo más cerca que se pueda
    const { yo } = this, { ojos, dir, lejos, piso } = this.persona(), c = yo.cadera, dx = c.x - ojos.x, dz = c.z - ojos.z, d = Math.hypot(dx, dz), mira = Math.atan2(dir.x, dir.z), a = Math.atan2(dx, dz), tomado = yo.estado === 'tomado';
    const g0 = !tomado && d < lejos * 2.4 && Math.abs(corto(a - mira)) < 1.3 ? a : mira, suyo = yo.suelo(c.x, c.y, c.z), niveles = Math.abs(suyo - piso) < .1 ? [suyo] : [suyo, piso], L = [], antes = { x: this.x, z: this.z, giro: this.giro };
    for (let i = -17; i <= 18; i++) for (const r of [.85, 1, 1.15, 1.3, 1.5, 1.75, 2.1, 2.5]) { const g = g0 + i * Math.PI / 18, q = { x: ojos.x + Math.sin(g) * lejos * r, z: ojos.z + Math.cos(g) * lejos * r, giro: g + Math.PI }; Object.assign(this, q); q.pisa = !tomado && this.falta(c.x, c.z, k) < .3 * k; q.costo = Math.abs(r - 1) * 1.3 + Math.abs(i) * .09 + (q.pisa ? 1.3 : 0); L.push(q); }
    Object.assign(this, antes); L.sort((p, q) => p.costo - q.costo);
    for (const aire of [.35, .12, 0]) for (const y of niveles) { const q = L.find(q => this.cabe(q, y, k, aire * k, ojos, y === piso || Math.abs(y - piso) < .1 ? 0 : .7 * k)); if (q) return { ...q, y, aire, pisa: q.pisa || (!tomado && (y !== suyo || this.tapado(q, c, y))) }; } // sobre un mueble real solo si es grande: él también necesita lugar
    return { ...L[0], y: piso, aire: -1 }; // no cabe en ninguna parte: queda delante igual
  }
  tapado(q, c, y) { const v = V(c.x - q.x, 0, c.z - q.z), l = v.length(); return l > .1 && !!this.mundo.castRay(new this.R.Ray({ x: q.x, y: y + .6, z: q.z }, v.divideScalar(l)), l, true, undefined, G.rayoCuarto); } // ¿hay una pared o un mueble entre la mesa y él?
  holgado(x, z, k = 1) { return this.dentro(x, z) && !this.mundo.intersectionWithShape({ x, y: this.y + .75, z }, { x: 0, y: 0, z: 0, w: 1 }, new this.R.Cylinder(.6, .3 * k), undefined, G.rayoCuarto); } // ¿puede pararse ahí él, sin una pared ni un mueble encima?
  oculto(x, z) { const { ojos } = this.persona(), v = V(x, this.y + .6, z).sub(ojos), l = v.length(); return !!this.mundo.castRay(new this.R.Ray(ojos, v.divideScalar(l)), l, true, undefined, G.rayoCuarto, undefined, this.cuerpo ?? undefined); } // detrás de una pared o de un mueble
  // ---- aparece y se va
  poner(k = 1) { // k: cuánto más grande va a quedar él, si está por cambiar de tamaño
    this.soltar(); const q = this.sitio(k); this.x = q.x; this.z = q.z; this.y = this.yBien = q.y; this.giro = corto(q.giro); this.aire = q.aire; this.hay = true; this.g = 0; this.veto = null; this.armar(); this.colocar(); if (q.pisa) this.apartar(k);
  }
  quitar() { this.hay = false; this.soltar(); } // se achica y desaparece; deja de chocar al tiro
  soltar() { if (this.cuerpo) this.mundo.removeRigidBody(this.cuerpo); this.cuerpo = null; }
  armar() {
    const { R, mundo } = this, b = this.cuerpo = mundo.createRigidBody(R.RigidBodyDesc.fixed()), pieza = (g, x, y, z, a, h, f) => mundo.createCollider(R.ColliderDesc.cuboid(a, h, f).setTranslation(x, y, z).setFriction(1).setCollisionGroups(g), b);
    for (const g of [PISABLE, FIRME]) pieza(g, 0, ALTO - .025, 0, HX, .025, HZ); pieza(SOLO_EL, 0, (ALTO - .05) / 2, 0, HX - .06, (ALTO - .05) / 2, HZ - .06); for (const a of [-1, 1]) for (const f of [-1, 1]) pieza(FIRME, a * (HX - .1), (ALTO - .05) / 2, f * (HZ - .1), .035, (ALTO - .05) / 2, .035);
  }
  colocar() { const { m, x, y, z, giro, cuerpo } = this; m.position.set(x, y, z); m.rotation.y = giro; cuerpo?.setTranslation({ x, y, z }, true); cuerpo?.setRotation({ x: 0, y: Math.sin(giro / 2), z: 0, w: Math.cos(giro / 2) }, true); }
  apartar(k = 1) { // él estaba justo ahí, o en otra superficie: aparece al lado de la mesa
    const { yo } = this, { ojos } = this.persona(), c = yo.cadera.clone(), L = [.4, .6, .9].flatMap(d => [[HX + d, 0], [-HX - d, 0], [HX + d * .75, HZ + d * .5], [-HX - d * .75, HZ + d * .5], [HX + d * .75, -HZ - d * .5], [-HX - d * .75, -HZ - d * .5], [0, -HZ - d], [0, HZ + d]].map(([a, b]) => { const p = this.punto(a * k, b * k); p.costo = d * 4 + Math.hypot(p.x - c.x, p.z - c.z); return p; })).sort((p, q) => p.costo - q.costo); // pegado a la mesa antes que lejos, y por el lado donde estaba
    const libre = p => { const h = this.piso(p.x, this.y + .25, p.z); return h !== null && Math.abs(h - this.y) < .06 && this.holgado(p.x, p.z, k) && !this.oculto(p.x, p.z); }, p = L.find(libre) ?? L[0];
    this.vida.cancelar(); yo.aparecer(p.x, this.y, p.z, Math.atan2(ojos.x - p.x, ojos.z - p.z), .25);
  }
  // ---- él la rodea
  frena(x, z) { if (!this.hay || !this.suelo) return false; const d = this.falta(x, z); return d < PASO && d < this.falta(this.yo.raiz.x, this.yo.raiz.z) - .004; } // acercarse demasiado no vale; alejarse siempre vale
  cruza(p, q, aire) { // ¿el camino recto de p a q pasa por la mesa, agrandada en aire?
    const [ax, az] = this.local(p.x, p.z), [bx, bz] = this.local(q.x, q.z), dx = bx - ax, dz = bz - az; let t0 = 0, t1 = 1;
    for (const [a, d, h] of [[ax, dx, HX + aire], [az, dz, HZ + aire]]) { if (Math.abs(d) < 1e-6) { if (Math.abs(a) >= h) return false; continue; } let u = (-h - a) / d, v = (h - a) / d; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 >= t1) return false; } return true;
  }
  desvio(q) { // si la mesa está en el camino, la esquina por la que conviene pasar (null: seguir derecho)
    if (!this.hay || !this.suelo) return null; const [qa, qb] = this.local(q.x, q.z); if (Math.abs(qa) < HX + .02 && Math.abs(qb) < HZ + .02) q = this.afuera(qa, qb); // quiere algo que está en la mesa: llega hasta el borde
    const p = this.yo.raiz, aire = (...L) => Math.max(0, Math.min(RODEA, ...L.map(p => this.falta(p.x, p.z) - .01))); if (!this.cruza(p, q, aire(p, q))) { this.va = this.lado = undefined; return null; }
    if (this.yo.bloqueado > .3 && this.va !== undefined && this.t - (this.veto?.t ?? -9) > 1) this.veto = { i: this.va, t: this.t }, this.yo.bloqueado = 0; // por esa esquina no hay paso: prueba la otra
    const E = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => this.punto(a * (HX + ESQUINA), b * (HZ + ESQUINA))), hyp = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), malo = i => this.veto?.i === i && this.t - this.veto.t < 5 ? 6 : 0;
    const hasta = (i, paso, n) => !this.cruza(E[i], q, aire(E[i], q)) ? hyp(E[i], q) : n ? hyp(E[i], E[(i + paso) % 4]) + malo((i + paso) % 4) + hasta((i + paso) % 4, paso, n - 1) : 99; let va = null, menos = 1e9;
    let lado; for (let i = 0; i < 4; i++) { const d = hyp(p, E[i]); if (d < .03 || this.cruza(p, E[i], aire(p, E[i]))) continue; for (const paso of [1, 3]) { const c = d + malo(i) + hasta(i, paso, 3) - (this.lado === paso ? .15 : 0); if (c < menos) { menos = c; va = i; lado = paso; } } } // sigue dando la vuelta por el lado que eligió
    if (va === null) return null; this.va = va; this.lado = lado; return { x: E[va].x, z: E[va].z };
  }
  // ---- cada cuadro
  cuadro(dt) {
    this.t += dt; const { m, yo } = this; if (!this.hay) { if (m.visible && (this.g = Math.max(0, this.g - dt * 4)) === 0) m.visible = false; if (m.visible) m.scale.setScalar(Math.max(.01, this.g)); return; }
    if (this.g < 1) { this.g = Math.min(1, this.g + dt * 2); const u = this.g; m.visible = true; m.scale.setScalar(Math.max(.01, 1 - (1 - u) ** 3 + Math.sin(Math.PI * u) * .1)); }
    if ((this.revisa -= dt) <= 0) { this.revisa = .5; const h = this.piso(this.x, this.y + .3, this.z); if (h !== null) this.yBien = h; } if (Math.abs(this.yBien - this.y) > .001) { this.y += (this.yBien - this.y) * Math.min(1, dt * 6); this.colocar(); } // el visor va corrigiendo la altura del piso
    if (this.suelo && this.falta(yo.raiz.x, yo.raiz.z) < .36) yo.molesta = yo.t + .15; // con la mesa al alcance del brazo, sus manos chocan de verdad y no la atraviesan
    if (yo.estado === 'suelto' && yo.cadera.y > this.y + .3) { // quedó colgando del borde, con la cadera afuera: así no se puede parar. Se resbala hasta el piso
      const p = yo.cadera, [a, b] = this.local(p.x, p.z), v = yo.p.cadera.b.linvel(), d = this.falta(p.x, p.z), borde = d < .2 && (d > 0 || Math.min(HX - Math.abs(a), HZ - Math.abs(b)) < .04); this.colgado = borde && Math.hypot(v.x, v.y, v.z) < .5 ? this.colgado + dt : Math.max(0, this.colgado - dt * 2);
      if (this.colgado > 1.2) { this.colgado = .7; const s = Math.abs(a) - HX > Math.abs(b) - HZ ? this.punto(Math.sign(a), 0) : this.punto(0, Math.sign(b)), u = V(s.x - this.x, 0, s.z - this.z).normalize(); yo.golpe('cadera', u, 1.1); yo.golpe('pecho', u, .9); }
    } else this.colgado = 0;
    this.tumbado = yo.estado === 'tomado' ? 0 : Math.max(0, this.tumbado + (yo.estado === 'depie' ? -2 : 1) * dt); if (this.tumbado > 14) { this.tumbado = 0; this.apartar(); } // seguro: si pasa mucho rato sin poder pararse, reaparece al lado de la mesa
    if (yo.estado === 'depie' && !yo.meta && !yo.accion && this.suelo) { const { x, z } = yo.raiz, d = this.falta(x, z); if (d < .13) { const [a, b] = this.local(x, z), p = d > 0 ? { x: 2 * x - this.cerca(a, b).x, z: 2 * z - this.cerca(a, b).z } : this.afuera(a, b), l = Math.hypot(p.x - x, p.z - z) || 1, k = Math.min(1, dt * .6 / l); yo.mover((p.x - x) * k, 0, (p.z - z) * k); } } // quedó metido en la mesa: se hace a un lado
  }
  cerca(a, b) { return this.punto(Math.max(-HX, Math.min(HX, a)), Math.max(-HZ, Math.min(HZ, b))); } // el punto del borde más cercano
  afuera(a, b) { return HX - Math.abs(a) < HZ - Math.abs(b) ? this.punto((Math.sign(a) || 1) * (HX + .2), b) : this.punto(a, (Math.sign(b) || 1) * (HZ + .2)); } // desde un lugar de la mesa, el más cercano afuera
  reescala(f) { if (!this.hay) return; this.x *= f; this.y *= f; this.z *= f; this.yBien *= f; this.colocar(); } // sigue en su lugar real y crece con él
  acomodar() { if (this.hay && this.aire >= 0 && !this.cabe(this, this.y, 1, 0)) this.poner(); } // creció y ya no cabe ahí: busca otro lugar
  mudar(M) { if (!this.hay) return; const p = V(this.x, this.y, this.z).applyMatrix4(M); this.x = p.x; this.z = p.z; this.y = this.yBien = p.y; this.giro = corto(this.giro + Math.atan2(M.elements[8], M.elements[10])); this.colocar(); } // el visor recentró la pieza
}
