// Renderizadores puros, contratos de quadro e gerador de chuva de sinapses das passagens do Lote 4 (P-01 a P-04).
// Zero dependência de DOM, zero literais de cor (G26), determinístico e tolerante a entradas degeneradas.

import { aleatorioSemente, bayerPassa, porPixel, somarBrilho, somarLuz, type QuadroDual } from './buffer'
import type { FaiscaNebulosa } from './nebulosa'
import type { PaletaPixel, Rgb } from './paleta'
import { curvaAcao, janelasDeDuracoes, limitar01 } from './tempo'

/** Identificadores das 4 passagens vencedoras do Lote 4. */
export type IdPassagemLote4 = 'P-01' | 'P-02' | 'P-03' | 'P-04'

/** Contrato mecânico de uma passagem vencedora do Lote 4. */
export type ContratoPassagem = {
  readonly id: IdPassagemLote4
  readonly largura: number
  readonly altura: number
  readonly fasesMs: {
    readonly subida: number
    readonly pico: number
    readonly pausa: number
    readonly queda: number
  }
  readonly loop: 'one-shot'
  readonly fps: number
}

/** Contratos aprovados no Portão A do Lote 4 (`P-01=A, P-02=A, P-03=A, P-04=A`). */
export const CONTRATOS_PASSAGENS_LOTE4: Readonly<Record<IdPassagemLote4, ContratoPassagem>> = {
  'P-01': {
    id: 'P-01',
    largura: 64,
    altura: 12,
    fasesMs: { subida: 160, pico: 340, pausa: 120, queda: 320 },
    loop: 'one-shot',
    fps: 12,
  },
  'P-02': {
    id: 'P-02',
    largura: 64,
    altura: 28,
    fasesMs: { subida: 200, pico: 260, pausa: 140, queda: 420 },
    loop: 'one-shot',
    fps: 12,
  },
  'P-03': {
    id: 'P-03',
    largura: 72,
    altura: 22,
    fasesMs: { subida: 160, pico: 240, pausa: 180, queda: 320 },
    loop: 'one-shot',
    fps: 12,
  },
  'P-04': {
    id: 'P-04',
    largura: 64,
    altura: 36,
    fasesMs: { subida: 180, pico: 240, pausa: 140, queda: 360 },
    loop: 'one-shot',
    fps: 12,
  },
}

const JANELAS_P01 = janelasDeDuracoes(CONTRATOS_PASSAGENS_LOTE4['P-01'].fasesMs)
const JANELAS_P02 = janelasDeDuracoes(CONTRATOS_PASSAGENS_LOTE4['P-02'].fasesMs)
const JANELAS_P03 = janelasDeDuracoes(CONTRATOS_PASSAGENS_LOTE4['P-03'].fasesMs)
const JANELAS_P04 = janelasDeDuracoes(CONTRATOS_PASSAGENS_LOTE4['P-04'].fasesMs)

/** Seleciona a dupla cromática (principal e destaque) do céu para cada seção da página (`P-04=A`). */
function coresDaSecao(secao: string, paleta: PaletaPixel): readonly [Rgb, Rgb] {
  switch (secao) {
    case 'servicos':
      return [paleta.azul, paleta.estrela]
    case 'trabalhos':
      return [paleta.dourado, paleta.azul]
    case 'quem':
      return [paleta.rosa, paleta.azul]
    case 'perguntas':
      return [paleta.azul, paleta.dourado]
    case 'contato':
      return [paleta.pessego, paleta.dourado]
    default:
      return [paleta.acento, paleta.dourado]
  }
}

function sementeDaSecao(secao: string): number {
  let h = 2166136261
  for (let i = 0; i < secao.length; i++) {
    h = Math.imul(h ^ secao.charCodeAt(i), 16777619) >>> 0
  }
  return h || 1337
}

/**
 * Gera uma chuva curta determinística de 10 sinapses (`FaiscaNebulosa`) na faixa de céu visível
 * ao entrar em `secao` durante a rolagem (`P-04=A`).
 * - Distribui as faíscas principalmente na parte superior e nas margens para aparecer tanto no celular
 *   quanto no desktop, sem nunca repintar `gerarNebulosaBase`.
 */
