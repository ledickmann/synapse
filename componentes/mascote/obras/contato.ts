// A obra do Contato: o creme empurra o plugue do cabo até encaixar no botão do WhatsApp. Contas e desenho, sem página.
import { misturarRgb } from '../../pixel/paleta'
import { CARIMBADA, carimbar, empurrar } from '../acoes-montar'
import { COMEMORACAO_MS, comemorar } from '../acoes-vida'
import type { Ponto } from '../bracos'
import type { Pincel } from '../pincel'
import type { LugarDaTela } from '../tela-da-obra'
import { desenharPrancha } from './pecas'
import type { Momento, Tarefa } from './turnos'

type Caixa = { readonly x: number; readonly y: number; readonly w: number; readonly h: number }

export type MedidaDoPlugue = {
  readonly tela: LugarDaTela
  /** Coluna da borda direita do botão e linha do meio dele. */
  readonly borda: number
  readonly meio: number
}

const LARGURA_DE_TABLET = 768
/** Do botão até o corpo, com o plugue encaixado. */
const ATE_O_CORPO = 24
const PRANCHA = 58
/** O que sobra do corpo até o fim da prancha não pode sair da página. */
const LARGURA_DA_OBRA = 92

export function medirPlugue(botao: Caixa, larguraDaTela: number, limiteX: number): MedidaDoPlugue | null {
  if (!(botao.w > 0) || !Number.isFinite(botao.x + botao.y)) return null
  const k = larguraDaTela >= LARGURA_DE_TABLET ? 2 : 1
  const [borda, meio] = [8, 38]
  const tela = { x: Math.round(botao.x + botao.w) - borda * k, y: Math.round(botao.y + botao.h / 2) - meio * k }
  return {
    tela: { ...tela, w: Math.min(borda + LARGURA_DA_OBRA, Math.floor((limiteX - tela.x) / k)), h: 56, k },
    borda,
    meio,
  }
}

const EMPURRAO_MS = 375
const FOLGAS = [3, 2, 1, 0] as const
const FIM_DO_EMPURRAO = FOLGAS.length * EMPURRAO_MS
const FIM_DA_FESTA = FIM_DO_EMPURRAO + COMEMORACAO_MS
export const VOLTA_DO_PLUGUE_MS = 3600

export const TAREFAS_DO_PLUGUE = {
  carimbar: { duracaoMs: CARIMBADA.duracaoMs + COMEMORACAO_MS, impactoMs: CARIMBADA.impactoMs },
} as const satisfies Readonly<Record<string, Tarefa>>

export type MomentoDoPlugue = Momento<keyof typeof TAREFAS_DO_PLUGUE>

const empurrando = ({ tipo, ms }: MomentoDoPlugue) => tipo === 'obra' && ms < FIM_DO_EMPURRAO

/** Quantas células faltam para o plugue encostar no botão. */
export const folgaDoPlugue = (momento: MomentoDoPlugue): number =>
  empurrando(momento) ? (FOLGAS[Math.floor(momento.ms / EMPURRAO_MS)] ?? 0) : 0

export const corpoDoCreme = ({ borda, meio }: MedidaDoPlugue, momento: MomentoDoPlugue): Ponto => [
  borda + ATE_O_CORPO + folgaDoPlugue(momento),
  meio - 19,
]

/** Coluna da ponta dos pinos: na borda do botão, com a folga zerada. */
export const pontaDoPlugue = ({ borda }: MedidaDoPlugue, momento: MomentoDoPlugue) => borda + folgaDoPlugue(momento)

export function desenharPlugue(p: Pincel, medida: MedidaDoPlugue, momento: MomentoDoPlugue): void {
  const { fundoBaixo, estrela, poeira, fundoAlto, dourado, brasa, whatsapp, ferrugem } = p.paleta
  const { borda, meio } = medida
  desenharPrancha(p, borda + 2, meio + 9, PRANCHA)
  p.caixa(borda + 2, meio + 13, 2, 5, ferrugem)
  const ponta = pontaDoPlugue(medida, momento)
  const x = ponta + 6
  p.caixa(x - 1, meio - 7, 14, 15, fundoBaixo)
  p.caixa(x, meio - 6, 12, 13, misturarRgb(poeira, fundoAlto, 0.4))
  p.caixa(x, meio - 6, 12, 1, estrela)
  p.caixa(x, meio - 6, 1, 13, poeira)
  p.caixa(x + 3, meio - 3, 6, 7, fundoBaixo)
  p.caixa(x + 4, meio - 2, 4, 5, ponta > borda ? brasa : whatsapp)
  for (const dy of [-4, 3]) {
    p.caixa(ponta, meio + dy - 1, 6, 4, fundoBaixo)
    p.caixa(ponta, meio + dy, 6, 2, dourado)
  }
}

/** O creme, virado para o botão, com a origem no canto dele. */
export function desenharCreme(dele: Pincel, momento: MomentoDoPlugue, livre: () => void): void {
  const { tipo, ms } = momento
  const virado = dele.espelhar()
  if (tipo === 'carimbar') {
    if (ms < CARIMBADA.duracaoMs) carimbar(virado, ms, {})
    else comemorar(virado, ms - CARIMBADA.duracaoMs, {})
  } else if (empurrando(momento)) empurrar(virado, ms, { semPeca: true })
  else if (tipo === 'obra' && ms < FIM_DA_FESTA) comemorar(virado, ms - FIM_DO_EMPURRAO, {})
  else livre()
}

/** O estalo e as faíscas do encaixe, por cima de tudo. */
export function desenharEncaixe(p: Pincel, { borda, meio }: MedidaDoPlugue, { tipo, ms }: MomentoDoPlugue): void {
  const desde = ms - (FIM_DO_EMPURRAO - EMPURRAO_MS)
  if (tipo !== 'obra' || desde < 0 || desde > 700) return
  if (desde < 260) p.estalo(borda + 2, meio, desde < 125 ? 0 : 1)
  p.faiscas(borda + 3, meio, desde, { semente: 6, quantas: 14 })
}
