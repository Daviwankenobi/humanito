// El juego para la consulta (fase 1: ordenar antes de la tablet). Por ahora: comenzar con el espacio limpio, la mesa con sus cosas y salir; los pasos que siguen se agregan aquí.
const TAM = [.44, .6], SIEMPRE = [.12, 1.7]; // cuánto puede medir él, en metros: mientras se juega y el resto del tiempo

export class Consulta {
  constructor({ vida, cometa, bosque, lena, mesa, utiles, reloj, tamano, solo, suena, avisar }) { // tamano: { actual, poner(n) }; solo(): despide al segundo humanito, si está
    Object.assign(this, { vida, cometa, bosque, lena, mesa, utiles, reloj, tamano, solo, suena, avisar, jugando: false, tamAntes: null, tam: 0, cabia: 0 });
  }
  get limites() { return this.jugando ? TAM : SIEMPRE; }
  comenzar() { // se va todo menos él: comida, pelota, árboles, leños, hacha y Modo Cometa
    if (this.jugando) return; const { vida, cometa, bosque, lena, mesa, tamano } = this, tam = Math.min(TAM[1], Math.max(TAM[0], tamano.actual));
    if (!mesa.poner(tam / tamano.ahora)) { this.reloj.cerrar(); this.suena('no'); this.avisar('espacio'); return; } // no cabe: avisa y no cambia nada
    this.avisar(null); this.jugando = true; this.cabia = tam; this.tamAntes = tamano.actual;
    vida.cancelar(); this.solo(); cometa.espera = false; if (cometa.activo) cometa.apagar(); lena.vaciar(); bosque.vaciar(); vida.vaciar(true);
    tamano.poner(tam); this.utiles.sacar(); this.reloj.jugar(true); this.suena('comenzar');
  }
  salir() { // vuelve el Humanito de siempre: su canasto, su pelota y el tamaño que tenía. Los árboles vuelven al inventario
    this.avisar(null); if (!this.jugando) return; this.jugando = false; this.mesa.quitar(); this.vida.vaciar(false); this.tamano.poner(this.tamAntes); this.tamAntes = null; this.reloj.jugar(false); this.suena('terminar');
  }
  cuadro(dt) {
    const { mesa, tamano } = this; mesa.cuadro(dt); this.utiles.cuadro(dt); if (this.jugando && tamano.actual === tamano.ahora && this.tam !== tamano.ahora) { this.tam = tamano.ahora; if (mesa.acomodar()) this.cabia = this.tam; else { this.suena('no'); this.avisar('grande'); if (this.cabia) tamano.poner(this.cabia); } } // terminó de cambiar de tamaño. Si así de grande no cabe, avisa y vuelve al que cabía
  }
  reescala(f) { this.mesa.reescala(f); this.utiles.trasCrecer(); } // lo que está en la mesa sigue en su lugar de la mesa
  mudar(M) { this.mesa.mudar(M); this.utiles.mudar(M); }
}
