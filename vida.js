// La vida del humanito: hambre, ánimo, comida, pelota y cariños. Mide todo en "alturas de humanito", igual que cuerpo.js.
import * as THREE from 'three';
import { G } from './cuerpo.js'; import { manzana, pan, carne, pelota, canasto, morder, brote, hacha } from './cosas.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), grupo = (soy, choco) => (soy << 16) | choco, LIBRE = G.cosa, SIN_EL = grupo(32, 8 | 16 | 32), TUYA = grupo(32, 8 | 32);
const TIPOS = { manzana: { r: .078, hace: manzana, valor: .28, bocados: 4 }, pan: { r: .082, hace: pan, valor: .32, bocados: 4 }, carne: { r: .08, hace: carne, valor: .42, bocados: 5 }, pelota: { r: .11, hace: pelota }, brote: { r: .09, hace: brote },
  // cosas largas: "eje" es su largo (se las toma por cualquier parte de él) y "ase" mantiene el punto por donde las tomaste
  util: { r: .02, ase: true }, hacha: { r: .06, hace: hacha, eje: [V(0, -.17, 0), V(.02, .41, 0)], ase: true, faena: true, enMano: true }, leno: { r: .12, ase: true } }, CR = .2, CH = .15;
// distancia de un punto a una cosa: a su centro, a su eje si es larga, o a su superficie si es una caja (caja: la mitad de su ancho, alto y fondo)
const hyp = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), alEje = (c, p) => { if (c.caja) { const q = V().copy(p).sub(c.pos).applyQuaternion(c.rot.clone().invert()), [a, b, d] = c.caja; return Math.hypot(Math.max(0, Math.abs(q.x) - a), Math.max(0, Math.abs(q.y) - b), Math.max(0, Math.abs(q.z) - d)) + q.length() * .02; } if (!c.eje) return c.pos.distanceTo(p); const a = V().copy(c.eje[0]).applyQuaternion(c.rot).add(c.pos), b = V().copy(c.eje[1]).applyQuaternion(c.rot).add(c.pos).sub(a), k = Math.max(0, Math.min(1, V().copy(p).sub(a).dot(b) / (b.lengthSq() || 1))); return a.addScaledVector(b, k).distanceTo(p); }, rota = (g, x, z) => [x * Math.cos(g) + z * Math.sin(g), z * Math.cos(g) - x * Math.sin(g)];

