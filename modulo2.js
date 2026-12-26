// Módulo 2, «Saca tu potencial»: la pieza sucia en tu cuarto, con él acostado adentro, el letrero y el botón. Entrega 2: recoge la ropa con el canasto (canasto.js). Entrega 3: la basura con la bolsa (bolsa.js) y pregunta «¿Qué hacemos ahora?». Entrega 4: aspira, limpia con el plumero y todo brilla (aspiradora.js).
// Fases: nada, carga, letrero, listo, canasto, recoge, capucha, sentado, bolsa, basura, amarra, pregunta, aspiradora, aspira, guarda, plumero, brillo, espera, fin.
// Nunca corre a la vez que el módulo 1 (consulta.js). Escondido no cuesta nada: la pieza no está en la escena, y las luces y la sombra quedan como siempre.
import * as THREE from 'three';
import { G, parejo } from './cuerpo.js';
import { suyo } from './apariencia.js';
import { BotonMesa } from './boton.js';
import { PIEZA, V, Pieza } from './pieza.js';
import { ROPA, BASURA, Regadas, Moscas, Nube, Brillos, Polvo, canasto, bolsa, bolsaAbierta, aspiradora, plumero } from './limpieza.js';
import { Capucha, ropaNegra } from './negro.js';
import { Canasto } from './canasto.js';
import { Bolsa } from './bolsa.js';
import { Aspiradora } from './aspiradora.js';

const TAM = [.2, .6], PARTE = .44, MENORES = [.44, .4, .36, .33, .3], PASOS = [.6, .55, .5, .44, .4, .36, .33, .3, .27, .24], RATO = 2.5; // cuánto puede medir él, en metros; con cuánto parte, y hasta dónde se achica si la pieza no cabe; tamaños que se prueban cuando el pedido no cabe; cuánto se busca lugar en cada cuadro, en milisegundos
const TENIDA = { humanito: 'poleron', humanita: 'gamer' }; // lo que se tiñe de negro
const CHISPA = [[-.17, .12, 0, .17], [.14, .17, .01, .22], [.05, -.13, .02, .14], [-.09, -.08, .02, .13]]; // el destello de cada cosa que queda limpia
const BRILLA = [[-1.2, 1.36, -1.06, .3], [-.78, .98, -1.06, .24], [-.98, 1.52, -1.02, .18], [.1, .78, -.86, .28], [-.13, .44, -.74, .18], [.55, .6, -.6, .2], [1.14, 1.12, -1.08, .24], [1.3, .55, -1.06, .18], [-1.3, .42, -.55, .24], [-.6, .4, -.45, .28], [-1.45, 1.42, .5, .24], [-1.5, .34, .1, .2], [-.95, .36, .3, .2], [-1.05, .05, .8, .3], [-.35, .05, 1.0, .24], [.42, .06, .85, .3], [1.0, .05, .5, .26], [.75, .05, -.15, .2], [1.25, .05, 1.0, .2], [-.5, .05, .35, .2]]; // el brillo del final: [x, y, z, tamaño], sobre cada cosa que limpió
const PARTES = 16; // en cuántas partes se arma la pieza (armarCosas)
const GRUESO = .06, AIRE = .04, ESPERA = 4; // grosor de los muros; espacio libre alrededor; segundos hasta el botón
// la pieza por dentro, en alturas de humanito: desde dónde hasta dónde, contando los muros
const X0 = PIEZA.x0 - GRUESO, X1 = PIEZA.x1, Z0 = PIEZA.z0 - GRUESO, Z1 = PIEZA.z1, CX = (X0 + X1) / 2, CZ = (Z0 + Z1) / 2, AN = X1 - X0, FO = Z1 - Z0;
const LECHO = { x: -1.27, z: -.8 }; // donde va su raíz al acostarse (cuerpo.js, yacer)
const NUBE = V(-.42, 1, -.6); // la nube mientras está acostado; de pie, va sobre su cabeza
// la luz de la pieza sucia: se apagan y enfrían las de siempre, sin agregar ninguna (una luz nueva obliga a rehacer todos los materiales)
const PENA = { sol: 1.45, color: new THREE.Color('#bcc6ee'), amb: .34 }, ALIVIO = { sol: 1.7, color: new THREE.Color('#f0e2d0'), amb: .42 }; // y, sin la nube, vuelve algo de luz
// a qué distancia (metros, con él de 44 cm), hacia dónde y con cuánto giro se prueba a poner la pieza. Girada -.27, se ven sus dos lados abiertos, como en la imagen aprobada
const LEJOS = [1.45, 1.65, 1.3, 1.9, 2.2, 2.6, 1.15], GIROS = [-.27, -.5, 0, -.85, .35], LADOS = [0];
for (let i = 1; i <= 18; i++) LADOS.push(i * Math.PI / 18, -i * Math.PI / 18);
const corto = a => Math.atan2(Math.sin(a), Math.cos(a));
const v1 = V(), v2 = V(), ARRIBA = V(0, 1, 0);

