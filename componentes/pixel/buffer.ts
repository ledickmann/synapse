// Motor puro de renderização pixel art dual-buffer (cor base + luz aditiva) para Canvas 2D.
// Sem dependência de DOM ou React: testável direto no Node (tests/pixel.spec.ts).

import type { Rgb } from './paleta'

/** Quadro dual-buffer com plano de cor RGBA (`col`) e plano de luz aditiva (`lit`), ambos de tamanho `w * h * 4`. */
export type QuadroDual = {
  readonly w: number
  readonly h: number
  readonly col: Uint8ClampedArray
  readonly lit: Uint8ClampedArray
}

/** Matriz de dithering ordenado Bayer 4x4 (valores inteiros únicos de 0 a 15). */
export const MATRIZ_BAYER_4: readonly (readonly [number, number, number, number])[] = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
]

/** Limiar centrado Bayer 4x4 em `(0..1)` (`(celula + 0.5) / 16`), imune a floats e negativos. */
export function limiarBayer(x: number, y: number): number {
  const ix = Number.isFinite(x) ? Math.floor(x) & 3 : 0
  const iy = Number.isFinite(y) ? Math.floor(y) & 3 : 0
  const linha = MATRIZ_BAYER_4[iy]
  const celula = linha ? (linha[ix] ?? 0) : 0
  return (celula + 0.5) / 16
}

/** Avalia se um pixel em `(x, y)` deve ser aceso sob dithering ordenado Bayer 4x4 centrado para `intensidade` em `[0..1]`. */
export function bayerPassa(x: number, y: number, intensidade: number): boolean {
  if (!Number.isFinite(intensidade) || intensidade <= 0) return false
  if (intensidade >= 1) return true
  return intensidade > limiarBayer(x, y)
}

function normalizarDimensao(valor: number): number {
  if (!Number.isFinite(valor)) return 1
  return Math.max(1, Math.floor(valor))
}

/**
 * Aloca um `QuadroDual` normalizando largura e altura para inteiros >= 1.
 * Evita falhas de `ImageData` em viewports 0x0 ou medidas degeneradas.
 */
export function criarQuadro(w: number, h: number): QuadroDual {
  const largura = normalizarDimensao(w)
  const altura = normalizarDimensao(h)
  const bytes = largura * altura * 4
  return {
    w: largura,
    h: altura,
    col: new Uint8ClampedArray(bytes),
    lit: new Uint8ClampedArray(bytes),
  }
}

/**
 * Limpa o plano de cor com `(rgb, alfa)` e zera o plano de luz aditiva.
 * Quando `alfa <= 0`, limpa ambos os buffers para transparência total.
 */
export function limparQuadro(f: QuadroDual, rgb: Rgb, alfa = 255): void {
  f.lit.fill(0)
  const a = Number.isFinite(alfa) ? Math.min(255, Math.max(0, Math.round(alfa))) : 0
  if (a === 0) {
    f.col.fill(0)
    return
  }
  const [r, g, b] = rgb
  const total = f.col.length
  for (let i = 0; i < total; i += 4) {
    f.col[i] = r
    f.col[i + 1] = g
    f.col[i + 2] = b
    f.col[i + 3] = a
  }
}

/**
 * Zera `col` e `lit` apenas dentro do retângulo sujo `[x, x + w) x [y, y + h)` (dirty-rect).
 */
export function limparRegiao(f: QuadroDual, x: number, y: number, w: number, h: number): void {
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(w) || !Number.isFinite(h)) return
  const x0 = Math.max(0, Math.floor(x))
  const y0 = Math.max(0, Math.floor(y))
  const x1 = Math.min(f.w, Math.ceil(x + w))
  const y1 = Math.min(f.h, Math.ceil(y + h))
  if (x1 <= x0 || y1 <= y0) return

  for (let py = y0; py < y1; py++) {
    const inicio = (py * f.w + x0) * 4
    const fim = (py * f.w + x1) * 4
    f.col.fill(0, inicio, fim)
    f.lit.fill(0, inicio, fim)
  }
}

/**
 * Escreve um pixel sólido (ou translúcido via `alfa`) no plano de cor, ignorando coordenadas fora de `[0, w) x [0, h)`.
 */
