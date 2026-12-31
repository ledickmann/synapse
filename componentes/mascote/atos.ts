// As 24 ações dos Dendês, por nome, e como desenhar uma delas em qualquer quadro.
import { criarQuadro, limparQuadro, misturarPixel, type QuadroDual } from '../pixel/buffer'
import type { PaletaPixel } from '../pixel/paleta'
import * as bater from './acoes-bater'
import * as enviar from './acoes-enviar'
import * as montar from './acoes-montar'
import * as vida from './acoes-vida'
import type { DesenharAto, OpcoesAto } from './ato'
import { tonsDoDende, type CorDende } from './cores'
import { LARGURA_DENDE_32 } from './dende'
import { criarPincel } from './pincel'

type FichaDoAto = {
  /** Uma volta inteira. */
  readonly duracaoMs: number
  /** Quando o golpe acerta, a contar do começo da volta. */
  readonly impactoMs?: number
  readonly desenhar: DesenharAto
}

export const ATOS = {
  martelar: { ...bater.MARTELADA, desenhar: bater.martelar },
  lancar: { ...bater.LANCE, desenhar: bater.lancar },
  bater: { ...bater.BATIDA, desenhar: bater.bater },
  assentar: { duracaoMs: 610, impactoMs: 280, desenhar: montar.assentar },
  empurrar: { duracaoMs: 480, desenhar: montar.empurrar },
  pintar: { duracaoMs: 680, desenhar: montar.pintar },
  puxar: { duracaoMs: 640, desenhar: montar.puxar },
  ler: { duracaoMs: 1900, desenhar: montar.ler },
  soldar: { duracaoMs: 1160, desenhar: montar.soldar },
  apertar: { duracaoMs: 440, impactoMs: 260, desenhar: montar.apertar },
  encaixar: { duracaoMs: 1500, impactoMs: 1125, desenhar: montar.encaixar },
  carimbar: { ...montar.CARIMBADA, desenhar: montar.carimbar },
  carregar: { duracaoMs: 440, desenhar: enviar.carregar },
  arremessar: { duracaoMs: enviar.ARREMESSO.duracaoMs, impactoMs: 600, desenhar: enviar.arremessar },
  raio: { ...enviar.DESCARGA, desenhar: enviar.raio },
  erguer: { duracaoMs: 2400, desenhar: enviar.erguer },
  varrer: { duracaoMs: 600, desenhar: enviar.varrer },
  escalar: { duracaoMs: 300, desenhar: vida.escalar },
  descer: { duracaoMs: 4400, desenhar: vida.descer },
  voar: { duracaoMs: 360, desenhar: vida.voar },
  comemorar: { duracaoMs: vida.COMEMORACAO_MS, desenhar: vida.comemorar },
  suar: { duracaoMs: vida.SUOR_MS, desenhar: vida.suar },
  assustar: { duracaoMs: vida.SUSTO_MS, desenhar: vida.assustar },
  dormir: { duracaoMs: 2400, desenhar: vida.dormir },
} as const satisfies Readonly<Record<string, FichaDoAto>>

export type Ato = keyof typeof ATOS

/** Onde e quando: `(x, y)` é o canto do corpo no quadro, em células. */
export type ContextoAto = { readonly x: number; readonly y: number; readonly tMs: number; readonly espelhado: boolean }

/** Caixa em que toda ação cabe, e o canto do corpo dentro dela. */
export const CAIXA_DO_ATO = { w: 150, h: 120, corpoX: 58, corpoY: 76 } as const

const rascunho = criarQuadro(CAIXA_DO_ATO.w, CAIXA_DO_ATO.h)

/** Desenha uma ação. Espelhada, ela inteira vira para a esquerda, com o alvo e a ferramenta. */
export function desenharAto(
  destino: QuadroDual,
  paleta: PaletaPixel,
  cor: CorDende,
  ato: Ato,
  { x, y, tMs, espelhado }: ContextoAto,
  opcoes: OpcoesAto = {},
): void {
  const tons = tonsDoDende(cor, paleta)
  const [cx, cy] = [Math.round(x), Math.round(y)]
  const { desenhar } = ATOS[ato]
  if (!espelhado) {
    desenhar(criarPincel(destino, paleta, tons, [cx, cy]), tMs, opcoes)
    return
  }
  const { w, h, corpoX, corpoY } = CAIXA_DO_ATO
  limparQuadro(rascunho, paleta.fundoBaixo, 0)
  desenhar(criarPincel(rascunho, paleta, tons, [corpoX, corpoY]), tMs, opcoes)
  for (let j = 0; j < h; j++) {
    const dy = cy + j - corpoY
    if (dy < 0 || dy >= destino.h) continue
    for (let i = 0; i < w; i++) {
      const dx = cx + LARGURA_DENDE_32 - 1 - (i - corpoX)
      if (dx < 0 || dx >= destino.w) continue
      const de = (j * w + i) * 4
      const para = (dy * destino.w + dx) * 4
      const alfa = rascunho.col[de + 3] ?? 0
      if (alfa > 0) {
        if (alfa === 255) destino.lit.fill(0, para, para + 4)
        misturarPixel(
          destino,
          dx,
          dy,
          [rascunho.col[de] ?? 0, rascunho.col[de + 1] ?? 0, rascunho.col[de + 2] ?? 0],
          alfa,
        )
      }
      for (let c = 0; c < 3; c++) destino.lit[para + c] = (destino.lit[para + c] ?? 0) + (rascunho.lit[de + c] ?? 0)
    }
  }
}
