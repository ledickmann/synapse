// O mundo nasce do ponto tocado: um anel cresce dali e mostra o que já está pronto atrás dele.
import { easeInOutQuad } from '../pixel/tempo'
import { limiarBayer } from './ruido'

/** Do clique ao fim do anel. Sobra tempo até o prazo porque o último quadro atrasa numa máquina ocupada. */
export const DURACAO_ENTRADA_MS = 1000
/** Num aparelho lento, o mundo fica pronto tarde: o anel ainda leva pelo menos isto. */
export const ANEL_MINIMO_MS = 600
/** Células em que a borda do anel se desfaz. */
export const BORDA_DO_ANEL = 10

/** Parte de fora da borda que brilha. */
const FIO_DE_LUZ = 0.55

/** Anel em células, a partir do canto do canvas em que é desenhado. */
export type Anel = { readonly x: number; readonly y: number; readonly raio: number }

/** Raio do anel em `p` de 0 a 1. No fim ele já passou, com a borda e tudo, do canto mais longe. */
export function raioDaEntrada(p: number, ateOCanto: number): number {
  return easeInOutQuad(Math.min(1, Math.max(0, p))) * (ateOCanto + BORDA_DO_ANEL + 2)
}

/** Quanto falta do canto mais longe até o ponto de onde o anel sai. */
export function distanciaAteOCanto(w: number, h: number, x: number, y: number): number {
  return Math.hypot(Math.max(x, w - x), Math.max(y, h - y))
}

/** Trecho cheio do anel numa linha, de `de` até antes de `ate`. */
export type Miolo = { readonly de: number; readonly ate: number }

/**
 * Pinta uma linha do anel: 0 onde ele não chegou, 1 onde já passou e 2 no fio de luz da borda, em Bayer. Devolve o
 * trecho cheio, para quem copia a linha não olhar célula por célula.
 */
export function linhaDoAnel(linha: Uint8Array, y: number, { x: cx, y: cy, raio }: Anel): Miolo {
  linha.fill(0)
  const dy = y + 0.5 - cy
  const metade = (r: number) => (r > Math.abs(dy) ? Math.sqrt(r * r - dy * dy) : 0)
  const naLinha = (x: number) => Math.min(linha.length, Math.max(0, x))
  const fora = metade(raio)
  if (fora === 0) return { de: 0, ate: 0 }
  const miolo = metade(raio - BORDA_DO_ANEL)
  const de = naLinha(Math.ceil(cx - miolo))
  const ate = Math.max(de, naLinha(Math.floor(cx + miolo)))
  linha.fill(1, de, ate)
  const pontilhar = (inicio: number, fim: number) => {
    for (let x = inicio; x < fim; x++) {
      const perto = (raio - Math.hypot(x + 0.5 - cx, dy)) / BORDA_DO_ANEL
      if (perto > limiarBayer(x, y)) linha[x] = perto < FIO_DE_LUZ ? 2 : 1
    }
  }
  pontilhar(naLinha(Math.floor(cx - fora)), de)
  pontilhar(ate, naLinha(Math.ceil(cx + fora)))
  return { de, ate }
}
