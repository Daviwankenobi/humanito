// El juego para la consulta (fase 1: ordenar antes de la tablet). Por ahora: comenzar con el espacio limpio, la mesa y salir; los pasos que siguen se agregan aquí.
const TAM = [.44, .6], SIEMPRE = [.12, 1.7]; // cuánto puede medir él, en metros: mientras se juega y el resto del tiempo

export class Consulta {
  constructor({ vida, cometa, bosque, lena, mesa, reloj, tamano, solo, suena }) { // tamano: { actual, poner(n) }; solo(): despide al segundo humanito, si está
    Object.assign(this, { vida, cometa, bosque, lena, mesa, reloj, tamano, solo, suena, jugando: false, tamAntes: null, tam: 0 });
  }
  get limites() { return this.jugando ? TAM : SIEMPRE; }
  comenzar() { // se va todo menos él: comida, pelota, árboles, leños, hacha y Modo Cometa
    if (this.jugando) return; const { vida, cometa, bosque, lena, tamano } = this; this.jugando = true; this.tamAntes = tamano.actual;
    vida.cancelar(); this.solo(); cometa.espera = false; if (cometa.activo) cometa.apagar(); lena.vaciar(); bosque.vaciar(); vida.vaciar(true);
    tamano.poner(Math.min(TAM[1], Math.max(TAM[0], this.tamAntes))); this.mesa.poner(tamano.actual / tamano.ahora); this.reloj.jugar(true); this.suena('comenzar');
  }
  salir() { // vuelve el Humanito de siempre: su canasto, su pelota y el tamaño que tenía. Los árboles vuelven al inventario
    if (!this.jugando) return; this.jugando = false; this.mesa.quitar(); this.vida.vaciar(false); this.tamano.poner(this.tamAntes); this.tamAntes = null; this.reloj.jugar(false); this.suena('terminar');
  }
  cuadro(dt) {
    const { mesa, tamano } = this; mesa.cuadro(dt); if (this.jugando && tamano.actual === tamano.ahora && this.tam !== tamano.ahora) { this.tam = tamano.ahora; mesa.acomodar(); } // terminó de cambiar de tamaño
  }
  reescala(f) { this.mesa.reescala(f); }
  mudar(M) { this.mesa.mudar(M); }
}
