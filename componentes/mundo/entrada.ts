// O mundo nasce do ponto tocado: um anel cresce dali e mostra o que já está pronto atrás dele.
import { easeInOutQuad } from '../pixel/tempo'
import { limiarBayer } from './ruido'

/** Do clique ao fim do anel. */
export const DURACAO_ENTRADA_MS = 1150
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

/** Células de uma linha: 0 onde o anel não chegou, 1 onde ele já passou e 2 no fio de luz da borda, em Bayer. */
export function linhaDoAnel(linha: Uint8Array, y: number, { x: cx, y: cy, raio }: Anel): void {
  linha.fill(0)
  const dy = y + 0.5 - cy
  const metade = (r: number) => (r > Math.abs(dy) ? Math.sqrt(r * r - dy * dy) : 0)
  const fora = metade(raio)
  if (fora === 0) return
  const miolo = metade(raio - BORDA_DO_ANEL)
  if (miolo > 0) linha.fill(1, Math.max(0, Math.ceil(cx - miolo)), Math.max(0, Math.floor(cx + miolo)))
  const inicio = Math.max(0, Math.floor(cx - fora))
  const fim = Math.min(linha.length, Math.ceil(cx + fora))
  for (let x = inicio; x < fim; x++) {
    if (linha[x] === 1) continue
    const perto = (raio - Math.hypot(x + 0.5 - cx, dy)) / BORDA_DO_ANEL
    if (perto > limiarBayer(x, y)) linha[x] = perto < FIO_DE_LUZ ? 2 : 1
  }
}