export function gerarChuvaSinapsesSecao(
  colunas: number,
  linhas: number,
  secao: string,
  paleta: PaletaPixel,
): readonly FaiscaNebulosa[] {
  if (!Number.isFinite(colunas) || !Number.isFinite(linhas)) return []
  const w = Math.floor(colunas)
  const h = Math.floor(linhas)
  if (w < 4 || h < 4) return []

  const [corPrincipal, corDestaque] = coresDaSecao(secao, paleta)
  const rng = aleatorioSemente(sementeDaSecao(secao))
  const tetoCeu = Math.max(2, Math.floor(h * 0.64))
  const total = 10
  const saida: FaiscaNebulosa[] = []

  for (let k = 0; k < total; k++) {
    const margem = k % 3 !== 0
    const faixaX = margem
      ? k % 2 === 0
        ? rng() * Math.max(1, w * 0.24)
        : w - 1 - rng() * Math.max(1, w * 0.24)
      : rng() * (w - 2) + 1
    const c = Math.max(1, Math.min(w - 2, Math.floor(faixaX)))
    const l = Math.max(1, Math.min(tetoCeu - 1, Math.floor(1 + rng() * (tetoCeu - 1))))
    const vida = Number((0.68 + (k / total) * 0.32).toFixed(3))
    saida.push({ c, l, vida, cor: k % 3 === 0 ? corDestaque : corPrincipal })
  }
  return saida
}

function porPixelSeguro(
  f: QuadroDual,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  x: number,
  y: number,
  cor: Rgb,
): void {
  const rx = Math.round(x)
  const ry = Math.round(y)
  if (rx < x0 || rx > x1 || ry < y0 || ry > y1) return
  porPixel(f, rx, ry, cor)
}

function somarLuzSeguro(
  f: QuadroDual,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  x: number,
  y: number,
  cor: Rgb,
  forca: number,
): void {
  const rx = Math.round(x)
  const ry = Math.round(y)
  if (rx < x0 || rx > x1 || ry < y0 || ry > y1) return
  somarLuz(f, rx, ry, cor, forca)
}

function desenharCruz(
  f: QuadroDual,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  cx: number,
  cy: number,
  cor: Rgb,
  estrela: Rgb,
  raio: number,
  forca: number,
): void {
  if (forca <= 0.05) return
  porPixelSeguro(f, x0, y0, x1, y1, cx, cy, estrela)
  for (let d = 1; d <= raio; d++) {
    const peso = forca * (1.2 - d * 0.25)
    if (bayerPassa(cx + d, cy, peso)) porPixelSeguro(f, x0, y0, x1, y1, cx + d, cy, cor)
    if (bayerPassa(cx - d, cy, peso)) porPixelSeguro(f, x0, y0, x1, y1, cx - d, cy, cor)
    if (bayerPassa(cx, cy + d, peso)) porPixelSeguro(f, x0, y0, x1, y1, cx, cy + d, cor)
    if (bayerPassa(cx, cy - d, peso)) porPixelSeguro(f, x0, y0, x1, y1, cx, cy - d, cor)
  }
  somarBrilho(f, cx, cy, Math.min(2, raio + 0.5), cor, forca * 0.45)
}

/**
 * Renderizador determinístico unificado das 4 passagens vencedoras do Lote 4 (`P-01`..`P-04`)
 * usado na folha de contato (`passagens-secoes.png`) e nos testes unitários (`tests/pixel.spec.ts`).
 */
