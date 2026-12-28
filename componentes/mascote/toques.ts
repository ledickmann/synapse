// Como se lê o toque num Dendê: um, dois ou cinco seguidos, e quanto de carga ele juntou. Só contas.

/** Depois disto segurando, um bloco começa a crescer; aos `CARGA_CHEIA_MS`, ele para. */
export const SEGURAR_MS = 400
export const CARGA_CHEIA_MS = 1600
const DOIS_TOQUES_MS = 300
/** Folga entre um toque e outro para ainda contarem como seguidos. */
const SEGUIDOS_MS = 500
const TOQUES_DA_CADEIA = 5
const LADO_DA_CARGA = { menor: 3, maior: 13 } as const

export type Toque = 'dende' | 'repetir' | 'cadeia'

/** Conta os toques seguidos no mesmo Dendê e diz o que cada um pede. */
export function criarContador() {
  let quem = -1
  let ultimoMs = Number.NEGATIVE_INFINITY
  let seguidos = 0
  return (indice: number, agoraMs: number): Toque => {
    const intervalo = agoraMs - ultimoMs
    seguidos = indice === quem && intervalo <= SEGUIDOS_MS ? seguidos + 1 : 1
    quem = indice
    ultimoMs = agoraMs
    if (seguidos === TOQUES_DA_CADEIA) {
      seguidos = 0
      return 'cadeia'
    }
    return seguidos === 2 && intervalo <= DOIS_TOQUES_MS ? 'repetir' : 'dende'
  }
}

/** De 0 a 1, quanto o bloco já cresceu, `seguroMs` depois de o dedo encostar. */
export const forcaDaCarga = (seguroMs: number) =>
  Math.min(1, Math.max(0, (seguroMs - SEGURAR_MS) / (CARGA_CHEIA_MS - SEGURAR_MS)))

/** Lado do bloco, em células: cresce de duas em duas, para o meio não sair do lugar. */
export const ladoDaCarga = (forca: number) =>
  LADO_DA_CARGA.menor + 2 * Math.round((forca * (LADO_DA_CARGA.maior - LADO_DA_CARGA.menor)) / 2)
