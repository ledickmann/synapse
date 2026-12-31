// O fundo da prévia social: o mesmo mundo do site ligado, em células, com o Dendê do topo e o que voa.
import type { PaletaPixel, Rgb } from '../componentes/pixel/paleta.ts'
import type { QuadroDual } from '../componentes/pixel/buffer.ts'

const { ALVO_MARTELADA, MARTELADA } = await import('../componentes/mascote/acoes-bater.ts')
const { desenharAto } = await import('../componentes/mascote/atos.ts')
const { coresDoNeuronio, esquerdaNaTela, LUGARES, pintarNeuronio, topoNaTela } =
  await import('../componentes/mundo/camadas.ts')
const { coresDoCeu, pintarCeu } = await import('../componentes/mundo/ceu.ts')
const { limiarBayer } = await import('../componentes/mundo/ruido.ts')
const { coresDaSinapse, gotasEm, pintarReceptor, pintarTerminal, rampaQuente, semearGotas } =
  await import('../componentes/mundo/sinapse.ts')
const { criarQuadroVoador, desenharVoador } = await import('../componentes/mundo/voador.ts')
const { criarQuadro, descarregarQuadro, misturarPixel } = await import('../componentes/pixel/buffer.ts')

type Ponto = { readonly x: number; readonly y: number }
type Desenho = { readonly w: number; readonly h: number; readonly celulas: Uint8Array }

export type MundoDaPrevia = { readonly w: number; readonly h: number; readonly rgba: Uint8ClampedArray }

/** Cola um desenho em células, com o canto em `(x0, y0)`. A cor de cada valor vem da tabela que o site usa. */
function colar(quadro: QuadroDual, { w, h, celulas }: Desenho, cores: Uint32Array, x0: number, y0: number): void {
  for (let i = 0; i < w * h; i++) {
    const cor = cores[celulas[i] ?? 0] ?? 0
    const alfa = cor >>> 24
    if (alfa === 0) continue
    const rgb: Rgb = [cor & 255, (cor >> 8) & 255, (cor >> 16) & 255]
    misturarPixel(quadro, x0 + (i % w), y0 + Math.floor(i / w), rgb, alfa)
  }
}

/** Mancha de luz pontilhada, mais densa no meio. */
function pontilhar(quadro: QuadroDual, { x, y }: Ponto, raio: number, forca: number, cor: Rgb): void {
  for (let b = -raio; b <= raio; b++) {
    for (let a = -raio; a <= raio; a++) {
      const valor = Math.max(0, 1 - Math.hypot(a, b) / (raio + 0.5)) ** 2 * forca
      if (valor > limiarBayer(x + a, y + b)) misturarPixel(quadro, x + a, y + b, cor, (0.28 + valor / 2) * 255)
    }
  }
}

/**
 * Pinta `w` por `h` células. O laranja bate a marreta em `canto`, a quina da moldura do texto, e o que voa fica com o
 * corpo em `voador`.
 */
export function pintarMundoDaPrevia(
  paleta: PaletaPixel,
  { w, h, k, bulbo, canto, voador }: Record<'w' | 'h' | 'k', number> & Record<'bulbo' | 'canto' | 'voador', Ponto>,
): MundoDaPrevia {
  const quadro = criarQuadro(w, h)
  colar(quadro, pintarCeu(w, h), coresDoCeu(paleta, false), 0, 0)
  for (const lugar of LUGARES) {
    const camada = pintarNeuronio(lugar)
    colar(quadro, camada, coresDoNeuronio(paleta, false), esquerdaNaTela(camada, w, w * k), topoNaTela(camada, h, 0))
  }

  const cores = coresDaSinapse(paleta, false)
  const receptor = { x: bulbo.x - 12, y: bulbo.y + 98 }
  for (const [peca, { x, y }] of [
    [pintarTerminal(1), bulbo],
    [pintarReceptor(1), receptor],
  ] as const)
    colar(quadro, peca, cores, x - peca.ancoraX, y - peca.ancoraY)
  pontilhar(quadro, { x: receptor.x + 6, y: bulbo.y + 54 }, 34, 0.42, paleta.acento)
  const quente = rampaQuente(paleta)
  for (const { x, y, tom, grande } of gotasEm(4000, semearGotas(58), 36, 40)) {
    const lado = grande ? 2 : 1
    for (let i = 0; i < lado * lado; i++)
      misturarPixel(
        quadro,
        bulbo.x + x + (i % lado),
        bulbo.y + 33 + y + Math.floor(i / lado),
        quente[tom] ?? paleta.dourado,
        255,
      )
  }

  const voo = criarQuadroVoador()
  desenharVoador(voo, paleta, 500, 1)
  const pintado = new Uint8ClampedArray(voo.col.length)
  descarregarQuadro(voo, pintado)
  for (let i = 0; i < voo.w * voo.h; i++) {
    const [r = 0, g = 0, b = 0, alfa = 0] = pintado.subarray(i * 4, i * 4 + 4)
    misturarPixel(quadro, voador.x + (i % voo.w), voador.y + Math.floor(i / voo.w), [r, g, b], alfa)
  }

  desenharAto(quadro, paleta, 'laranja', 'martelar', {
    x: canto.x - ALVO_MARTELADA[0],
    y: canto.y - ALVO_MARTELADA[1],
    tMs: MARTELADA.impactoMs,
    espelhado: false,
  })
  const rgba = new Uint8ClampedArray(w * h * 4)
  descarregarQuadro(quadro, rgba)
  return { w, h, rgba }
}
