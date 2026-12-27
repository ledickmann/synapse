// A obra do menu: o dourado anda com um bloco na cabeça e o arremessa no item da seção. Contas e desenho, sem página.
import { ARREMESSO, arremessar, carregar, desenharSinal, MAO_DO_ARREMESSO } from '../acoes-enviar'
import { COMEMORACAO_MS, comemorar, desenharAndando } from '../acoes-vida'
import type { Ponto } from '../bracos'
import { entre } from '../compasso'
import type { Pincel } from '../pincel'
import type { LugarDaTela } from '../tela-da-obra'
import type { Momento, Tarefa } from './turnos'

type Faixa = { readonly x0: number; readonly x1: number }

export type MedidaDoMenu = {
  readonly tela: LugarDaTela
  /** Colunas entre as quais o corpo anda, e a linha dele. */
  readonly pista: Faixa
  readonly y: number
}

const CORPO = { w: 26, h: 28 } as const
/** O botão dele, mais largo que o corpo, também não encosta na marca nem no primeiro item. */
const FOLGA = 10
const PISTA_MAXIMA = 158
const PASSEIO = 60

/** Ele anda no vão entre a marca e o primeiro item. Num vão estreito, quase não sai do lugar. */
export function medirMenu(
  vao: Faixa & { readonly base: number },
  menu: Faixa,
  alturaDoCabecalho: number,
): MedidaDoMenu | null {
  const largura = Math.floor(Math.min(vao.x1, menu.x0) - vao.x0)
  if (!(largura >= CORPO.w + 2 * FOLGA) || !(menu.x1 > menu.x0)) return null
  const x1 = Math.min(PISTA_MAXIMA + PASSEIO, largura - CORPO.w - FOLGA)
  const x0 = Math.max(FOLGA, Math.min(PASSEIO, x1 - PASSEIO))
  return {
    tela: { x: Math.round(vao.x0), y: 0, w: Math.ceil(menu.x1 - vao.x0), h: Math.ceil(alturaDoCabecalho), k: 1 },
    pista: { x0, x1 },
    y: Math.round(vao.base) - 31,
  }
}

const IDA_MS = 1700
const FIM_DO_LANCE = IDA_MS + ARREMESSO.duracaoMs
const FIM_DA_FESTA = FIM_DO_LANCE + COMEMORACAO_MS
export const VOLTA_DO_MENU_MS = FIM_DA_FESTA + 1400
/** Quando o bloco chega ao item, a contar do começo do arremesso. */
const CHEGA_MS = ARREMESSO.soltaMs + ARREMESSO.vooMs
/** O arremesso a pedido começa no meio do gesto, para o bloco pousar no prazo. */
const ADIANTADO_MS = 160

export const TAREFAS_DO_MENU = {
  enviar: { duracaoMs: ARREMESSO.duracaoMs - ADIANTADO_MS + COMEMORACAO_MS, impactoMs: CHEGA_MS - ADIANTADO_MS },
} as const satisfies Readonly<Record<string, Tarefa>>

export type MomentoDoMenu = Momento<keyof typeof TAREFAS_DO_MENU>

/** Coluna do corpo numa volta da obra: vai com o bloco e volta sem ele. */
export function colunaNaVolta({ x0, x1 }: Faixa, ms: number): number {
  if (ms < IDA_MS) return Math.round(entre(x0, x1, ms / IDA_MS))
  if (ms < FIM_DA_FESTA) return x1
  return Math.round(entre(x1, x0, Math.min(1, (ms - FIM_DA_FESTA) / (VOLTA_DO_MENU_MS - FIM_DA_FESTA))))
}

/** Há quanto tempo o arremesso começou, ou `null` se ele não está arremessando. */
export function arremessoEm({ tipo, ms }: MomentoDoMenu): number | null {
  const desde = tipo === 'enviar' ? ms + ADIANTADO_MS : tipo === 'obra' ? ms - IDA_MS : -1
  return desde >= 0 && desde < ARREMESSO.duracaoMs + COMEMORACAO_MS ? desde : null
}

/** O bloco no ar e o clarão no item. `corpo` é o canto dele, e `item`, o meio do quadradinho. */
export function desenharEntrega(p: Pincel, momento: MomentoDoMenu, [x, y]: Ponto, item: Ponto): void {
  const desde = arremessoEm(momento)
  if (desde === null) return
  const { dourado } = p.paleta
  if (desde >= ARREMESSO.soltaMs && desde < CHEGA_MS + 120) {
    const mao: Ponto = [x + MAO_DO_ARREMESSO[0], y + MAO_DO_ARREMESSO[1]]
    desenharSinal(p, desde - ARREMESSO.soltaMs, mao, item, dourado)
  }
  const pousou = desde - CHEGA_MS
  if (pousou >= 0 && pousou < COMEMORACAO_MS) p.halo(item[0], item[1], 9, 1 - pousou / COMEMORACAO_MS, dourado)
}

/** O dourado, com a origem no canto dele. */
export function desenharDouradoDoMenu(dele: Pincel, momento: MomentoDoMenu, livre: () => void): void {
  const { tipo, ms } = momento
  const desde = arremessoEm(momento)
  if (desde !== null) {
    if (desde < ARREMESSO.duracaoMs) arremessar(dele, desde, { semPeca: true })
    else comemorar(dele, desde - ARREMESSO.duracaoMs, {})
  } else if (tipo !== 'obra') livre()
  else if (ms < IDA_MS) carregar(dele, ms, {})
  else desenharAndando(dele.espelhar(), ms)
}
