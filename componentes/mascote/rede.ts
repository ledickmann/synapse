// Barramento leve pub/sub entre instâncias visíveis do mascote Dendê (D-01).
// Quando um Dendê reage, o próximo mascote visível na tela recebe direção e cor do sinal
// sem criar timers nem loops rAF extras — a reação entra no tique já existente do receptor.

import type { CorTokenFx } from '../pixel/fx'

/** Identificadores canônicos dos 6 Dendês presentes na página. */
export type IdDende = 'pouso' | 'passeio' | 'trabalhos' | 'leitor' | 'perguntas' | 'aceno'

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

type RegistroMascote = {
  readonly id: IdDende
  readonly obterPosicao: () => { readonly x: number; readonly y: number } | null
  readonly aoEco: (eco: EcoRedeDende) => void
}

const REGISTROS = new Map<IdDende, RegistroMascote>()

/**
 * Registra um Dendê atualmente visível na viewport para receber sinais da Rede de Dendês (D-01).
 * Devolve a função de limpeza (segura sob React StrictMode).
 */
export function registrarDendeVisivel(
  id: IdDende,
  obterPosicao: () => { readonly x: number; readonly y: number } | null,
  aoEco: (eco: EcoRedeDende) => void,
): () => void {
  const registro: RegistroMascote = { id, obterPosicao, aoEco }
  REGISTROS.set(id, registro)
  return () => {
    if (REGISTROS.get(id) === registro) {
      REGISTROS.delete(id)
    }
  }
}

/**
 * Notifica a Rede de Dendês que `reacao.origemId` reagiu em `(x, y)` e aciona apenas
 * o próximo mascote visível mais próximo na tela (com direção apontada para o emissor).
 */
export function notificarReacaoDende(reacao: ReacaoRedeDende, agoraMs?: number): IdDende | null {
  if (!Number.isFinite(reacao.x) || !Number.isFinite(reacao.y)) return null
  let escolhido: {
    readonly registro: RegistroMascote
    readonly dist: number
    readonly dx: number
    readonly dy: number
  } | null = null

  for (const registro of REGISTROS.values()) {
    if (registro.id === reacao.origemId) continue
    const pos = registro.obterPosicao()
    if (!pos || !Number.isFinite(pos.x) || !Number.isFinite(pos.y)) continue
    const dx = reacao.x - pos.x
    const dy = reacao.y - pos.y
    const dist = Math.hypot(dx, dy)
    if (escolhido === null || dist < escolhido.dist) {
      escolhido = { registro, dist, dx, dy }
    }
  }

  if (escolhido === null) return null

  const direcaoX: -1 | 0 | 1 = Math.abs(escolhido.dx) < 24 ? 0 : escolhido.dx < 0 ? -1 : 1
  const direcaoY: -1 | 0 | 1 = Math.abs(escolhido.dy) < 24 ? 0 : escolhido.dy < 0 ? -1 : 1
  const instanteMs = agoraMs ?? (typeof performance !== 'undefined' ? performance.now() : 0)

  escolhido.registro.aoEco({
    origemId: reacao.origemId,
    direcaoX,
    direcaoY,
    cor: reacao.cor,
    instanteMs,
  })
  return escolhido.registro.id
}

/** Remove todos os mascotes registrados (útil para isolamento em testes determinísticos). */
export function limparRedeDende(): void {
  REGISTROS.clear()
}
