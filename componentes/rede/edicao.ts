// Contas do desenho 12×12 que a pessoa pinta.
import type { Servico } from '@/lib/oferta'
import type { CelulaSensor } from './geometria'
import { GRADE, ICONES, SERVICOS_ORDEM, type PixelCoord, type ResultadoPassada } from './modelo'

export type ValorPixel = '#' | '.'

export const valorDe = (grade: readonly string[], lin: number, col: number): ValorPixel =>
  grade[lin]?.[col] === '#' ? '#' : '.'

/** Quadradinhos em que dois desenhos diferem. */
export function diferencas(a: readonly string[], b: readonly string[]): CelulaSensor[] {
  return Array.from({ length: GRADE * GRADE }, (_, i) => ({ lin: Math.floor(i / GRADE), col: i % GRADE })).filter(
    ({ lin, col }) => valorDe(a, lin, col) !== valorDe(b, lin, col),
  )
}

/** O que a pessoa mudou no desenho de um serviço. */
export const trocadosDe = (grade: readonly string[], servico: Servico): PixelCoord[] =>
  diferencas(grade, ICONES[servico]).map(({ lin, col }) => [lin, col])

/** O mesmo desenho com um quadradinho trocado. Fora do quadriculado, nada muda. */
export function comPixel(grade: readonly string[], { lin, col }: CelulaSensor, valor: ValorPixel): string[] {
  return grade.map((linha, l) =>
    l === lin && col >= 0 && col < linha.length ? linha.slice(0, col) + valor + linha.slice(col + 1) : linha,
  )
}

/** Certeza da resposta, de 0 a 100. */
export function certezaDe({ saidas, vencedora }: ResultadoPassada): number {
  const valor = saidas[SERVICOS_ORDEM.indexOf(vencedora)] ?? 0
  return Number.isFinite(valor) ? Math.max(0, Math.min(100, Math.round(valor * 100))) : 0
}
