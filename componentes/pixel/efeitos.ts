// Renderização pura 32-bit dos 8 PixelFX semânticos e das brasas do Hero em QuadroDual.
// Incorpora coreografia `act` (subida, pico white-hot, hit-stop, queda ditherizada sem pop-off),
// rampas hue-shifted (G26), Midpoint elíptico e cálculo de dirty-rect para CamadaFx.

import {
  aleatorioSemente,
  bayerPassa,
  desenharAnelElipse,
  desenharLinha,
  misturarPixel,
  porPixel,
  somarBrilho,
  somarLuz,
  type QuadroDual,
} from './buffer'
import type { CorTokenFx, EventoFx, TextoSeloFx } from './fx'
import { criarRampaPixel, misturarRgb, type PaletaPixel, type Rgb } from './paleta'
import { curvaAcao, easeInQuad, easeOutBack, easeOutCubic, easeOutQuad, easeOutQuart, seg } from './tempo'

/** Instância ativa na fila de efeitos da `CamadaFx`, com tempo inicial, duração e semente estável. */
export type InstanciaFx = {
  readonly evento: EventoFx
  readonly inicioMs: number
  readonly duracaoMs: number
  readonly semente: number
}

/** Caixa suja em coordenadas lógicas do `QuadroDual` usada para limpar/descarregar apenas a área ativa. */
export type CaixaSujaFx = {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}

const DURACAO_POR_TIPO: Readonly<Record<EventoFx['tipo'], number>> = {
  mira: 380,
  ondas: 480,
  feixe: 440,
  pcb: 500,
  selo: 800,
  ignicao: 460,
  brasas: 580,
  faisca: 360,
  varredura: 420,
}

// Fonte pixelada 3x5 (apenas '.' e '#' para evitar qualquer colisão com regex hex do G26).
const GLIFOS_3X5: Readonly<Record<string, readonly [string, string, string, string, string]>> = {
  '+': ['...', '.#.', '###', '.#.', '...'],
  A: ['.#.', '#.#', '###', '#.#', '#.#'],
  C: ['.##', '#..', '#..', '#..', '.##'],
  D: ['##.', '#.#', '#.#', '#.#', '##.'],
  H: ['#.#', '#.#', '###', '#.#', '#.#'],
  I: ['###', '.#.', '.#.', '.#.', '###'],
  O: ['.#.', '#.#', '#.#', '#.#', '.#.'],
  P: ['##.', '#.#', '##.', '#..', '#..'],
  S: ['.##', '#..', '.#.', '..#', '##.'],
  T: ['###', '.#.', '.#.', '.#.', '.#.'],
  W: ['#.#', '#.#', '###', '###', '#.#'],
}

const VIZINHOS_CONTORNO: readonly (readonly [number, number])[] = [
  [-1, -1],
  [0, -1],
  [1, -1],
  [-1, 0],
  [1, 0],
  [-1, 1],
  [0, 1],
  [1, 1],
]

function resolverCor(paleta: PaletaPixel, cor: CorTokenFx | undefined, padrao: CorTokenFx): Rgb {
  return paleta.rgb[cor ?? padrao]
}

/** Cria uma `InstanciaFx` com duração semântica padrão e semente determinística. */
export function criarInstanciaFx(evento: EventoFx, agoraMs: number, sequencia: number): InstanciaFx {
  return {
    evento,
    inicioMs: Number.isFinite(agoraMs) ? agoraMs : 0,
    duracaoMs: DURACAO_POR_TIPO[evento.tipo],
    semente: Math.imul(sequencia + 1, 2654435761) >>> 0,
  }
}

/**
 * Calcula a caixa suja conservadora (em pixels lógicos do `QuadroDual`) de um `EventoFx`,
 * permitindo que `CamadaFx` limpe e envie via `putImageData` apenas os retângulos realmente pintados.
 */