// el letrero de arriba: crema con borde café, y en rojo lo que va entre asteriscos
function letrero() {
  const W = 1500, H = 456, f = 84, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5 * 1.05, H / 1000 * 1.05), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, fog: false })); m.renderOrder = 4;
  m.pinta = () => {
    x.clearRect(0, 0, W, H); x.fillStyle = '#c98f4b'; x.beginPath(); x.roundRect(4, 4, W - 8, H - 8, 56); x.fill(); x.fillStyle = '#fbf6ea'; x.beginPath(); x.roundRect(30, 30, W - 60, H - 60, 38); x.fill(); x.font = `700 ${f}px Baloo, sans-serif`; x.textAlign = 'left'; x.textBaseline = 'middle';
    ['Ayuda a Humanito a liberar', 'su *real potencial*. Indícale qué debe', 'hacer para mejorar su situación.'].forEach((l, i) => { const L = suyo(l).split('*'), an = L.map(p => x.measureText(p).width); let q = (W - an.reduce((a, b) => a + b, 0)) / 2; L.forEach((p, j) => { x.fillStyle = j % 2 ? '#dd5a45' : '#2b2f3a'; x.fillText(p, q, 122 + i * 112); q += an[j]; }); }); t.needsUpdate = true;
  };
  document.fonts?.load(`700 ${f}px Baloo`).then(m.pinta, () => { }); return m;
}
// para que parpadee: su cara triste con los ojos (los vértices brillantes, al final) aplastados en una raya oscura
function cerrada(c) {
  const n = c.p.length / 3, de = n - c.brillo, p = c.p.slice(), col = c.c.slice(); let y = 0; for (let i = de; i < n; i++) y += p[i * 3 + 1] / c.brillo;
  for (let i = de; i < n; i++) { p[i * 3 + 1] = y + (p[i * 3 + 1] - y) * .1; col[i * 3] = .05; col[i * 3 + 1] = .022; col[i * 3 + 2] = .014; } return { ...c, p, c: col };
}

