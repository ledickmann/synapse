// O bloco que cresce sobre a cabeça de quem está sendo segurado, num canvas pequeno preso à página.
import { registrarTarefaRelogio } from '../pixel/relogio'
import { ALTURA_DENDE_32 } from './dende'
import type { LugarDoDende } from './rede'
import { criarTelaDaObra } from './tela-da-obra'
import { forcaDaCarga, ladoDaCarga, SEGURAR_MS } from './toques'

const PASSO_MS = 66
const TELA = { w: 40, h: 40 } as const
/** Entre as mãos erguidas dele e a base do bloco. */
const BASE = 2

export type CargaNaTela = {
  /** `area` é a que segura o canvas; `dele`, o meio do corpo, os dois medidos na janela. */
  readonly comecar: (dele: LugarDoDende, area: DOMRect, presoATela: boolean) => void
  readonly largar: () => void
  readonly encerrar: () => void
}

/** Liga o canvas da carga. Ele começa e termina escondido. */
export function criarCarga(canvas: HTMLCanvasElement): CargaNaTela {
  const tela = criarTelaDaObra(canvas, 'laranja')
  let apertouMs = 0

  const relogio = registrarTarefaRelogio({
    intervaloMs: PASSO_MS,
    aoTique(agoraMs) {
      const forca = forcaDaCarga(agoraMs - apertouMs)
      const lado = ladoDaCarga(forca)
      const cheio = forca === 1
      const [x, y] = [TELA.w / 2, TELA.h - BASE - lado / 2]
      tela.pintar((p) => {
        p.halo(
          x,
          y,
          6 + Math.ceil(lado / 2) + (cheio && Math.floor(agoraMs / 132) % 2 === 1 ? 2 : 0),
          0.3 + forca / 2,
          p.paleta.dourado,
        )
        p.bloco(x, y, lado, p.paleta.dourado)
      })
      canvas.dataset.lado = String(lado)
    },
  })

  const largar = () => {
    relogio.pausar()
    tela.ajustar(null)
    delete canvas.dataset.lado
  }

  return {
    comecar({ x, y, k }, { left, top }, presoATela) {
      canvas.style.position = presoATela ? 'fixed' : ''
      apertouMs = performance.now() - SEGURAR_MS
      const alto = y - (ALTURA_DENDE_32 / 2 + TELA.h) * k
      tela.ajustar({ x: Math.round(x - left - (TELA.w / 2) * k), y: Math.round(alto - top), ...TELA, k })
      relogio.retomar(true)
    },
    largar,
    encerrar() {
      largar()
      relogio.destruir()
    },
  }
}