export function calcularCaixaSujaFx(evento: EventoFx, escala: number, maxW: number, maxH: number): CaixaSujaFx | null {
  const s = Number.isFinite(escala) && escala > 0 ? escala : 1
  let x0 = 0
  let y0 = 0
  let x1 = 0
  let y1 = 0

  switch (evento.tipo) {
    case 'mira': {
      const margem = 18
      x0 = Math.floor(evento.rect.left / s) - margem
      y0 = Math.floor(evento.rect.top / s) - margem
      x1 = Math.ceil((evento.rect.left + evento.rect.width) / s) + margem
      y1 = Math.ceil((evento.rect.top + evento.rect.height) / s) + margem
      break
    }
    case 'ondas': {
      const cx = evento.x / s
      const cy = evento.y / s
      x0 = Math.floor(cx - 44)
      y0 = Math.floor(cy - 26)
      x1 = Math.ceil(cx + 44)
      y1 = Math.ceil(cy + 26)
      break
    }
    case 'feixe':
    case 'varredura': {
      const margem = 10
      x0 = Math.floor(evento.rect.left / s) - margem
      y0 = Math.floor(evento.rect.top / s) - margem
      x1 = Math.ceil((evento.rect.left + evento.rect.width) / s) + margem
      y1 = Math.ceil((evento.rect.top + evento.rect.height) / s) + margem
      break
    }
    case 'pcb': {
      const ox = evento.x / s
      const oy = evento.y / s
      x0 = Math.floor(ox - 40)
      y0 = Math.floor(oy - 40)
      x1 = Math.ceil(ox + 40)
      y1 = Math.ceil(oy + 40)
      break
    }
    case 'selo': {
      const cx = evento.x / s
      const cy = evento.y / s
      const meiaLargura = Math.max(30, evento.texto.length * 2 + 10)
      x0 = Math.floor(cx - meiaLargura)
      y0 = Math.floor(cy - 40)
      x1 = Math.ceil(cx + meiaLargura)
      y1 = Math.ceil(cy + 30)
      break
    }
    case 'ignicao': {
      const y = Math.round(evento.y / s)
      x0 = 0
      y0 = y - 8
      x1 = maxW
      y1 = y + 9
      break
    }
    case 'brasas': {
      x0 = Math.floor(evento.rect.left / s) - 20
      y0 = Math.floor(evento.rect.top / s) - 40
      x1 = Math.ceil((evento.rect.left + evento.rect.width) / s) + 20
      y1 = Math.ceil((evento.rect.top + evento.rect.height) / s) + 16
      break
    }
    case 'faisca': {
      const cx = evento.x / s
      const cy = evento.y / s
      x0 = Math.floor(cx - 28)
      y0 = Math.floor(cy - 28)
      x1 = Math.ceil(cx + 28)
      y1 = Math.ceil(cy + 28)
      break
    }
  }

  const cx0 = Math.max(0, Math.min(maxW, x0))
  const cy0 = Math.max(0, Math.min(maxH, y0))
  const cx1 = Math.max(cx0, Math.min(maxW, x1))
  const cy1 = Math.max(cy0, Math.min(maxH, y1))
  if (cx1 <= cx0 || cy1 <= cy0) return null
  return { x: cx0, y: cy0, w: cx1 - cx0, h: cy1 - cy0 }
}

/** Une duas caixas sujas em um único retângulo englobante. */
export function unirCaixasSujas(a: CaixaSujaFx | null, b: CaixaSujaFx | null): CaixaSujaFx | null {
  if (a === null) return b
  if (b === null) return a
  const x0 = Math.min(a.x, b.x)
  const y0 = Math.min(a.y, b.y)
  const x1 = Math.max(a.x + a.w, b.x + b.w)
  const y1 = Math.max(a.y + a.h, b.y + b.h)
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
}

