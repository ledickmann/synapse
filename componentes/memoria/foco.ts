// O que a placa mostra: a janela de 16 bytes e o byte em destaque.
import { BASE, BYTES_DA_JANELA, campoDe, CHIPS, posicaoDe, TAMANHO, type CampoMemoria } from './mapa'
import type { Escrita } from './memoria'

export type ModoRam = 'leitura' | 'escrita'

/** Trecho em destaque: um byte ou, nas coordenadas, uma batida inteira. */
export type Foco = { readonly endereco: number; readonly bytes: number; readonly modo: ModoRam }

/** Saem da conta de outro byte: mudam junto, sem tirar o destaque de quem os fez mudar. */
const CONSEQUENCIAS: ReadonlySet<CampoMemoria> = new Set([
  'cliques',
  'acoes',
  'resumo',
  'camada1',
  'camada2',
  'resposta',
  'vencedora',
  'trocados',
])

/** Primeiro endereço da janela em que um byte aparece. */
export const janelaDe = (endereco: number) => BASE + Math.floor(posicaoDe(endereco) / BYTES_DA_JANELA) * BYTES_DA_JANELA

/** O byte que a pessoa mudou por último, ou `null` se só mudaram as contas feitas com ele. */
export function focoDaEscrita(escritas: readonly Escrita[]): Foco | null {
  const dela = escritas.filter(({ endereco }) => !CONSEQUENCIAS.has(campoDe(endereco))).at(-1)
  return dela ? { endereco: dela.endereco, bytes: 1, modo: 'escrita' } : null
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
