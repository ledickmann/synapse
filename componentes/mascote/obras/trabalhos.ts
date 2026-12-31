// A obra de Trabalhos: o quadro escorrega, e o dourado o prega até ficar reto. Contas e desenho, sem página.
import { MARTELADA, martelar } from '../acoes-bater'
import { COMEMORACAO_MS, comemorar, suar, SUOR_MS } from '../acoes-vida'
import type { Ponto } from '../bracos'
import type { Pincel } from '../pincel'
import type { LugarDaTela } from '../tela-da-obra'
import type { Momento, Tarefa } from './turnos'

/** Um quadro na página: em pixels CSS, a partir de quem contém a obra. */
export type Quadro = {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
  readonly linha: number
}

export type MedidaDoQuadro = {
  readonly tela: LugarDaTela
  /** Canto do corpo com o quadro reto, em células. */
  readonly corpo: Ponto
  /** Colunas dos pregos, e a borda de cima do quadro. */
  readonly pregos: readonly [firme: number, solto: number]
  readonly topo: number
  /** O mais torto que ele fica, em graus. */
  readonly torto: number
}

/** Do canto do quadro até cada prego, em pixels CSS. O da esquerda segura o quadro: é em volta dele que ele gira. */
export const PREGO_PX = 26
const LARGURA_DE_TABLET = 768
/** Da coluna do corpo até a da marretada. */
const ATE_O_PREGO = 44
const ACIMA = 74
const ABAIXO = 22
const TORTO = 2.4
/** Torto, o pé de um quadro alto iria parar no vizinho, ou fora da tela: ele escorrega menos. */
const DESVIO_DO_PE_PX = 24

/** Ele prega o segundo quadro da primeira linha, e o primeiro se só houver um nela. */
export function medirQuadro(
  quadros: readonly Quadro[],
  larguraDaTela: number,
  limiteX: number,
): (MedidaDoQuadro & { readonly qual: number }) | null {
  const qual = quadros[1] && quadros[1].linha === quadros[0]?.linha ? 1 : 0
  const quadro = quadros[qual]
  if (!quadro || !(quadro.w > PREGO_PX * 4) || !(quadro.h > 0)) return null
  const k = larguraDaTela >= LARGURA_DE_TABLET ? 2 : 1
  const tela = { x: Math.round(quadro.x) - 10, y: Math.round(quadro.y) - ACIMA * k }
  const direita = Math.min(limiteX, quadro.x + quadro.w + 30)
  const colunaDe = (x: number) => Math.round((x - tela.x) / k)
  const solto = colunaDe(quadro.x + quadro.w - PREGO_PX)
  return {
    qual,
    tela: { ...tela, w: Math.floor((direita - tela.x) / k), h: ACIMA + ABAIXO, k },
    corpo: [solto - ATE_O_PREGO, ACIMA - 28],
    pregos: [colunaDe(quadro.x + PREGO_PX), solto],
    topo: ACIMA,
    torto: Math.min(TORTO, (Math.atan(DESVIO_DO_PE_PX / quadro.h) * 180) / Math.PI),
  }
}

/** Quanto o quadro está torto, em graus, e quanto do prego está para fora. */
export type PoseDoQuadro = { readonly graus: number; readonly prego: number }

const RETO: PoseDoQuadro = { graus: 0, prego: 1 }
/** Quanto do escorregão sobra depois de cada golpe, e quanto do prego está para fora. */
const POR_GOLPE = [
  { sobra: 1, prego: 8 },
  { sobra: 1.5 / TORTO, prego: 6 },
  { sobra: 0.7 / TORTO, prego: 3 },
] as const
const SUSTO_MS = 900
const FIM_DOS_GOLPES = SUSTO_MS + POR_GOLPE.length * MARTELADA.duracaoMs
const FIM_DO_SUOR = FIM_DOS_GOLPES + SUOR_MS
export const VOLTA_DO_QUADRO_MS = FIM_DO_SUOR + COMEMORACAO_MS

