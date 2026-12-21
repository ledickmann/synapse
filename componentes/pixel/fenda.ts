// Renderizador puro 32-bit da Fenda de Prisma (vencedora R-02=A — Lâmina Facetada) sobre QuadroDual (120x90 — 4:3).
// Sem dependência de DOM ou React: testável direto no Node (tests/pixel.spec.ts).
// Todas as cores vêm de `PaletaPixel` lida em runtime de `app/tokens.css` (G26).

import { bayerPassa, limparQuadro, porPixel, somarBrilho, somarLuz, type QuadroDual } from './buffer'
import { criarRampaPixel, type PaletaPixel, type Rgb } from './paleta'

/** Largura lógica 32-bit da Fenda de Prisma (razão exata 4:3 com as prévias 1200x900). */
export const LARGURA_FENDA = 120
/** Altura lógica 32-bit da Fenda de Prisma (razão exata 4:3 com as prévias 1200x900). */
export const ALTURA_FENDA = 90

/** Cores de categoria aceitas pela Fenda de Prisma (mapeadas em runtime via PaletaPixel). */
export type CorFendaPrisma = 'azul' | 'dourado' | 'pessego'

/** Parâmetros normalizados de um quadro da Fenda de Prisma. */
export type EstadoFendaPrisma = {
  readonly cor: CorFendaPrisma
  /** Posição horizontal normalizada do foco prismático (`-0.25..1.25`). */
  readonly progressoX: number
  /** Posição vertical normalizada do foco prismático (`0..1`). */
  readonly progressoY: number
  /** Intensidade global do efeito (`0..1`). Valores <= 0.01 limpam o quadro. */
  readonly intensidade: number
  /** Relógio em ms para cintilação discreta em steps(1) das centelhas cristalinas. */
  readonly tempoMs: number
}

function limitar(valor: number, min: number, max: number): number {
  if (!Number.isFinite(valor)) return min
  return Math.min(max, Math.max(min, valor))
}

type CoresFenda = {
  readonly principal: Rgb
  readonly dispersaoEsq: Rgb
  readonly dispersaoDir: Rgb
}

function coresDaCategoria(paleta: PaletaPixel, cor: CorFendaPrisma): CoresFenda {
  switch (cor) {
    case 'azul':
      return {
        principal: paleta.azul,
        dispersaoEsq: paleta.ceu,
        dispersaoDir: paleta.dourado,
      }
    case 'dourado':
      return {
        principal: paleta.dourado,
        dispersaoEsq: paleta.acento,
        dispersaoDir: paleta.azul,
      }
    case 'pessego':
      return {
        principal: paleta.pessego,
        dispersaoEsq: paleta.rosa,
        dispersaoDir: paleta.dourado,
      }
  }
}

/**
 * Desenha um quadro 32-bit da Fenda de Prisma (Lâmina Facetada, vencedora R-02=A) em `QuadroDual`.
 * Combina lâmina diagonal exata 2:1 (`inclinacao = 0.5`, sem jaggies) com micro-borda de contraste
 * (`rampa.profunda`) para leitura firme sobre prévias claras e escuras, núcleo especular `estrela`,
 * dispersão cromática em 3 degraus Bayer 4x4, duas centelhas discretas em `steps(1)` e cantoneiras 32-bit.
 */