export function porPixel(f: QuadroDual, x: number, y: number, rgb: Rgb, alfa = 255): void {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return
  const px = Math.floor(x)
  const py = Math.floor(y)
  if (px < 0 || py < 0 || px >= f.w || py >= f.h) return
  const a = Number.isFinite(alfa) ? Math.min(255, Math.max(0, Math.round(alfa))) : 0
  const i = (py * f.w + px) * 4
  f.col[i] = rgb[0]
  f.col[i + 1] = rgb[1]
  f.col[i + 2] = rgb[2]
  f.col[i + 3] = a
}

/**
 * Compõe um pixel translúcido sobre o plano `col` usando Porter-Duff source-over real,
 * sem apagar nem rebaixar o alfa de pixels opacos já desenhados por baixo (`blendPx` do pixelfx).
 */
export function misturarPixel(f: QuadroDual, x: number, y: number, rgb: Rgb, alfa: number): void {
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(alfa) || alfa <= 0) return
  const px = Math.floor(x)
  const py = Math.floor(y)
  if (px < 0 || py < 0 || px >= f.w || py >= f.h) return

  const sa = Math.min(255, Math.max(0, Math.round(alfa))) / 255
  const i = (py * f.w + px) * 4
  if (sa >= 1) {
    f.col[i] = rgb[0]
    f.col[i + 1] = rgb[1]
    f.col[i + 2] = rgb[2]
    f.col[i + 3] = 255
    return
  }

  const da = (f.col[i + 3] ?? 0) / 255
  const oa = sa + da * (1 - sa)
  if (oa <= 0) return

  const inv = 1 - sa
  const dr = f.col[i] ?? 0
  const dg = f.col[i + 1] ?? 0
  const db = f.col[i + 2] ?? 0
  f.col[i] = Math.min(255, Math.round((rgb[0] * sa + dr * da * inv) / oa))
  f.col[i + 1] = Math.min(255, Math.round((rgb[1] * sa + dg * da * inv) / oa))
  f.col[i + 2] = Math.min(255, Math.round((rgb[2] * sa + db * da * inv) / oa))
  f.col[i + 3] = Math.min(255, Math.round(oa * 255))
}

/**
 * Soma luz aditiva saturada em `255` no plano `lit` na coordenada `(x, y)`.
 * Coordenadas fora do quadro ou forças `<= 0` / não finitas são ignoradas.
 */
export function somarLuz(f: QuadroDual, x: number, y: number, rgb: Rgb, forca: number): void {
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(forca) || forca <= 0) return
  const px = Math.floor(x)
  const py = Math.floor(y)
  if (px < 0 || py < 0 || px >= f.w || py >= f.h) return
  const i = (py * f.w + px) * 4
  f.lit[i] = Math.min(255, (f.lit[i] ?? 0) + Math.round(rgb[0] * forca))
  f.lit[i + 1] = Math.min(255, (f.lit[i + 1] ?? 0) + Math.round(rgb[1] * forca))
  f.lit[i + 2] = Math.min(255, (f.lit[i + 2] ?? 0) + Math.round(rgb[2] * forca))
}

/**
 * Aplica brilho radial aditivo com queda quadrática centrada em `(cx, cy)` até `raio`.
 * Rejeita cantos fora do círculo por `d² > r²` antes de `Math.sqrt` para economizar CPU no celular.
 */
export function somarBrilho(f: QuadroDual, cx: number, cy: number, raio: number, rgb: Rgb, forca: number): void {
  if (!Number.isFinite(cx) || !Number.isFinite(cy) || !Number.isFinite(raio) || !Number.isFinite(forca)) return
  if (raio <= 0 || forca <= 0) return

  const xMin = Math.max(0, Math.floor(cx - raio))
  const xMax = Math.min(f.w - 1, Math.ceil(cx + raio))
  const yMin = Math.max(0, Math.floor(cy - raio))
  const yMax = Math.min(f.h - 1, Math.ceil(cy + raio))
  const r2 = raio * raio
  const invRaio = 1 / raio
  const [r, g, b] = rgb

  for (let py = yMin; py <= yMax; py++) {
    const dy = py - cy
    const dy2 = dy * dy
    const baseLinha = py * f.w
    for (let px = xMin; px <= xMax; px++) {
      const dx = px - cx
      const d2 = dx * dx + dy2
      if (d2 > r2) continue
      const queda = 1 - Math.sqrt(d2) * invRaio
      const k = forca * queda * queda
      if (k <= 0) continue
      const i = (baseLinha + px) * 4
      f.lit[i] = Math.min(255, (f.lit[i] ?? 0) + Math.round(r * k))
      f.lit[i + 1] = Math.min(255, (f.lit[i + 1] ?? 0) + Math.round(g * k))
      f.lit[i + 2] = Math.min(255, (f.lit[i + 2] ?? 0) + Math.round(b * k))
    }
  }
}

