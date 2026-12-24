// El segundo humanito: por ahora solo pasea cerca del primero, te mira, saluda y se ríe si le haces cariño. Mide todo en "alturas de humanito".
import * as THREE from 'three';
import { G } from './cuerpo.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), hyp = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const alTramo = (p, a, b) => { const x = b.x - a.x, z = b.z - a.z, k = Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.z - a.z) * z) / (x * x + z * z || 1))); return Math.hypot(p.x - a.x - x * k, p.z - a.z - z * k); };

export class Otro {
  constructor(el, amigo, vida) { Object.assign(this, { el, amigo, vida, t: 0, espera: 3, hasta: 0, cariño: 0, risa: -99, mirando: 'tú' }); el.evita = (x, z) => amigo.estado === 'depie' && Math.hypot(x - amigo.raiz.x, z - amigo.raiz.z) < .5 && Math.hypot(x - amigo.raiz.x, z - amigo.raiz.z) < hyp(el.raiz, amigo.raiz); }
  // ¿cabe de pie ahí? misma superficie, sin pared en el camino ni encima del canasto
  cabe(p, desde, y) {
    const { el, vida } = this; for (const [a, b] of [[0, 0], [.16, 0], [-.16, 0], [0, .16], [0, -.16]]) if (Math.abs(el.suelo(p.x + a, y, p.z + b) - y) > .05) return false; if (vida.can.b && vida.can.m.visible && hyp(p, vida.can.pos) < .45) return false;
    const dx = p.x - desde.x, dz = p.z - desde.z, l = Math.hypot(dx, dz); return l < .01 || !el.mundo.castRay(new el.R.Ray({ x: desde.x, y: y + .3, z: desde.z }, { x: dx / l, y: 0, z: dz / l }), l + .3, true, undefined, G.rayoCuarto);
  }
  tapado(p) { const o = this.vida.ojos, a = this.amigo.raiz, x = p.x - o.x, z = p.z - o.z, l = Math.hypot(x, z) || 1; return Math.abs((a.x - o.x) * z - (a.z - o.z) * x) / l < .5; } // detrás o delante de su amigo no lo ves bien
  // un lugar al lado de su amigo
  junto(c = this.amigo.raiz, giro = this.amigo.giro) { for (const d of [.85, .65, 1.1]) for (const g of [Math.PI / 2, -Math.PI / 2, 2.2, -2.2, Math.PI, .9, -.9]) { const p = V(c.x + Math.sin(giro + g) * d, c.y, c.z + Math.cos(giro + g) * d); if (this.cabe(p, c, c.y)) return p; } return V(c.x + Math.cos(giro) * .7, c.y, c.z - Math.sin(giro) * .7); }
  ir(p, correr = false) { this.el.bloqueado = 0; this.el.meta = { x: p.x, z: p.z, correr }; this.hasta = this.t + 7; }
  acariciar(dt) { this.cariño += dt * 2; if (this.cariño > .9 && this.t - this.risa > 4.5 && this.el.estado === 'depie' && !this.el.accion) { this.cariño = 0; this.risa = this.t; this.el.meta = null; this.el.hacer('reir', { vel: 1.35 }); this.el.avisos.push(['risa', 1]); this.espera = 2; } }
  pensar(dt) {
    const { el, amigo, vida } = this; this.t += dt; this.cariño = Math.max(0, this.cariño - dt); if (el.estado !== 'depie') { el.meta = null; el.mira = vida.ojos; this.espera = 2.5; return; }
    el.mira = this.mirando === 'amigo' && amigo.estado !== 'tomado' ? this.cara = amigo.leer('cabeza').pos : vida.ojos; if (el.accion || el.agarres.size) return; const d = hyp(el.raiz, amigo.raiz), junto = Math.abs(el.raiz.y - amigo.raiz.y) < .2;
    if (junto && d < .58 && amigo.estado === 'depie' && !this.aparta) { // le deja el paso
      const f = amigo.frente(), x = el.raiz.x - amigo.raiz.x, z = el.raiz.z - amigo.raiz.z, s = Math.sign(x * f.z - z * f.x) || 1; for (const [a, b] of [[s, .2], [s, 1], [-s, .2], [0, 1], [0, -1]]) { const p = V(amigo.raiz.x + (f.z * a + f.x * b) * .85, el.raiz.y, amigo.raiz.z + (-f.x * a + f.z * b) * .85); if (this.cabe(p, el.raiz, el.raiz.y)) { this.ir(p); this.aparta = true; break; } }
    }
    if (el.meta) { if (el.llego || el.bloqueado > .5 || this.t > this.hasta) { el.meta = null; this.aparta = false; this.espera = 2.5 + Math.random() * 5; this.mirando = Math.random() < .35 ? 'amigo' : 'tú'; } return; } this.aparta = false;
    if ((this.espera -= dt) > 0 && !(junto && d > 2.6)) return; this.espera = 3 + Math.random() * 4;
    if (d < 2.2 && Math.random() < .25) { this.mirando = 'tú'; el.saludo = 2.4; return; }
    for (let i = 0; i < 10; i++) { const c = junto ? amigo.raiz : el.raiz, g = Math.random() * Math.PI * 2, r = junto ? .85 + Math.random() * .75 : .3 + Math.random() * .6, p = V(c.x + Math.sin(g) * r, el.raiz.y, c.z + Math.cos(g) * r); if (hyp(p, el.raiz) < .3 || (junto && alTramo(amigo.raiz, el.raiz, p) < .6) || (vida.can.b && vida.can.m.visible && alTramo(vida.can.pos, el.raiz, p) < .42) || (i < 7 && this.tapado(p)) || !this.cabe(p, el.raiz, el.raiz.y)) continue; return this.ir(p, hyp(p, el.raiz) > 1.8); }
  }
}
