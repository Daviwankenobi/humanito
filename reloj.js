// Reloj en tu muñeca izquierda. Se abre solo si lo miras Y lo tocas con el índice derecho: pasar una mano cerca de la otra no hace nada.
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
  { id: 'llamar', pag: ['juego'], x: -62.5, y: -58, an: 119, al: 50, t: 'Ven aquí', f: 48, dib: 'llamar' }, { id: 'salir', pag: ['juego'], x: 62.5, y: -58, an: 119, al: 50, t: 'Salir', f: 48, dib: 'salir' });
const ALTO = { menu: H, inventario: 184, juego: 184 }; // cuánto mide el panel en cada página
const lienzo = (an, al) => { const c = document.createElement('canvas'); c.width = an; c.height = al; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { x: c.getContext('2d'), t, m: new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }) }; };
const letra = (x, t, a, b, f, c) => { x.font = `700 ${f}px Baloo, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = c; x.fillText(t, a, b + f * .07); };
const DIB = { // dibujos de los botones, de unos 70 px
  jugar(x) { x.fillStyle = OSCURO; x.strokeStyle = OSCURO; x.lineJoin = 'round'; x.lineWidth = 12; x.beginPath(); x.moveTo(-17, -24); x.lineTo(25, 0); x.lineTo(-17, 24); x.closePath(); x.fill(); x.stroke(); },
  salir(x) { x.fillStyle = '#c98f4b'; x.beginPath(); x.roundRect(-34, -34, 40, 68, 6); x.fill(); x.fillStyle = '#7d5226'; x.beginPath(); x.arc(-4, 2, 5, 0, 7); x.fill(); x.strokeStyle = SOL; x.lineWidth = 9; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(14, 0); x.lineTo(42, 0); x.moveTo(30, -13); x.lineTo(43, 0); x.lineTo(30, 13); x.stroke(); }, // puerta con flecha hacia afuera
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

export class Reloj {
  constructor(esc, haz) { // haz: { boton(id, n), suena(q) }
    this.haz = haz; this.t = 0; this.miraT = 0; this.armado = false; this.abierto = false; this.e = 0; this.dedoListo = false; this.ultimo = 0; this.lejos = 0; this.pag = 'menu'; this.jugando = false; this.cuenta = { arbol: 6, hacha: 1 };
    // ---- el reloj
    const g = this.g = new THREE.Group(); g.visible = false; esc.add(g); const cuero = new THREE.MeshStandardMaterial({ color: '#6b3f22', roughness: .85, side: THREE.DoubleSide }), metal = new THREE.MeshStandardMaterial({ color: '#e0a93a', roughness: .35, metalness: .55 });
    const correa = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, .021, 36, 1, true).rotateX(Math.PI / 2).scale(.034, .0275, 1), cuero), tapa = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, .075, 20).rotateX(Math.PI / 2).scale(.0325, .026, 1), new THREE.MeshBasicMaterial({ colorWrite: false })); tapa.renderOrder = -10; tapa.position.z = .012; // tu antebrazo tapa el otro lado de la correa
    const caja = new THREE.Mesh(new THREE.CylinderGeometry(.0205, .022, .009, 36).translate(0, .0305, 0), metal), aro = this.aro = new THREE.Mesh(new THREE.TorusGeometry(.0205, .0019, 10, 44).rotateX(Math.PI / 2).translate(0, .035, 0), new THREE.MeshStandardMaterial({ color: '#e0a93a', roughness: .3, metalness: .4, emissive: SOL, emissiveIntensity: 0 }));
    this.cara = lienzo(256, 256); const cara = new THREE.Mesh(new THREE.CircleGeometry(.0192, 40).rotateX(-Math.PI / 2).rotateY(Math.PI / 2).translate(0, .0354, 0), this.cara.m); g.add(correa, tapa, caja, aro, cara); this.pintado = '';
    // ---- el menú: queda quieto en el aire donde lo abriste, para tocarlo con calma
    const p = this.p = new THREE.Group(); p.visible = false; esc.add(p); this.fondo = lienzo(W * PX, H * PX); p.add(new THREE.Mesh(new THREE.PlaneGeometry(W * mm, H * mm).translate(0, (SUBE - BAJA) / 2 * mm, 0), this.fondo.m));
    this.num = lienzo(512, 160); const num = new THREE.Mesh(new THREE.PlaneGeometry(.128, .04), this.num.m); num.position.set(0, 34 * mm, .0006); p.add(num); this.numero = num; this.escrito = '';
    this.luz = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: SOL, transparent: true, opacity: 0, toneMapped: false, depthWrite: false })); this.luz.position.z = .0009; this.luz.renderOrder = 3; p.add(this.luz);
    this.punto = new THREE.Mesh(new THREE.RingGeometry(.55, 1, 28), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .9, toneMapped: false, depthWrite: false })); this.punto.position.z = .0014; this.punto.renderOrder = 4; p.add(this.punto);
    this.pintar(); document.fonts.load('700 60px Baloo').finally(() => { this.pintar(); this.escrito = this.pintado = ''; });
  }
  pintar() {
    const { x, t } = this.fondo, a = W * PX, b = ALTO[this.pag] * PX, inv = this.pag === 'inventario', px = o => [(W / 2 + o.x) * PX, (SUBE - o.y) * PX]; const caja = (o, color) => { const [cx, cy] = px(o), q = o.an * PX, h = o.al * PX; x.fillStyle = color; x.beginPath(); x.roundRect(cx - q / 2, cy - h / 2, q, h, 30); x.fill(); };
    x.clearRect(0, 0, a, H * PX); x.fillStyle = OSCURO; x.beginPath(); x.roundRect(2, 2, a - 4, b - 4, 56); x.fill(); x.lineWidth = 6; x.strokeStyle = SOL; x.stroke(); letra(x, inv ? 'Inventario' : 'Tamaño', a / 2, (SUBE - 73) * PX, 66, SOL);
    if (inv) { for (let i = 2; i < 8; i++) caja({ x: -93 + i % 4 * 62, y: i < 4 ? 24 : -36, an: 58, al: 54 }, '#0a3f40'); letra(x, 'Tócalo y tómalo con tu mano', a / 2, (SUBE + 76) * PX, 40, CREMA); } // los otros casilleros están vacíos
    for (const o of BOTONES) { if (o.pag && !o.pag.includes(this.pag)) continue; const [cx, cy] = px(o), n = o.id === 'objeto' ? this.cuenta[o.n] : null; caja(o, o.sol ? SOL : BOTON); if (o.sol) { x.font = `700 ${o.f}px Baloo, sans-serif`; const q = x.measureText(o.t).width / 2; x.save(); x.translate(cx - q - 14, cy); DIB[o.dib](x); x.restore(); letra(x, o.t, cx + 38, cy, o.f, OSCURO); continue; } // el botón grande: dibujo y palabra en una línea
      x.save(); if (n === 0) x.globalAlpha = .35; if (o.dib) { x.save(); x.translate(cx, cy - 34); DIB[o.dib](x); x.restore(); } letra(x, o.t, cx, cy + (o.dib ? 52 : 0), o.f, CREMA); x.restore();
      if (n !== null && o.n === 'arbol') { const ex = cx + o.an * PX / 2 - 36, ey = cy - o.al * PX / 2 + 36; x.fillStyle = n ? SOL : '#8aa5a3'; x.beginPath(); x.arc(ex, ey, 30, 0, 7); x.fill(); letra(x, String(n), ex, ey, 44, OSCURO); } } // cuántos quedan
    t.needsUpdate = true;
  }
  irA(pag) { if (this.pag === pag) return; this.pag = pag; this.hundido = null; this.numero.visible = pag !== 'inventario'; this.pintar(); }
  get inicio() { return this.jugando ? 'juego' : 'menu'; }
  jugar(si) { this.jugando = si; this.cerrar(); } // la página que toca se pinta al volver a abrirlo
  poner(cuenta) { if (Object.keys(cuenta).every(k => cuenta[k] === this.cuenta[k])) return; this.cuenta = { ...cuenta }; this.pintar(); }
  pintarCara(hambre, brilla) { // la hora y, alrededor, cuánta pancita llena tiene
    const h = new Date(), hora = h.getHours() + ':' + String(h.getMinutes()).padStart(2, '0'), lleno = Math.round((1 - hambre) * 24) / 24, k = hora + lleno + brilla; if (k === this.pintado) return; this.pintado = k; const { x, t } = this.cara;
    x.fillStyle = OSCURO; x.fillRect(0, 0, 256, 256); x.lineWidth = 20; x.lineCap = 'round'; x.strokeStyle = '#08393a'; x.beginPath(); x.arc(128, 128, 106, 0, 7); x.stroke(); x.strokeStyle = lleno > .5 ? '#8fd06a' : lleno > .25 ? SOL : '#ff7a4d'; if (lleno > .02) { x.beginPath(); x.arc(128, 128, 106, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * lleno); x.stroke(); }
    letra(x, hora, 128, brilla ? 104 : 122, 72, CREMA); if (brilla) letra(x, this.abierto ? 'Cerrar' : 'Toca', 128, 168, 46, SOL); t.needsUpdate = true;
  }
  abrir(ojos) { this.irA(this.inicio); const c = this.g.localToWorld(v.set(0, .036, 0)).clone(); c.y += .15 + (ALTO[this.pag] - 184) * .7 * mm; /* más alto si el panel es más largo: nunca tapa el reloj ni deja el dedo sobre un botón */ const d = c.sub(ojos), l = d.length(); d.setLength(Math.min(.5, Math.max(.36, l))); d.addScaledVector(w.set(-d.z, 0, d.x).normalize(), .05); this.p.position.copy(ojos).add(d); this.p.lookAt(ojos); this.abierto = true; this.ultimo = this.t; this.lejos = 0; this.dedoListo = false; this.haz.suena('abrir'); }
  cerrar() { if (!this.abierto) return; this.abierto = false; this.haz.suena('cerrar'); }
  apagar() { this.abierto = false; this.e = 0; this.p.visible = this.g.visible = false; this.miraT = 0; }
  // iz, de: tus manos; ojos y mira: dónde están tus ojos y hacia dónde miran; info: { S, hambre }
  paso(dt, iz, de, ojos, mira, info) {
    this.t += dt; const { g, p } = this, J = (m, n) => m.mano.joints[n].getWorldPosition(V()); let tocando = false; const punta = de?.ok ? J(de, 'index-finger-tip') : null, libre = punta && !de.tiene && de.junta > .024;
    // el reloj sigue tu muñeca
    if (iz?.ok) {
      const mu = J(iz, 'wrist'), y = iz.normal.clone().negate(), z = mu.clone().sub(J(iz, 'middle-finger-phalanx-proximal')); z.addScaledVector(y, -z.dot(y)).normalize(); const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(w.crossVectors(y, z), y, z)), s = Math.min(1.2, Math.max(.85, (iz.mano.joints.wrist.jointRadius ?? .025) / .025)); mu.addScaledVector(z, .026);
      const k = g.visible ? 1 - Math.exp(-dt * 45) : 1; g.position.lerp(mu, k); g.quaternion.slerp(q, k); g.scale.setScalar(s); g.visible = true; g.updateMatrixWorld(true);
      const c = g.localToWorld(V(0, .036, 0)), h = ojos.clone().sub(c), l = h.length(); h.divideScalar(l); const loMira = l < .8 && h.dot(y) > .6 && h.dot(mira) < -.84; this.miraT = loMira ? Math.min(1, this.miraT + dt) : Math.max(0, Math.min(.3, this.miraT) - dt * 2);
      if (punta) { const l = g.worldToLocal(punta.clone()), alto = l.y - .036, lado = Math.hypot(l.x, l.z); if (this.miraT > .15 && lado < .07 && alto < .09 && alto > -.03) tocando = true; if (alto > .024 && lado < .06) this.armado = true; else if (lado > .08 || alto < -.03) this.armado = false; if (this.armado && libre && this.miraT > .15 && lado < .025 && alto < .011) { this.armado = false; if (this.abierto) this.cerrar(); else this.abrir(ojos); } }
    } else { g.visible = false; this.miraT = 0; this.armado = false; }
    const brilla = this.miraT > .12; this.aro.material.emissiveIntensity += ((brilla ? .75 + .25 * Math.sin(this.t * 5) : 0) - this.aro.material.emissiveIntensity) * Math.min(1, dt * 10); if (g.visible) this.pintarCara(info.hambre, brilla);
    // el menú
    this.e += ((this.abierto ? 1 : 0) - this.e) * Math.min(1, dt * 14); p.visible = this.e > .03; if (!p.visible) { if (de) de.menu = tocando; return; } p.scale.setScalar(this.e); p.updateMatrixWorld(true); let sobre = null; this.punto.visible = false;
    const nt = metros(info.meta ?? info.S); if (nt !== this.escrito) { this.escrito = nt; const { x, t } = this.num; x.clearRect(0, 0, 512, 160); letra(x, nt, 256, 80, 112, CREMA); t.needsUpdate = true; }
    if (this.abierto) {
      const a = p.position.clone().sub(ojos), d = a.length(); this.lejos = d > 1.1 || a.divideScalar(d).dot(mira) < .6 ? this.lejos + dt : 0; if (this.lejos > (d > 1.1 ? .4 : 3)) this.cerrar(); // te fuiste o dejaste de mirarlo
      if (punta) {
        const l = p.worldToLocal(punta.clone()), cerca = Math.abs(l.x) < W * mm / 2 + .03 && l.y < SUBE * mm + .03 && l.y > (SUBE - ALTO[this.pag]) * mm - .03 && l.z < .1 && l.z > -.07; if (cerca) {
          tocando = true; this.ultimo = this.t; if (l.z < .06) sobre = BOTONES.find(b => (!b.pag || b.pag.includes(this.pag)) && Math.abs(l.x / mm - b.x) < b.an / 2 + 2 && Math.abs(l.y / mm - b.y) < b.al / 2 + 2) ?? null; this.punto.visible = l.z > -.01 && !de.tiene; this.punto.position.set(l.x, l.y, .0014); this.punto.scale.setScalar(.003 + Math.max(0, l.z) * .09);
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
