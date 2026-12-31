// Peças de obra que mais de uma cena usa: prancha, corda e roldana.
import { misturarRgb } from '../../pixel/paleta'
import type { Pincel } from '../pincel'

/** Prancha de madeira, com o canto em `x`, `y`. */
export function desenharPrancha(p: Pincel, x: number, y: number, largura: number): void {
  const { fundoBaixo, pessego, brasa, ferrugem } = p.paleta
  p.caixa(x - 1, y - 1, largura + 2, 6, fundoBaixo)
  p.caixa(x, y, largura, 4, misturarRgb(brasa, ferrugem, 0.35))
  p.caixa(x, y, largura, 1, pessego)
  p.caixa(x, y + 3, largura, 1, ferrugem)
  for (let i = 7; i < largura - 3; i += 12) p.caixa(x + i, y + 1, 1, 2, ferrugem)
}

/** Corda na vertical. */
export function desenharCorda(p: Pincel, x: number, de: number, ate: number): void {
  const { fundoBaixo, dourado, brasa } = p.paleta
  const escura = misturarRgb(dourado, brasa, 0.5)
  p.caixa(x - 1, de, 3, ate - de, fundoBaixo, 0.75)
  for (let y = Math.round(de); y < ate; y++) p.ponto(x, y, (y >> 1) % 2 === 0 ? escura : dourado)
}

const RAIOS = [
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
] as const

/** Roldana com o meio em `x`, `y`. `giro` conta oitavos de volta. */
export function desenharRoldana(p: Pincel, x: number, y: number, giro: number): void {
  const { fundoBaixo, estrela, poeira, linha, dourado } = p.paleta
  for (let b = -4; b <= 4; b++) {
    for (let a = -4; a <= 4; a++) {
      const longe = a * a + b * b
      if (longe > 20) continue
      p.ponto(x + a, y + b, longe > 13 ? fundoBaixo : longe > 6 ? (a + b < 0 ? estrela : poeira) : linha)
    }
  }
  const [dx, dy] = RAIOS[((Math.floor(giro) % 4) + 4) % 4] ?? RAIOS[0]
  for (const lado of [-1, 0, 1]) p.ponto(x + dx * lado, y + dy * lado, dourado)
}