export class Modulo2 {
  constructor({ R, mundo, yo, vida, cometa, bosque, lena, mesa, capa, escena, modelo, sol, apariencia, rabia, menu, tamano, solo, suena, avisar }) { // mesa: solo por persona() y dentro(), lo que se sabe de la persona y del piso; capa: el grupo escalado; escena: la de verdad; modelo: el de él
    Object.assign(this, { R, mundo, yo, vida, cometa, bosque, lena, mesa, capa, escena, modelo, sol, apariencia, rabia, menu, tamano, solo, suena, avisar, jugando: false, fase: 'nada', tamAntes: null, tam: 0, cabia: 0, quiere: 0, t: 0, k: 0, turno: 0, x: 0, y: 0, z: 0, giro: 0, cuerpo: null, detras: false, cosas: null, carga: null, listo: false, busca: null, tela: null, telaDe: '' });
    this.luz = { sol: sol.intensity, color: sol.color.clone(), amb: escena.environmentIntensity }; this.tono = new THREE.Color(); this.centro = V(); this.sol1 = V(.5, 1.5, .55); this.sol2 = V(); this.antesEl = V(); this.antesGiro = 0; this.caras = null; this.capucha = null;
    this.lecho = { donde: o => this.punto(LECHO.x, 0, LECHO.z, o), giro: () => this.giro, punto: (x, z, o) => this.punto(x, 0, z, o), local: p => { const q = this.aLocal(p, V()); return [q.x, q.z]; }, alto: PIEZA.cama.alto, borde: -.45, tiende: { x: -.945, z: -.81 }, lecho: LECHO }; // borde y tiende: dónde queda la cadera al sentarse y al tenderse
    this.util = null; this.tareas = {}; this.alivia = this.alivio = 0; this.cara = 'triste'; this.nube = V(); this.cabeza = V();
    const ancla = { punto: (a, b) => this.punto(.98 + a, 0, b, V()), y: 0 }; /* el botón va hacia el lado de la puerta: al medio le tapaba la cara a quien mira de pie */ this.ancla = ancla;
  }
  get limites() { return TAM; }
  get acostado() { return !!this.yo.asiento?.cama; }
  get intocable() { return this.jugando && (!!this.yo.asiento?.lecho && !this.yo.sacable || !!this.util?.quiere_recibir || !!this.util?.trabaja || !!this.util?.esquivo); } // en la cama sin que toque sacarlo, mientras le pasan el canasto o mientras trabaja; y desde la aspiradora, siempre: ya no hay que tomarlo
  aLocal(p, o = {}) { const c = Math.cos(this.giro), s = Math.sin(this.giro), x = p.x - this.x, z = p.z - this.z; o.x = x * c - z * s; o.y = p.y - this.y; o.z = x * s + z * c; return o; } // del mundo a la pieza
  punto(x, y, z, o = V()) { const c = Math.cos(this.giro), s = Math.sin(this.giro); return o.set(this.x + x * c + z * s, this.y + y, this.z - x * s + z * c); } // de la pieza al mundo, en alturas de humanito

