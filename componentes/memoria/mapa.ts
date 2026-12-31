// O mapa da memória da visita: uma linha de cache de 64 bytes, como a que um pente de 8 chips entrega em 8 batidas.
import { GRADE } from '../rede/modelo'

export const BASE = 0x4000
export const TAMANHO = 64
export const CHIPS = 8
/** Bytes que cabem no visor: duas batidas. */
export const BYTES_DA_JANELA = 16

/** Onde cada campo começa e quantos bytes ocupa. Número de mais de um byte guarda o menor primeiro. */
export const MAPA = {
  assinatura: [0x4000, 4],
  estado: [0x4004, 1],
  secao: [0x4005, 1],
  cliques: [0x4006, 2],
  acoes: [0x4008, 4],
  trabalhos: [0x400c, 1],
  filtros: [0x400d, 1],
  perguntas: [0x400e, 2],
  desenho: [0x4010, 18],
  resumo: [0x4022, 8],
  camada1: [0x402a, 4],
  camada2: [0x402e, 4],
  resposta: [0x4032, 3],
  vencedora: [0x4035, 1],
  trocados: [0x4036, 1],
  contato: [0x4037, 1],
  latitude: [0x4038, 4],
  longitude: [0x403c, 4],
} as const satisfies Readonly<Record<string, readonly [inicio: number, bytes: number]>>

export type CampoMemoria = keyof typeof MAPA

/** Um endereço aberto nas partes que a memória usa: chip são os 3 bits finais, batida os 3 antes, e linha o resto. */
export type Endereco = {
  readonly hex: string
  readonly binario: string
  readonly linha: number
  readonly batida: number
  readonly chip: number
}

const NAO_EXISTE = 'Endereço fora da memória da visita'

/** Posição de um endereço nos 64 bytes. Fora deles, lança `RangeError`. */
export function posicaoDe(endereco: number): number {
  const posicao = endereco - BASE
  if (!Number.isInteger(posicao) || posicao < 0 || posicao >= TAMANHO)
    throw new RangeError(`${NAO_EXISTE}: ${endereco}`)
  return posicao
}

/** Número em hexadecimal, com zeros à esquerda. */
export const emHex = (valor: number, digitos = 2) => valor.toString(16).toUpperCase().padStart(digitos, '0')

export function decodificar(endereco: number): Endereco {
  posicaoDe(endereco)
  return {
    hex: `0x${emHex(endereco, 4)}`,
    binario: endereco.toString(2).padStart(16, '0'),
    linha: endereco >> 6,
    batida: (endereco >> 3) & 7,
    chip: endereco & 7,
  }
}

/** Byte e bit de um quadradinho do desenho, com linha e coluna contadas de zero. O primeiro é o bit mais alto. */
export function enderecoDoPixel(lin: number, col: number): { readonly endereco: number; readonly mascara: number } {
  const cabe = (n: number) => Number.isInteger(n) && n >= 0 && n < GRADE
  if (!cabe(lin) || !cabe(col)) throw new RangeError(`Quadradinho fora do desenho: ${lin}, ${col}`)
  const n = lin * GRADE + col
  return { endereco: MAPA.desenho[0] + (n >> 3), mascara: 0x80 >> (n & 7) }
}

/** Campo a que um endereço pertence. */
export function campoDe(endereco: number): CampoMemoria {
  posicaoDe(endereco)
  for (const campo of Object.keys(MAPA) as CampoMemoria[]) {
    const [inicio, bytes] = MAPA[campo]
    if (endereco >= inicio && endereco < inicio + bytes) return campo
  }
  throw new RangeError(`${NAO_EXISTE}: ${endereco}`)
}