/**
 * Desenha um disco pixelado preenchido em `(cx, cy)` com `raio` usando scanlines inteiras.
 */
export function desenharDisco(f: QuadroDual, cx: number, cy: number, raio: number, rgb: Rgb, alfa = 255): void {
  if (!Number.isFinite(cx) || !Number.isFinite(cy) || !Number.isFinite(raio) || raio < 0) return
  const r = Math.floor(raio)
  const icx = Math.round(cx)
  const icy = Math.round(cy)
  const r2 = (r + 0.35) * (r + 0.35)
  const usarMistura = alfa < 255

  for (let dy = -r; dy <= r; dy++) {
    const py = icy + dy
    if (py < 0 || py >= f.h) continue
    const maxDx = Math.floor(Math.sqrt(Math.max(0, r2 - dy * dy)))
    const x0 = Math.max(0, icx - maxDx)
    const x1 = Math.min(f.w - 1, icx + maxDx)
    for (let px = x0; px <= x1; px++) {
      if (usarMistura) misturarPixel(f, px, py, rgb, alfa)
      else porPixel(f, px, py, rgb, 255)
    }
  }
}

/**
 * Desenha um anel elíptico pixelado via algoritmo Midpoint sem trigonometria e com exatamente
 * uma visita por pixel (elimina overdraw nos polos e garante brilho uniforme).
 */
export function desenharAnelElipse(
  f: QuadroDual,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rgb: Rgb,
  alfa = 255,
  luzRgb?: Rgb,
  forcaLuz = 0,
): void {
  if (!Number.isFinite(cx) || !Number.isFinite(cy) || !Number.isFinite(rx) || !Number.isFinite(ry)) return
  const a = Math.round(rx)
  const b = Math.round(ry)
  if (a <= 0 || b <= 0) return

  const icx = Math.round(cx)
  const icy = Math.round(cy)
  const temLuz = luzRgb !== undefined && Number.isFinite(forcaLuz) && forcaLuz > 0
  const usarMistura = alfa < 255

  const pintar = (px: number, py: number) => {
    if (px < 0 || py < 0 || px >= f.w || py >= f.h) return
    if (usarMistura) misturarPixel(f, px, py, rgb, alfa)
    else porPixel(f, px, py, rgb, 255)
    if (temLuz && luzRgb !== undefined) somarLuz(f, px, py, luzRgb, forcaLuz)
  }

  const pintarSimetrico = (dx: number, dy: number) => {
    pintar(icx + dx, icy + dy)
    if (dx !== 0) pintar(icx - dx, icy + dy)
    if (dy !== 0) pintar(icx + dx, icy - dy)
    if (dx !== 0 && dy !== 0) pintar(icx - dx, icy - dy)
  }

  const a2 = a * a
  const b2 = b * b
  let x = 0
  let y = b
  let dx = 2 * b2 * x
  let dy = 2 * a2 * y
  let d1 = b2 - a2 * b + 0.25 * a2

  while (dx < dy) {
    pintarSimetrico(x, y)
    x += 1
    dx += 2 * b2
    if (d1 < 0) {
      d1 += dx + b2
    } else {
      y -= 1
      dy -= 2 * a2
      d1 += dx - dy + b2
    }
  }

  let d2 = b2 * (x + 0.5) * (x + 0.5) + a2 * (y - 1) * (y - 1) - a2 * b2
  while (y >= 0) {
    pintarSimetrico(x, y)
    y -= 1
    dy -= 2 * a2
    if (d2 > 0) {
      d2 += a2 - dy
    } else {
      x += 1
      dx += 2 * b2
      d2 += dx - dy + a2
    }
  }
}

/**
 * Desenha uma linha pixelada via algoritmo de Bresenham entre `(x0, y0)` e `(x1, y1)`,
 * com suporte a `alfa`, dithering opcional e halo aditivo normalizado (evita excesso em eixos ortogonais).
 */
