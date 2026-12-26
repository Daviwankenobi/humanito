// El juego para la consulta (etapa 1: ordenar antes de la tablet; etapa 2: hacer la tarea). Comenzar con el espacio limpio, la mesa con sus cosas, mandar a ordenar (orden.js) y salir.
const TAM = [.15, .6], PARTE = .44, SIEMPRE = [.12, 1.7]; // cuánto puede medir él, en metros: mientras se juega, con cuánto parte el juego, y el resto del tiempo

export class Consulta {
  constructor({ vida, cometa, bosque, lena, mesa, utiles, mover, tablet, orden, tarea, menu, tamano, solo, suena, avisar }) { // tamano: { actual, poner(n) }; solo(): despide al segundo humanito, si está
    Object.assign(this, { vida, cometa, bosque, lena, mesa, utiles, mover, tablet, orden, tarea, menu, tamano, solo, suena, avisar, jugando: false, tamAntes: null, tam: 0, cabia: 0, quiere: 0 }); orden.sigue2 = () => this.segunda();
  }
  get etapa() { return this.jugando ? this.utiles.etapa : 0; }
  get limites() { return this.jugando ? TAM : SIEMPRE; }
  comenzar(otra = false) { // se va todo menos él: comida, pelota, árboles, leños, hacha y Modo Cometa
    if (this.jugando) return; const { vida, cometa, bosque, lena, mesa, tamano } = this, tam = PARTE; this.utiles.ponerEtapa(1); // siempre parte en 44 cm (David, 24/12); después se puede agrandar o achicar (David, 25/12)
    if (!mesa.poner(tam / tamano.ahora)) { if (!otra) { this.quiere = .2; return; } this.quiere = 0; this.menu.cerrar(); this.suena('no'); this.avisar('espacio'); return; } // no cabe: prueba de nuevo un instante después, por si el cuarto se estaba armando; si tampoco, avisa y no cambia nada
    this.quiere = 0; this.avisar(mesa.detras ? 'detras' : null); this.jugando = true; this.cabia = tam; this.tamAntes = tamano.actual;
    vida.cancelar(); this.solo(); cometa.espera = false; if (cometa.activo) cometa.apagar(); lena.vaciar(); bosque.vaciar(); vida.vaciar(true);
    tamano.poner(tam); this.tablet.partir(); this.utiles.sacar(); this.orden.partir(); this.tarea.partir(); this.menu.jugar(true); this.suena('comenzar');
  }
  segunda() { // «Continuar»: la misma mesa, ahora con el cuaderno abierto, la tablet, la silla y la mochila con el lápiz
    if (!this.jugando || this.utiles.etapa === 2) return; const { vida, mesa, utiles } = this; this.avisar(null); this.mover.terminar(); this.tablet.partir(); vida.cancelar(); this.tablet.rabia.apagar(); this.orden.partir(); this.tarea.partir(); utiles.ponerEtapa(2);
    const queda = utiles.huellas.slice(0, 2).some(({ h }) => { mesa.h = h; return mesa.cabe(mesa, mesa.y, 1, 0); }); if (queda) { utiles.acomodar(); mesa.soltar(); mesa.armar(); mesa.colocar(); mesa.g = 0; if (mesa.falta(mesa.yo.raiz.x, mesa.yo.raiz.z) < .15) mesa.apartar(); } else if (!mesa.poner()) { mesa.h = utiles.huellas[0].h; utiles.acomodar(); mesa.soltar(); mesa.armar(); mesa.colocar(); mesa.g = 0; } // se queda donde está; si ahí no caben la silla y la mochila, busca otro lugar
    utiles.sacar(); this.menu.jugar(true, 2); this.suena('comenzar');
  }
  moverMesa() { if (!this.jugando) return; this.menu.cerrar(); this.mover.empezar(); }
  mandar() { if (this.jugando && this.orden.mandar()) this.menu.cerrar(); else this.suena('no'); } // «Mandar a ordenar»: la regla de la tablet en la mesa se revisa en orden.js
  salir() { // vuelve el Humanito de siempre: su pelota y el tamaño que tenía. Los árboles vuelven al inventario
    this.avisar(null); this.quiere = 0; if (!this.jugando) return; this.jugando = false; this.mover.terminar(); this.tablet.partir(); this.vida.cancelar(); this.tablet.rabia.apagar(); this.orden.partir(); this.tarea.partir(); this.mesa.quitar(); this.vida.vaciar(false); this.tamano.poner(this.tamAntes); this.tamAntes = null; this.menu.jugar(false); this.suena('terminar');
  }
  cuadro(dt) {
    const { mesa, tamano } = this; if (this.quiere > 0 && (this.quiere -= dt) <= 0) this.comenzar(true); mesa.cuadro(dt); this.mover.cuadro(dt); this.utiles.cuadro(dt); this.tablet.cuadro(dt); this.orden.cuadro(dt); this.tarea.cuadro(dt); if (this.jugando && tamano.actual === tamano.ahora && this.tam !== tamano.ahora) { this.tam = tamano.ahora; if (mesa.acomodar()) this.cabia = this.tam; else { this.suena('no'); this.avisar('grande'); if (this.cabia) tamano.poner(this.cabia); } } // terminó de cambiar de tamaño. Si así de grande no cabe, avisa y vuelve al que cabía
  }
  reescala(f) { this.mover.terminar(); this.mesa.reescala(f); this.utiles.trasCrecer(); } // lo que está en la mesa sigue en su lugar de la mesa
  mudar(M) { this.mover.terminar(); this.mesa.mudar(M); this.utiles.mudar(M); }
}