function desenharMira(
  f: QuadroDual,
  evento: Extract<EventoFx, { tipo: 'mira' }>,
  p: number,
  escala: number,
  paleta: PaletaPixel,
): void {
  const cor = resolverCor(paleta, evento.cor, 'dourado')
  const rampa = criarRampaPixel(cor, paleta, { fundo: paleta.fundoBaixo })
  const acao = curvaAcao(p, { subida: 0.24, pico: 0.34, pausa: 0.46 })
  const queda = acao.forca
  if (queda <= 0.02) return

  // Entrada com leve overshoot e travamento elástico no alvo.
  const avanco = easeOutBack(seg(p, 0, 0.28), 1.35)
  const recuo = Math.round((1 - avanco) * 6)
  const corClara = acao.emPico ? paleta.estrela : rampa.claro

  const x0 = Math.max(1, Math.round(evento.rect.left / escala) - 3 - recuo)
  const y0 = Math.max(1, Math.round(evento.rect.top / escala) - 3 - recuo)
  const x1 = Math.min(f.w - 2, Math.round((evento.rect.left + evento.rect.width) / escala) + 3 + recuo)
  const y1 = Math.min(f.h - 2, Math.round((evento.rect.top + evento.rect.height) / escala) + 3 + recuo)
  const haste = Math.max(5, Math.min(11, Math.floor((x1 - x0) / 4)))

  const cantos: readonly (readonly [number, number, number, number])[] = [
    [x0, y0, 1, 1],
    [x1, y0, -1, 1],
    [x0, y1, 1, -1],
    [x1, y1, -1, -1],
  ]

  for (const [cx, cy, dx, dy] of cantos) {
    for (let k = 0; k < haste; k++) {
      const px = cx + dx * k
      const py = cy + dy * k
      const tom = k <= 2 ? corClara : cor
      if (bayerPassa(px, cy, queda * 1.15)) {
        porPixel(f, px, cy, tom)
        somarLuz(f, px, cy, cor, 0.52 * queda)
      }
      if (k > 0 && k < haste - 1 && bayerPassa(px, cy + dy, queda * 0.72)) {
        misturarPixel(f, px, cy + dy, rampa.sombra, Math.round(170 * queda))
      }
      if (k > 0 && bayerPassa(cx, py, queda * 1.15)) {
        porPixel(f, cx, py, tom)
        somarLuz(f, cx, py, cor, 0.52 * queda)
      }
      if (k > 1 && k < haste - 1 && bayerPassa(cx + dx, py, queda * 0.72)) {
        misturarPixel(f, cx + dx, py, rampa.sombra, Math.round(170 * queda))
      }
    }
    // Ponto luminoso no vértice com dither-out limpo (sem pop-out no último frame).
    if (bayerPassa(cx, cy, queda * 1.3)) {
      porPixel(f, cx, cy, acao.emPico || acao.emHitStop ? paleta.estrela : rampa.pico)
      somarBrilho(f, cx, cy, acao.emPico ? 4 : 3.2, cor, 0.52 * queda)
    }
  }

  if (p >= 0.24 && p <= 0.8) {
    const mx = Math.floor((x0 + x1) / 2)
    const my = Math.floor((y0 + y1) / 2)
    const pulso = Math.sin(((p - 0.24) / 0.56) * Math.PI)
    for (const [tx, ty] of [
      [mx, y0],
      [mx, y1],
      [x0, my],
      [x1, my],
    ] as const) {
      if (bayerPassa(tx, ty, pulso * 1.2)) {
        porPixel(f, tx, ty, paleta.estrela)
        somarLuz(f, tx, ty, cor, 0.65 * pulso)
      }
    }
  }
}

function desenharOndas(
  f: QuadroDual,
  evento: Extract<EventoFx, { tipo: 'ondas' }>,
  p: number,
  escala: number,
  paleta: PaletaPixel,
): void {
  const cor = resolverCor(paleta, evento.cor, 'azul')
  const rampa = criarRampaPixel(cor, paleta, { fundo: paleta.fundoBaixo })
  const cx = evento.x / escala
  const cy = evento.y / escala

  // Flash white-hot curto no ponto do clique.
  if (p < 0.26) {
    const pulso = 1 - easeInQuad(p / 0.26)
    somarBrilho(f, cx, cy, 4.8, cor, 0.6 * pulso)
    if (bayerPassa(cx, cy, pulso * 1.4)) {
      porPixel(f, Math.round(cx), Math.round(cy), paleta.estrela)
    }
  }

  for (let anel = 0; anel < 2; anel++) {
    const atraso = anel * 0.18
    if (p <= atraso) continue
    const local = (p - atraso) / (1 - atraso)
    const curva = easeOutCubic(local)
    const rx = 4 + curva * 32
    const ry = rx * 0.46
    const queda = (1 - easeInQuad(local)) * (anel === 0 ? 1 : 0.74)
    if (queda <= 0.03) continue

    const corCrista = local < 0.14 ? paleta.estrela : local < 0.34 ? rampa.claro : cor
    const alfaCrista = Math.round(255 * Math.min(1, queda * 1.15))
    // Midpoint elíptico: zero trigonometria, 1 visita por pixel e brilho uniforme.
    desenharAnelElipse(f, cx, cy, rx, ry, corCrista, alfaCrista, cor, 0.48 * queda)

    const rxInterno = rx - 1.8
    const ryInterno = ry - 0.9
    if (rxInterno >= 2 && ryInterno >= 1) {
      desenharAnelElipse(f, cx, cy, rxInterno, ryInterno, rampa.sombra, Math.round(150 * queda), cor, 0.22 * queda)
    }
  }
}