export function desenharLinha(
  f: QuadroDual,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  rgb: Rgb,
  luzRgb?: Rgb,
  forcaLuz = 0,
  alfa = 255,
): void {
  if (!Number.isFinite(x0) || !Number.isFinite(y0) || !Number.isFinite(x1) || !Number.isFinite(y1)) return
  let ix0 = Math.round(x0)
  let iy0 = Math.round(y0)
  const ix1 = Math.round(x1)
  const iy1 = Math.round(y1)

  const dx = Math.abs(ix1 - ix0)
  const dy = Math.abs(iy1 - iy0)
  const sx = ix0 < ix1 ? 1 : -1
  const sy = iy0 < iy1 ? 1 : -1
  let erro = dx - dy
  const temLuz = luzRgb !== undefined && Number.isFinite(forcaLuz) && forcaLuz > 0
  const maxPassos = dx + dy + 1
  const alfaSeguro = Number.isFinite(alfa) ? Math.min(255, Math.max(0, Math.round(alfa))) : 255
  const usarMistura = alfaSeguro < 255
  // Em linhas puramente horizontais ou verticais, soma halo apenas perpendicular ao eixo para evitar acúmulo 1.7x.
  const horizontal = dy === 0 && dx > 0
  const vertical = dx === 0 && dy > 0

  for (let passo = 0; passo < maxPassos; passo++) {
    if (usarMistura) misturarPixel(f, ix0, iy0, rgb, alfaSeguro)
    else porPixel(f, ix0, iy0, rgb, 255)

    if (temLuz && luzRgb !== undefined) {
      somarLuz(f, ix0, iy0, luzRgb, forcaLuz)
      const halo = forcaLuz * 0.32
      if (horizontal) {
        somarLuz(f, ix0, iy0 - 1, luzRgb, halo)
        somarLuz(f, ix0, iy0 + 1, luzRgb, halo)
      } else if (vertical) {
        somarLuz(f, ix0 - 1, iy0, luzRgb, halo)
        somarLuz(f, ix0 + 1, iy0, luzRgb, halo)
      } else {
        somarLuz(f, ix0 - 1, iy0, luzRgb, halo * 0.7)
        somarLuz(f, ix0 + 1, iy0, luzRgb, halo * 0.7)
        somarLuz(f, ix0, iy0 - 1, luzRgb, halo * 0.7)
        somarLuz(f, ix0, iy0 + 1, luzRgb, halo * 0.7)
      }
    }
    if (ix0 === ix1 && iy0 === iy1) break
    const erroDobro = erro * 2
    if (erroDobro > -dy) {
      erro -= dy
      ix0 += sx
    }
    if (erroDobro < dx) {
      erro += dx
      iy0 += sy
    }
  }
}

/**
 * Aplica contorno determinístico de 1 px em torno de uma máscara binária `Uint8Array` (zero strings alocadas).
 */
export function aplicarContorno1px(
  f: QuadroDual,
  mascara: Uint8Array,
  largura: number,
  altura: number,
  ox: number,
  oy: number,
  escolherCor: (
    x: number,
    y: number,
    acima: boolean,
    abaixo: boolean,
    esq: boolean,
    dir: boolean,
  ) => {
    readonly rgb: Rgb
    readonly alfa: number
  } | null,
  conectividade: 4 | 8 = 4,
): void {
  if (largura <= 0 || altura <= 0) return
  const ocupado = (x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= largura || y >= altura) return false
    return (mascara[y * largura + x] ?? 0) !== 0
  }

  for (let y = -1; y <= altura; y++) {
    for (let x = -1; x <= largura; x++) {
      if (ocupado(x, y)) continue
      const acima = ocupado(x, y - 1)
      const abaixo = ocupado(x, y + 1)
      const esq = ocupado(x - 1, y)
      const dir = ocupado(x + 1, y)
      let toca = acima || abaixo || esq || dir
      if (!toca && conectividade === 8) {
        toca = ocupado(x - 1, y - 1) || ocupado(x + 1, y - 1) || ocupado(x - 1, y + 1) || ocupado(x + 1, y + 1)
      }
      if (!toca) continue
      const estilo = escolherCor(x, y, acima, abaixo, esq, dir)
      if (estilo === null) continue
      misturarPixel(f, ox + x, oy + y, estilo.rgb, estilo.alfa)
    }
  }
}

