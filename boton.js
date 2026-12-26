// Botones de verdad: una tapa amarilla gruesa que sobresale, se hunde con el dedo y vuelve. Mientras nadie la toca, late y una mano dibujada muestra cómo apretarla. Se usan sobre la mesa (las dos etapas) y en el menú.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), SOL = '#ffcf4a', OSCURO = '#0d4f50', LADO = '#d98a17', DEDO = .006; // DEDO: de la punta que mide el visor hasta la piel, en metros
const suave = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
const lienzo = (an, al) => { const c = document.createElement('canvas'); c.width = an; c.height = al; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { x: c.getContext('2d'), t, m: new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, fog: false, depthWrite: false }) }; };
const redondo = (an, al, r) => { const s = new THREE.Shape(), a = an / 2, b = al / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); return s; };
// pieza gruesa con el borde suave, desde z = 0. La luz va pintada: así se ve igual de día y de noche, y no gasta
function bloque(an, al, r, alto, cara, lado, orilla) {
  const g = new THREE.ExtrudeGeometry(redondo(an - orilla * 2, al - orilla * 2, r - orilla), { depth: alto - orilla, bevelThickness: orilla, bevelSize: orilla, bevelSegments: 4, curveSegments: 8 }), n = g.attributes.normal, c = new Float32Array(n.count * 3), A = new THREE.Color(cara), B = new THREE.Color(lado), W = new THREE.Color('#fff6cf'), k = new THREE.Color();
  for (let i = 0; i < n.count; i++) { const z = Math.max(0, n.getZ(i)), y = n.getY(i); k.copy(B).lerp(A, suave(z * 1.15 - .1)); if (y > 0) k.lerp(W, y * .5 * (z < .98 ? 1 : 0)); else k.multiplyScalar(1 + y * .3); k.toArray(c, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); return g;
}
const LISO = () => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false });

// una tecla: { an, al, alto } en la medida del grupo donde va; pinta(x, W, H) dibuja la cara
export function tecla({ an, al, alto, r = al * .3, pinta, base = true, orden = 6 }) {
  const o = new THREE.Group(), tapa = new THREE.Group(), W = 1000, H = Math.round(W * al / an), l = lienzo(W, H), m = LISO(); if (base) { const b = new THREE.Mesh(bloque(an + al * .13, al + al * .13, r + al * .065, alto * .3, OSCURO, '#08393a', alto * .08), LISO()); o.add(b); }
  tapa.add(new THREE.Mesh(bloque(an, al, r, alto, SOL, LADO, alto * .22), m)); const cara = new THREE.Mesh(new THREE.PlaneGeometry(an, al), l.m); cara.position.z = alto + alto * .01; cara.renderOrder = orden; tapa.add(cara); o.add(tapa);
  const dibuja = () => { const { x } = l, g = x.createLinearGradient(0, 0, 0, H), q = r / an * W; x.clearRect(0, 0, W, H); for (const [k, c] of [[0, 'rgba(255,255,255,.5)'], [.2, 'rgba(255,255,255,.12)'], [.5, 'rgba(255,255,255,0)'], [.72, 'rgba(226,130,10,0)'], [1, 'rgba(226,130,10,.55)']]) g.addColorStop(k, c); x.fillStyle = g; x.beginPath(); x.roundRect(6, 6, W - 12, H - 12, q); x.fill(); pinta(x, W, H); l.t.needsUpdate = true; }; dibuja(); document.fonts?.load('700 100px Baloo').finally(dibuja);
  // sale: cuánto asoma la tapa, de 0 a 1; luz: cuánto se aclara al acercar el dedo
  o.poner = (sale, luz = 0) => { tapa.position.z = -alto * .72 * (1 - Math.min(1, sale)); m.color.setScalar(1 + luz * .16); }; o.alto = alto; o.tapa = tapa; return o;
}
function mano() { // la mano que muestra cómo se aprieta; la punta del dedo queda en el (0, 0) de la figura
  const { x, t, m } = lienzo(256, 320), caja = (a, b, an, al, r) => { x.beginPath(); x.roundRect(a, b, an, al, r); }, partes = [() => caja(92, 14, 46, 170, 23), () => caja(134, 112, 42, 90, 21), () => caja(170, 122, 40, 84, 20), () => caja(204, 136, 36, 76, 18), () => { x.beginPath(); x.moveTo(96, 176); x.lineTo(54, 138); x.quadraticCurveTo(28, 122, 22, 146); x.quadraticCurveTo(20, 160, 44, 190); x.lineTo(92, 262); x.closePath(); }, () => caja(82, 150, 158, 136, 46)];
  x.lineJoin = 'round'; x.strokeStyle = OSCURO; x.lineWidth = 22; for (const p of partes) { p(); x.stroke(); } x.fillStyle = '#fffaf0'; for (const p of partes) { p(); x.fill(); } x.strokeStyle = '#b9cfcb'; x.lineWidth = 5; x.lineCap = 'round'; for (const a of [138, 174, 207]) { x.beginPath(); x.moveTo(a, 150); x.lineTo(a, 200); x.stroke(); } t.needsUpdate = true;
  const o = new THREE.Mesh(new THREE.PlaneGeometry(.8, 1).translate((128 - 115) / 320, -.5 + 14 / 320, 0), m); o.renderOrder = 9; return o;
}