function desenharFeixe(
  f: QuadroDual,
  evento: Extract<EventoFx, { tipo: 'feixe' }>,
  p: number,
  escala: number,
  paleta: PaletaPixel,
): void {
  const cor = resolverCor(paleta, evento.cor, 'acento')
  const rampa = criarRampaPixel(cor, paleta, { fundo: paleta.fundoBaixo })
  const acao = curvaAcao(p, { subida: 0.15, pico: 0.35, pausa: 0.5 })
  const queda = acao.forca
  if (queda <= 0.02) return

  const x0 = Math.round(evento.rect.left / escala)
  const y0 = Math.round(evento.rect.top / escala)
  const w = Math.max(8, Math.round(evento.rect.width / escala))
  const h = Math.max(10, Math.round(evento.rect.height / escala))
  const x1 = x0 + w - 1
  const y1 = y0 + h - 1
  const cx = Math.floor((x0 + x1) / 2)
  const meiaLarg = Math.max(2, Math.floor((x1 - x0) / 2))

  // 1. Subida rápida: barra superior acende do centro para as extremidades (0..0.30).
  const progTopo = easeOutCubic(seg(p, 0, 0.3))
  const alcanceX = Math.max(2, Math.round(meiaLarg * progTopo))
  for (let dx = -alcanceX; dx <= alcanceX; dx++) {
    const px = cx + dx
    const ponta = Math.abs(dx) >= alcanceX - 2
    if (!bayerPassa(px, y0, Math.min(1, queda * 1.35))) continue
    const tom = ponta && acao.emPico ? paleta.estrela : Math.abs(dx) <= 4 ? rampa.pico : rampa.claro
    porPixel(f, px, y0, tom)
    somarLuz(f, px, y0, cor, 0.72 * queda)
    // Franja Bayer sutil de 1 px sob a crista (mantém o conteúdo central 100% livre).
    if (bayerPassa(px, y0 + 1, queda * 0.55)) {
      porPixel(f, px, y0 + 1, cor)
      somarLuz(f, px, y0 + 1, cor, 0.3 * queda)
    }
  }

  // 2. Trilhas laterais descem pelas duas bordas (0.18..0.78), sem cobrir o texto.
  const progLado = easeOutCubic(seg(p, 0.18, 0.78))
  const alturaLado = Math.round((y1 - y0) * progLado)
  if (alturaLado > 0) {
    for (let dy = 1; dy <= alturaLado; dy++) {
      const py = y0 + dy
      const distCabeca = alturaLado - dy
      const pesoCauda = Math.max(0.25, 1 - distCabeca / Math.max(8, y1 - y0))
      const intensidade = queda * pesoCauda
      if (!bayerPassa(x0, py, Math.min(1, intensidade * 1.4))) continue

      const tom = distCabeca <= 1 ? paleta.estrela : distCabeca <= 4 ? rampa.claro : cor
      porPixel(f, x0, py, tom)
      porPixel(f, x1, py, tom)
      somarLuz(f, x0, py, cor, 0.62 * intensidade)
      somarLuz(f, x1, py, cor, 0.62 * intensidade)

      if (distCabeca <= 6 && x1 - x0 >= 6 && bayerPassa(x0 + 1, py, intensidade * 0.7)) {
        porPixel(f, x0 + 1, py, rampa.sombra)
        porPixel(f, x1 - 1, py, rampa.sombra)
      }
    }
    const yCab = y0 + alturaLado
    if (p < 0.85) {
      somarBrilho(f, x0, yCab, 2.5, cor, 0.65 * queda)
      somarBrilho(f, x1, yCab, 2.5, cor, 0.65 * queda)
    }
  }

  // 3. Cantoneiras inferiores travam na pausa/queda (0.58..0.85) sinalizando bloco aberto.
  const progTrava = seg(p, 0.58, 0.85)
  if (progTrava > 0) {
    const compMax = Math.min(6, Math.max(2, Math.floor(w * 0.16)))
    const comp = Math.max(1, Math.round(compMax * progTrava))
    for (let i = 0; i < comp; i++) {
      if (!bayerPassa(x0 + i, y1, queda * 1.15)) continue
      const tom = i === 0 ? rampa.claro : cor
      porPixel(f, x0 + i, y1, tom)
      porPixel(f, x1 - i, y1, tom)
      somarLuz(f, x0 + i, y1, cor, 0.45 * queda)
      somarLuz(f, x1 - i, y1, cor, 0.45 * queda)
    }
  }
}

