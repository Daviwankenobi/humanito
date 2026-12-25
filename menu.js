// Menú flotante. Se abre mostrando la palma izquierda a los ojos: mano abierta, dedos hacia arriba y separados, quieta 1,5 segundos. Queda quieto en el aire y se elige con el índice derecho.
// Meta reserva la palma hacia uno con el pulgar y el índice juntos (con la izquierda, saca del juego): por eso aquí van separados y, si se juntan, el círculo se borra.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), v = V(), w = V(), mm = .001, W = 264, SUBE = 92, BAJA = 135, H = SUBE + BAJA, PX = 4; // el centro (0, 0) no está al medio: el panel llega 92 mm hacia arriba y 135 hacia abajo
const OSCURO = '#0d4f50', BOTON = '#1b7472', SOL = '#ffcf4a', CREMA = '#fffaf0';
export const BOTONES = [{ id: 'cerrar', x: 110, y: 72, an: 32, al: 27, t: '×', f: 84 }, { id: 'menos', x: -97, y: 34, an: 56, al: 40, t: '−', f: 130 }, { id: 'mas', x: 97, y: 34, an: 56, al: 40, t: '+', f: 130 },
  ...[[.15, '15 cm'], [.3, '30 cm'], [.6, '60 cm'], [1.5, '1,5 m']].map(([n, t], i) => ({ id: 'tam', n, x: -93 + i * 62, y: -9, an: 58, al: 33, t, f: 56 })),
  ...[['llamar', 'Ven aquí'], ['canasto', 'Comida'], ['pelota', 'Pelota'], ['cometa', 'Cometa']].map(([id, t], i) => ({ id, x: -100.5 + i * 47, y: -58, an: 43, al: 50, t, f: 36, dib: id })),
  { id: 'inventario', x: 94, y: -58, an: 56, al: 50, t: 'Inventario', f: 38, dib: 'inventario' },
  { id: 'volver', x: -110, y: 72, an: 32, al: 27, t: '‹', f: 84 }, { id: 'objeto', n: 'arbol', x: -93, y: 24, an: 58, al: 54, t: 'Árbol', f: 44, dib: 'arbol' }, { id: 'objeto', n: 'hacha', x: -31, y: 24, an: 58, al: 54, t: 'Hacha', f: 44, dib: 'hacha' }];
// cada botón vive en una página; la × está en todas y − y + también durante el juego
for (const b of BOTONES) if (b.id !== 'cerrar') b.pag = b.id === 'volver' || b.id === 'objeto' ? ['inventario'] : b.id === 'mas' || b.id === 'menos' ? ['menu', 'juego'] : ['menu'];
// el juego de la consulta: "Comenzar" en el menú de siempre y, mientras se juega, solo tamaños de 44 a 60 cm, llamarlo y salir
BOTONES.push({ id: 'comenzar', pag: ['menu'], x: 0, y: -110, an: 244, al: 36, t: 'Comenzar', f: 84, sol: true, dib: 'jugar' },
  ...[[.44, '44 cm'], [.52, '52 cm'], [.6, '60 cm']].map(([n, t], i) => ({ id: 'tam', pag: ['juego'], n, x: -83 + i * 83, y: -9, an: 78, al: 33, t, f: 56 })),
  { id: 'llamar', pag: ['juego'], x: -83, y: -58, an: 78, al: 50, t: 'Ven aquí', f: 48, dib: 'llamar' }, { id: 'mover', pag: ['juego'], x: 0, y: -58, an: 78, al: 50, t: 'Mover mesa', f: 48, dib: 'mesa' }, { id: 'salir', pag: ['juego'], x: 83, y: -58, an: 78, al: 50, t: 'Salir', f: 48, dib: 'salir' });
