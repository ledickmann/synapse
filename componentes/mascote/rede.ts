// Os Dendês que estão na tela, e o sinal que um manda ao vizinho quando reage. Não cria relógio: o eco entra no passo que
// quem o recebe já tem.

import type { CorTokenFx } from '../pixel/fx'
import type { Reacao } from './agir'

/** Os Dendês da página, por lugar: topo, menu, rede, Trabalhos, placa, Perguntas, Contato e o que voa ao fundo. */
export const IDS_DENDE = [
  'pouso',
  'passeio',
  'operador',
  'trabalhos',
  'leitor',
  'perguntas',
  'aceno',
  'voador',
] as const

export type IdDende = (typeof IDS_DENDE)[number]

/** Sinal entregue ao Dendê vizinho visível quando outro mascote reage (D-01). */
export type EcoRedeDende = {
  readonly origemId: IdDende
  readonly direcaoX: -1 | 0 | 1
  readonly direcaoY: -1 | 0 | 1
  readonly cor: CorTokenFx
  readonly instanteMs: number
}

/** Dados publicados por um Dendê que acabou de reagir a uma interação. */
export type ReacaoRedeDende = {
  readonly origemId: IdDende
  readonly x: number
  readonly y: number
  readonly cor: CorTokenFx
}

/** Meio do corpo na tela, em pixels, e o lado de cada célula do desenho dele. */
export type LugarDoDende = { readonly x: number; readonly y: number; readonly k: number }

type DendeVisivel = {
  readonly id: IdDende
  readonly obterPosicao: () => LugarDoDende | null
  /** Chega a qualquer ponto da peça dele, mesmo partindo de fora da janela. */
  readonly vemDeLonge?: boolean
  readonly aoEco?: (eco: EcoRedeDende) => void
  /** Avisa que é a vez dele. Devolve `true` se ele mesmo desenha tudo, até o golpe; senão, `Voos` desenha o resto. */
  readonly aoReagir?: (reacao: Reacao) => boolean
  /** A pessoa começou a segurar nele, ou desistiu. */
  readonly aoCarregar?: (segurando: boolean) => void
}

const REGISTROS = new Map<IdDende, DendeVisivel>()

/** Põe na lista um Dendê que entrou na tela. Devolve a função que o tira dela (segura no StrictMode). */
export function registrarDendeVisivel(dende: DendeVisivel): () => void {
  REGISTROS.set(dende.id, dende)
  return () => {
    if (REGISTROS.get(dende.id) === dende) REGISTROS.delete(dende.id)
  }
}

/**
 * Os Dendês com o meio do corpo dentro da janela, e o `chamado`, se ele vem de longe. Mede a página: chamar só quando
 * algo acontece.
 */
export function dendesNaTela(chamado?: string): readonly (DendeVisivel & LugarDoDende)[] {
  return [...REGISTROS.values()].flatMap((dende) => {
    const lugar = dende.obterPosicao()
    const dentro = lugar && lugar.x >= 0 && lugar.x <= innerWidth && lugar.y >= 0 && lugar.y <= innerHeight
    const vem = lugar && dende.vemDeLonge && dende.id === chamado
    return dentro || vem ? [{ ...dende, ...lugar }] : []
  })
}

/**
 * Notifica a Rede de Dendês que `reacao.origemId` reagiu em `(x, y)` e aciona apenas
 * o próximo mascote visível mais próximo na tela (com direção apontada para o emissor).
 */
export function notificarReacaoDende(reacao: ReacaoRedeDende, agoraMs?: number): IdDende | null {
  if (!Number.isFinite(reacao.x) || !Number.isFinite(reacao.y)) return null
  let escolhido: {
    readonly aoEco: (eco: EcoRedeDende) => void
    readonly id: IdDende
    readonly dist: number
    readonly dx: number
    readonly dy: number
  } | null = null

  for (const registro of REGISTROS.values()) {
    if (registro.id === reacao.origemId || !registro.aoEco) continue
    const pos = registro.obterPosicao()
    if (!pos || !Number.isFinite(pos.x) || !Number.isFinite(pos.y)) continue
    const dx = reacao.x - pos.x
    const dy = reacao.y - pos.y
    const dist = Math.hypot(dx, dy)
    if (escolhido === null || dist < escolhido.dist) {
      escolhido = { id: registro.id, aoEco: registro.aoEco, dist, dx, dy }
    }
  }

  if (escolhido === null) return null

  const direcaoX: -1 | 0 | 1 = Math.abs(escolhido.dx) < 24 ? 0 : escolhido.dx < 0 ? -1 : 1
  const direcaoY: -1 | 0 | 1 = Math.abs(escolhido.dy) < 24 ? 0 : escolhido.dy < 0 ? -1 : 1
  const instanteMs = agoraMs ?? (typeof performance !== 'undefined' ? performance.now() : 0)

  escolhido.aoEco({
    origemId: reacao.origemId,
    direcaoX,
    direcaoY,
    cor: reacao.cor,
    instanteMs,
  })
  return escolhido.id
}

/** Remove todos os mascotes registrados (útil para isolamento em testes determinísticos). */
export function limparRedeDende(): void {
  REGISTROS.clear()
}