function desenharPcb(
  f: QuadroDual,
  evento: Extract<EventoFx, { tipo: 'pcb' }>,
  p: number,
  escala: number,
  paleta: PaletaPixel,
  semente: number,
): void {
  const cor = resolverCor(paleta, evento.cor, 'azul')
  const rampa = criarRampaPixel(cor, paleta, { fundo: paleta.fundoBaixo })
  const rng = aleatorioSemente(semente)
  const ox = Math.round(evento.x / escala)
  const oy = Math.round(evento.y / escala)
  const acao = curvaAcao(p, { subida: 0.1, pico: 0.2, pausa: 0.28 })
  const queda = acao.forca
  if (queda <= 0.02) return

  const alfaBase = Math.round(255 * Math.min(1, queda * 1.25))
  somarBrilho(f, ox, oy, acao.emPico ? 5.2 : 4.2, cor, 0.8 * queda)
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (bayerPassa(ox + dx, oy + dy, queda * 1.35)) {
        misturarPixel(f, ox + dx, oy + dy, dx === 0 && dy === 0 ? paleta.estrela : rampa.claro, alfaBase)
      }
    }
  }

  const dirs: readonly (readonly [number, number])[] = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]
  const avancoNorm = easeOutCubic(seg(p, 0.06, 0.74))

  for (const [dx, dy] of dirs) {
    const seg1 = 6 + Math.floor(rng() * 12)
    const dobra = rng() < 0.5 ? 1 : -1
    const seg2 = 6 + Math.floor(rng() * 14)
    const total = seg1 + seg2
    const avancado = Math.max(1, Math.round(total * avancoNorm))
    const p1 = Math.min(seg1, avancado)
    const mx = ox + dx * p1
    const my = oy + dy * p1

    desenharLinha(f, ox, oy, mx, my, cor, cor, 0.38 * queda, alfaBase)
    let fimX = mx
    let fimY = my
    if (avancado > seg1) {
      if (bayerPassa(mx, my, queda * 1.3)) {
        misturarPixel(f, mx, my, paleta.estrela, alfaBase)
      }
      somarBrilho(f, mx, my, 2.2, cor, 0.55 * queda)

      const p2 = avancado - seg1
      const dx2 = dy === 0 ? 0 : dobra
      const dy2 = dx === 0 ? 0 : dobra
      fimX = mx + dx2 * p2
      fimY = my + dy2 * p2
      desenharLinha(f, mx, my, fimX, fimY, rampa.claro, cor, 0.42 * queda, alfaBase)
    }
    if (bayerPassa(fimX, fimY, queda * 1.3)) {
      misturarPixel(f, fimX, fimY, paleta.estrela, alfaBase)
      somarBrilho(f, fimX, fimY, 3, cor, 0.7 * queda)
    }
  }
}

function desenharTextoPixel(
  f: QuadroDual,
  texto: TextoSeloFx,
  xInicio: number,
  yInicio: number,
  corTexto: Rgb,
  corContorno: Rgb,
  corLuz: Rgb,
  forca: number,
  visibilidade: number,
): void {
  const alfaContorno = Math.round(255 * Math.min(1, visibilidade * 1.25))
  let cursor = xInicio
  for (let idx = 0; idx < texto.length; idx++) {
    const ch = texto[idx] ?? ''
    const glifo = GLIFOS_3X5[ch]
    if (!glifo) {
      cursor += 3
      continue
    }
    for (let gy = 0; gy < glifo.length; gy++) {
      const linha = glifo[gy] ?? ''
      for (let gx = 0; gx < linha.length; gx++) {
        if (linha[gx] !== '#') continue
        const px = cursor + gx
        const py = yInicio + gy
        for (const [dx, dy] of VIZINHOS_CONTORNO) {
          if (bayerPassa(px + dx, py + dy, visibilidade * 1.35)) {
            misturarPixel(f, px + dx, py + dy, corContorno, alfaContorno)
          }
        }
      }
    }
    cursor += 4
  }

  const corTopo = misturarRgb(corTexto, corLuz, 0.35)
  cursor = xInicio
  for (let idx = 0; idx < texto.length; idx++) {
    const ch = texto[idx] ?? ''
    const glifo = GLIFOS_3X5[ch]
    if (!glifo) {
      cursor += 3
      continue
    }
    for (let gy = 0; gy < glifo.length; gy++) {
      const linha = glifo[gy] ?? ''
      const tom = gy <= 1 ? corTopo : corTexto
      for (let gx = 0; gx < linha.length; gx++) {
        if (linha[gx] !== '#') continue
        const px = cursor + gx
        const py = yInicio + gy
        if (bayerPassa(px, py, visibilidade * 1.35)) {
          porPixel(f, px, py, tom)
          somarLuz(f, px, py, corLuz, forca)
        }
      }
    }
    cursor += 4
  }
}

