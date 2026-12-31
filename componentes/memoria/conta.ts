// A conta que o painel da rede mostra: o byte de antes, os bits trocados e o byte gravado.
import { GRADE } from '../rede/modelo'
import { campoDe, emHex, MAPA } from './mapa'
import type { Escrita } from './memoria'

export type Conta = Escrita & {
  readonly hex: string
  /** Em que parte do desenho o byte está, contada de 1. */
  readonly lugar: string
}

const bits = (byte: number) => byte.toString(2).padStart(8, '0')

/** Os 8 bits de um byte, do mais alto para o mais baixo. */
export const bitsDe = (byte: number): readonly string[] => [...bits(byte)]

function lugarNoDesenho({ endereco, mascara }: Escrita): string {
  const primeiro = (endereco - MAPA.desenho[0]) * 8
  const trocados = [...bits(mascara)].flatMap((bit, i) => (bit === '1' ? [primeiro + i] : []))
  const linhas = [...new Set(trocados.map((n) => Math.floor(n / GRADE) + 1))]
  const [unico] = trocados
  if (trocados.length === 1 && unico !== undefined) return `linha ${linhas[0]}, coluna ${(unico % GRADE) + 1}`
  return linhas.length === 1 ? `linha ${linhas[0]}` : `linhas ${linhas.join(' e ')}`
}

/** A última troca no desenho, ou `null` se só mudaram as contas feitas com ele. */
export function contaDaEscrita(escritas: readonly Escrita[]): Conta | null {
  const doDesenho = escritas.filter(({ endereco }) => campoDe(endereco) === 'desenho').at(-1)
  return doDesenho ? { ...doDesenho, hex: `0x${emHex(doDesenho.endereco, 4)}`, lugar: lugarNoDesenho(doDesenho) } : null
}
