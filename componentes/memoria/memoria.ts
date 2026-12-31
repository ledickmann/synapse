// Memória da visita: 64 bytes de verdade. Quem escreve recebe o que mudou, e quem assina também.
import { COORDENADAS } from '@/lib/texto'
import { passada } from '../rede/modelo'
import { codificarCamposDaRede, codificarI32 } from './codificar'
import { MAPA, posicaoDe, TAMANHO, type CampoMemoria } from './mapa'

/** Um byte que mudou: a máscara tem os bits trocados, e `antes` XOR `mascara` dá `depois`. */
export type Escrita = {
  readonly endereco: number
  readonly antes: number
  readonly mascara: number
  readonly depois: number
}

export type Memoria = {
  readonly ler: (endereco: number) => number
  readonly lerCampo: (campo: CampoMemoria) => Uint8Array
  /** Grava os campos de uma vez e devolve só os bytes que mudaram. */
  readonly escrever: (campos: Partial<Record<CampoMemoria, Uint8Array>>) => readonly Escrita[]
  /** Troca os bits de `mascara` num byte: lê, faz XOR e grava. */
  readonly trocarBit: (endereco: number, mascara: number) => Escrita
  readonly assinar: (ouvinte: (escritas: readonly Escrita[]) => void) => () => void
}

const ASSINATURA = 'DLK'
const grausEmInteiro = (graus: string) => codificarI32(Math.round(Number(graus) * 10_000))

/** Memória de quem acabou de chegar: a assinatura, o desenho de Site com a conta da rede e as coordenadas. */
export function criarMemoria(): Memoria {
  const bytes = new Uint8Array(TAMANHO)
  const ouvintes = new Set<(escritas: readonly Escrita[]) => void>()

  const ler = (endereco: number) => bytes[posicaoDe(endereco)] ?? 0

  const gravar = (endereco: number, depois: number): Escrita | null => {
    const antes = ler(endereco)
    if (antes === depois) return null
    bytes[posicaoDe(endereco)] = depois
    return { endereco, antes, mascara: antes ^ depois, depois }
  }

  const escrever: Memoria['escrever'] = (campos) => {
    const escritas: Escrita[] = []
    for (const campo of Object.keys(campos) as CampoMemoria[]) {
      const valor = campos[campo]
      if (!valor) continue
      const [inicio, tamanho] = MAPA[campo]
      if (valor.length !== tamanho) throw new RangeError(`${campo} ocupa ${tamanho} bytes, não ${valor.length}`)
      valor.forEach((byte, i) => {
        const escrita = gravar(inicio + i, byte)
        if (escrita) escritas.push(escrita)
      })
    }
    if (escritas.length > 0) for (const ouvir of ouvintes) ouvir(escritas)
    return escritas
  }

  escrever({
    assinatura: Uint8Array.from({ length: 4 }, (_, i) => ASSINATURA.charCodeAt(i) || 0),
    ...codificarCamposDaRede(passada('site', 0, 0)),
    latitude: grausEmInteiro(COORDENADAS.lat),
    longitude: grausEmInteiro(COORDENADAS.lon),
  })

  return {
    ler,
    lerCampo(campo) {
      const [inicio, tamanho] = MAPA[campo]
      return bytes.slice(posicaoDe(inicio), posicaoDe(inicio) + tamanho)
    },
    escrever,
    trocarBit(endereco, mascara) {
      if (!Number.isInteger(mascara) || mascara < 1 || mascara > 0xff)
        throw new RangeError(`Máscara inválida: ${mascara}`)
      const antes = ler(endereco)
      const escrita = { endereco, antes, mascara, depois: antes ^ mascara }
      bytes[posicaoDe(endereco)] = escrita.depois
      for (const ouvir of ouvintes) ouvir([escrita])
      return escrita
    },
    assinar(ouvinte) {
      ouvintes.add(ouvinte)
      return () => ouvintes.delete(ouvinte)
    },
  }
}
