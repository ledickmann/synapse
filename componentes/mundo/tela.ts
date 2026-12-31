// Canvas fora da página, em células.
import { colorir } from './cores'

/** Canvas novo, com um pixel por célula. */
export function criarTela(w: number, h: number): HTMLCanvasElement {
  const tela = document.createElement('canvas')
  tela.width = w
  tela.height = h
  return tela
}

/** Canvas com um desenho de células já nas cores dele. */
export function revelar(celulas: Uint8Array, w: number, h: number, cores: Uint32Array): HTMLCanvasElement {
  const tela = criarTela(w, h)
  const pixels = new ImageData(w, h)
  colorir(celulas, cores, new Uint32Array(pixels.data.buffer))
  tela.getContext('2d')?.putImageData(pixels, 0, 0)
  return tela
}