  // ---- preparar: la pieza se arma una sola vez, por partes; la ropa negra, las caras y la capucha, cuando hacen falta
  armarCosas(hasta = PARTES) {
    const c = this.cosas ??= { g: new THREE.Group(), n: 0 }; const pasos = [() => c.pieza = new Pieza(), () => c.ropa = new Regadas(ROPA), () => c.basura = new Regadas(BASURA), () => c.moscas = new Moscas(), () => c.nube = new Nube(.95), () => { c.letrero = letrero(); c.letrero.position.set(.1, 2.2, .1); return c.letrero; }, () => this.bot = new BotonMesa({ escena: this.escena, mesa: this.ancla, texto: 'Comenzar', an: .66, al: .21, f: 124, donde: () => this.dondeBot }), () => c.canasto = canasto(), () => this.bot2 = new BotonMesa({ escena: this.escena, mesa: this.ancla, texto: 'Siguiente', an: .66, al: .21, f: 124, donde: () => this.dondeBot }), () => c.bolsa = bolsaAbierta(), () => c.cerrada = bolsa(), () => { c.aspiradora = aspiradora(); }, () => c.plumero = plumero(), () => c.brillos = new Brillos(BRILLA), () => c.chispa = new Brillos(CHISPA), () => c.polvo = new Polvo()];
    this.dondeBot ??= { b: .65, y: 1.95 };
    while (c.n < Math.min(hasta, pasos.length)) { const o = pasos[c.n++](); if (o?.g) c.g.add(o.g); else if (o?.isMesh && !o.userData.mango) c.g.add(o); } // las herramientas no: aparecen recién cuando toca usarlas
    return c;
  }
  preparar() { // lo que se baja: se puede llamar muchas veces
    const { apariencia: ap } = this;
    return this.carga = (this.carga ?? Promise.resolve()).catch(() => { }).then(async () => {
      await ap.lista; this.capucha ??= await Capucha.cargar(this.modelo);
      if (!this.movidos) { const r = await fetch('acciones-modulo2.json'); if (!r.ok) throw new Error('faltan los movimientos del módulo 2'); const d = await r.json(); if (!this.movidos) { this.yo.agregarAcciones(d); this.yo.ac.caminarPena = parejo(this.yo.ac.caminar); /* el caminar de siempre, igual de los dos lados; lo desganado se lo pone marchar(). La grabación 113_10 parecía cojera */ this.movidos = true; } }
      if (!this.caras) { const r = await fetch('caras-modulo2.json'); if (!r.ok) throw new Error('faltan las caras del módulo 2'); const d = await r.json(); this.caras = {}; for (const q in d) this.caras[q] = { triste: d[q].triste, parpadeo: cerrada(d[q].triste), media: d[q].media, 'parpadeo-media': cerrada(d[q].media) }; }
      const { quien, pelo } = ap.actual, de = quien + '+' + pelo; if (this.telaDe !== de) { const g = await ap.prestada(TENIDA[quien], ropaNegra); if (this.tela && this.tela !== ap.piel.geometry) this.tela.dispose(); this.tela = g; this.telaDe = de; }
      const C = this.caras[quien]; if (!this.rabia.juegos.has(C)) this.rabia.juegos.set(C, this.rabia.arma(C)); return C;
    });
  }
  calentar(c) { // al entrar al cuarto: de a una cosa por cuadro, para que ni «Comenzar» ni la entrada den un tirón
    const prestar = o => () => { // se dibuja un cuadro, diminuta y donde cae la sombra: así quedan listos su material, sus dibujos y su sombra
      if (this.jugando) return; c.material(o); const h = new THREE.Group(), de = o.parent, visto = o.visible; h.scale.setScalar(1e-4); h.position.copy(this.sol.target.position).divideScalar(this.capa.scale.x); this.capa.add(h); /* donde irá de verdad: el orden en que se dibuja la sombra cambia lo que hay que preparar */ h.add(o); o.visible = true; const F = []; o.traverse(x => { if (x.frustumCulled) { F.push(x); x.frustumCulled = false; } }); /* que se dibuje aunque la persona no lo esté mirando */ c.prestado = () => { for (const x of F) x.frustumCulled = true; o.visible = visto; if (de) de.add(o); else h.remove(o); this.capa.remove(h); };
    };
    for (let i = 1; i <= PARTES; i++) c.cola.push(() => { this.armarCosas(i); });
    c.cola.push(() => { const k = this.armarCosas(); for (const o of [k.pieza.fija, k.pieza.camas.dormida, k.pieza.cortinas, k.pieza.mugre, k.pieza.camas.revuelta, k.ropa.g, k.basura.g, k.moscas.g, k.nube.bolas, k.nube.lluvia, k.letrero, k.canasto, k.bolsa, k.cerrada, k.pieza.camas.hecha, ...k.aspiradora.children, k.plumero, k.brillos.g, k.polvo.g].filter(Boolean)) c.cola.push(prestar(o)); c.cola.push(prestar(k.g)); /* y al final todo junto, como se va a ver */ this.preparar().then(C => { for (const o of [this.capucha.puesta, this.capucha.abajo]) c.cola.push(prestar(o)); for (const o of Object.values(this.rabia.juegos.get(C))) c.cola.push(prestar(o)); }).catch(() => { }); });
  }