export class Vida {
  constructor(R, mundo, yo, capa, guardado = {}) {
    Object.assign(this, { R, mundo, yo, gente: [yo], capa, t: 0, hambre: guardado.hambre ?? .6, animo: guardado.animo ?? .5, ojos: V(0, 3, 3), cosas: [], avisos: [], tarea: null, globo: null, globoHasta: 0, cariño: 0, risaDesde: -99, comidas: 0, patadas: 0, turno: 'tuyo', toqueT: -99, invita: 0, piensa: 0, lejosT: 0, nada: 0 });
    this.can = { m: canasto(CR, CH), pos: V(), b: null, lugares: [null, null, null], espera: [0, 0, 0] }; this.can.m.visible = false; capa.add(this.can.m);
    const g = new THREE.IcosahedronGeometry(1, 0); this.migas = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: .8 }), 96); this.migas.frustumCulled = false; this.migas.count = 0; this.mig = []; capa.add(this.migas);
  }
  get pel() { return this.cosas.find(c => c.tipo === 'pelota'); }
  get guardar() { return { hambre: +this.hambre.toFixed(3), animo: +this.animo.toFixed(3) }; }
  // ---- cosas
  crear(tipo, pos, en = 'mundo', extra = {}) { // extra: para cosas hechas a medida, como un leño
    const { R } = this, T = TIPOS[tipo], r = extra.r ?? T.r, m = extra.m ?? T.hace(r), c = { eje: extra.eje ?? T.eje, caja: extra.caja, perdida: extra.perdida, ase: T.ase, grupos: extra.grupos, tipo, r, m, T, en, pos: V().copy(pos), rot: Q(), va: V(), qa: Q(), off: V(), quedan: T.bocados ?? 0, hasta: Infinity, escala: 1, imp: null }; this.capa.add(m); m.position.copy(pos); m.scale.setScalar(.01); c.escala = .01;
    c.b = this.mundo.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(pos.x, pos.y, pos.z).setAngularDamping(tipo === 'pelota' ? .9 : 2.5).setLinearDamping(tipo === 'pelota' ? .25 : .1).setCanSleep(!!extra.duerme).setCcdEnabled(true));
    const d = extra.col ? extra.col.map(x => [x]) : tipo === 'hacha' ? [[R.ColliderDesc.capsule(.28, .022).setTranslation(0, .13, 0)], [R.ColliderDesc.cuboid(.095, .065, .03).setTranslation(.024, .39, 0)]] : tipo === 'pan' ? [[R.ColliderDesc.capsule(r * .55, r * .6).setRotation(Q().setFromAxisAngle(V(0, 0, 1), Math.PI / 2))]] : tipo === 'carne' ? [[R.ColliderDesc.ball(r * .86).setTranslation(r * .35, 0, 0)], [R.ColliderDesc.capsule(r * .5, r * .22).setRotation(Q().setFromAxisAngle(V(0, 0, 1), Math.PI / 2)).setTranslation(-r * 1.3, 0, 0)]] : [[R.ColliderDesc.ball(r * .96)]];
    c.c = d.map(([x]) => this.mundo.createCollider(x.setDensity(tipo === 'pelota' ? .25 : .5).setFriction(tipo === 'pelota' ? .8 : 1).setRestitution(tipo === 'pelota' ? .62 : .12).setCollisionGroups(c.grupos ?? LIBRE), c.b)); this.cosas.push(c); if (en === 'canasto') this.activa(c, false); return c;
  }
  activa(c, si) { c.b.setEnabled(si); }
  choca(c, g) { for (const x of c.c) x.setCollisionGroups(c.grupos ?? g); }
  quitar(c) { const i = this.cosas.indexOf(c); if (i < 0) return; this.cosas.splice(i, 1); this.mundo.removeRigidBody(c.b); this.capa.remove(c.m); if (!c.m.userData.propio) c.m.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); c.en = 'nada'; const k = this.can.lugares.indexOf(c); if (k >= 0) this.can.lugares[k] = null; if (this.suya === c) this.suya = null; }
  lugarEnCanasto(i) { const a = i * 2.094 + .5; return V(Math.cos(a) * CR * .44, CH * .86, Math.sin(a) * CR * .44).add(this.can.pos); }
  ponerCanasto() { // a su lado, sobre la misma superficie, hacia tu derecha
    const { yo } = this, { x, y, z } = yo.raiz, f = Math.atan2(this.ojos.x - x, this.ojos.z - z), prueba = (g, d) => { const px = x + Math.sin(g) * d, pz = z + Math.cos(g) * d; if (this.estorba?.(px, pz, CR + .12)) return null; for (const [a, b] of [[0, 0], [CR, 0], [-CR, 0], [0, CR], [0, -CR]]) if (Math.abs(yo.suelo(px + a, y, pz + b) - y) > .05) return null; if (this.mundo.castRay(new this.R.Ray({ x, y: y + .15, z }, { x: Math.sin(g), y: 0, z: Math.cos(g) }), d + CR, true, undefined, G.rayoCuarto)) return null; return V(px, y, pz); };
    let p = null, gi = 1.5; for (const d of [.72, .55, .45]) { for (const g of [1.45, -1.45, 1.9, -1.9, 1, -1, 2.5, -2.5]) if (p = prueba(f + g, d)) { gi = g; break; } if (p) break; } p ??= V(x + Math.sin(f + 1.5) * .55, y, z + Math.cos(f + 1.5) * .55);
    this.can.pos.copy(p); this.can.m.position.copy(p); this.can.m.visible = true; this.can.nace = this.t; if (this.can.b) this.mundo.removeRigidBody(this.can.b); this.can.b = this.mundo.createRigidBody(this.R.RigidBodyDesc.fixed().setTranslation(p.x, p.y, p.z)); this.mundo.createCollider(this.R.ColliderDesc.cylinder(CH / 2, CR).setTranslation(0, CH / 2, 0).setCollisionGroups(grupo(32, 32)), this.can.b);
    for (let i = 0; i < 3; i++) { const c = this.can.lugares[i]; if (c) { c.pos.copy(this.lugarEnCanasto(i)); c.b.setTranslation(c.pos, true); } else this.can.espera[i] = .1 + i * .15; }
    let b = this.pel; if (b && (b.en === 'tuya')) return; const s = Math.sign(gi), q = [[gi - s * .75, .62], [gi + s * .7, .62], [-gi, .5], [0, .5]].map(([g, d]) => V(x + Math.sin(f + g) * d, y, z + Math.cos(f + g) * d)).find(p => Math.abs(yo.suelo(p.x, y, p.z) - y) < .05 && hyp(p, this.can.pos) > CR + .13 && !this.estorba?.(p.x, p.z, .13)) ?? V(x + Math.sin(f) * .4, y, z + Math.cos(f) * .4); q.y += .13;
    if (b) { b.b.setTranslation(q, true); b.b.setLinvel(V(), true); b.b.setAngvel(V(), true); b.pos.copy(q); } else b = this.crear('pelota', q); this.turno = 'tuyo'; this.toqueT = this.t; this.invita = 0;
  }
  // ---- tus manos
  masCerca(p) { let m = null, d = 1e9; for (const c of this.cosas) { if (c.en !== 'mundo' && c.en !== 'canasto' && !this.quitable(c)) continue; const x = alEje(c, p) - c.r * .9; if (x < d) { d = x; m = c; } } return m && { c: m, d }; }
  rayo(o, d, max) { let m = null, t = max; for (const c of this.cosas) { if (c.en !== 'mundo' && c.en !== 'canasto' && !this.quitable(c)) continue; for (let i = 0, n = c.eje ? 6 : 0; i <= n; i++) { const u = n ? V().copy(c.eje[0]).lerp(c.eje[1], i / n).applyQuaternion(c.rot).add(c.pos).sub(o) : c.pos.clone().sub(o), k = u.dot(d); if (k > 0 && k < t && Math.sqrt(Math.max(0, u.lengthSq() - k * k)) < c.r + .06) { t = k; m = c; } } } return m && { c: m, t }; }
  quitable(c) { return c.en === 'suya' && !!c.quitable; } // la tablet: se le puede quitar de las manos
  agarrar(c, p, q = Q()) { if (this.quitable(c)) { this.suya = null; c.quitable = false; this.activa(c, true); c.b.setTranslation(c.pos, true); c.b.setRotation(c.rot, true); c.b.setLinvel(V(), true); c.b.setAngvel(V(), true); } else if (c.en !== 'mundo' && c.en !== 'canasto') return false; const k = this.can.lugares.indexOf(c); if (k >= 0) { this.can.lugares[k] = null; this.can.espera[k] = 1.4; this.activa(c, true); } c.en = 'tuya'; c.usada = false; c.tocada = true; c.off.copy(c.pos).sub(p); c.offL = c.ase ? c.off.clone().applyQuaternion(q.clone().invert()) : null; c.va.copy(p); c.rel = q.clone().invert().multiply(c.rot); c.qa.copy(q); c.b.setGravityScale(0, true); this.choca(c, TUYA); c.imp = null; if (c.tipo === 'pelota') this.tocaste(c); this.avisos.push(['agarrar', 1]); return true; }
  llevar(c, p, q) { if (c.en !== 'tuya' || !isFinite(p.x + p.y + p.z)) return; c.va.copy(p); if (q) c.qa.copy(q); }
  soltar(c, vel) { if (c.en !== 'tuya') return; c.en = 'mundo'; c.b.setGravityScale(1, true); this.choca(c, LIBRE); if (vel) c.b.setLinvel(vel, true); c.imp = null; c.suelta = this.t; if (c.tipo === 'pelota') this.tocaste(c); }
  traerCanasto() { this.lejosT = 1.1; this.can.pos.y = -999; this.can.m.visible = false; this.can.espera.fill(.1); } // reaparece lleno a su lado
  traerPelota() { const { yo } = this, c = this.pel; if (!c || c.en !== 'mundo') return; const a = Math.atan2(this.ojos.x - yo.raiz.x, this.ojos.z - yo.raiz.z); c.b.setTranslation({ x: yo.raiz.x + Math.sin(a) * .8, y: yo.raiz.y + .6, z: yo.raiz.z + Math.cos(a) * .8 }, true); c.b.setLinvel(V(), true); c.b.setAngvel(V(), true); this.choca(c, LIBRE); c.imp = null; this.turno = 'tuyo'; this.toqueT = this.t; this.avisos.push(['bote', 5]); }
  tocaste(c) { if (c.tipo !== 'pelota') return; this.turno = 'suyo'; this.toqueT = this.t; this.invita = 0; c.imp = null; }
  acariciar(dt) { this.cariño += dt * 2; if (this.cariño > .9 && this.t - this.risaDesde > 4.5 && this.yo.estado === 'depie' && !this.suya && !this.enojado?.() && (!this.tarea || this.ocio)) { this.cariño = 0; this.risaDesde = this.t; this.empezar(this.reir()); } }
  // ---- física de las cosas, en cada paso
  avanzar(dt) {
    this.movido = false; for (const c of this.cosas) {
      if (c.en !== 'suya') { c.pos.copy(c.b.translation()); c.rot.copy(c.b.rotation()); } if (c.en === 'tuya') this.movido = true; else if (c.en === 'mundo') { const v = c.b.linvel(), r = Math.hypot(v.x, v.y, v.z); if (r > 1.5) this.movido = true; if (r > 4) for (const h of this.gente) if (c.pos.distanceTo(h.raiz) < 3) h.molesta = h.t + .15; } // algo viene rápido: que lo pille con toda su física
      if (c.en === 'tuya') { c.off.multiplyScalar(Math.max(0, 1 - dt * 9)); const v = (c.offL ? c.offL.clone().applyQuaternion(c.qa) : V().copy(c.off)).add(c.va).sub(c.pos).multiplyScalar(Math.min(28, .6 / dt)); if (v.length() > 45) v.setLength(45); c.b.setLinvel(v, true); const e = c.qa.clone().multiply(c.rel).multiply(c.rot.clone().invert()); if (e.w < 0) e.set(-e.x, -e.y, -e.z, -e.w); const s = Math.hypot(e.x, e.y, e.z), a = 2 * Math.atan2(s, e.w); c.b.setAngvel(s < 1e-6 ? V() : V(e.x, e.y, e.z).multiplyScalar(Math.min(a * 18, 25) / s), true); }
    }
    const c = this.suya; if (c) c.sigue ? c.sigue(dt) : this.enSuMano(c, dt);
  }
  desfase(c) { const f = this.yo.frente(); return c.tipo === 'carne' ? V(f.z * .8, .5, -f.x * .8).addScaledVector(f, .2).normalize().multiplyScalar(c.r * 1.3) : V(0, c.r * .62, 0).addScaledVector(f, c.r * .3); }
  enSuMano(c, dt) { if (c.T.enMano) return this.enMano?.(c, dt); const u = dt * 180, s = x => 1 - (1 - x) ** u; c.bk = (c.bk ?? 0) + ((c.baja ?? 0) - (c.bk ?? 0)) * s(.06); const o = this.desfase(c), k = Math.min(1, c.mano += .02 * u); c.pos.lerp(this.yo.agarre('D').add(o), k); if (c.tipo === 'carne') { const e = o.clone().normalize(); c.rot.slerp(Q().setFromAxisAngle(e, 1.5 * c.bk).multiply(Q().setFromUnitVectors(V(1, 0, 0), e)), s(k * .3)); } else if (c.sosten) c.rot.slerp(Q().setFromAxisAngle(V(Math.cos(this.yo.giro), 0, -Math.sin(this.yo.giro)), 1.25 * (c.baja ?? 0)).multiply(c.sosten), s(.09)); }
  // ---- cada cuadro
  pensar(dt) {
    this.t += dt; const { yo } = this; if (!this.vacio) { this.hambre = Math.min(1, this.hambre + dt * .0032); this.animo = Math.max(0, this.animo - dt * .0012); } this.cariño = Math.max(0, this.cariño - dt); yo.decaido += ((this.hambre > .8 && !this.vacio ? 1 : 0) - yo.decaido) * Math.min(1, dt);
    this.canastoYlugar(dt);
    if (yo.estado !== 'depie') { if (this.tarea) this.cancelar(); yo.mira = this.ojos; } else {
      if (this.tarea) { if (this.tarea.next(dt).done) { this.tarea = null; this.ocio = false; } } if (!this.tarea && (this.piensa -= dt) <= 0) { this.piensa = .2; this.elegir(); } if (!this.tarea) this.mirarAlgo();
    }
    for (const c of [...this.cosas]) { // aparecen creciendo, se van achicando
      const m = c.t0 > this.t - .35 ? 0 : c.hasta < this.t ? 0 : 1; c.escala += (m - c.escala) * Math.min(1, dt * 12); if (c.hasta < this.t && c.escala < .03) { this.quitar(c); continue; } if (c.en === 'mundo' && (c.pos.y < yo.raiz.y - 14 || c.pos.y < -60 || hyp(c.pos, yo.raiz) > 18)) { if (c.tipo === 'pelota') { c.b.setTranslation(yo.raiz.clone().add(V(.3, .6, .3)), true); c.b.setLinvel(V(), true); } else if (c.perdida) c.perdida(c); else this.quitar(c); }
    }
    const libres = this.cosas.filter(c => c.T.valor && c.en === 'mundo'); if (libres.length > 6) libres[0].hasta = Math.min(libres[0].hasta, this.t);
    if (this.t > this.globoHasta) { const u = this.t % 8, b = this.pel; this.globo = yo.estado !== 'depie' || this.vacio ? null : this.tarea && !this.ocio ? null : this.hambre > .5 && u < 4 ? 'comida' : this.hambre <= .5 && this.turno === 'tuyo' && b?.en === 'mundo' && u > 4 && this.t - this.toqueT > 10 ? 'pelota' : null; }
  }
  decir(g, s = 2.2) { this.globo = g; this.globoHasta = this.t + s; }
  // el juego de la consulta parte con el espacio limpio: sin canasto, comida ni pelota, y mientras dura no le da hambre. Al terminar, todo reaparece a su lado
  vaciar(si) {
    this.vacio = si; this.globo = null; this.globoHasta = 0; this.piensa = .6; this.lejosT = 0; if (!si) { this.toqueT = this.t; return; }
    this.cancelar(); for (const c of [...this.cosas]) this.quitar(c); this.mig.length = 0; const n = this.can; if (n.b) this.mundo.removeRigidBody(n.b); n.b = null; n.pos.y = -999; n.m.visible = false; n.espera.fill(.1);
  }
  canastoYlugar(dt) {
    if (this.vacio) return; const { yo, can } = this; if (yo.estado === 'depie') { const mal = !can.b || hyp(can.pos, yo.raiz) > 4.5 || Math.abs(can.pos.y - yo.raiz.y) > .3; this.lejosT = mal ? this.lejosT + dt : 0; if (this.lejosT > (can.b ? 1.2 : .1)) { this.lejosT = 0; this.ponerCanasto(); } }
    if (!can.b) return; for (let i = 0; i < 3; i++) if (!can.lugares[i] && (can.espera[i] -= dt) <= 0) { const c = this.crear(['manzana', 'carne', 'pan'][i], this.lugarEnCanasto(i), 'canasto'); c.rot.setFromEuler(new THREE.Euler(i === 1 ? 0 : .3, i === 1 ? .6 : i * 2 + 1, i === 1 ? -1.15 : .25)); c.b.setRotation(c.rot, true); can.lugares[i] = c; }
  }
  mirarAlgo() { const { yo } = this; if (this.enojado?.()) { yo.mira = this.ojos; return; } /* con rabia te mira a ti */ let m = null, dm = 3; for (const c of this.cosas) if (c.en === 'tuya' || (c.tipo === 'pelota' && c.en === 'mundo' && V().copy(c.b.linvel()).length() > .6)) { const d = c.pos.distanceTo(yo.raiz); if (d < dm) { dm = d; m = c; } } yo.mira = m ? m.pos : this.ojos; }
  empezar(g, ocio = false) { this.cancelar(); this.tarea = g; this.ocio = ocio; this.yo.saludo = Math.min(this.yo.saludo ?? 0, .0001); }
  cancelar() { const { yo } = this, g = this.tarea; this.tarea = null; if (g?.cierra) g.return(); /* deja todo en orden: si estaba sentado, se para */ this.ocio = false; yo.meta = null; yo.alcanzar('D', null); yo.alcanzar('I', null); yo.cierra.D = yo.cierra.I = 0; yo.terminar?.(); this.dejar(); for (const c of this.cosas) if (c.en === 'mundo' && this.suya !== c) { this.choca(c, c === this.pel ? LIBRE : LIBRE); } }
  dejar() { // suelta lo que tiene en la mano
    const c = this.suya, { yo } = this; if (!c) return; this.suya = null; c.en = 'mundo'; this.activa(c, true); c.b.setTranslation(c.pos, true); c.b.setRotation(c.rot, true); c.b.setLinvel(yo.p.pecho.b.linvel(), true); c.b.setGravityScale(1, true); this.choca(c, SIN_EL); c.suelta = this.t; yo.cierra.D = yo.cierra.I = 0;
  }
  // una cosa queda flotando quieta en p, girando despacio, esperando que la tomes
  flotar(c, p) { c.b.setGravityScale(0, true); c.b.setLinvel(V().copy(p).sub(c.b.translation()).multiplyScalar(10).clampLength(0, 12), true); c.b.setAngvel({ x: 0, y: 1.1, z: 0 }, true); }
  puede(c) { // ¿vale la pena ir? misma superficie y no demasiado lejos
    const { yo } = this, d = hyp(c.pos, yo.raiz), h = c.pos.y - yo.raiz.y; if (c.imp && c.imp.p.distanceTo(c.pos) < .15 && this.t - c.imp.t < 25) return false; if (c.en === 'tuya') return d < 2.6 && h > -.15 && h < 1.7; return c.en === 'mundo' && c.hasta > this.t && d < 14 && h < .4 && h > -.12;
  }
  elegir() {
    const { yo } = this; if (yo.accion || yo.agarres.size) return; const an = this.antojo?.(); if (an) return this.empezar(an); if (this.enojado?.()) return; let m = null, dm = 1e9;
    // una herramienta que le pasas o le dejas al alcance va antes que todo
    const h = this.faena && this.cosas.find(c => c.T.faena && c.tocada && !c.usada && (c.en === 'tuya' || (c.en === 'mundo' && V().copy(c.b.linvel()).length() < 1.5)) && this.puede(c)); if (h) return this.empezar(this.faena(h));
    for (const c of this.cosas) { if (!c.T.valor || c.quedan < 1 || !this.puede(c)) continue; if (c.en === 'mundo' && V().copy(c.b.linvel()).length() > 1.5) continue; const d = hyp(c.pos, yo.raiz) - (c.en === 'tuya' ? 3 : 0); if (d < dm) { dm = d; m = c; } }
    if (m && this.hambre > .1) return this.empezar(this.comer(m)); if (m && m.en === 'tuya' && hyp(m.pos, yo.raiz) < .8 && this.t - (this.noT ?? -9) > 5) { this.noT = this.t; return this.empezar(this.negar()); }
    const b = this.pel; if (!b) return; if (b.en === 'mundo' && this.turno === 'tuyo' && this.t - this.toqueT > 16 && this.invita < 2 && this.patadas > 0) { this.turno = 'suyo'; this.invita++; }
    if (b.en === 'mundo' && this.turno === 'suyo' && this.puede(b)) return this.empezar(this.jugar(b)); if (b.en === 'tuya' && hyp(b.pos, yo.raiz) < 4 && this.t - (this.brinco ?? -9) > 4.5) { this.brinco = this.t; return this.empezar(this.saltito(b), true); }
  }
  // ---- lo que sabe hacer: cada función es un guion que avanza cuadro a cuadro
  *esperar(s) { while (s > 0) s -= yield; }
  *accion(n, op) { this.yo.hacer(n, op); const a = this.yo.accion; while (this.yo.accion === a) yield; }
  *ir(f, correr, max = 10) { const { yo } = this; let t = 0; yo.bloqueado = 0; while (t < max) { const q = f(); if (!q) { yo.meta = null; return false; } const w = this.desvio?.(q); yo.meta = w ? { x: w.x, z: w.z, correr } : { ...q, correr }; t += yield; if (yo.llego && !w) { /* el punto para rodear no es la llegada */ yo.meta = null; return true; } if (yo.bloqueado > .6) { yo.meta = null; return false; } } yo.meta = null; return false; }
  *noLlego(c) { c.imp = { p: c.pos.clone(), t: this.t }; this.yo.meta = null; this.yo.mira = this.ojos; this.decir('pregunta', 2.6); this.avisos.push(['no', 1]); this.yo.saludo = 2.2; yield* this.esperar(1.6); }
  parado(c, off) { const { yo } = this, dx = c.x - yo.raiz.x, dz = c.z - yo.raiz.z, g = Math.hypot(dx, dz) < .08 ? yo.giro : Math.atan2(dx, dz) - Math.atan2(off.x, off.z), [x, z] = rota(g, off.x, off.z); return { x: c.x - x, z: c.z - z, giro: g }; }
  tomarla(c) { const { yo } = this; c.en = 'suya'; c.mano = .12; this.suya = c; this.activa(c, false); yo.cierra.D = .8; this.avisos.push(['tomar', 1]); this.alTomar?.(c); }
  *comer(c) { if (yield* this.conseguir(c)) yield* this.masticar(c); }
  *conseguir(c) { // va a buscarla: la recoge, salta por ella o la recibe de tu mano; true si quedó en la suya
    const { yo } = this, re = yo.ac.recoger; let intentos = 0, saltos = 0;
    while (c.en !== 'suya') {
      if (!this.puede(c) || intentos > 4) { if (intentos > 4) c.imp = { p: c.pos.clone(), t: this.t }; return false; } yo.mira = c.pos; const alto = () => c.pos.y - yo.raiz.y, abajo = () => alto() < .32, off = () => abajo() ? { x: re.mano.x, z: re.mano.z } : { x: -.08, z: Math.max(.12, .22 - Math.max(0, alto() - .55) * .35) };
      if (!(yield* this.ir(() => this.puede(c) ? this.parado(c.pos, off()) : null, hyp(c.pos, yo.raiz) > 1.4))) { if (!this.puede(c)) return false;
        if (!c.eje || hyp(c.pos, yo.raiz) > .6) { yield* this.noLlego(c); return false; } // algo largo pegado a un tronco: no llega al punto justo, pero igual lo alcanza desde aquí
        const g = this.parado(c.pos, off()).giro; yield* this.ir(() => ({ x: yo.raiz.x, z: yo.raiz.z, giro: g }), false, .8); }
      if (abajo()) { // se agacha y la recoge
        intentos++; if (c.en === 'mundo') this.choca(c, SIN_EL); yo.hacer('recoger', { vel: 1.35, alMarca: () => { if ((c.en === 'mundo' || c.en === 'tuya') && alEje(c, yo.agarre('D')) < c.r + .11) this.tomarla(c); yo.alcanzar('D', null); } }); const a = yo.accion; while (yo.accion === a) { if (a.q > re.marca - 26 && a.alMarca && (c.en === 'mundo' || c.en === 'tuya')) yo.alcanzar('D', c.pos.clone().add(V(0, c.r * .3, 0))); if (c.en === 'suya' && a.q > re.f - 22) break; yield; } if (c.en === 'mundo') this.choca(c, LIBRE);
      } else if (alto() > .84) { // está muy alta: salta para alcanzarla
        if (c.en !== 'tuya') return false; if (++saltos > 5) { yield* this.noLlego(c); return false; } yo.hacer('saltar', { desde: 14, vel: 1.25 }); const a = yo.accion; while (yo.accion === a && c.en !== 'suya') { yo.alcanzar('D', c.pos); if (yo.agarre('D').distanceTo(c.pos) < c.r + .07) this.tomarla(c); yield; } yo.alcanzar('D', null); while (yo.accion === a) yield; if (c.en !== 'suya') yield* this.esperar(.5);
      } else { // la recibe de tu mano
        let t = 0; while (t < 1.6 && c.en !== 'suya') { yo.alcanzar('D', c.pos.clone().addScaledVector(yo.frente(), -c.r * .5)); t += yield; if (yo.agarre('D').distanceTo(c.pos) < c.r + .05) this.tomarla(c); if (c.en !== 'tuya' && c.en !== 'suya') break; if (hyp(c.pos, yo.raiz) > .42 || abajo() || alto() > .9) break; } if (c.en !== 'suya') { yo.alcanzar('D', null); intentos += .5; yield* this.esperar(.15); }
      }
    }
    return true;
  }
  *masticar(c) {
    const { yo } = this; yo.mira = this.ojos; this.choca(c, SIN_EL); yo.alcanzar('D', null); c.sosten = c.rot.clone(); c.baja = 0; yo.hacer('comer', { arriba: true, vel: 1.5, hasta: 26, ent: .4, sal: 1e9 }); const a = yo.accion, meta = (k) => { const f = yo.frente(), b = yo.boca(), o = this.desfase(c), r = c.tipo === 'carne' ? c.r * .7 : c.r * .85; return b.addScaledVector(f, r + k * .1).add(V(0, -.01 - k * .13, 0)).sub(o); };
    yield* this.esperar(.25); while (c.quedan > 0) {
      let t = 0; c.baja = 0; while (t < .42) { yo.alcanzar('D', meta(0)); t += yield; } this.mordida(c); c.baja = 1; t = 0; const n = c.quedan; while (t < (n ? .85 : .45)) { yo.alcanzar('D', meta(Math.min(1, t * 4) * .8)); yo.mastica = Math.sin(t * 21) * .05; t += yield; } yo.mastica = 0;
    }
    a.sal = .4; a.hasta = -1; yo.alcanzar('D', null); yo.cierra.D = 0; this.suya = null; if (c.tipo === 'carne') { c.en = 'mundo'; this.activa(c, true); c.b.setTranslation(c.pos, true); c.b.setRotation(c.rot, true); c.b.setLinvel(yo.frente().multiplyScalar(.7).add(V(0, .8, 0)), true); c.b.setGravityScale(1, true); this.choca(c, SIN_EL); c.hasta = this.t + 7; } else { c.en = 'mundo'; c.hasta = this.t; }
    this.comidas++; this.animo = Math.min(1, this.animo + .18); this.decir('corazon', 2.6); this.avisos.push(['feliz', 1]); yield* this.esperar(.45); if (this.hambre < .14) yield* this.accion('bailar', { vel: 1.25 }); else if (this.comidas % 2) yield* this.accion('saltar', { desde: 14, vel: 1.2 }); else yield* this.accion('fiesta', { vel: 1.1 });
  }
  mordida(c) {
    const { yo } = this; c.quedan--; const p = yo.boca().sub(c.pos).applyQuaternion(c.rot.clone().invert()), k = c.T.bocados - c.quedan - 1, cen = c.tipo === 'carne' ? V(c.r * .25, 0, 0) : V(); p.sub(cen); if (p.lengthSq() < 1e-6) p.set(0, 0, c.r); p.normalize().applyAxisAngle(V(0, 1, 0), [0, .75, -.7, .1, .4][k % 5]).applyAxisAngle(V(1, 0, 0), [.1, .3, -.3, -.5, .5][k % 5]).multiplyScalar(c.r * [1, .98, .92, .7, .5][k % 5]).add(cen);
    if (!c.quedan) { c.m.userData.masa.visible = false; for (const e of c.m.userData.extra) e.visible = false; } else { morder(c.m, p, c.r * .62); if (k > 0) for (const e of c.m.userData.extra) e.visible = false; } const col = c.m.userData.pulpa; for (let i = 0; i < 6; i++) this.mig.push({ p: yo.boca(), v: V((Math.random() - .5) * 1.1, Math.random() * 1.1, (Math.random() - .5) * 1.1).addScaledVector(yo.frente(), .5), t: 0, s: .004 + Math.random() * .005, col }); while (this.mig.length > 36) this.mig.shift(); this.hambre = Math.max(0, this.hambre - c.T.valor / c.T.bocados); this.avisos.push(['mordida', 1]);
  }
  *negar() { this.decir('lleno', 1.8); this.avisos.push(['no', 1]); const { yo } = this, m = V(); let t = 0; while (t < 1.5) { const f = yo.frente(); m.copy(this.ojos).add(V(f.z, 0, -f.x).multiplyScalar(Math.sin(t * 8) * 3)); yo.mira = m; t += yield; } }
  *admirar(a) { while (!a.listo && !a.fuera) { this.yo.mira = a.mira; yield; } if (a.fuera) return; this.yo.mira = a.mira; this.decir('corazon', 2.6); yield* this.accion('fiesta', { vel: 1.1 }); }
  *reir() { this.decir('corazon', 2.4); this.animo = Math.min(1, this.animo + .1); this.avisos.push(['risa', 1]); this.yo.mira = this.ojos; yield* this.accion('reir', { vel: 1.35 }); }
  *saltito(b) { this.yo.mira = b.pos; this.avisos.push(['feliz', .5]); yield* this.accion('saltar', { desde: 16, vel: 1.35 }); }
  *jugar(b) {
    const { yo } = this, m = this.patadas % 3 === 2 ? yo.ac.patear2 : yo.ac.patear, n = m === yo.ac.patear ? 'patear' : 'patear2', i0 = m.marca - 14, vel = () => V().copy(b.b.linvel()), hacia = () => Math.atan2(this.ojos.x - b.pos.x, this.ojos.z - b.pos.z), pie = i => ({ x: m.pie.x - (m.xz[i * 2] - m.xz[0]), z: m.pie.z - (m.xz[i * 2 + 1] - m.xz[1]) + b.r * .75 }); let gk = 0; this.choca(b, SIN_EL);
    const vale = () => b.en === 'mundo' && b.pos.y - yo.raiz.y > -.2, sitio = () => { if (!vale()) return null; yo.mira = b.pos; const v = vel(), p = b.pos.clone().addScaledVector(v, v.length() > .5 ? .22 : 0); gk = hacia(); const o = pie(i0), [x, z] = rota(gk, o.x, o.z), q = { x: p.x - x, z: p.z - z, giro: gk }; const ax = yo.raiz.x - p.x, az = yo.raiz.z - p.z, kx = Math.sin(gk), kz = Math.cos(gk), ade = ax * kx + az * kz, lado = ax * kz - az * kx; if (ade > -.1 && hyp(yo.raiz, q) > .3) { const s = (Math.sign(lado) || 1) * .36; return { x: p.x + kz * s - kx * .12, z: p.z - kx * s - kz * .12 }; } return q; }; // si está del otro lado, la rodea
    if (!(yield* this.ir(sitio, true, 9))) { this.choca(b, LIBRE); this.turno = 'tuyo'; this.toqueT = this.t; if (b.en === 'mundo' && yo.estado === 'depie') yield* this.noLlego(b); return; }
    let pego = false; yo.giro = Math.abs(Math.atan2(Math.sin(gk - yo.giro), Math.cos(gk - yo.giro))) < .3 ? gk : yo.giro; yo.hacer(n, { desde: i0, vel: 1.15, ent: .16, alMarca: () => { if (b.en !== 'mundo' || hyp(b.pos, yo.raiz) > .55 || b.pos.y - yo.raiz.y > .45) return; pego = true; const D = Math.min(9, hyp(this.ojos, b.pos)), g = hacia() + (Math.random() - .5) * .16, v = Math.min(6.5, 1.5 + D * 1.05); b.b.setLinvel(V(Math.sin(g) * v, .9 + v * .22, Math.cos(g) * v), true); b.b.setAngvel(V(Math.cos(g) * v * 6, 0, -Math.sin(g) * v * 6), true); this.avisos.push(['patada', v]); } });
    const a = yo.accion; while (yo.accion === a) { if (a.alMarca && b.en === 'mundo') { const o = pie(Math.min(m.marca, Math.round(a.q))), [x, z] = rota(yo.giro, o.x, o.z), k = Math.min(1, (yield) * 7), dx = (b.pos.x - x - yo.raiz.x) * k, dz = (b.pos.z - z - yo.raiz.z) * k, l = Math.hypot(dx, dz); if (l > 1e-5 && l < .1 && yo.libre(dx / l, dz / l)) { yo.raiz.x += dx; yo.raiz.z += dz; } } else yield; if (!a.alMarca && a.q > m.marca + 9) this.choca(b, LIBRE); }
    this.choca(b, LIBRE); if (!pego) { this.fallos = (this.fallos ?? 0) + 1; if (this.fallos > 2) { this.fallos = 0; this.turno = 'tuyo'; this.toqueT = this.t; } return; } this.fallos = 0; this.patadas++; this.turno = 'tuyo'; this.toqueT = this.t; this.animo = Math.min(1, this.animo + .07); this.hambre = Math.min(1, this.hambre + .015); yo.mira = this.ojos; if (this.patadas % 4 === 0) { this.decir('corazon', 2.4); this.avisos.push(['feliz', 1]); yield* this.accion('fiesta', { vel: 1.1 }); }
  }
  // ---- cambia de tamaño: las cosas crecen con él y siguen apoyadas
  reescala(f) { const { yo } = this, van = this.vanConLaMesa?.(); for (const c of this.cosas) { if (van?.has(c)) continue; const y = yo.suelo(c.pos.x, c.pos.y, c.pos.z); c.pos.set(c.pos.x * f, y * f + (c.pos.y - y), c.pos.z * f); c.b.setTranslation(c.pos, true); c.va.multiplyScalar(f); if (c.imp) c.imp = null; } if (this.can.b) { this.can.pos.multiplyScalar(f); this.can.b.setTranslation(this.can.pos, true); } }
  dibujar(dt) {
    for (const c of this.cosas) { c.m.position.copy(c.pos); c.m.quaternion.copy(c.rot); c.m.scale.setScalar(Math.max(.001, c.escala)); c.m.visible = c.en !== 'canasto' || this.can.m.visible; const so = c.en !== 'canasto'; if (c.som !== so) { c.som = so; c.m.traverse(x => { if (x.isMesh && !x.userData.sinSombra) x.castShadow = so; }); } } const n = this.can; n.m.position.copy(n.pos); if (n.nace !== undefined) { const k = Math.min(1, (this.t - n.nace) * 4); n.m.scale.setScalar(Math.max(.01, k * (1 + Math.sin(k * Math.PI) * .18))); }
    const M = new THREE.Matrix4(); let i = 0; for (const p of this.mig) { p.t += dt; p.v.y -= 6 * dt; p.p.addScaledVector(p.v, dt); const y = this.yo.raiz.y + p.s; if (p.p.y < y) { p.p.y = y; p.v.set(0, 0, 0); } const s = p.s * Math.max(0, 1 - Math.max(0, p.t - 1.6)); this.migas.setMatrixAt(i, M.makeScale(s, s, s).setPosition(p.p)); this.migas.setColorAt(i, p.col); i++; } this.mig = this.mig.filter(p => p.t < 2.6); this.migas.count = i; this.migas.instanceMatrix.needsUpdate = true; if (this.migas.instanceColor) this.migas.instanceColor.needsUpdate = true;
  }
}