function desenharSelo(
  f: QuadroDual,
  evento: Extract<EventoFx, { tipo: 'selo' }>,
  p: number,
  escala: number,
  paleta: PaletaPixel,
  semente: number,
): void {
  const cor = resolverCor(paleta, evento.cor, 'whatsapp')
  const rampa = criarRampaPixel(cor, paleta, { fundo: paleta.fundoBaixo })
  const rng = aleatorioSemente(semente)
  const cx = Math.round(evento.x / escala)
  const cy = Math.round(evento.y / escala)
  const acao = curvaAcao(p, { subida: 0.08, pico: 0.18, pausa: 0.56 })
  const queda = acao.forca
  if (queda <= 0.02) return

  if (p < 0.58) {
    const estalo = p / 0.58
    const curva = easeOutQuart(estalo)
    const forcaBase = 1 - easeInQuad(estalo)
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2 + rng() * 0.35
      const alcance = 11 + rng() * 10
      const dist = 3 + curva * alcance
      const px = Math.round(cx + Math.cos(ang) * dist)
      const py = Math.round(cy + Math.sin(ang) * dist)
      const tx = Math.round(cx + Math.cos(ang) * Math.max(1, dist - 2))
      const ty = Math.round(cy + Math.sin(ang) * Math.max(1, dist - 2))
      const forca = 0.72 * forcaBase
      if (bayerPassa(px, py, forcaBase * 1.3)) {
        porPixel(f, px, py, i % 2 === 0 ? paleta.estrela : cor)
        somarLuz(f, px, py, cor, forca)
        somarLuz(f, tx, ty, cor, forca * 0.45)
      }
    }
  }

  const larguraTexto = evento.texto.length * 4 - 1
  const tx = Math.max(3, Math.min(f.w - larguraTexto - 4, cx - Math.floor(larguraTexto / 2)))
  const subida = easeOutCubic(p)
  const ty = Math.max(3, Math.round(cy - 9 - subida * 20))
  const corTexto = acao.emPico ? paleta.estrela : rampa.claro
  desenharTextoPixel(f, evento.texto, tx, ty, corTexto, paleta.fundoBaixo, cor, 0.52 * queda, queda)
}

function desenharIgnicao(
  f: QuadroDual,
  evento: Extract<EventoFx, { tipo: 'ignicao' }>,
  p: number,
  escala: number,
  paleta: PaletaPixel,
): void {
  const cor = resolverCor(paleta, evento.cor, 'dourado')
  const rampa = criarRampaPixel(cor, paleta, { fundo: paleta.fundoBaixo })
  const acao = curvaAcao(p, { subida: 0.1, pico: 0.2, pausa: 0.28 })
  const queda = acao.forca
  if (queda <= 0.02) return

  const y = Math.max(2, Math.min(f.h - 3, Math.round(evento.y / escala)))
  const centro = Math.floor(f.w / 2)
  const curva = easeOutCubic(seg(p, 0.04, 0.8))
  const alcance = Math.round(centro * curva)

  if (acao.emPico) {
    somarBrilho(f, centro, y, 6, paleta.estrela, 0.85)
  }

  for (let x = centro - alcance; x <= centro + alcance; x++) {
    const distBorda = Math.abs(Math.abs(x - centro) - alcance)
    const cabeca = distBorda <= 3
    const cauda = distBorda <= 12
    if (!bayerPassa(x, y, queda * (cabeca ? 1.4 : cauda ? 1.2 : 0.92))) continue

    const tom = cabeca ? paleta.estrela : cauda ? rampa.claro : cor
    porPixel(f, x, y, tom)
    somarLuz(f, x, y, cor, (cabeca ? 0.9 : 0.65) * queda)
    somarLuz(f, x, y - 1, cor, (cabeca ? 0.55 : 0.32) * queda)
    somarLuz(f, x, y + 1, cor, (cabeca ? 0.55 : 0.32) * queda)
    if (cabeca) {
      somarLuz(f, x, y - 2, cor, 0.22 * queda)
      somarLuz(f, x, y + 2, cor, 0.22 * queda)
    }
  }
  somarBrilho(f, centro - alcance, y, 3.2, paleta.estrela, 0.55 * queda)
  somarBrilho(f, centro + alcance, y, 3.2, paleta.estrela, 0.55 * queda)
}

