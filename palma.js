// Cuando es chiquito (hasta 20 cm) flota de pie sobre tu palma abierta hacia arriba. Medidas en metros reales; las de él, en alturas de humanito.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const TOPE = .205, ALTO = .034, PIEL = -.018; // hasta qué tamaño, cuánto flota sobre la piel, y dónde queda la piel desde el centro de la palma

export class Palma {
  constructor({ gente, suena, escena }) { Object.assign(this, { gente, suena, t: 0 }); this.luz = gente.map(() => null); this.escena = escena; }
  hacerLuz() { // un resplandor suave con su sombra, sobre la palma: se nota que está en el aire
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(60,30,8,.5)'); g.addColorStop(.42, 'rgba(90,50,12,.3)'); g.addColorStop(.7, 'rgba(255,207,74,.62)'); g.addColorStop(.8, 'rgba(255,207,74,.3)'); g.addColorStop(1, 'rgba(255,207,74,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); m.renderOrder = 3; m.visible = false; this.escena.add(m); return m;
  }
  chico(S, meta) { return Math.max(S, meta ?? S) <= TOPE; }
  abierta(m, ya) { return !!m.ok && !m.tiene && !m.menu && m.normal.y > (ya ? .2 : .55) && m.abre > (ya ? 1.15 : 1.45); }
  en(m) { return this.gente.some(h => h.flota?.m === m); } // ¿esta mano lo lleva en la palma?
  alcanza(h, m, S) { const c = h.cadera.clone().multiplyScalar(S).sub(m.palma); return Math.hypot(c.x, c.z) < .075 && c.y > -.05 && c.y < .17; }
  lugar(m, h, S) { return m.palma.clone().addScaledVector(m.normal, PIEL).add(V(0, ALTO + Math.sin(this.t * 2.9) * .0035, 0)).divideScalar(S); }
  recibe(h, manos, S, meta) { // lo sueltan o cae sobre una palma abierta
    if (!this.chico(S, meta) || h.asiento || h.intocable) return false; const m = manos.find(m => this.abierta(m) && m.vel < 1.1 && !this.en(m) && this.alcanza(h, m, S)); if (!m) return false;
    h.flotar(this.lugar(m, h, S)); h.flota.m = m; h.flota.mal = h.flota.falta = 0; this.suena('tomar'); return true;
  }
  cuadro(dt, S, meta, manos, ojos) {
    this.t += dt; this.gente.forEach((h, i) => {
      if (!h.flota && h.estado === 'suelto') this.recibe(h, manos, S, meta);
      const f = h.flota, m = f?.m; if (f) {
        if (!m.ok) { if ((f.falta += dt) > 1) h.flotar(null); } // el visor perdió tu mano: te espera un segundo donde estaba
        else { f.falta = 0; f.mal = this.chico(S, meta) && this.abierta(m, true) ? 0 : f.mal + dt; if (f.mal > .15) { h.flotar(null); this.suena('caer'); } else { h.flotar(this.lugar(m, h, S)); f.mira = Math.atan2(ojos.x - h.cadera.x * S, ojos.z - h.cadera.z * S); } }
      }
      const l = h.flota ? this.luz[i] ??= this.hacerLuz() : this.luz[i]; if (!l) return; l.k = (l.k ?? 0) + ((h.flota ? 1 : 0) - (l.k ?? 0)) * Math.min(1, dt * 9); l.visible = l.k > .03; if (l.visible && m?.ok) { l.position.copy(m.palma).addScaledVector(m.normal, PIEL + .008); l.quaternion.setFromUnitVectors(V(0, 0, 1), m.normal); } l.scale.setScalar(Math.max(.001, .062 * l.k * (1 + Math.sin(this.t * 2.9) * .05))); l.material.opacity = l.k;
    });
  }
}