BOTONES.push({ id: 'ordenar', pag: ['juego'], x: 0, y: -110, an: 244, al: 36, t: 'Mandar a ordenar', f: 72, sol: true, dib: 'orden' }, { id: 'continuar', pag: ['final'], x: 0, y: -46, an: 150, al: 44, t: 'Continuar', f: 88, sol: true });
for (const b of BOTONES) if (b.pag?.includes('juego') && b.id !== 'ordenar') b.pag.push('juego2'); // en la etapa 2 el botón no va en el menú: sale sobre la mesa
const ALTO = { menu: H, inventario: 184, juego: H, juego2: 184, final: 172 }; // cuánto mide el panel en cada página
const APAGADO = { mesa: 'Primero deja la tablet en la mesa', ya: 'Humanito ya está ordenando', fin: 'Etapa 1 superada' }; // por qué «Mandar a ordenar» está apagado
const ESPERA = 1.5, GRANDE = 1.15, LEJOS = .46, BAJO = .155; // segundos mostrando la palma; tamaño del panel; a cuánto de los ojos queda y cuánto más abajo
const lienzo = (an, al) => { const c = document.createElement('canvas'); c.width = an; c.height = al; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { x: c.getContext('2d'), t, m: new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }) }; };
const letra = (x, t, a, b, f, c) => { x.font = `700 ${f}px Baloo, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = c; x.fillText(t, a, b + f * .07); };
const DIB = {
  orden(x) { x.fillStyle = '#d9a05f'; x.beginPath(); x.roundRect(-34, 2, 68, 32, 7); x.fill(); x.fillStyle = '#7d5226'; x.beginPath(); x.roundRect(-34, 2, 68, 9, 4); x.fill(); x.strokeStyle = OSCURO; x.lineWidth = 9; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(0, -36); x.lineTo(0, -8); x.moveTo(-12, -19); x.lineTo(0, -7); x.lineTo(12, -19); x.stroke(); }, // una caja y una flecha que entra // dibujos de los botones, de unos 70 px
  jugar(x) { x.fillStyle = OSCURO; x.strokeStyle = OSCURO; x.lineJoin = 'round'; x.lineWidth = 12; x.beginPath(); x.moveTo(-17, -24); x.lineTo(25, 0); x.lineTo(-17, 24); x.closePath(); x.fill(); x.stroke(); },
  salir(x) { x.fillStyle = '#c98f4b'; x.beginPath(); x.roundRect(-34, -34, 40, 68, 6); x.fill(); x.fillStyle = '#7d5226'; x.beginPath(); x.arc(-4, 2, 5, 0, 7); x.fill(); x.strokeStyle = SOL; x.lineWidth = 9; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(14, 0); x.lineTo(42, 0); x.moveTo(30, -13); x.lineTo(43, 0); x.lineTo(30, 13); x.stroke(); }, // puerta con flecha hacia afuera
  mesa(x) { x.fillStyle = '#d9a05f'; x.beginPath(); x.roundRect(-34, -10, 68, 13, 6); x.fill(); x.fillStyle = '#7fb2dc'; for (const a of [-27, 18]) { x.beginPath(); x.roundRect(a, 3, 9, 27, 4); x.fill(); } x.strokeStyle = SOL; x.lineWidth = 8; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(-30, -27); x.lineTo(30, -27); x.moveTo(-20, -37); x.lineTo(-31, -27); x.lineTo(-20, -17); x.moveTo(20, -37); x.lineTo(31, -27); x.lineTo(20, -17); x.stroke(); }, // la mesa y una flecha a cada lado
  llamar(x) { x.fillStyle = SOL; x.beginPath(); x.arc(0, -10, 25, Math.PI * .86, Math.PI * .14); x.quadraticCurveTo(12, 18, 0, 36); x.quadraticCurveTo(-12, 18, -24, 1); x.fill(); x.fillStyle = BOTON; x.beginPath(); x.arc(0, -10, 10, 0, 7); x.fill(); },
  canasto(x) { x.fillStyle = '#d23b2f'; x.beginPath(); x.arc(-13, -8, 17, 0, 7); x.fill(); x.fillStyle = '#e3a24d'; x.beginPath(); x.ellipse(15, -8, 20, 13, -.4, 0, 7); x.fill(); x.fillStyle = '#c98f4b'; x.beginPath(); x.moveTo(-40, -4); x.lineTo(40, -4); x.lineTo(29, 34); x.lineTo(-29, 34); x.fill(); x.strokeStyle = '#7d5226'; x.lineWidth = 4; for (const y of [8, 21]) { x.beginPath(); x.moveTo(-36 + y * .2, y); x.lineTo(36 - y * .2, y); x.stroke(); } },
  cometa(x) { const g = x.createLinearGradient(0, 32, 0, -44); g.addColorStop(0, '#1b46d0'); g.addColorStop(.6, '#4aa4ff'); g.addColorStop(1, '#eaf7ff'); x.fillStyle = g; for (const [b, p, h, w] of [[-19, -36, -12, 11], [19, 36, -12, 11], [-10, -18, -32, 12], [10, 19, -30, 12], [0, 3, -45, 13]]) { x.beginPath(); x.moveTo(b - w, 24); x.quadraticCurveTo(b - w + (p - b) * .7, -2, p, h); x.quadraticCurveTo(b + w + (p - b) * .5, 0, b + w, 24); x.quadraticCurveTo(b, 36, b - w, 24); x.fill(); } }, // puntas azules hacia arriba
  inventario(x) { const caja = (a, b, an, al, r, c) => { x.fillStyle = c; x.beginPath(); x.roundRect(a, b, an, al, r); x.fill(); }; x.strokeStyle = '#4b2d18'; x.lineWidth = 7; x.beginPath(); x.arc(0, -24, 13, Math.PI, 0); x.stroke(); caja(-35, -4, 14, 34, 7, '#7d5226'); caja(21, -4, 14, 34, 7, '#7d5226'); caja(-27, -28, 54, 64, 18, '#9a5a2c'); caja(-27, -28, 54, 30, 14, '#7d4520'); caja(-18, 10, 36, 20, 7, '#c98f4b'); caja(-7, -6, 14, 14, 3, SOL); }, // mochila de cuero
  arbol(x) { x.fillStyle = '#7d5226'; x.beginPath(); x.moveTo(-14, 36); x.quadraticCurveTo(-6, 26, -6, -2); x.lineTo(6, -2); x.quadraticCurveTo(6, 26, 14, 36); x.fill(); for (const [a, b, k, c] of [[-21, -8, 19, '#3f8a2e'], [21, -8, 19, '#3f8a2e'], [0, -14, 24, '#5aa838'], [-9, -30, 17, '#8fd06a'], [10, -28, 15, '#7cc04a']]) { x.fillStyle = c; x.beginPath(); x.arc(a, b, k, 0, 7); x.fill(); } },
  hacha(x) { x.strokeStyle = '#9a6a3a'; x.lineCap = 'round'; x.lineWidth = 10; x.beginPath(); x.moveTo(-24, 34); x.quadraticCurveTo(-4, 12, 10, -24); x.stroke(); x.save(); x.translate(7, -18); x.rotate(.45); x.fillStyle = '#8b9098'; x.beginPath(); x.moveTo(-22, -10); x.lineTo(-8, -18); x.lineTo(20, -22); x.lineTo(30, -4); x.lineTo(24, 16); x.lineTo(2, 12); x.lineTo(-20, 8); x.fill(); x.strokeStyle = '#d5dae0'; x.lineWidth = 5; x.beginPath(); x.moveTo(20, -21); x.lineTo(29, -4); x.lineTo(23, 15); x.stroke(); x.strokeStyle = '#6a3d1e'; x.lineWidth = 5; x.beginPath(); x.moveTo(-9, -15); x.lineTo(8, 13); x.moveTo(8, -18); x.lineTo(-9, 11); x.stroke(); x.restore(); },
  otro(x) { const cara = (a, b, k, p) => { x.fillStyle = '#17110f'; x.beginPath(); for (let i = 0; i < 9; i++) { const g = Math.PI * (.93 + i * .1425), r = i % 2 ? k * 1.75 : k * 1.05; x.lineTo(a + Math.cos(g) * r, b + Math.sin(g) * r); } x.fill(); x.fillStyle = p; x.beginPath(); x.arc(a, b, k, 0, 7); x.fill(); x.fillStyle = '#17110f'; for (const s of [-1, 1]) { x.beginPath(); x.arc(a + s * k * .38, b + 1, k * .15, 0, 7); x.fill(); } }; cara(-20, 6, 17, '#e0a06a'); cara(21, 10, 17, '#d8945c'); }, // dos caritas
  pelota(x) { ['#e9a42a', '#1f8d86', '#f4ead2', '#e9a42a', '#1f8d86', '#f4ead2'].forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 33, i * Math.PI / 3, (i + 1) * Math.PI / 3); x.fill(); }); x.strokeStyle = '#4b2d18'; x.lineWidth = 4; x.beginPath(); x.arc(0, 0, 33, 0, 7); x.stroke(); }
};
const redondo = o => { const a = o.an * mm / 2, b = o.al * mm / 2, k = .0075, s = new THREE.Shape(); s.moveTo(-a + k, -b); s.lineTo(a - k, -b); s.quadraticCurveTo(a, -b, a, -b + k); s.lineTo(a, b - k); s.quadraticCurveTo(a, b, a - k, b); s.lineTo(-a + k, b); s.quadraticCurveTo(-a, b, -a, b - k); s.lineTo(-a, -b + k); s.quadraticCurveTo(-a, -b, -a + k, -b); return new THREE.ShapeGeometry(s, 6); };
const metros = s => s < .995 ? Math.round(s * 100) + ' cm' : s.toFixed(2).replace('.', ',') + ' m';

export class Menu {
  constructor(esc, haz) { // haz: { boton(id, n), suena(q) }
    this.haz = haz; this.t = 0; this.abierto = false; this.e = 0; this.dedoListo = false; this.lejos = 0; this.pag = 'menu'; this.jugando = false; this.etapa = 1; this.manda = 'mesa'; this.fin = this.pide = false; this.cuenta = { arbol: 6, hacha: 1 }; this.lleno = 1;
    this.lleva = 0; this.listo = true; this.tropiezo = 0; this.reposo = 0; // cuánto lleva mostrando la palma; hay que bajarla antes de volver a abrirlo
    // ---- el círculo que se llena sobre la palma
    const c = this.c = new THREE.Group(), l = lienzo(256, 256), pinta = () => { const { x, t } = l; x.clearRect(0, 0, 256, 256); x.fillStyle = 'rgba(13,79,80,.92)'; x.beginPath(); x.arc(128, 128, 122, 0, 7); x.fill(); x.lineWidth = 23; x.strokeStyle = '#08393a'; x.beginPath(); x.arc(128, 128, 104, 0, 7); x.stroke(); letra(x, 'Menú', 128, 128, 62, CREMA); t.needsUpdate = true; }; c.visible = false; esc.add(c); c.add(new THREE.Mesh(new THREE.PlaneGeometry(.076, .076), l.m)); pinta(); this.pintaCirculo = pinta;
    this.arco = new THREE.Mesh(new THREE.RingGeometry(.0275, .0343, 64, 1, Math.PI / 2), new THREE.MeshBasicMaterial({ color: SOL, side: THREE.DoubleSide, toneMapped: false })); this.arco.scale.x = -1; this.arco.position.z = .0006; this.arco.renderOrder = 2; c.add(this.arco); // parte arriba y gira como las agujas
    // ---- el menú: queda quieto en el aire donde lo abriste, para tocarlo con calma
    const p = this.p = new THREE.Group(); p.visible = false; esc.add(p); this.fondo = lienzo(W * PX, H * PX); p.add(new THREE.Mesh(new THREE.PlaneGeometry(W * mm, H * mm).translate(0, (SUBE - BAJA) / 2 * mm, 0), this.fondo.m));
    this.num = lienzo(512, 160); const num = new THREE.Mesh(new THREE.PlaneGeometry(.128, .04), this.num.m); num.position.set(0, 34 * mm, .0006); num.renderOrder = 1; p.add(num); this.numero = num; /* siempre después del panel: si no, deja un hueco */ this.escrito = '';
    this.luz = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: SOL, transparent: true, opacity: 0, toneMapped: false, depthWrite: false })); this.luz.position.z = .0009; this.luz.renderOrder = 3; p.add(this.luz);
    this.punto = new THREE.Mesh(new THREE.RingGeometry(.55, 1, 28), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .9, toneMapped: false, depthWrite: false })); this.punto.position.z = .0014; this.punto.renderOrder = 4; p.add(this.punto);
    this.pintar(); document.fonts.load('700 60px Baloo').finally(() => { this.pintar(); this.pintaCirculo(); this.escrito = ''; });
  }
  pintar() {
    const { x, t } = this.fondo, a = W * PX, b = ALTO[this.pag] * PX, inv = this.pag === 'inventario', px = o => [(W / 2 + o.x) * PX, (SUBE - o.y) * PX]; const caja = (o, color) => { const [cx, cy] = px(o), q = o.an * PX, h = o.al * PX; x.fillStyle = color; x.beginPath(); x.roundRect(cx - q / 2, cy - h / 2, q, h, 30); x.fill(); };
    x.clearRect(0, 0, a, H * PX); x.fillStyle = OSCURO; x.beginPath(); x.roundRect(2, 2, a - 4, b - 4, 56); x.fill(); x.lineWidth = 6; x.strokeStyle = SOL; x.stroke(); if (this.pag !== 'final') letra(x, inv ? 'Inventario' : 'Tamaño', a / 2, (SUBE - 73) * PX, 66, SOL); else { x.fillStyle = SOL; for (const [i, j, r] of [[-31, 62, 40], [0, 67, 56], [31, 62, 40]]) { const [cx, cy] = px({ x: i, y: j }); x.beginPath(); for (let k = 0; k < 10; k++) { const g = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * .48 : r; x.lineTo(cx + Math.cos(g) * q, cy + Math.sin(g) * q); } x.fill(); } letra(x, 'Etapa 1 superada', a / 2, (SUBE - 16) * PX, 116, SOL); }
    if (inv) { for (let i = 2; i < 8; i++) caja({ x: -93 + i % 4 * 62, y: i < 4 ? 24 : -36, an: 58, al: 54 }, '#0a3f40'); letra(x, 'Tócalo y tómalo con tu mano', a / 2, (SUBE + 76) * PX, 40, CREMA); } // los otros casilleros están vacíos
    for (const o of BOTONES) { if (!this.esta(o)) continue; const [cx, cy] = px(o), n = o.id === 'objeto' ? this.cuenta[o.n] : null; const no = o.id === 'ordenar' && APAGADO[this.manda]; caja(o, no ? '#2c5c5b' : o.sol ? SOL : BOTON); if (no) { letra(x, o.t, cx, cy - 20, 58, '#86a5a2'); letra(x, no, cx, cy + 34, 40, CREMA); continue; } if (o.sol && !o.dib) { letra(x, o.t, cx, cy, o.f, OSCURO); continue; } if (o.sol) { x.font = `700 ${o.f}px Baloo, sans-serif`; const q = x.measureText(o.t).width / 2; x.save(); x.translate(cx - q - 14, cy); DIB[o.dib](x); x.restore(); letra(x, o.t, cx + 38, cy, o.f, OSCURO); continue; } // el botón grande: dibujo y palabra en una línea
      x.save(); if (n === 0) x.globalAlpha = .35; if (o.dib) { x.save(); x.translate(cx, cy - 34); DIB[o.dib](x); x.restore(); } letra(x, o.t, cx, cy + (o.dib ? 52 : 0), o.f, CREMA); x.restore();
      if (n !== null && o.n === 'arbol') { const ex = cx + o.an * PX / 2 - 36, ey = cy - o.al * PX / 2 + 36; x.fillStyle = n ? SOL : '#8aa5a3'; x.beginPath(); x.arc(ex, ey, 30, 0, 7); x.fill(); letra(x, String(n), ex, ey, 44, OSCURO); } } // cuántos quedan
    if (this.pag === 'menu') { const cx = (W / 2 - 108) * PX, cy = (SUBE - 72) * PX, r = 40, k = this.lleno, c = k > .5 ? '#8fd06a' : k > .25 ? SOL : '#ff7a4d'; x.lineWidth = 13; x.lineCap = 'round'; x.strokeStyle = '#08393a'; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke(); if (k > .02) { x.strokeStyle = c; x.beginPath(); x.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); x.stroke(); } x.fillStyle = '#d23b2f'; x.beginPath(); x.arc(cx - 6, cy + 3, 13, 0, 7); x.arc(cx + 6, cy + 3, 13, 0, 7); x.fill(); x.strokeStyle = '#8fd06a'; x.lineWidth = 6; x.beginPath(); x.moveTo(cx, cy - 9); x.quadraticCurveTo(cx + 3, cy - 19, cx + 11, cy - 20); x.stroke(); } // cuánta pancita llena tiene
    t.needsUpdate = true;
  }
  irA(pag) { if (this.pag === pag) return; this.pag = pag; this.hundido = null; this.numero.visible = pag !== 'inventario' && pag !== 'final'; this.pintar(); }
  esta(b) { return this.pag === 'final' ? !!b.pag?.includes('final') : !b.pag || b.pag.includes(this.pag); } // ¿ese botón se ve ahora? En el aviso final solo está «Continuar»
  orden(estado) { if (estado === this.manda) return; this.manda = estado; if (this.pag === 'juego') this.pintar(); } // enciende o apaga «Mandar a ordenar»
  final(si) { if (si === this.fin) return; this.fin = this.pide = si; if (!si) this.cerrar(); } // «Etapa 1 superada»: se abre solo, frente a la persona, y no se va hasta apretar «Continuar»
  get inicio() { return this.fin ? 'final' : this.jugando ? this.etapa === 2 ? 'juego2' : 'juego' : 'menu'; }
  jugar(si, etapa = 1) { this.jugando = si; this.etapa = etapa; this.cerrar(); } // la página que toca se pinta al volver a abrirlo
  poner(cuenta) { if (Object.keys(cuenta).every(k => cuenta[k] === this.cuenta[k])) return; this.cuenta = { ...cuenta }; this.pintar(); }
  abrir(ojos, mira) { // frente a ti, un poco más abajo que tus ojos; ahí se queda aunque te muevas
    this.irA(this.inicio); const d = w.copy(mira).setY(0); if (d.lengthSq() < .001) d.set(0, 0, -1); d.normalize(); this.p.position.copy(ojos).addScaledVector(d, LEJOS); this.p.position.y -= BAJO; this.p.lookAt(ojos); this.abierto = true; this.lejos = 0; this.dedoListo = false; this.hundido = null; this.haz.suena('abrir');
  }
  cerrar() { if (!this.abierto) return; this.abierto = false; this.haz.suena('cerrar'); }
  apagar() { this.abierto = false; this.e = this.lleva = 0; this.p.visible = this.c.visible = false; }
  // ---- el gesto. true: está mostrando la palma; false: no, pero puede ser un tropiezo del visor; null: corta en seco
  muestra(iz, de, ojos, mira, ocupado) {
    if (!iz?.ok) return false; if (iz.tiene || iz.sel || iz.pinza || iz.puno || iz.junta < .045 || de?.tiene || de?.menu) return null; // con algo en la mano, los dedos juntos o eligiendo en el panel
    const ya = this.lleva > 0, d = v.copy(ojos).sub(iz.palma), l = d.length(); d.divideScalar(l); // ya empezado perdona un poco más, para que no se corte por un temblor. Lo separa de llamar a Humanito hacia dónde van los dedos: arriba, y no adelante
    if (l < .16 || l > .8 || iz.normal.dot(d) < (ya ? .68 : .78) || iz.alza < (ya ? .45 : .55) || iz.normal.y > .82 || d.dot(mira) > (ya ? -.66 : -.74) || iz.abre < (ya ? 1.5 : 1.65) || iz.vel > (ya ? .4 : .25)) return false;
    return ocupado(iz) ? null : true;
  }
  gesto(dt, iz, de, ojos, mira, ocupado) {
    const si = this.muestra(iz, de, ojos, mira, ocupado); if (!this.listo) { this.reposo = si ? 0 : this.reposo + dt; if (this.reposo > .5) this.listo = true; } else if (si) { this.lleva += dt; this.tropiezo = 0; } else if (si === null || (this.tropiezo += dt) > .2) this.lleva = 0;
    if (this.lleva >= ESPERA) { this.lleva = this.reposo = 0; this.listo = false; this.abrir(ojos, mira); }
    const c = this.c; c.visible = this.lleva > .12; if (c.visible && iz.ok) { c.position.copy(iz.palma).addScaledVector(iz.normal, .023); c.lookAt(ojos); this.arco.geometry.setDrawRange(0, Math.ceil(this.lleva / ESPERA * 64) * 6); }
    if (iz) iz.menu = c.visible || (!this.listo && !!si); // mientras tanto esa mano no toma, no empuja ni llama
  }
  // iz, de: tus manos; ojos y mira: dónde están tus ojos y hacia dónde miran; info: { S, meta, hambre, ocupado(mano) }
  paso(dt, iz, de, ojos, mira, info) {
    this.t += dt; const { p } = this; let tocando = false; const punta = de?.ok ? de.mano.joints['index-finger-tip'].getWorldPosition(V()) : null; this.gesto(dt, iz, de, ojos, mira, info.ocupado);
    const lleno = Math.round((1 - info.hambre) * 24) / 24; if (this.abierto && lleno !== this.lleno) { this.lleno = lleno; if (this.pag === 'menu') this.pintar(); }
    if (this.pide) { this.pide = false; this.abrir(ojos, mira); }
    // el menú
    this.e += ((this.abierto ? 1 : 0) - this.e) * Math.min(1, dt * 14); p.visible = this.e > .03; if (!p.visible) { if (de) de.menu = tocando; return; } p.scale.setScalar(this.e * GRANDE); p.updateMatrixWorld(true); let sobre = null; this.punto.visible = false;
    const nt = metros(info.meta ?? info.S); if (nt !== this.escrito) { this.escrito = nt; const { x, t } = this.num; x.clearRect(0, 0, 512, 160); letra(x, nt, 256, 80, 112, CREMA); t.needsUpdate = true; }
    if (this.abierto) {
      const a = p.position.clone().sub(ojos), d = a.length(); this.lejos = d > 1.1 || a.divideScalar(d).dot(mira) < .6 ? this.lejos + dt : 0; if (this.lejos > (d > 1.1 ? .4 : 3)) this.fin ? this.abrir(ojos, mira) : this.cerrar(); // te fuiste o dejaste de mirarlo
      if (punta) {
        const l = p.worldToLocal(punta.clone()), cerca = Math.abs(l.x) < W * mm / 2 + .03 && l.y < SUBE * mm + .03 && l.y > (SUBE - ALTO[this.pag]) * mm - .03 && l.z < .1 && l.z > -.07; if (cerca) {
          tocando = true; if (l.z < .06) sobre = BOTONES.find(b => this.esta(b) && Math.abs(l.x / mm - b.x) < b.an / 2 + 2 && Math.abs(l.y / mm - b.y) < b.al / 2 + 2) ?? null; this.punto.visible = l.z > -.01 && !de.tiene; this.punto.position.set(l.x, l.y, .0014); this.punto.scale.setScalar(.003 + Math.max(0, l.z) * .09);
          if (l.z > .016) { this.dedoListo = true; this.hundido = null; } else if (l.z < .009 && this.dedoListo && !de.tiene) { this.dedoListo = false; if (sobre) { this.hundido = { b: sobre, t: .5 }; this.pulsar(sobre); } }
          if (this.hundido) { if (this.hundido.b !== sobre) this.hundido = null; else if ((sobre.id === 'menos' || sobre.id === 'mas') && (this.hundido.t -= dt) < 0) { this.hundido.t = .16; this.pulsar(sobre); } } // mantener apretado repite
        } else { this.dedoListo = false; this.hundido = null; }
      } else { this.dedoListo = false; this.hundido = null; }
    }
    const L = this.luz, op = !sobre ? 0 : this.hundido ? .5 : .2; if (sobre) { L.position.x = sobre.x * mm; L.position.y = sobre.y * mm; L.geometry = sobre.geo ??= redondo(sobre); L.material.color.set(sobre.sol ? '#ffffff' : SOL); } L.material.opacity += (op - L.material.opacity) * Math.min(1, dt * 22); L.visible = L.material.opacity > .01;
    if (de) de.menu = tocando;
  }
  pulsar(b) { if (b.id === 'cerrar') return this.cerrar(); this.haz.suena('boton'); if (b.id === 'inventario') return this.irA('inventario'); if (b.id === 'volver') return this.irA(this.inicio); this.haz.boton(b.id, b.n); }
}
