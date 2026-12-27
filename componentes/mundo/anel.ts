// Recorta um canvas pelo anel da entrada: fora dele ainda se vê a página calma.
import { empacotar } from './cores'
import { linhaDoAnel, type Anel } from './entrada'
import type { Quadro } from './recortes'
import { criarTela } from './tela'

type Rgb = Parameters<typeof empacotar>[0]

const OPACO = 0xff000000

/** Anel na tela, em pixels CSS. */
export type AnelNaTela = Anel

/** Cada canvas tem o seu recortador, com os buffers do tamanho dele. `luz` é a cor do fio na borda do anel. */
export function criarRecortador(luz: Rgb | null) {
  const mascara = criarTela(1, 1)
  const fio = criarTela(1, 1)
  const ctxMascara = mascara.getContext('2d')
  const ctxFio = fio.getContext('2d')
  let linha = new Uint8Array(0)
  let pixels = new ImageData(1, 1)
  let brilho = new ImageData(1, 1)

  return (ctx: CanvasRenderingContext2D, { x, y, w, h, k }: Quadro, anel: AnelNaTela) => {
    if (!ctxMascara || !ctxFio) return
    if (pixels.width !== w || pixels.height !== h) {
      linha = new Uint8Array(w)
      pixels = new ImageData(w, h)
      brilho = new ImageData(w, h)
      for (const tela of [mascara, fio]) {
        tela.width = w
        tela.height = h
      }
    }
    const [dentro, borda] = [new Uint32Array(pixels.data.buffer), new Uint32Array(brilho.data.buffer)]
    const cor = luz ? empacotar(luz) : 0
    const noQuadro = { x: (anel.x - x) / k, y: (anel.y - y) / k, raio: anel.raio / k }
    dentro.fill(0)
    borda.fill(0)
    for (let j = 0; j < h; j++) {
      const { de, ate } = linhaDoAnel(linha, j, noQuadro)
      const comeco = j * w
      const copiar = (inicio: number, fim: number) => {
        for (let i = inicio; i < fim; i++) {
          const valor = linha[i] ?? 0
          if (valor === 0) continue
          dentro[comeco + i] = OPACO
          if (valor === 2) borda[comeco + i] = cor
        }
      }
      dentro.fill(OPACO, comeco + de, comeco + ate)
      copiar(0, de)
      copiar(ate, w)
    }
    ctxMascara.putImageData(pixels, 0, 0)
    ctx.globalCompositeOperation = 'destination-in'
    ctx.drawImage(mascara, 0, 0)
    ctx.globalCompositeOperation = 'source-over'
    if (cor === 0) return
    ctxFio.putImageData(brilho, 0, 0)
    ctx.drawImage(fio, 0, 0)
  }
}