function desenharBrasas(
  f: QuadroDual,
  evento: Extract<EventoFx, { tipo: 'brasas' }>,
  p: number,
  escala: number,
  paleta: PaletaPixel,
  semente: number,
): void {
  const cor = resolverCor(paleta, evento.cor, 'acento')
  const rampa = criarRampaPixel(cor, paleta, { fundo: paleta.fundoBaixo })
  const rng = aleatorioSemente(semente)
  const x0 = evento.rect.left / escala
  const y0 = evento.rect.top / escala
  const w = Math.max(6, evento.rect.width / escala)
  const h = Math.max(6, evento.rect.height / escala)

  for (let i = 0; i < 26; i++) {
    const bx = x0 + rng() * w
    const by = y0 + rng() * h
    const vx = (rng() - 0.5) * 22
    const vy = -(10 + rng() * 22)
    const atraso = rng() * 0.22
    if (p <= atraso) continue

    const local = Math.min(1, (p - atraso) / (1 - atraso))
    const avanco = easeOutQuad(local)
    const prev = easeOutQuad(Math.max(0, local - 0.08))
    const px = Math.round(bx + vx * avanco)
    const py = Math.round(by + vy * avanco + local * local * 6)
    const tx = Math.round(bx + vx * prev)
    const ty = Math.round(by + vy * prev + prev * prev * 6)
    const vida = 1 - easeInQuad(local)
    if (vida <= 0.03) continue

    const tom = local < 0.22 ? paleta.estrela : local < 0.52 ? rampa.claro : local < 0.8 ? cor : rampa.sombra

    // Rastro quente com Porter-Duff source-over sem sobrescrever núcleos opacos.
    misturarPixel(f, tx, ty, rampa.sombra, Math.round(170 * vida))
    somarLuz(f, tx, ty, cor, 0.32 * vida)
    if (bayerPassa(px, py, vida * 1.35)) {
      porPixel(f, px, py, tom)
      somarLuz(f, px, py, cor, 0.7 * vida)
    }
    if (local < 0.36) {
      somarBrilho(f, px, py, 2.2, paleta.dourado, 0.35 * vida)
    }
  }
}

/**
 * Micro-estouro direcional de 12 partículas (inspirado em `patch-gg/pixelfx/src/fx/ui` e `impacts`):
 * núcleo branco-quente nos primeiros quadros + dispersão com arrasto desacelerado + cauda de 1 px.
 */
function desenharFaisca(
  f: QuadroDual,
  evento: Extract<EventoFx, { tipo: 'faisca' }>,
  p: number,
  escala: number,
  paleta: PaletaPixel,
  semente: number,
): void {
  const cor = resolverCor(paleta, evento.cor, 'dourado')
  const rampa = criarRampaPixel(cor, paleta, { fundo: paleta.fundoBaixo })
  const rng = aleatorioSemente(semente)
  const cx = evento.x / escala
  const cy = evento.y / escala
  const acao = curvaAcao(p, { subida: 0.08, pico: 0.22, pausa: 0.28 })
  const queda = acao.forca
  if (queda <= 0.02) return

  if (acao.emPico || p < 0.28) {
    const pulso = 1 - seg(p, 0, 0.28)
    somarBrilho(f, cx, cy, 4.2, cor, 0.7 * pulso)
    porPixel(f, Math.round(cx), Math.round(cy), paleta.estrela)
  }

  const avanco = easeOutQuart(p)
  const avancoAnt = easeOutQuart(Math.max(0, p - 0.1))

  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2 + (rng() - 0.5) * 0.42
    const alcance = 7 + rng() * 14
    const grav = 3.5 * p * p
    const px = Math.round(cx + Math.cos(ang) * alcance * avanco)
    const py = Math.round(cy + Math.sin(ang) * alcance * avanco + grav)
    const tx = Math.round(cx + Math.cos(ang) * alcance * avancoAnt)
    const ty = Math.round(cy + Math.sin(ang) * alcance * avancoAnt + grav * 0.6)

    const tom = p < 0.24 ? paleta.estrela : p < 0.56 ? rampa.claro : cor
    misturarPixel(f, tx, ty, rampa.sombra, Math.round(155 * queda))
    somarLuz(f, tx, ty, cor, 0.28 * queda)
    if (bayerPassa(px, py, queda * 1.3)) {
      porPixel(f, px, py, tom)
      somarLuz(f, px, py, cor, 0.65 * queda)
    }
  }
}

/**
 * Varredura horizontal em cabeçote fino 32-bit (vencedora R-03=A):
 * frente especular de 2 px reforçada nas bordas superior/inferior com cauda Bayer curta
 * e miolo arejado para complementar o roteamento PCB (`E-02`) e a redigitação LCD (`E-04`).
 */
