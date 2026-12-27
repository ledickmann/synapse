// O que a placa mostra: a janela de 16 bytes e o byte em destaque.
import { BASE, BYTES_DA_JANELA, campoDe, CHIPS, posicaoDe, TAMANHO, type CampoMemoria } from './mapa'
import type { Escrita } from './memoria'

export type ModoRam = 'leitura' | 'escrita'

/** Trecho em destaque: um byte ou, nas coordenadas, uma batida inteira. */
export type Foco = {
  readonly endereco: number
  readonly bytes: number
  readonly modo: ModoRam
  /** Numa escrita, o que o byte guardava até ela. */
  readonly antes?: number
}

/** Mudam junto com outro byte, ou só por rolar a página: não tiram o destaque dele. */
const CONSEQUENCIAS: ReadonlySet<CampoMemoria> = new Set([
  'secao',
  'cliques',
  'acoes',
  'resumo',
  'camada1',
  'camada2',
  'resposta',
  'vencedora',
  'trocados',
])

/** A placa só existe com a arte ligada: ligar não é notícia nela. */
const BIT_LIGADO = 1

/** Primeiro endereço da janela em que um byte aparece. */
export const janelaDe = (endereco: number) => BASE + Math.floor(posicaoDe(endereco) / BYTES_DA_JANELA) * BYTES_DA_JANELA

/** O byte que a pessoa mudou por último, ou `null` se só mudaram as contas feitas com ele. */
export function focoDaEscrita(escritas: readonly Escrita[]): Foco | null {
  const dela = escritas
    .filter(({ endereco, mascara }) => {
      const campo = campoDe(endereco)
      return !CONSEQUENCIAS.has(campo) && !(campo === 'estado' && mascara === BIT_LIGADO)
    })
    .at(-1)
  return dela ? { endereco: dela.endereco, bytes: 1, modo: 'escrita', antes: dela.antes } : null
}

/** Próxima leitura de um chip: as duas batidas da janela à mostra e, depois, a primeira da janela seguinte. */
export function lerChip(chip: number, janela: number, foco: Foco, escolhido: number | null): Foco {
  const primeira = janela + chip
  const segunda = primeira + CHIPS
  const lendo = escolhido === chip
  const endereco =
    lendo && foco.endereco === primeira
      ? segunda
      : lendo && foco.endereco === segunda
        ? BASE + ((posicaoDe(segunda) + CHIPS) % TAMANHO)
        : primeira
  return { endereco, bytes: 1, modo: 'leitura' }
}
