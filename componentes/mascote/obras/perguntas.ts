// A obra de Perguntas: o azul num balancim, que desce até a pergunta e gira o "+" dela. Contas e desenho, sem página.
import { ALVO_DO_APERTO, apertar } from '../acoes-montar'
import { COMEMORACAO_MS, comemorar } from '../acoes-vida'
import type { Ponto } from '../bracos'
import type { Pincel } from '../pincel'
import type { LugarDaTela } from '../tela-da-obra'
import { desenharCorda, desenharPrancha, desenharRoldana } from './pecas'
import type { Momento, Tarefa } from './turnos'

/** Uma pergunta à mostra: o número dela na lista completa e o meio do "+", em pixels CSS a partir da obra. */
export type Mais = { readonly pergunta: number; readonly x: number; readonly y: number }

export type MedidaDoBalancim = {
  readonly tela: LugarDaTela
  readonly x: number
  /** Linha da prancha de cima, onde as cordas se prendem. */
  readonly teto: number
  /** Linha do corpo em cada pergunta, na ordem da tela. */
  readonly paradas: readonly { readonly pergunta: number; readonly y: number }[]
}

const LARGURA_DE_TABLET = 768
/** Quanto a prancha passa do corpo para cada lado. */
const SOBRA = { esquerda: 9, direita: 10 } as const
/** Altura da prancha de cima, acima da lista: a primeira pergunta cabe embaixo dela. */
const ACIMA_DA_LISTA = 8
/** O canvas cresce aos saltos: abrir uma resposta muda a altura da lista em todo quadro. */
const SALTO = 64

/** O corpo fica à esquerda da lista, com a boca da chave no meio do "+". Sem lugar para ele dobrado, vai na escala 1. */
export function medirBalancim(
  lista: { readonly y: number; readonly h: number },
  perguntas: readonly Mais[],
  larguraDaTela: number,
  limiteX0: number,
): MedidaDoBalancim | null {
  const [primeira] = perguntas
  if (!primeira || !perguntas.every(({ x, y }) => Number.isFinite(x) && Number.isFinite(y))) return null
  const cabeEm = (k: number) => primeira.x - (ALVO_DO_APERTO[0] + SOBRA.esquerda + 1) * k >= limiteX0
  const k = larguraDaTela >= LARGURA_DE_TABLET && cabeEm(2) ? 2 : 1
  const x0 = Math.max(limiteX0, Math.floor(primeira.x) - (ALVO_DO_APERTO[0] + SOBRA.esquerda + 2) * k)
  const y0 = Math.floor(lista.y) - (ACIMA_DA_LISTA + 4) * k
  const altura = Math.ceil((lista.h + (ACIMA_DA_LISTA + 24) * k) / k)
  const x = Math.round((primeira.x - x0) / k) - ALVO_DO_APERTO[0]
  return {
    tela: { x: x0, y: y0, w: x + ALVO_DO_APERTO[0] + 18, h: Math.ceil(altura / SALTO) * SALTO, k },
    x,
    teto: 4,
    paradas: perguntas.map(({ pergunta, y }) => ({ pergunta, y: Math.round((y - y0) / k) - ALVO_DO_APERTO[1] })),
  }
}

/* ---------- O que ele faz ---------- */

export const VIAGEM_MS = 380
const GIRO_MS = 440
/** A chave começa a girar ainda na descida, para o "+" virar no prazo. */
const GIRA_AOS_MS = 240
const APERTO_MS = 260
const GIROS = 3

export const TAREFAS_DO_BALANCIM = {
  girar: { duracaoMs: GIRA_AOS_MS + 2 * GIRO_MS + COMEMORACAO_MS, impactoMs: GIRA_AOS_MS + APERTO_MS },
} as const satisfies Readonly<Record<string, Tarefa>>

export type MomentoDoBalancim = Momento<keyof typeof TAREFAS_DO_BALANCIM>

const FIM_DA_DESCIDA = 600
const FIM_DOS_GIROS = FIM_DA_DESCIDA + GIROS * GIRO_MS
export const VOLTA_DO_BALANCIM_MS = FIM_DOS_GIROS + COMEMORACAO_MS + 300

/** As cordas, as roldanas e a prancha em que ele pisa. */
export function desenharBalancim(p: Pincel, { x, teto }: MedidaDoBalancim, y: number): void {
  const [e1, e2] = [x - 3, x + 24]
  for (const coluna of [e1, e2]) desenharCorda(p, coluna, teto + 8, y + 27)
  desenharPrancha(p, x - SOBRA.esquerda, teto, 45)
  desenharRoldana(p, e1, teto + 8, -y / 2)
  desenharRoldana(p, e2, teto + 8, y / 2)
}

export function desenharAzulDoBalancim(dele: Pincel, { tipo, ms }: MomentoDoBalancim): void {
  const comeco = tipo === 'girar' ? GIRA_AOS_MS : FIM_DA_DESCIDA
  const fim = tipo === 'girar' ? GIRA_AOS_MS + 2 * GIRO_MS : FIM_DOS_GIROS
  if (ms < comeco) dele.corpo({ estado: 'focus', expr: 'normal', pose: 'espreguicar', lookX: 1, lookY: 1 })
  else if (ms < fim) apertar(dele, ms - comeco, { semPeca: true, semSombra: true })
  else if (ms < fim + COMEMORACAO_MS) comemorar(dele, ms - fim, { semSombra: true })
  else dele.corpo({ estado: 'happy', expr: 'normal', lookX: 1 })
}

export const desenharPiso = (dele: Pincel) => desenharPrancha(dele, -7, 28, 35)

/** Meio da boca da chave, em células do canvas, com o corpo na linha `y`. */
export const bocaDaChave = ({ x }: MedidaDoBalancim, y: number): Ponto => [x + ALVO_DO_APERTO[0], y + ALVO_DO_APERTO[1]]