/** O quadro numa volta: escorrega até `torto`, bate no fim do curso, e cada golpe o endireita um pouco. */
export function quadroNaVolta(ms: number, torto = TORTO): PoseDoQuadro {
  if (!(ms >= 0 && ms < VOLTA_DO_QUADRO_MS)) return RETO
  if (ms < SUSTO_MS) return { graus: torto * (1 - Math.abs(Math.exp(-ms / 160) * Math.cos(ms / 70))), prego: 8 }
  const golpes = Math.floor((ms - SUSTO_MS - MARTELADA.impactoMs) / MARTELADA.duracaoMs) + 1
  const pose = POR_GOLPE[golpes]
  return pose ? { graus: torto * pose.sobra, prego: pose.prego } : RETO
}

export const TAREFAS_DO_QUADRO = {
  pregar: { duracaoMs: MARTELADA.duracaoMs + COMEMORACAO_MS, impactoMs: MARTELADA.impactoMs },
} as const satisfies Readonly<Record<string, Tarefa>>

export type MomentoDoQuadro = Momento<keyof typeof TAREFAS_DO_QUADRO>

/** Um golpe a pedido: o quadro treme e assenta. `antes` é como ele estava. */
export function quadroPregado(ms: number, antes: PoseDoQuadro, torto = TORTO): PoseDoQuadro {
  const desde = ms - MARTELADA.impactoMs
  if (desde < 0) return { graus: antes.graus, prego: Math.max(4, antes.prego) }
  if (desde >= 360) return RETO
  return { graus: torto * 0.375 * Math.exp(-desde / 110) * Math.abs(Math.cos(desde / 45)), prego: 1 }
}

/** Quantas células o quadro desce na coluna `x`. */
export function descidaEm({ pregos: [firme] }: MedidaDoQuadro, graus: number, x: number): number {
  return Math.round(Math.tan((graus * Math.PI) / 180) * (x - firme))
}

/** Onde ele pisa: a borda do quadro, que desce com o giro. */
export const corpoNoQuadro = (medida: MedidaDoQuadro, { graus }: PoseDoQuadro): Ponto => [
  medida.corpo[0],
  medida.corpo[1] + descidaEm(medida, graus, medida.corpo[0] + 13),
]

export function desenharPregos(p: Pincel, medida: MedidaDoQuadro, { graus, prego }: PoseDoQuadro): void {
  const { fundoBaixo, estrela, poeira } = p.paleta
  for (const [i, x] of medida.pregos.entries()) {
    const altura = i === 0 ? 1 : prego
    const y = medida.topo + descidaEm(medida, graus, x)
    p.caixa(x - 2, y - altura - 1, 5, altura + 3, fundoBaixo)
    p.caixa(x - 1, y - altura, 3, altura + 1, poeira)
    p.caixa(x - 1, y - altura, 1, altura + 1, estrela)
    p.caixa(x - 3, y - altura - 2, 7, 3, fundoBaixo)
    p.caixa(x - 2, y - altura - 1, 5, 1, estrela)
    p.caixa(x - 2, y - altura, 5, 1, poeira)
  }
}

/** O dourado em cima do quadro, com a origem no canto dele. */
export function desenharDourado(dele: Pincel, momento: MomentoDoQuadro, medida: MedidaDoQuadro, pose: PoseDoQuadro) {
  const [, corpoY] = corpoNoQuadro(medida, pose)
  const noPrego = medida.topo + descidaEm(medida, pose.graus, medida.pregos[1]) - pose.prego - 1 - corpoY
  const golpe = { alvo: [ATE_O_PREGO, noPrego] as const }
  const { tipo, ms } = momento
  if (tipo === 'pregar') {
    if (ms < MARTELADA.duracaoMs) martelar(dele, ms, golpe)
    else comemorar(dele, ms - MARTELADA.duracaoMs, {})
  } else if (ms < SUSTO_MS)
    dele.corpo({ estado: 'attention', expr: 'surprised', lookX: 1, lookY: 1, crownLag: 1, groundShadow: true })
  else if (ms < FIM_DOS_GOLPES) martelar(dele, ms - SUSTO_MS, golpe)
  else if (ms < FIM_DO_SUOR) suar(dele, ms - FIM_DOS_GOLPES, {})
  else comemorar(dele, ms - FIM_DO_SUOR, {})
}
