// O contrato de uma ação, e o que as ações dividem.
import type { Rgb } from '../pixel/paleta'
import type { Ponto } from './bracos'
import { entre } from './compasso'
import type { Pincel } from './pincel'

/** O que muda de uma obra para outra na mesma ação. */
export type OpcoesAto = {
  /** Onde o golpe, o lançamento ou o raio chega. */
  readonly alvo?: Ponto
  /** Cor da peça e das faíscas. */
  readonly cor?: Rgb
  /** Sem a peça de exemplo: a obra desenha a dela. */
  readonly semPeca?: boolean
  readonly semSombra?: boolean
}

export type DesenharAto = (p: Pincel, tMs: number, opcoes: OpcoesAto) => void

/** Sombra no chão, menos para quem está pendurado. */
export const chao = ({ semSombra }: OpcoesAto) => ({ groundShadow: !semSombra })

/** Lugar de uma peça que voa em arco, com `k` de 0 a 1. */
export function arremesso(de: Ponto, ate: Ponto, altura: number, k: number): Ponto {
  const f = Math.min(1, Math.max(0, k))
  return [entre(de[0], ate[0], f), entre(de[1], ate[1], f) - Math.sin(f * Math.PI) * altura]
}
