// Contratos canônicos e renderizadores puros em QuadroDual das 5 animações de botões e CTAs do Lote 1.
// Permitem validar dimensões, limites, paleta, contraste, fases `curvaAcao` e folhas de contato PNG no Node
// usando exatamente os mesmos sprites `SpritePixel` renderizados em `<PixelSpriteAnimado>` (0 B JS extra).

import { SPRITE_JANELA_SAIDA, SPRITE_LED_SMD, SPRITE_MINI_NEURONIO, SPRITE_PAUSA_RETOMAR } from '@/lib/sprites/catalogo'
import { SPRITE_WA_ANTENA } from '@/lib/sprites/whatsapp'
import type { SpritePixel } from '@/lib/sprites/tipos'
import type { QuadroDual } from './buffer'
import type { NomeCorPixel, PaletaPixel } from './paleta'
import { desenharSpriteNoQuadro } from './spriteQuadro'
import { curvaAcao, janelasDeDuracoes, limitar01, type FasesMs } from './tempo'

/** Contrato puro de dimensões lógicas, fases e paleta de uma animação de botão/CTA. */
export type ContratoAnimacaoBotao = {
  readonly id: string
  readonly sprite: SpritePixel
  readonly fundo: NomeCorPixel
  readonly fasesMs: FasesMs
  readonly coresPermitidas: readonly NomeCorPixel[]
  readonly loop: 'one-shot' | 'ciclico'
}

/** Contrato da antena de transmissão do Farol WhatsApp (B-01=B, `16x10` lógico). */
export const CONTRATO_B01_ANTENA: ContratoAnimacaoBotao = {
  id: 'B-01',
  sprite: SPRITE_WA_ANTENA,
  fundo: 'fundo',
  fasesMs: { subida: 180, pico: 140, pausa: 120, queda: 360 },
  coresPermitidas: ['whatsapp', 'whatsappEscuro', 'azul', 'estrela'],
  loop: 'one-shot',
}

/** Contrato do LED SMD 6x6 da linguagem única de teclas táteis (B-02=A). */
export const CONTRATO_B02_TECLA_SMD: ContratoAnimacaoBotao = {
  id: 'B-02',
  sprite: SPRITE_LED_SMD,
  fundo: 'fundo',
  fasesMs: { subida: 140, pico: 100, pausa: 100, queda: 300 },
  coresPermitidas: ['fundoBaixo', 'linha', 'dourado', 'brasa', 'estrela'],
  loop: 'one-shot',
}

/** Contrato do ícone da tecla de pausa na volta ao movimento (B-03=A, `8x8` lógico), sobre a face da tecla. */
export const CONTRATO_B03_METAMORFOSE: ContratoAnimacaoBotao = {
  id: 'B-03',
  sprite: SPRITE_PAUSA_RETOMAR,
  fundo: 'ceu',
  fasesMs: { subida: 110, pico: 80, pausa: 80, queda: 130 },
  coresPermitidas: ['texto', 'dourado'],
  loop: 'one-shot',
}

/** Contrato do mini-neurônio de navegação do cabeçalho e rodapé (B-04=A, `7x7` lógico). */
export const CONTRATO_B04_MINI_NEURONIO: ContratoAnimacaoBotao = {
  id: 'B-04',
  sprite: SPRITE_MINI_NEURONIO,
  fundo: 'fundoBaixo',
  fasesMs: { subida: 140, pico: 100, pausa: 100, queda: 220 },
  coresPermitidas: ['acento', 'dourado', 'estrela'],
  loop: 'one-shot',
}

/** Contrato da micro-janela de saída para links externos e ponte `#contato` (B-05=A, `12x10` lógico). */
export const CONTRATO_B05_JANELA_SAIDA: ContratoAnimacaoBotao = {
  id: 'B-05',
  sprite: SPRITE_JANELA_SAIDA,
  fundo: 'fundoBaixo',
  fasesMs: { subida: 120, pico: 100, pausa: 100, queda: 180 },
  coresPermitidas: ['ceu', 'azul', 'acento', 'dourado', 'estrela'],
  loop: 'one-shot',
}

/** Lista ordenada dos 5 contratos de botões e CTAs para validação e folhas de contato. */
export const CONTRATOS_BOTOES_LOTE1: readonly ContratoAnimacaoBotao[] = [
  CONTRATO_B01_ANTENA,
  CONTRATO_B02_TECLA_SMD,
  CONTRATO_B03_METAMORFOSE,
  CONTRATO_B04_MINI_NEURONIO,
  CONTRATO_B05_JANELA_SAIDA,
]

/**
 * Seleciona o índice inteiro do quadro da tira de um `SpritePixel` a partir do progresso `p` em `[0..1]`
 * e das quatro fases de `curvaAcao`. Tolera `NaN`, infinitos e `totalQuadros <= 0`.
 */
export function indiceQuadroBotao(p: number, fasesMs: FasesMs, totalQuadros: number): number {
  if (!Number.isFinite(totalQuadros) || totalQuadros <= 1) return 0
  const maxIdx = Math.floor(totalQuadros) - 1
  const t = limitar01(p)
  if (t <= 0) return 0
  if (t >= 1) return maxIdx

  const acao = curvaAcao(t, janelasDeDuracoes(fasesMs))
  if (totalQuadros === 5) {
    if (acao.fase === 'subida') return acao.progressoFase < 0.45 ? 0 : 1
    if (acao.fase === 'pico') return 2
    if (acao.fase === 'pausa') return 3
    return acao.progressoFase < 0.4 ? 3 : 4
  }
  if (totalQuadros === 4) {
    if (acao.fase === 'subida') return acao.progressoFase < 0.45 ? 0 : 1
    if (acao.fase === 'pico') return 2
    if (acao.fase === 'pausa') return 2
    return acao.progressoFase < 0.55 ? 3 : 0
  }
  return Math.min(maxIdx, Math.floor(t * totalQuadros))
}

/**
 * Desenha o quadro correspondente ao instante `p` em `[0..1]` de um `ContratoAnimacaoBotao`
 * no `QuadroDual` deslocado por `(ox, oy)`. Tolera entradas degeneradas (`NaN`, infinitos, fora de faixa).
 */
export function desenharAnimacaoBotao(
  f: QuadroDual,
  contrato: ContratoAnimacaoBotao,
  ox: number,
  oy: number,
  p: number,
  paleta: PaletaPixel,
): void {
  if (!Number.isFinite(ox) || !Number.isFinite(oy)) return
  const total = contrato.sprite.quadros.length
  if (total === 0) return
  const quadro = indiceQuadroBotao(p, contrato.fasesMs, total)
  desenharSpriteNoQuadro(f, contrato.sprite, ox, oy, paleta, {
    quadro,
    corAtual: paleta.texto,
  })
}