// ---- el botón que flota sobre la mesa y queda de frente a la persona. Se aprieta con el índice de cualquiera de las dos manos
const ALTO = .06; // cuánto sobresale, en alturas de humanito
export class BotonMesa {
  constructor({ escena, mesa, texto, donde, an = 1, al = .28, f = 116 }) { // donde(): { b, y }, en medidas de la mesa
    Object.assign(this, { mesa, donde, an, al, e: 0, t: 0, sale: 1, luz: 0, cerca: 0, mira: null, listos: new Set() }); const o = this.o = new THREE.Group(); o.rotation.order = 'YXZ'; o.visible = false; escena.add(o);
    this.tecla = tecla({ an, al, alto: ALTO, pinta: (x, W, H) => { x.fillStyle = OSCURO; x.font = `700 ${f}px Baloo, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(texto, W * .43, H * .54); x.lineWidth = 9; x.strokeStyle = 'rgba(13,79,80,.35)'; x.beginPath(); x.arc(W * .885, H * .5, H * .2, 0, 7); x.stroke(); } }); o.add(this.tecla);
    const onda = this.onda = new THREE.Mesh(this.marco(), new THREE.MeshBasicMaterial({ color: SOL, transparent: true, depthWrite: false, toneMapped: false, fog: false })); onda.position.z = ALTO * .1; onda.renderOrder = 5; o.add(onda); // el borde de luz que se abre
    this.mano = mano(); this.mano.scale.setScalar(al * 1.15); this.mano.rotation.z = .42; o.add(this.mano); this.punta = V(an * .385, 0, ALTO);
  }
  marco() { const { an, al } = this, s = redondo(an + al * .3, al + al * .3, al * .42); s.holes.push(redondo(an + al * .1, al + al * .1, al * .34)); return new THREE.ShapeGeometry(s, 8); }
  // si: ¿se puede apretar ahora?; manos y ojos, en metros; pulsado(): qué hace. Va después del menú: una mano que está en el menú no lo toca
  paso(dt, manos, ojos, S, si, pulsado) {
    const { o, mesa, listos, an, al } = this; this.e += ((si ? 1 : 0) - this.e) * Math.min(1, dt * 12); o.visible = this.e > .03; if (!o.visible) { this.mira = null; this.t = 0; listos.clear(); return; } this.t += dt;
    const w = this.donde(), p = mesa.punto(0, w.b).setY(mesa.y + w.y).multiplyScalar(S), u = ojos.clone().sub(p), k = S * this.e, alto = ALTO * k; let cerca = false, sale = 1; o.position.copy(p);
    const m = this.mira ??= { y: Math.atan2(u.x, u.z), x: Math.min(.8, Math.max(0, Math.atan2(u.y, Math.hypot(u.x, u.z)))) }; o.rotation.set(-m.x, m.y, 0); o.scale.setScalar(k); o.updateMatrixWorld(true);
    if (si) for (const h of manos) {
      if (!h.ok || h.tiene || h.menu || !h.mano?.joints?.['index-finger-tip']) { listos.delete(h); continue; } const l = o.worldToLocal(h.mano.joints['index-finger-tip'].getWorldPosition(V())).multiplyScalar(k), x = Math.abs(l.x) - an / 2 * S, y = Math.abs(l.y) - al / 2 * S;
      if (x > .04 || y > .04 || l.z > alto + .1 || l.z < -.07) { listos.delete(h); continue; } cerca = h.menu = true; // con el dedo en el botón, esa mano no toma ni empuja nada
      const dentro = x < .006 && y < .006, z = l.z - DEDO; if (dentro && (z < alto || listos.has(h))) sale = Math.min(sale, Math.max(.12, z / alto)); // la tapa baja con el dedo
      if (z > alto + .004) listos.add(h); else if (z < alto * .45 && listos.delete(h) && dentro && this.e > .9) { this.sale = .12; pulsado(); break; }
    }
    if (!cerca) { const d = Math.atan2(u.x, u.z) - m.y, q = Math.min(1, dt * 5); m.y += Math.atan2(Math.sin(d), Math.cos(d)) * q; m.x += (Math.min(.8, Math.max(0, Math.atan2(u.y, Math.hypot(u.x, u.z)))) - m.x) * q; } // mientras lo vas a tocar, no se mueve
    this.anima(dt, si, cerca, sale);
  }
  anima(dt, si, cerca, sale) { // cada 1,9 segundos la mano dibujada lo aprieta y sale una onda. Al acercar tu dedo, la mano se va y el botón se aclara
    const { mano: m, onda, punta: p } = this, a = this.cerca += ((cerca ? 1 : 0) - this.cerca) * Math.min(1, dt * 12), c = (this.t + .5) % 1.9 / 1.9, baja = c < .34 ? suave(c / .34) : c < .46 ? 1 : 1 - suave((c - .46) / .34), toca = Math.max(0, (baja - .8) / .2) * (1 - a), w = Math.min(1, Math.max(0, (c - .4) / .5));
    this.sale += ((si ? Math.min(sale, 1 - toca * .45) : .12) - this.sale) * Math.min(1, dt * (sale < this.sale ? 40 : 16)); this.luz += ((cerca ? 1 : toca * .5) - this.luz) * Math.min(1, dt * 14); this.tecla.poner(this.sale, this.luz);
    const lejos = 1 - baja; m.visible = a < .97 && si; m.material.opacity = 1 - a; m.position.set(p.x + lejos * .05, p.y - .01 - lejos * .075, ALTO * (this.sale * .72 + .3) + .012 + lejos * .16); onda.visible = w > 0 && w < 1 && a < .97; onda.material.opacity = (1 - w) * .85 * (1 - a); onda.scale.set(1 + w * .16, 1 + w * .5, 1);
  }
}
