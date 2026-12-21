// Contratos canônicos e renderizador puro em QuadroDual das animações de estados sem retorno do Lote 2 (E-01 a E-07).
// Valida dimensões lógicas, limites, paleta, contraste, fases `curvaAcao`, prefixo comum de redigitação LCD
// e geração de folha de contato PNG no Node, compartilhando exatamente os sprites de `lib/sprites/catalogo.ts`.

import { SPRITE_COPIAR_ERRO, SPRITE_COPIAR_OK } from '@/lib/sprites/catalogo'
import { SPRITE_PLACA_STANDBY, SPRITE_SINAPSE_404 } from '@/lib/sprites/extras'
import type { SpritePixel } from '@/lib/sprites/tipos'
import type { QuadroDual } from './buffer'
import type { NomeCorPixel, PaletaPixel } from './paleta'
import { desenharSpriteNoQuadro } from './spriteQuadro'
import { curvaAcao, janelasDeDuracoes, limitar01, type FasesMs } from './tempo'

export { dividirTrechoAlterado } from './trecho'

/** Contrato puro de dimensões lógicas, fases e paleta de um sprite de estado do Lote 2. */
export type ContratoAnimacaoEstado = {
  readonly id: string
  readonly sprite: SpritePixel
  readonly fundo: NomeCorPixel
  readonly fasesMs: FasesMs
  readonly coresPermitidas: readonly NomeCorPixel[]
  readonly loop: 'one-shot' | 'ciclico' | 'estatico'
}

/** Contrato do scanner LCD + selo verde de cópia bem-sucedida (E-01=C, `8x8` lógico). */
export const CONTRATO_E01_COPIAR_OK: ContratoAnimacaoEstado = {
  id: 'E-01-ok',
  sprite: SPRITE_COPIAR_OK,
  fundo: 'fundoBaixo',
  fasesMs: { subida: 150, pico: 120, pausa: 100, queda: 320 },
  coresPermitidas: ['whatsapp', 'estrela', 'fundoBaixo'],
  loop: 'one-shot',
}

/** Contrato do scanner LCD travado + selo de erro ao copiar (E-01=C, `8x8` lógico). */
export const CONTRATO_E01_COPIAR_ERRO: ContratoAnimacaoEstado = {
  id: 'E-01-erro',
  sprite: SPRITE_COPIAR_ERRO,
  fundo: 'fundoBaixo',
  fasesMs: { subida: 150, pico: 120, pausa: 100, queda: 320 },
  coresPermitidas: ['brasa', 'dourado', 'estrela'],
  loop: 'one-shot',
}

/** Contrato da placa standby estática exibida no SSR antes da hidratação (E-06=A, `24x16` lógico). */
export const CONTRATO_E06_PLACA_STANDBY: ContratoAnimacaoEstado = {
  id: 'E-06',
  sprite: SPRITE_PLACA_STANDBY,
  fundo: 'fundoBaixo',
  fasesMs: { subida: 160, pico: 120, pausa: 100, queda: 260 },
  coresPermitidas: ['ceu', 'linha', 'dourado'],
  loop: 'estatico',
}

/** Contrato da cena 404 "Faísca Não Alcança" (E-07=A, `48x24` lógico, 5 quadros cíclicos). */
export const CONTRATO_E07_SINAPSE_404: ContratoAnimacaoEstado = {
  id: 'E-07',
  sprite: SPRITE_SINAPSE_404,
  fundo: 'fundo',
  fasesMs: { subida: 260, pico: 160, pausa: 140, queda: 440 },
  coresPermitidas: ['acento', 'brasa', 'dourado', 'estrela', 'azul', 'ceu', 'linha', 'fundoBaixo'],
  loop: 'ciclico',
}

/** Lista ordenada dos contratos de sprites do Lote 2 para testes determinísticos e folhas de contato. */
export const CONTRATOS_ESTADOS_LOTE2: readonly ContratoAnimacaoEstado[] = [
  CONTRATO_E01_COPIAR_OK,
  CONTRATO_E01_COPIAR_ERRO,
  CONTRATO_E06_PLACA_STANDBY,
  CONTRATO_E07_SINAPSE_404,
]

/**
 * Seleciona o índice inteiro do quadro da tira de um `ContratoAnimacaoEstado` em `p` `[0..1]`.
 * Tolera `NaN`, infinitos, `totalQuadros <= 0` e laços `estatico` / `ciclico` / `one-shot`.
 */
export function indiceQuadroEstado(
  p: number,
  fasesMs: FasesMs,
  totalQuadros: number,
  loop: ContratoAnimacaoEstado['loop'] = 'one-shot',
): number {
  if (!Number.isFinite(totalQuadros) || totalQuadros <= 1 || loop === 'estatico') return 0
  const maxIdx = Math.floor(totalQuadros) - 1
  const t = limitar01(p)
  if (t <= 0) return 0
  if (t >= 1) return loop === 'ciclico' ? 0 : maxIdx

  const acao = curvaAcao(t, janelasDeDuracoes(fasesMs))
  if (totalQuadros === 5) {
    if (acao.fase === 'subida') return acao.progressoFase < 0.35 ? 0 : 1
    if (acao.fase === 'pico') return 2
    if (acao.fase === 'pausa') return 2
    return acao.progressoFase < 0.55 ? 3 : 4
  }
  if (totalQuadros === 4) {
    if (acao.fase === 'subida') return acao.progressoFase < 0.5 ? 0 : 1
    if (acao.fase === 'pico' || acao.fase === 'pausa') return 2
    return 3
  }
  return Math.min(maxIdx, Math.floor(t * totalQuadros))
}

/**
 * Desenha o quadro correspondente ao instante `p` em `[0..1]` de um `ContratoAnimacaoEstado`
 * no `QuadroDual` deslocado por `(ox, oy)`. Tolera entradas degeneradas (`NaN`, infinitos, fora de faixa).
 */
export function desenharAnimacaoEstado(
  f: QuadroDual,
  contrato: ContratoAnimacaoEstado,
  ox: number,
  oy: number,
  p: number,
  paleta: PaletaPixel,
): void {
  if (!Number.isFinite(ox) || !Number.isFinite(oy)) return
  const total = contrato.sprite.quadros.length
  if (total === 0) return
  const quadro = indiceQuadroEstado(p, contrato.fasesMs, total, contrato.loop)
  desenharSpriteNoQuadro(f, contrato.sprite, ox, oy, paleta, {
    quadro,
    corAtual: paleta.texto,
  })
}