function comporPixelSaida(col: Uint8ClampedArray, lit: Uint8ClampedArray, destino: Uint8ClampedArray, i: number): void {
  const cr = col[i] ?? 0
  const cg = col[i + 1] ?? 0
  const cb = col[i + 2] ?? 0
  const ca = col[i + 3] ?? 0
  const lr = lit[i] ?? 0
  const lg = lit[i + 1] ?? 0
  const lb = lit[i + 2] ?? 0
  const picoLuz = Math.max(lr, lg, lb)

  if (ca === 0) {
    if (picoLuz === 0) {
      destino[i] = 0
      destino[i + 1] = 0
      destino[i + 2] = 0
      destino[i + 3] = 0
    } else {
      const escala = 255 / picoLuz
      destino[i] = Math.min(255, Math.round(lr * escala))
      destino[i + 1] = Math.min(255, Math.round(lg * escala))
      destino[i + 2] = Math.min(255, Math.round(lb * escala))
      destino[i + 3] = Math.min(255, picoLuz)
    }
    return
  }

  if (ca === 255) {
    destino[i] = Math.min(255, cr + lr)
    destino[i + 1] = Math.min(255, cg + lg)
    destino[i + 2] = Math.min(255, cb + lb)
    destino[i + 3] = 255
    return
  }

  // Pré-multiplicação + despré-multiplicação em `0 < ca < 255` (como `composite()` do patch-gg/pixelfx),
  // evitando vazamento de 100% da cor base quando luz forte incide sobre um pixel quase transparente.
  const pa = ca / 255
  const na = Math.min(1, Math.max(pa, picoLuz / 255))
  const invNa = na > 0 ? 1 / na : 0
  destino[i] = Math.min(255, Math.round((cr * pa + lr) * invNa))
  destino[i + 1] = Math.min(255, Math.round((cg * pa + lg) * invNa))
  destino[i + 2] = Math.min(255, Math.round((cb * pa + lb) * invNa))
  destino[i + 3] = Math.min(255, Math.round(na * 255))
}

/**
 * Combina o plano base `col` com o plano aditivo `lit` gravando em `destino` (`ImageData.data`).
 * Trata separadamente `ca === 0` (normalização pelo pico), `ca === 255` (soma rápida) e `0 < ca < 255`
 * (composição pré-multiplicada sem vazamento de croma).
 */
export function descarregarQuadro(f: QuadroDual, destino: Uint8ClampedArray): void {
  const total = Math.min(f.col.length, f.lit.length, destino.length)
  for (let i = 0; i + 3 < total; i += 4) {
    comporPixelSaida(f.col, f.lit, destino, i)
  }
}

/**
 * Combina `col` e `lit` em `destino` apenas dentro do retângulo sujo `[x, x + w) x [y, y + h)`.
 */
export function descarregarRegiao(
  f: QuadroDual,
  destino: Uint8ClampedArray,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(w) || !Number.isFinite(h)) return
  const x0 = Math.max(0, Math.floor(x))
  const y0 = Math.max(0, Math.floor(y))
  const x1 = Math.min(f.w, Math.ceil(x + w))
  const y1 = Math.min(f.h, Math.ceil(y + h))
  if (x1 <= x0 || y1 <= y0) return

  for (let py = y0; py < y1; py++) {
    const linha = py * f.w
    for (let px = x0; px < x1; px++) {
      const i = (linha + px) * 4
      if (i + 3 >= destino.length) continue
      comporPixelSaida(f.col, f.lit, destino, i)
    }
  }
}

/**
 * Gerador pseudoaleatório determinístico (Mulberry32) que devolve valores em `[0, 1)`.
 * Mantém raios, arcos e traços estáveis dentro do mesmo quadro.
 */
export function aleatorioSemente(semente: number): () => number {
  let estado = (Number.isFinite(semente) ? Math.trunc(semente) : 0) >>> 0
  return () => {
    // Constante de incremento 0x6d2b79f5 do algoritmo Mulberry32 escrita em decimal.
    estado = (estado + 1831565813) >>> 0
    let t = Math.imul(estado ^ (estado >>> 15), 1 | estado)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