export function desenharFendaPrisma(quadro: QuadroDual, paleta: PaletaPixel, estado: EstadoFendaPrisma): void {
  limparQuadro(quadro, paleta.fundoBaixo, 0)

  const intensidade = limitar(estado.intensidade, 0, 1)
  if (intensidade <= 0.01 || quadro.w < 8 || quadro.h < 6) return

  const pxNorm = limitar(estado.progressoX, -0.35, 1.35)
  const pyNorm = limitar(estado.progressoY, 0, 1)
  const tempoMs = Number.isFinite(estado.tempoMs) ? estado.tempoMs : 0

  const cx = pxNorm * quadro.w
  const cy = pyNorm * quadro.h
  const inclinacao = 0.5
  const cores = coresDaCategoria(paleta, estado.cor)
  const rampa = criarRampaPixel(cores.principal, paleta, { fundo: paleta.fundoBaixo })

  // Lâmina compacta (~metade da largura da banda difusa antiga): mais afiada e mais rápida.
  const raioBanda = Math.max(6, Math.min(10, Math.round(quadro.w * 0.085)))

  for (let y = 1; y < quadro.h - 1; y++) {
    const dyNorm = Math.abs(y - cy) / Math.max(1, quadro.h)
    const envelopeY = Math.max(0.3, 1 - dyNorm * 0.7)
    const centro = Math.round(cx - (y - cy) * inclinacao)

    for (let u = -raioBanda; u <= raioBanda; u++) {
      const x = centro + u
      if (x < 1 || x >= quadro.w - 1) continue
      const dist = Math.abs(u)

      // 1. Micro-borda de contraste (1 px em `rampa.profunda`) garante leitura sobre prévias claras.
      if (dist === raioBanda) {
        if (bayerPassa(x, y, intensidade * envelopeY * 0.78)) {
          porPixel(quadro, x, y, rampa.profunda, Math.round(205 * intensidade))
        }
        continue
      }

      // 2. Núcleo especular estreito (2-3 px sólidos em degraus 2:1 sem jaggies).
      if (dist <= 1) {
        if (bayerPassa(x, y, Math.min(1, intensidade * envelopeY * 1.45))) {
          const cor = u === 0 ? paleta.estrela : rampa.pico
          porPixel(quadro, x, y, cor, Math.round(240 * intensidade))
          somarLuz(quadro, x, y, paleta.estrela, 0.72 * intensidade * envelopeY)
        }
        continue
      }

      // 3. Corpo da cor da categoria (rampa clara -> base).
      const limiteCorpo = Math.max(3, Math.floor(raioBanda * 0.48))
      if (dist <= limiteCorpo) {
        if (bayerPassa(x, y, intensidade * envelopeY * 1.08)) {
          const cor = dist === 2 ? rampa.claro : cores.principal
          porPixel(quadro, x, y, cor, Math.round(210 * intensidade))
          somarLuz(quadro, x, y, cores.principal, 0.5 * intensidade * envelopeY)
        }
        continue
      }

      // 4. Bandas discretas de refração prismática (esquerda/direita) em Bayer 4x4.
      const quedaRef = (1 - (dist - limiteCorpo) / Math.max(1, raioBanda - limiteCorpo)) * intensidade * envelopeY
      if (bayerPassa(x, y, quedaRef * 0.95)) {
        const corRef = u < 0 ? cores.dispersaoEsq : cores.dispersaoDir
        porPixel(quadro, x, y, corRef, Math.round(185 * intensidade))
        somarLuz(quadro, x, y, corRef, 0.42 * quedaRef)
      }
    }
  }

  // Duas centelhas cristalinas em steps(1) ao longo da lâmina.
  const passoCintila = Math.floor(tempoMs / 90)
  for (let k = 0; k < 2; k++) {
    const deslocY = (k === 0 ? -0.25 : 0.24) * quadro.h
    const sy = Math.round(cy + deslocY)
    const sx = Math.round(cx - deslocY * inclinacao)
    if (sx < 4 || sx >= quadro.w - 4 || sy < 4 || sy >= quadro.h - 4) continue

    const acesa = (passoCintila + k) % 2 === 0
    const brilho = intensidade * (acesa ? 1 : 0.55)
    porPixel(quadro, sx, sy, paleta.estrela, Math.round(brilho * 245))
    somarBrilho(quadro, sx, sy, 2.8, cores.principal, brilho * 0.62)
    somarLuz(quadro, sx - 1, sy, paleta.estrela, brilho * 0.58)
    somarLuz(quadro, sx + 1, sy, paleta.estrela, brilho * 0.58)
    somarLuz(quadro, sx, sy - 1, paleta.estrela, brilho * 0.58)
    somarLuz(quadro, sx, sy + 1, paleta.estrela, brilho * 0.58)
  }

  // Cantoneiras 32-bit de enquadramento firme nos 4 cantos (leitura nítida no foco por teclado).
  const compCanto = 6
  const cantos: readonly (readonly [number, number, number, number])[] = [
    [2, 2, 1, 1],
    [quadro.w - 3, 2, -1, 1],
    [2, quadro.h - 3, 1, -1],
    [quadro.w - 3, quadro.h - 3, -1, -1],
  ]
  for (const [bx, by, dx, dy] of cantos) {
    if (bayerPassa(bx, by, intensidade * 1.4)) {
      porPixel(quadro, bx, by, paleta.estrela, Math.round(235 * intensidade))
      somarLuz(quadro, bx, by, paleta.estrela, 0.65 * intensidade)
    }
    for (let i = 1; i < compCanto; i++) {
      const peso = (1 - i / compCanto) * intensidade
      const corBraco = i <= 2 ? rampa.claro : cores.principal
      if (bayerPassa(bx + dx * i, by, peso * 1.25)) {
        porPixel(quadro, bx + dx * i, by, corBraco, Math.round(220 * peso))
        somarLuz(quadro, bx + dx * i, by, cores.principal, 0.48 * peso)
      }
      if (bayerPassa(bx, by + dy * i, peso * 1.25)) {
        porPixel(quadro, bx, by + dy * i, corBraco, Math.round(220 * peso))
        somarLuz(quadro, bx, by + dy * i, cores.principal, 0.48 * peso)
      }
    }
  }
}
