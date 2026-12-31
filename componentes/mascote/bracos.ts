// Braço articulado do Dendê: ombro, cotovelo e mão, em células a partir do canto do corpo dele.
import type { PaletaPixel, Rgb } from '../pixel/paleta'
import { misturarRgb } from '../pixel/paleta'
import type { TonsDende } from './cores'

export type Ponto = readonly [x: number, y: number]

/** Onde cada braço sai do corpo. */
export const OMBRO_D: Ponto = [23, 21]
export const OMBRO_E: Ponto = [2, 21]

/** Célula de um desenho, com a cor dela. */
export type Celula = { readonly x: number; readonly y: number; readonly cor: Rgb }

const chave = (x: number, y: number) => `${x},${y}`

/** Células de uma reta, de ponta a ponta. */
export function tracarReta([ax, ay]: Ponto, [bx, by]: Ponto): readonly Ponto[] {
  if (![ax, ay, bx, by].every(Number.isFinite)) return []
  let [x, y] = [Math.round(ax), Math.round(ay)]
  const [fimX, fimY] = [Math.round(bx), Math.round(by)]
  const dx = Math.abs(fimX - x)
  const dy = -Math.abs(fimY - y)
  let erro = dx + dy
  const pontos: Ponto[] = [[x, y]]
  while (x !== fimX || y !== fimY) {
    const dobro = 2 * erro
    if (dobro >= dy) {
      erro += dy
      x += x < fimX ? 1 : -1
    }
    if (dobro <= dx) {
      erro += dx
      y += y < fimY ? 1 : -1
    }
    pontos.push([x, y])
  }
  return pontos
}

/** Cotovelo de quem estica o braço até `mao`: um pouco para fora do corpo e para baixo. */
export function cotoveloPara([x, y]: Ponto): Ponto {
  return [Math.max(25, (x + 25) / 2), (y + 21) / 2 + 1.5]
}

/** Células do braço, com duas de grossura e a mão de 3×3 na ponta, iluminadas de cima e da esquerda. */
export function celulasDoBraco(
  pontos: readonly Ponto[],
  { body, shadow, estrela, fundo }: TonsDende,
  { fundoBaixo }: PaletaPixel,
): readonly Celula[] {
  const cheias = new Map<string, Ponto>()
  const por = (x: number, y: number) => cheias.set(chave(x, y), [x, y])
  pontos.slice(1).forEach((ponto, i) => {
    const antes = pontos[i] ?? ponto
    const emPe = Math.abs(ponto[1] - antes[1]) > Math.abs(ponto[0] - antes[0])
    for (const [x, y] of tracarReta(antes, ponto)) {
      por(x, y)
      if (emPe) por(x + 1, y)
      else por(x, y + 1)
    }
  })
  const mao = pontos.at(-1)
  if (mao) {
    const [mx, my] = [Math.round(mao[0]), Math.round(mao[1])]
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) por(mx + a, my + b)
  }
  const escuro = misturarRgb(shadow, fundo === fundoBaixo ? fundo : fundoBaixo, 0.25)
  const meio = misturarRgb(body, escuro, 0.32)
  const claro = misturarRgb(body, estrela, 0.5)
  const tem = (x: number, y: number) => cheias.has(chave(x, y))
  return [...cheias.values()].map(([x, y]) => {
    const cor = !tem(x, y - 1) || !tem(x - 1, y) ? claro : tem(x, y + 1) ? meio : escuro
    return { x, y, cor }
  })
}

/** Vizinhas de fora de um desenho: o contorno dele. */
export function contornar(celulas: readonly Celula[]): readonly Ponto[] {
  const vistas = new Set(celulas.map(({ x, y }) => chave(x, y)))
  const fora: Ponto[] = []
  for (const { x, y } of celulas) {
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const vizinha = chave(x + a, y + b)
      if (vistas.has(vizinha)) continue
      vistas.add(vizinha)
      fora.push([x + a, y + b])
    }
  }
  return fora
}
