// Ponte pura entre o catálogo declarativo `lib/sprites/` e o motor 32-bit `QuadroDual` (Canvas 2D).
// Permite reutilizar qualquer `SpritePixel` em cenas canvas e nas folhas de contato PNG (Node puro).

import type { SpritePixel, TokenCorSprite } from '@/lib/sprites/tipos'
import { porPixel, somarLuz, type QuadroDual } from './buffer'
import type { PaletaPixel, Rgb } from './paleta'

/** Opções de projeção de um `SpritePixel` sobre `QuadroDual`. */
export type OpcoesSpriteQuadro = {
  readonly quadro?: number
  readonly escala?: number
  readonly flipX?: boolean
  readonly corAtual?: Rgb
  readonly emissivos?: readonly string[]
  readonly forcaLuz?: number
}

function resolverTokenNoQuadro(token: TokenCorSprite, paleta: PaletaPixel, corAtual: Rgb): Rgb {
  if (token === 'current') return corAtual
  return paleta.rgb[token]
}

/**
 * Desenha um `SpritePixel` diretamente em `QuadroDual` na posição `(ox, oy)` com escala inteira,
 * suporte opcional a espelhamento horizontal e pixels emissivos no plano aditivo `lit`.
 */
export function desenharSpriteNoQuadro(
  f: QuadroDual,
  sprite: SpritePixel,
  ox: number,
  oy: number,
  paleta: PaletaPixel,
  opcoes?: OpcoesSpriteQuadro,
): void {
  if (!Number.isFinite(ox) || !Number.isFinite(oy)) return
  const totalQuadros = sprite.quadros.length
  if (totalQuadros === 0) return

  const idxQuadro =
    opcoes?.quadro !== undefined && Number.isFinite(opcoes.quadro)
      ? Math.abs(Math.trunc(opcoes.quadro)) % totalQuadros
      : 0
  const grade = sprite.quadros[idxQuadro]
  if (grade === undefined) return

  const escala =
    opcoes?.escala !== undefined && Number.isFinite(opcoes.escala) ? Math.max(1, Math.floor(opcoes.escala)) : 1
  const flipX = opcoes?.flipX === true
  const corAtual = opcoes?.corAtual ?? paleta.texto
  const emissivos = opcoes?.emissivos !== undefined ? new Set(opcoes.emissivos) : null
  const forcaLuz =
    opcoes?.forcaLuz !== undefined && Number.isFinite(opcoes.forcaLuz) ? Math.max(0, opcoes.forcaLuz) : 0.45
  const baseX = Math.round(ox)
  const baseY = Math.round(oy)

  for (let y = 0; y < grade.length; y++) {
    const linha = grade[y]
    if (linha === undefined) continue
    for (let x = 0; x < linha.length; x++) {
      const ch = linha[x]
      if (ch === undefined || ch === '.') continue
      const token = sprite.paleta[ch]
      if (token === undefined) continue
      const rgb = resolverTokenNoQuadro(token, paleta, corAtual)
      const lx = flipX ? sprite.largura - 1 - x : x
      const emissor = emissivos !== null && emissivos.has(ch)

      for (let sy = 0; sy < escala; sy++) {
        for (let sx = 0; sx < escala; sx++) {
          const px = baseX + lx * escala + sx
          const py = baseY + y * escala + sy
          porPixel(f, px, py, rgb)
          if (emissor) somarLuz(f, px, py, rgb, forcaLuz)
        }
      }
    }
  }
}