export function desenharPassagemLote4(
  id: IdPassagemLote4,
  f: QuadroDual,
  ox: number,
  oy: number,
  pBruto: number,
  paleta: PaletaPixel,
  semente = 1337,
): void {
  if (!Number.isFinite(ox) || !Number.isFinite(oy)) return
  const { largura: w, altura: h } = CONTRATOS_PASSAGENS_LOTE4[id]
  const bx = Math.round(ox)
  const by = Math.round(oy)
  const x1 = bx + w - 1
  const y1 = by + h - 1
  const p = limitar01(Number.isFinite(pBruto) ? pBruto : 0)
  const repouso = p <= 0 || p >= 1

  if (id === 'P-01') {
    const acao = curvaAcao(p, JANELAS_P01)
    for (let x = 0; x < w; x += 2) {
      if (x % 4 === 0) porPixelSeguro(f, bx, by, x1, y1, bx + x, by + 1, paleta.ceu)
      if (x % 4 === 2) porPixelSeguro(f, bx, by, x1, y1, bx + x, by + 3, paleta.ceu)
      porPixelSeguro(f, bx, by, x1, y1, bx + x, by + 5, x % 4 === 0 ? paleta.azul : paleta.ceu)
      porPixelSeguro(f, bx, by, x1, y1, bx + x + 1, by + 7, x % 4 === 2 ? paleta.azul : paleta.ceu)
      if (x % 4 === 0) porPixelSeguro(f, bx, by, x1, y1, bx + x, by + 9, paleta.ceu)
      if (x % 4 === 2) porPixelSeguro(f, bx, by, x1, y1, bx + x, by + 10, paleta.ceu)
    }
    if (repouso) return
    const xFrente = Math.round(4 + p * (w - 9))
    const inten = acao.emPico || acao.emHitStop ? 1 : acao.forca
    for (let dx = -10; dx <= 3; dx++) {
      const rx = xFrente + dx
      if (rx < 0 || rx >= w) continue
      const peso = dx >= 0 ? 1 - dx / 4 : Math.max(0, 1 + dx / 11)
      const forca = peso * inten
      if (forca <= 0.08) continue
      const cor = dx >= -1 && dx <= 1 ? paleta.estrela : dx >= -5 ? paleta.dourado : paleta.azul
      if (bayerPassa(rx, 5, forca * 1.35)) {
        porPixelSeguro(f, bx, by, x1, y1, bx + rx, by + 5, cor)
        porPixelSeguro(f, bx, by, x1, y1, bx + rx, by + 6, dx >= -2 ? paleta.dourado : paleta.azul)
        somarLuzSeguro(f, bx, by, x1, y1, bx + rx, by + 5, cor, 0.72 * forca)
      }
    }
    return
  }

  if (id === 'P-02') {
    const acao = curvaAcao(p, JANELAS_P02)
    for (let x = 0; x < w; x++) {
      const dente = (x >> 2) % 2 === 0 ? 16 : 19
      for (let y = dente; y <= 26; y++) {
        const cor =
          y === dente
            ? !repouso && (acao.emPico || acao.emHitStop) && x % 4 < 2
              ? paleta.dourado
              : paleta.acento
            : y < 25
              ? paleta.brasa
              : paleta.ferrugem
        porPixelSeguro(f, bx, by, x1, y1, bx + x, by + y, cor)
      }
    }
    if (repouso) return
    const rng = aleatorioSemente(Number.isFinite(semente) ? Math.floor(semente) : 1337)
    const inten = acao.emPico || acao.emHitStop ? 1 : acao.forca
    for (let k = 0; k < 10; k++) {
      const bxBase = Math.floor(4 + rng() * (w - 8))
      const atraso = rng() * 0.25
      const t = Math.max(0, Math.min(1, (p - atraso) / Math.max(0.1, 1 - atraso)))
      if (t <= 0 || t >= 0.96) continue
      const px = bx + bxBase + Math.round(Math.sin(t * Math.PI * 2 + k) * 1.2)
      const py = by + 15 - Math.round(t * 14)
      if (!bayerPassa(px, py, (1 - t * 0.7) * inten * 1.4)) continue
      const cor = t < 0.3 ? paleta.estrela : t < 0.65 ? paleta.dourado : paleta.acento
      porPixelSeguro(f, bx, by, x1, y1, px, py, cor)
      somarLuzSeguro(f, bx, by, x1, y1, px, py, cor, 0.55 * (1 - t) * inten)
    }
    return
  }

  if (id === 'P-03') {
    const acao = curvaAcao(p, JANELAS_P03)
    for (let letra = 0; letra < 8; letra++) {
      const lx = 4 + letra * 7
      for (let y = 6; y <= 14; y++) {
        for (let dx = 0; dx < 5; dx++) {
          if ((dx === 2 && y >= 8 && y <= 12 && letra % 2 === 0) || (dx === 1 && y >= 10 && letra % 3 === 1)) continue
          porPixelSeguro(f, bx, by, x1, y1, bx + lx + dx, by + y, paleta.texto)
        }
      }
    }
    porPixelSeguro(f, bx, by, x1, y1, bx + 65, by + 19, p >= 0.5 ? paleta.dourado : paleta.azul)
    porPixelSeguro(f, bx, by, x1, y1, bx + 66, by + 19, p >= 0.5 ? paleta.dourado : paleta.azul)
    if (p <= 0) return
    const degraus = Math.min(6, Math.max(1, Math.ceil(Math.min(1, p / Math.max(0.01, JANELAS_P03.pico)) * 6)))
    const xFim = Math.round(4 + (degraus / 6) * 61)
    for (let x = 4; x <= xFim; x++) {
      const ponta = !repouso && x >= xFim - 4
      const cor = repouso ? paleta.acento : ponta ? paleta.estrela : paleta.dourado
      porPixelSeguro(f, bx, by, x1, y1, bx + x, by + 18, cor)
      if (!repouso && ponta) somarLuzSeguro(f, bx, by, x1, y1, bx + x, by + 18, paleta.dourado, 0.72 * acao.forca)
    }
    if (!repouso && (acao.emPico || acao.emHitStop)) {
      desenharCruz(f, bx, by, x1, y1, bx + 65, by + 17, paleta.dourado, paleta.estrela, 2, 0.9)
    }
    return
  }

  // P-04: chuva curta de sinapses sobre o céu da nebulosa sem repintar a crista base.
  const acao = curvaAcao(p, JANELAS_P04)
  for (const [sx, sy] of [
    [9, 5],
    [22, 8],
    [39, 4],
    [53, 10],
    [15, 16],
    [47, 17],
  ] as const) {
    porPixelSeguro(f, bx, by, x1, y1, bx + sx, by + sy, paleta.estrela)
  }
  for (let x = 0; x < w; x++) {
    const topo = 26 + Math.round(Math.sin(x * 0.14) * 2 + Math.cos(x * 0.31))
    for (let y = topo; y < h; y++) {
      const cor =
        y === topo ? paleta.pessego : y < topo + 3 ? paleta.acento : y < h - 2 ? paleta.brasa : paleta.ferrugem
      porPixelSeguro(f, bx, by, x1, y1, bx + x, by + y, cor)
    }
  }
  if (repouso) return
  const rng = aleatorioSemente(Number.isFinite(semente) ? Math.floor(semente) : 1337)
  const intenGlobal = acao.emPico || acao.emHitStop ? 1 : acao.forca
  for (let k = 0; k < 10; k++) {
    const cx = Math.floor(4 + rng() * (w - 8))
    const cy = Math.floor(3 + rng() * 18)
    const atraso = (k / 10) * 0.35
    const t = Math.max(0, Math.min(1, (p - atraso) / Math.max(0.15, 1 - atraso)))
    if (t <= 0 || t >= 0.96) continue
    const vida = 1 - t
    const cor = k % 3 === 0 ? paleta.dourado : paleta.azul
    if (t < 0.45) {
      desenharCruz(f, bx, by, x1, y1, bx + cx, by + cy, cor, paleta.estrela, 2, vida * intenGlobal)
    } else {
      for (const [dx, dy] of [
        [-2, 0],
        [2, 0],
        [0, -2],
        [0, 2],
      ] as const) {
        if (bayerPassa(cx + dx, cy + dy, vida * 1.4)) {
          porPixelSeguro(f, bx, by, x1, y1, bx + cx + dx, by + cy + dy, cor)
          somarLuzSeguro(f, bx, by, x1, y1, bx + cx + dx, by + cy + dy, cor, 0.55 * vida)
        }
      }
    }
  }
}
