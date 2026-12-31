// Área mexida de um quadro: só ela é limpa e enviada para a tela.

/** Retângulo que cresce a cada desenho, com `x1` e `y1` do lado de fora. */
export type Mancha = { x0: number; y0: number; x1: number; y1: number }

export const criarMancha = (): Mancha => ({
  x0: Number.POSITIVE_INFINITY,
  y0: Number.POSITIVE_INFINITY,
  x1: Number.NEGATIVE_INFINITY,
  y1: Number.NEGATIVE_INFINITY,
})

/** Faz a mancha cobrir também este retângulo. */
export function manchar(mancha: Mancha, x0: number, y0: number, x1: number, y1: number): void {
  if (x0 < mancha.x0) mancha.x0 = x0
  if (y0 < mancha.y0) mancha.y0 = y0
  if (x1 > mancha.x1) mancha.x1 = x1
  if (y1 > mancha.y1) mancha.y1 = y1
}

/** A mancha recortada num quadro de `w` por `h`, como canto e tamanho, ou `null` se nada foi pintado. */
export function recortarMancha({ x0, y0, x1, y1 }: Mancha, w: number, h: number) {
  const [x, y] = [Math.max(0, Math.floor(x0)), Math.max(0, Math.floor(y0))]
  const [largura, altura] = [Math.min(w, Math.ceil(x1)) - x, Math.min(h, Math.ceil(y1)) - y]
  return largura > 0 && altura > 0 ? { x, y, w: largura, h: altura } : null
}
