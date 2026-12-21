// Primitivas leves do Hero (`PousoDende`) e da Rede de Dendês (D-01 e D-03).
// Mantido enxuto e sem importar `dende.ts` nem adereços das seções abaixo da dobra para preservar G10.

import { aleatorioSemente, bayerPassa, porPixel, somarBrilho, somarLuz, type QuadroDual } from '../pixel/buffer'
import type { Rgb } from '../pixel/paleta'
import { limitar01 } from '../pixel/tempo'

/** Microações ociosas raras sorteadas no `PousoDende` dentro do ciclo de 3,8 s (D-03=A). */
export type MicroacaoPouso = 'espreguicar' | 'olhar-estrelas' | 'espirrar-faisca' | 'polir-nucleo'

/** Lista ordenada das 4 microações cotidianas do Pouso (D-03=A). */
export const MICROACOES_POUSO: readonly MicroacaoPouso[] = [
  'espreguicar',
  'olhar-estrelas',
  'espirrar-faisca',
  'polir-nucleo',
]

/** Duração padrão (ms) da reação de eco na Rede de Dendês (D-01=A). */
export const DURACAO_ECO_REDE_MS = 920

/**
 * Sorteia deterministicamente uma microação rara para o ciclo `indiceCiclo` do `PousoDende` (D-03=A).
 * - Dispara em ciclos pares > 0 (1 microação a cada 2 ciclos = a cada 7,6 s) sem repetir a anterior.
 * - Tolera índices negativos ou `NaN` retornando `null`.
 */
export function sortearMicroacaoPouso(indiceCiclo: number, semente = 1337): MicroacaoPouso | null {
  if (!Number.isFinite(indiceCiclo) || indiceCiclo < 1) return null
  const ciclo = Math.floor(indiceCiclo)
  if (ciclo % 2 === 1) return null

  const slot = Math.floor(ciclo / 2)
  const rng = aleatorioSemente(Number.isFinite(semente) ? Math.floor(semente) : 1337)
  let anterior = -1
  let atual = 0
  for (let k = 1; k <= slot; k++) {
    let candidato = Math.floor(rng() * MICROACOES_POUSO.length)
    if (candidato === anterior) {
      candidato = (candidato + 1 + Math.floor(rng() * (MICROACOES_POUSO.length - 1))) % MICROACOES_POUSO.length
    }
    anterior = candidato
    atual = candidato
  }
  return MICROACOES_POUSO[atual] ?? null
}

/**
 * Desenha uma faísca pixel art em cruz com brilho aditivo e dissolução Bayer (D-01, D-03, D-04).
 */
export function desenharFaiscaDende(
  f: QuadroDual,
  cx: number,
  cy: number,
  corPrincipal: Rgb,
  corCentro: Rgb,
  raio: number,
  forca: number,
): void {
  if (!Number.isFinite(cx) || !Number.isFinite(cy) || !Number.isFinite(forca) || forca <= 0.05) return
  const r = Math.max(0, Math.min(3, Math.round(Number.isFinite(raio) ? raio : 1)))
  const x0 = Math.round(cx)
  const y0 = Math.round(cy)
  const inten = limitar01(forca)

  porPixel(f, x0, y0, corCentro)
  for (let d = 1; d <= r; d++) {
    const peso = inten * (1.2 - d * 0.25)
    if (bayerPassa(x0 + d, y0, peso)) porPixel(f, x0 + d, y0, corPrincipal)
    if (bayerPassa(x0 - d, y0, peso)) porPixel(f, x0 - d, y0, corPrincipal)
    if (bayerPassa(x0, y0 + d, peso)) porPixel(f, x0, y0 + d, corPrincipal)
    if (bayerPassa(x0, y0 - d, peso)) porPixel(f, x0, y0 - d, corPrincipal)
  }
  somarBrilho(f, x0, y0, r + 1.5, corPrincipal, inten * 0.55)
}

/**
 * Desenha um glifo compacto de "z" pixelado em luz aditiva para o estado sonolento 32-bit
 * (`PousoDende` e cochilo no fim da página do `PasseioDende`).
 */
export function desenharZetaSonoDende(
  quadro: QuadroDual,
  x: number,
  y: number,
  tamanho: 3 | 4,
  cor: Rgb,
  forca: number,
): void {
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(forca) || forca <= 0.05) return
  const x0 = Math.round(x)
  const y0 = Math.round(y)
  const inten = limitar01(forca)
  for (let i = 0; i < tamanho; i++) {
    somarLuz(quadro, x0 + i, y0, cor, inten)
    somarLuz(quadro, x0 + i, y0 + tamanho - 1, cor, inten)
    somarLuz(quadro, x0 + (tamanho - 1 - i), y0 + i, cor, inten * 0.9)
  }
}