function desenharVarredura(
  f: QuadroDual,
  evento: Extract<EventoFx, { tipo: 'varredura' }>,
  p: number,
  escala: number,
  paleta: PaletaPixel,
): void {
  const cor = resolverCor(paleta, evento.cor, 'azul')
  const rampa = criarRampaPixel(cor, paleta, { fundo: paleta.fundoBaixo })
  const acao = curvaAcao(p, { subida: 0.13, pico: 0.31, pausa: 0.47 })
  const queda = acao.forca
  if (queda <= 0.02) return

  const x0 = Math.round(evento.rect.left / escala)
  const y0 = Math.round(evento.rect.top / escala)
  const w = Math.max(8, Math.round(evento.rect.width / escala))
  const h = Math.max(6, Math.round(evento.rect.height / escala))
  const y1 = y0 + h - 1
  const frente = x0 + Math.round((w - 1) * easeOutCubic(p))
  const caudaBorda = Math.max(5, Math.min(10, Math.round(w * 0.16)))
  const caudaMiolo = Math.max(3, Math.min(5, Math.round(w * 0.07)))

  for (let py = y0; py <= y1; py++) {
    const naBorda = py <= y0 + 2 || py >= y1 - 2
    const densidadeFrente = naBorda ? 1.4 : py % 2 === 0 ? 1.05 : 0.45
    if (bayerPassa(frente, py, Math.min(1, queda * densidadeFrente))) {
      porPixel(f, frente, py, naBorda || acao.emPico ? paleta.estrela : rampa.pico)
      somarLuz(f, frente, py, cor, (naBorda ? 0.72 : 0.42) * queda)
    }

    const cauda = naBorda ? caudaBorda : caudaMiolo
    const xIni = Math.max(x0, frente - cauda)
    for (let px = xIni; px < frente; px++) {
      const dist = frente - px
      const perfil = 1 - dist / Math.max(1, cauda)
      const peso = naBorda ? perfil * 1.15 : perfil * (py % 2 === 0 ? 0.52 : 0.2)
      const intensidade = peso * queda
      if (!bayerPassa(px, py, intensidade)) continue
      const tom = dist <= 2 ? rampa.claro : cor
      misturarPixel(f, px, py, tom, Math.round(230 * Math.min(1, intensidade * 1.1)))
      somarLuz(f, px, py, cor, 0.44 * intensidade)
    }
  }

  // Pontos brilhantes nas duas extremidades do cabeçote óptico.
  somarBrilho(f, frente, y0, 2.2, cor, 0.65 * queda)
  somarBrilho(f, frente, y1, 2.2, cor, 0.65 * queda)
}

/**
 * Desenha uma instância ativa de PixelFX 32-bit no `QuadroDual` no instante `agoraMs`.
 * Retorna `true` enquanto o efeito ainda estiver ativo e `false` ao encerrar.
 */
export function desenharInstanciaFx(
  f: QuadroDual,
  instancia: InstanciaFx,
  agoraMs: number,
  escala: number,
  paleta: PaletaPixel,
): boolean {
  const escalaSegura = Number.isFinite(escala) && escala > 0 ? escala : 1
  const decorrido = agoraMs - instancia.inicioMs
  if (!Number.isFinite(decorrido) || decorrido < 0) return true
  if (decorrido >= instancia.duracaoMs) return false

  const p = decorrido / instancia.duracaoMs
  const { evento, semente } = instancia

  switch (evento.tipo) {
    case 'mira':
      desenharMira(f, evento, p, escalaSegura, paleta)
      break
    case 'ondas':
      desenharOndas(f, evento, p, escalaSegura, paleta)
      break
    case 'feixe':
      desenharFeixe(f, evento, p, escalaSegura, paleta)
      break
    case 'pcb':
      desenharPcb(f, evento, p, escalaSegura, paleta, semente)
      break
    case 'selo':
      desenharSelo(f, evento, p, escalaSegura, paleta, semente)
      break
    case 'ignicao':
      desenharIgnicao(f, evento, p, escalaSegura, paleta)
      break
    case 'brasas':
      desenharBrasas(f, evento, p, escalaSegura, paleta, semente)
      break
    case 'faisca':
      desenharFaisca(f, evento, p, escalaSegura, paleta, semente)
      break
    case 'varredura':
      desenharVarredura(f, evento, p, escalaSegura, paleta)
      break
  }

  return true
}