  // ---- dónde va: el rectángulo entero de la pieza sobre piso libre, delante de la persona y con los lados abiertos hacia ella
  piso(x, y, z) { const h = this.mundo.castRayAndGetNormal(new this.R.Ray({ x, y: y + .25, z }, { x: 0, y: -1, z: 0 }), .6, true, undefined, G.rayoCuarto, undefined, this.cuerpo ?? undefined); return h && h.normal.y > .9 ? y + .25 - h.timeOfImpact : null; }
  cabe(x, y, z, giro, k, ojos) { // x, z: el origen de la pieza; k: cuánto más grande va a quedar
    const { R, mundo, mesa } = this, c = Math.cos(giro), s = Math.sin(giro), propio = this.cuerpo ?? undefined, en = (a, b) => [x + (a * c + b * s) * k, z + (b * c - a * s) * k];
    for (let i = 0; i <= 4; i++) for (let j = 0; j <= 3; j++) { const [px, pz] = en(X0 + AN * i / 4, Z0 + FO * j / 3), h = this.piso(px, y, pz); if (h === null || Math.abs(h - y) > .06 || !mesa.dentro(px, pz)) return false; }
    const [mx, mz] = en(CX, CZ), alto = (PIEZA.alto - .08) / 2 * k; if (mundo.intersectionWithShape({ x: mx, y: y + .08 * k + alto, z: mz }, { x: 0, y: Math.sin(giro / 2), z: 0, w: Math.cos(giro / 2) }, new R.Cuboid(AN / 2 * k + AIRE, alto, FO / 2 * k + AIRE), undefined, G.rayoCuarto, undefined, propio)) return false; // paredes, muebles y cosas
    if (!ojos) return true; for (const [a, b] of [[CX, CZ], [PIEZA.x0 + .2, PIEZA.z0 + .2], [X1 - .1, PIEZA.z0 + .2]]) { const [px, pz] = en(a, b), v = V(px, y + .8 * k, pz).sub(ojos), l = v.length(); if (mundo.castRay(new R.Ray(ojos, v.divideScalar(l)), l, true, undefined, G.rayoCuarto, undefined, propio)) return false; } return true; // que no quede detrás de un muro
  }
  *lugares(tams) { // tams: cuánto podría medir él, en metros, de mayor a menor. Entrega { q, tam }, o null si no cabe en ninguna parte
    const { ojos, dir, piso } = this.mesa.persona(), S = this.tamano.ahora, mira = Math.atan2(dir.x, dir.z);
    for (const tam of tams) { const k = tam / S; for (const lado of LADOS) for (const r of LEJOS) { const a = mira + lado, d = r * tam / PARTE / S, mx = ojos.x + Math.sin(a) * d, mz = ojos.z + Math.cos(a) * d;
      for (const g of GIROS) { const giro = corto(a + Math.PI + g), c = Math.cos(giro), s = Math.sin(giro), x = mx - (CX * c + CZ * s) * k, z = mz - (CZ * c - CX * s) * k; if (this.cabe(x, piso, z, giro, k, ojos)) return { q: { x: mx - CX * c - CZ * s, y: piso, z: mz - CZ * c + CX * s, giro, detras: Math.abs(lado) > .6 }, tam }; /* con el centro donde se probó: al crecer o achicarse, el centro no se mueve (reescala) */ yield; } } }
    return null;
  }
  buscar(tams, fin) { this.busca = { tams, fin, S: 0, va: null }; } // son miles de lugares: probarlos de una vez daba un tirón de 2 décimas en el visor (David, 26/12). Se reparten en varios cuadros y al final avisa a fin({ q, tam } o null)
  buscando() {
    const b = this.busca, { tamano } = this; if (!b || tamano.actual !== tamano.ahora) return; if (b.S !== tamano.ahora) { b.S = tamano.ahora; b.va = this.lugares(b.tams); } // cambió de tamaño o el visor se recentró: parte de nuevo
    const t = performance.now(); let r; do r = b.va.next(); while (!r.done && performance.now() - t < RATO); if (r.done) { this.busca = null; b.fin(r.value); }
  }
  ir(q) { this.x = q.x; this.y = q.y; this.z = q.z; this.giro = q.giro; this.detras = q.detras; this.colocar(); this.reponer(); }
  reponer() { if (this.util?.activo) this.util.reponer(); else if (this.acostado) this.reponer_cama(); } // la pieza saltó a otro lado: él aparece ya en su cama, no vuela detrás de ella
  reponer_cama() { this.yo.acostarse(this.lecho); }
  colocar() { // la pieza, sus muros y muebles de verdad, y lo que la sigue
    const c = this.cosas; if (!c) return; c.g.position.set(this.x, this.y + .004, this.z); c.g.rotation.y = this.giro; this.ancla.y = this.y; this.punto(CX, 0, CZ, this.centro); if (this.cuerpo) this.armar();
  }
  armar() {
    const { R, mundo } = this; this.soltar(); const b = this.cuerpo = mundo.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(this.x, this.y, this.z).setRotation({ x: 0, y: Math.sin(this.giro / 2), z: 0, w: Math.cos(this.giro / 2) }));
    const bloque = (x0, x1, y1, z0, z1) => mundo.createCollider(R.ColliderDesc.cuboid((x1 - x0) / 2, y1 / 2, (z1 - z0) / 2).setTranslation((x0 + x1) / 2, y1 / 2, (z0 + z1) / 2).setFriction(1).setCollisionGroups(G.cuarto), b), { cama: k, velador: v } = PIEZA;
    bloque(k.x0, k.x1, k.alto, k.z0, k.z1); bloque(v.x - .2, v.x + .2, v.alto, v.z - .18, v.z + .18); bloque(X0, PIEZA.x0, PIEZA.alto, Z0, Z1); bloque(PIEZA.x0, X1, PIEZA.alto, Z0, PIEZA.z0);
  }
  soltar() { if (this.cuerpo) this.mundo.removeRigidBody(this.cuerpo); this.cuerpo = null; }

  // ---- el juego
  comenzar(otra = false) { // busca dónde ponerla y, si cabe, parte
    if (this.jugando || this.busca) return; this.quiere = 0; this.menu.cerrar(); this.avisar(null);
    this.buscar(MENORES, r => { if (r) this.partir(r.q, r.tam); else if (!otra) this.quiere = .2; else { this.suena('no'); this.avisar('espacio2'); } }); // no cabe: prueba de nuevo un instante después; si tampoco, avisa y no cambia nada
  }
  partir(q, tam) { // se va todo menos él, como en el módulo 1
    const { vida, cometa, bosque, lena, tamano } = this;
    this.quiere = 0; this.avisar(q.detras ? 'detras2' : null); this.jugando = true; this.fase = 'carga'; this.listo = false; this.tam = 0; this.cabia = tam; this.tamAntes = tamano.actual;
    vida.cancelar(); this.solo(); cometa.espera = false; if (cometa.activo) cometa.apagar(); lena.vaciar(); bosque.vaciar(); vida.vaciar(true); this.antesEl.copy(this.yo.raiz); this.antesGiro = this.yo.giro;
    Object.assign(this, { x: q.x, y: q.y, z: q.z, giro: q.giro, detras: q.detras }); tamano.poner(tam); this.menu.jugar(true, 3); this.suena('comenzar');
    const turno = ++this.turno; this.preparar().then(() => { if (turno === this.turno) { this.armarCosas(); this.listo = true; } }).catch(e => { if (turno !== this.turno) return; console.warn('módulo 2:', e); this.salir(); this.suena('no'); this.avisar('fallo'); });
  }
  mostrar() { // todo de una vez: la pieza, la ropa negra, la capucha, la cara y él acostado. Nunca se ve a medio vestir
    const c = this.cosas, { apariencia: ap, rabia } = this, { quien } = ap.actual;
    for (const d of ROPA) c.ropa.ver(d.id, !d.cama); c.moscas.volver(); c.moscas.fuera = 0; c.nube.volver(); c.nube.fuera = 0; c.nube.puesta = false; c.nube.cuadro(0, NUBE); c.letrero.pinta(); c.letrero.visible = true; c.pieza.ensuciar(); c.pieza.ya({ cortina: 1, sucio: 1, lampara: 0 }); this.alivia = this.alivio = 0; this.cara = 'triste'; c.pieza.cama('dormida'); c.pieza.camas.dormida.scale.x = 1; c.pieza.camas.dormida.position.x = 0;
    this.capa.add(c.g); this.colocar(); this.armar(); ap.ponerPrestada(this.tela); this.capucha.poner(); this.capucha.marca(); rabia.apagar(); rabia.usar(this.caras[quien]); rabia.cara = 'triste';
    this.yo.acostarse(this.lecho); this.fase = 'letrero'; this.t = 0;
  }
  salir(ya = false) { // vuelve todo: su ropa, su pelo, su cara, su tamaño, la pelota y las luces. ya: de inmediato (se cerró el cuarto)
    this.avisar(null); this.quiere = 0; this.busca = null; if (ya) { if (this.bot) { this.bot.e = 0; this.bot.o.visible = false; } } if (!this.jugando) { if (ya) this.alumbrar(0); return; }
    const { yo, apariencia: ap, rabia, tamano } = this, estaba = this.cosas?.g.parent; this.jugando = false; this.fase = 'nada'; this.turno++;
    for (const u of Object.values(this.tareas)) u.cerrar(); if (ya && this.bot2) { this.bot2.e = 0; this.bot2.o.visible = false; }
    this.cosas?.g.removeFromParent(); this.soltar(); ap.devolver(); this.capucha?.quitar(); rabia.cara = null; rabia.usar(ap.cara);
    if (estaba) { yo.asiento = null; yo.despertar(); yo.soltarTodo(); yo.aparecer(this.antesEl.x, this.antesEl.y, this.antesEl.z, this.antesGiro, .08); }
    this.vida.vaciar(false); tamano.poner(this.tamAntes); this.tamAntes = null; this.menu.jugar(false); this.suena('terminar'); if (ya) this.alumbrar(0);
  }
  traer() { // «Traer pieza»: otra vez delante de la persona
    if (!this.jugando || this.busca) return; this.menu.cerrar(); this.buscar([this.tamano.ahora], r => { if (!r) { this.suena('no'); this.avisar('espacio3'); return; } this.ir(r.q); this.avisar(r.q.detras ? 'detras2' : null); });
  }
  apretar() { // parte la primera herramienta: el canasto y la ropa
    if (this.fase !== 'listo') return; this.fase = 'canasto'; this.cosas.letrero.visible = false; this.suena('comenzar'); this.util = this.tareas.ropa ??= new Canasto(this, { herramienta: this.cosas.canasto, lista: ROPA, regadas: this.cosas.ropa }); this.util.partir();
  }
  siguiente() { // de la ropa a la basura, y de ahí a la aspiradora. El baño llega en la próxima entrega
    if (this.fase === 'espera') { this.fase = 'fin'; this.suena('comenzar'); this.avisar('siguiente'); return; }
    if (this.fase === 'pregunta') { const c = this.cosas; this.fase = 'aspiradora'; this.suena('comenzar'); this.util.guardar(); this.util = this.tareas.limpieza ??= new Aspiradora(this, { aspiradora: c.aspiradora, plumero: c.plumero, brillos: c.brillos, chispa: c.chispa, polvo: c.polvo }); this.util.partir(); return; } if (this.fase !== 'sentado') return;
    const c = this.cosas; this.fase = 'bolsa'; this.suena('comenzar'); this.util.guardar(); this.util = this.tareas.basura ??= new Bolsa(this, { abierta: c.bolsa, cerrada: c.cerrada, lista: BASURA, regadas: c.basura }); this.util.partir();
  }
  boton(dt, manos, ojos, S) { this.bot?.paso(dt, manos, ojos, S, this.fase === 'listo', () => this.apretar()); this.bot2?.paso(dt, manos, ojos, S, this.fase === 'sentado' && this.yo.asiento?.lecho && this.yo.asiento.t > 1.4 || this.fase === 'pregunta' && this.util.pregunto > 1.2 || this.fase === 'espera' && this.util.espero > .6, () => this.siguiente()); }
  alumbrar(k) { const { sol, escena, luz } = this; this.k = k; if (!k) { sol.intensity = luz.sol; sol.color.copy(luz.color); escena.environmentIntensity = luz.amb; return; } const a = Math.min(1, this.alivio); k *= 1 - Math.max(0, this.alivio - 1); /* alivio 2: todo limpio, la luz de siempre */ sol.intensity = luz.sol + (PENA.sol + (ALIVIO.sol - PENA.sol) * a - luz.sol) * k; sol.color.copy(luz.color).lerp(this.tono.copy(PENA.color).lerp(ALIVIO.color, a), k); escena.environmentIntensity = luz.amb + (PENA.amb + (ALIVIO.amb - PENA.amb) * a - luz.amb) * k; }
  sombra(ce, S) { // con la pieza puesta, la sombra se centra en ella y el sol entra por sus lados abiertos, mire hacia donde mire
    if (!this.cosas?.g.parent) return this.sol1; ce.copy(this.centro).multiplyScalar(S); ce.y += .4 * S; return this.sol2.set(.55, 1.5, .8).applyAxisAngle(ARRIBA, this.giro);
  }
  cuadro(dt, ojos, S) { // va después de choque.js, que también mueve las luces
    if (this.quiere > 0 && (this.quiere -= dt) <= 0) this.comenzar(true); this.buscando(); this.alivio += (this.alivia - this.alivio) * Math.min(1, dt * 1.6);
    const meta = this.jugando && this.fase !== 'carga' ? 1 : 0; if (this.k !== meta) this.alumbrar(Math.abs(meta - this.k) < .01 ? meta : this.k + (meta - this.k) * Math.min(1, dt * 2.5)); else if (meta) this.alumbrar(1);
    if (!this.jugando) return; const { tamano, yo } = this; this.vida.piensa = 1; const quieto = tamano.actual === tamano.ahora;
    if (this.fase === 'carga') { if (this.listo && quieto) this.mostrar(); return; }
    const c = this.cosas; c.moscas.cuadro(dt); c.pieza.cuadro(dt); this.util?.cuadro(dt);
    let sobre = NUBE; if (!yo.asiento?.cama) { this.aLocal(yo.leer('cabeza').pos, this.cabeza); sobre = this.nube.copy(this.cabeza); sobre.y += this.util?.sinCapucha ? .66 : .52; } c.nube.cuadro(dt, sobre); // la nube lo sigue siempre, también en el aire
    this.capucha.cuadro(dt); this.t += dt; this.rabia.cara = this.t % 4.3 > 4.16 || this.t % 11 > 10.86 ? this.cara === 'media' ? 'parpadeo-media' : 'parpadeo' : this.cara; if (this.cara === 'feliz') this.rabia.cara = null; /* su cara de siempre, que sonríe y pestañea sola */
    if (c.letrero.visible) { c.letrero.getWorldPosition(v1); c.letrero.rotation.y = Math.atan2(ojos.x - v1.x, ojos.z - v1.z) - this.giro; }
    if (this.fase === 'letrero' && this.t >= ESPERA) this.fase = 'listo';
    if (quieto && this.tam !== tamano.ahora) { const tam = this.tam = tamano.ahora; this.busca = null; if (this.cabe(this.x, this.y, this.z, this.giro, 1)) this.cabia = tam; else this.buscar([tam, ...PASOS.filter(t => t < tam - .004 && t > this.cabia + .004)], r => { // terminó de cambiar de tamaño y ahí no cabe: la lleva donde quepa. Si así de grande no cabe en ninguna parte, queda en lo más grande que quepa
      if (r && r.tam === tam) { this.ir(r.q); this.cabia = tam; return; } this.suena('no'); this.avisar('grande2'); if (r) this.ir(r.q); tamano.poner(r ? r.tam : this.cabia); }); }
  }
  reescala(f) { if (!this.jugando) return; const c = Math.cos(this.giro), s = Math.sin(this.giro); this.x = this.x * f + (CX * c + CZ * s) * (f - 1); this.z = this.z * f + (CZ * c - CX * s) * (f - 1); /* crece en torno a su centro: el centro no se mueve en tu cuarto */ this.y *= f; this.antesEl.multiplyScalar(f); this.colocar(); if (this.util?.activo) this.util.reponer(); /* lo suelto conserva su lugar dentro de ella */ } // sigue en su lugar real y crece con él
  mudar(M) { if (this.busca) this.busca.S = 0; if (!this.jugando) return; const p = V(this.x, this.y, this.z).applyMatrix4(M); this.x = p.x; this.y = p.y; this.z = p.z; this.giro = corto(this.giro + Math.atan2(M.elements[8], M.elements[10])); this.antesEl.applyMatrix4(M); this.colocar(); this.reponer(); } // el visor recentró la pieza
}
