// Leitura em runtime dos tokens `--color-sinapse-*` para o motor pixel dual-buffer (G26).
// Nenhum literal de cor entra neste módulo: todas as cores nascem de `app/tokens.css`.

/** Tupla imutável de canais RGB inteiros no intervalo `[0..255]`. */
export type Rgb = readonly [r: number, g: number, b: number]

/** Nomes tipados de todas as cores de `app/tokens.css` disponíveis para renderização em pixel art. */
export type NomeCorPixel =
  | 'fundoBaixo'
  | 'fundo'
  | 'fundoAlto'
  | 'ceu'
  | 'azul'
  | 'linha'
  | 'poeira'
  | 'acento'
  | 'brasa'
  | 'pessego'
  | 'dourado'
  | 'rosa'
  | 'estrela'
  | 'ferrugem'
  | 'marrom'
  | 'texto'
  | 'textoSuave'
  | 'logoLetra'
  | 'logoAcento'
  | 'whatsapp'
  | 'whatsappEscuro'

/** Paleta completa lida de `app/tokens.css`, exposta em tuplas `Rgb` e nas strings hex originais. */
export type PaletaPixel = Readonly<Record<NomeCorPixel, Rgb>> & {
  readonly rgb: Readonly<Record<NomeCorPixel, Rgb>>
  readonly hex: Readonly<Record<NomeCorPixel, string>>
}

const HEX_SEIS = /^[0-9a-fA-F]{6}$/
const HEX_TRES = /^[0-9a-fA-F]{3}$/
const FALLBACK_RGB: Rgb = [0, 0, 0]
const CACHE_PALETA = new WeakMap<Element, PaletaPixel>()

function limitarCanal(valor: number): number {
  if (!Number.isFinite(valor)) return 0
  return Math.min(255, Math.max(0, Math.round(valor)))
}

/**
 * Converte uma string hexadecimal (`#rrggbb`, `#rgb` ou sem `#`) em tupla `Rgb`.
 * Retorna `[0, 0, 0]` sem literais de cor caso a entrada esteja vazia ou malformada.
 */
export function hexParaRgb(hex: string): Rgb {
  const texto = hex.trim()
  const corpo = texto.startsWith('#') ? texto.slice(1) : texto

  if (HEX_SEIS.test(corpo)) {
    const r = Number.parseInt(corpo.slice(0, 2), 16)
    const g = Number.parseInt(corpo.slice(2, 4), 16)
    const b = Number.parseInt(corpo.slice(4, 6), 16)
    return [limitarCanal(r), limitarCanal(g), limitarCanal(b)]
  }

  if (HEX_TRES.test(corpo)) {
    const c0 = corpo[0] ?? '0'
    const c1 = corpo[1] ?? '0'
    const c2 = corpo[2] ?? '0'
    const r = Number.parseInt(`${c0}${c0}`, 16)
    const g = Number.parseInt(`${c1}${c1}`, 16)
    const b = Number.parseInt(`${c2}${c2}`, 16)
    return [limitarCanal(r), limitarCanal(g), limitarCanal(b)]
  }

  return FALLBACK_RGB
}

/**
 * Escala o brilho de uma tupla `Rgb` por `fator` (`< 1` escurece, `> 1` clareia), saturando em `[0..255]`.
 * Entradas não finitas retornam `[0, 0, 0]` (ou `[255, 255, 255]` para `+Infinity`).
 */
export function sombrearRgb(cor: Rgb, fator: number): Rgb {
  if (fator === Number.POSITIVE_INFINITY) return [255, 255, 255]
  if (!Number.isFinite(fator) || fator <= 0) return FALLBACK_RGB
  return [limitarCanal(cor[0] * fator), limitarCanal(cor[1] * fator), limitarCanal(cor[2] * fator)]
}

/**
 * Interpola linearmente duas cores `Rgb` no parâmetro `t` limitado a `[0..1]`.
 * Protege `NaN` (trata como `0`) e infinitos (`+Infinity` vira `1`, `-Infinity` vira `0`).
 */
export function misturarRgb(a: Rgb, b: Rgb, t: number): Rgb {
  const k = t === Number.POSITIVE_INFINITY ? 1 : Number.isFinite(t) ? Math.min(1, Math.max(0, t)) : 0
  return [
    limitarCanal(a[0] + (b[0] - a[0]) * k),
    limitarCanal(a[1] + (b[1] - a[1]) * k),
    limitarCanal(a[2] + (b[2] - a[2]) * k),
  ]
}

/** Tupla HSV com matiz em graus `[0..360)`, saturação `[0..1]` e valor `[0..1]`. */
export type Hsv = readonly [h: number, s: number, v: number]

/** Rampa de 7 degraus discretos com hue-shifting derivada em runtime dos tokens de `app/tokens.css`. */
export type RampaPixel = {
  readonly profunda: Rgb
  readonly sombra: Rgb
  readonly base: Rgb
  readonly meioClaro: Rgb
  readonly claro: Rgb
  readonly pico: Rgb
  readonly degraus: readonly [Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb]
}

/** Opções para geração de uma rampa perceptual com guarda de contraste mínimo sobre o fundo. */
export type OpcoesRampaPixel = {
  /** Cor de fundo usada na verificação de contraste (padrão `paleta.fundo`). */
  readonly fundo?: Rgb
  /** Contraste mínimo WCAG da sombra principal sobre `fundo` (padrão `2.5`). */
  readonly contrasteMinSombra?: number
  /** Contraste mínimo WCAG da sombra profunda sobre `fundo` (padrão `1.8`). */
  readonly contrasteMinProfunda?: number
}

function linearizarCanalSrgb(canal: number): number {
  const s = Math.min(1, Math.max(0, (Number.isFinite(canal) ? canal : 0) / 255))
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
}

/** Calcula a luminância relativa WCAG 2.x (`[0..1]`) de uma cor `Rgb`. */
export function luminanciaRelativa(cor: Rgb): number {
  const r = linearizarCanalSrgb(cor[0])
  const g = linearizarCanalSrgb(cor[1])
  const b = linearizarCanalSrgb(cor[2])
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Calcula a razão de contraste WCAG 2.x (`[1..21]`) entre duas cores `Rgb`. */
export function razaoContraste(a: Rgb, b: Rgb): number {
  const ya = luminanciaRelativa(a)
  const yb = luminanciaRelativa(b)
  const maior = Math.max(ya, yb)
  const menor = Math.min(ya, yb)
  return (maior + 0.05) / (menor + 0.05)
}

/** Converte `Rgb` (`0..255`) em tupla `Hsv` (`h` em graus `[0..360)`, `s` e `v` em `[0..1]`). */
export function rgbParaHsv(cor: Rgb): Hsv {
  const r = limitarCanal(cor[0]) / 255
  const g = limitarCanal(cor[1]) / 255
  const b = limitarCanal(cor[2]) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const delta = max - min

  let h = 0
  if (delta > 0) {
    if (max === r) h = 60 * (((g - b) / delta) % 6)
    else if (max === g) h = 60 * ((b - r) / delta + 2)
    else h = 60 * ((r - g) / delta + 4)
  }
  if (h < 0) h += 360

  const s = max === 0 ? 0 : delta / max
  return [h, s, max]
}

/** Converte `Hsv` (`h` em graus, `s` e `v` em `[0..1]`) em tupla `Rgb` (`0..255`). */
export function hsvParaRgb(hsv: Hsv): Rgb {
  const hBruto = Number.isFinite(hsv[0]) ? ((hsv[0] % 360) + 360) % 360 : 0
  const s = Number.isFinite(hsv[1]) ? Math.min(1, Math.max(0, hsv[1])) : 0
  const v = Number.isFinite(hsv[2]) ? Math.min(1, Math.max(0, hsv[2])) : 0

  const c = v * s
  const x = c * (1 - Math.abs(((hBruto / 60) % 2) - 1))
  const m = v - c

  let r1 = 0
  let g1 = 0
  let b1 = 0
  if (hBruto < 60) {
    r1 = c
    g1 = x
  } else if (hBruto < 120) {
    r1 = x
    g1 = c
  } else if (hBruto < 180) {
    g1 = c
    b1 = x
  } else if (hBruto < 240) {
    g1 = x
    b1 = c
  } else if (hBruto < 300) {
    r1 = x
    b1 = c
  } else {
    r1 = c
    b1 = x
  }

  return [limitarCanal((r1 + m) * 255), limitarCanal((g1 + m) * 255), limitarCanal((b1 + m) * 255)]
}

function menorArcoGraus(de: number, para: number): number {
  return ((para - de + 540) % 360) - 180
}

/**
 * Desloca uma cor `base` no espaço HSV com hue-shifting 100% derivado dos tokens de `paleta` (G26):
 * - Sombras (`delta < 0`): giram em direção ao polo frio índigo-violeta derivado de `fundoBaixo` (25% rumo a `rosa`),
 *   evitando que tons quentes (`dourado`, `acento`, `pessego`) cruzem o verde ou fiquem cinza-barrentos.
 * - Luzes (`delta > 0`): giram suavemente rumo ao polo quente de `dourado`/`estrela` subindo luminância.
 */
export function deslocarTom(base: Rgb, paleta: PaletaPixel, delta: number): Rgb {
  if (!Number.isFinite(delta) || delta === 0) return base
  const d = Math.min(1, Math.max(-1, delta))
  const [hb, sb, vb] = rgbParaHsv(base)
  const [hf, sf, vf] = rgbParaHsv(paleta.fundoBaixo)
  const [hr] = rgbParaHsv(paleta.rosa)
  const [he, se, ve] = rgbParaHsv(paleta.estrela)

  if (d < 0) {
    const k = -d
    // Polo frio derivado em runtime (~243.3°): quentes giram anti-horário (âmbar/vinho), frios giram horário (cobalto/índigo).
    const poloFrio = (((hf + 0.25 * menorArcoGraus(hf, hr)) % 360) + 360) % 360
    const arco = menorArcoGraus(hb, poloFrio)
    const passoH = Math.sign(arco) * Math.min(Math.abs(arco), 38 * k)
    const novoH = (((hb + passoH) % 360) + 360) % 360
    const novoS = Math.min(1, sb + (Math.max(sb, sf) - sb) * 0.55 * k + 0.14 * k)
    const novoV = Math.max(vf + 0.14, vb * (1 - 0.56 * k))
    const shifted = hsvParaRgb([novoH, novoS, novoV])
    return misturarRgb(shifted, paleta.fundoBaixo, 0.12 * k * k)
  }

  const k = d
  const arco = menorArcoGraus(hb, he)
  // Limite mais contido para azuis/cianos evitarem deriva para verde-menta ao iluminar.
  const limiteRotacao = hb >= 165 && hb <= 240 ? 16 : 24
  const passoH = Math.sign(arco) * Math.min(Math.abs(arco), limiteRotacao * k)
  const novoH = (((hb + passoH) % 360) + 360) % 360
  const novoS = Math.max(se, sb * (1 - 0.62 * k) + se * 0.35 * k)
  const novoV = Math.min(ve, vb + (ve - vb) * (0.72 * k))
  const shifted = hsvParaRgb([novoH, novoS, novoV])
  return misturarRgb(shifted, paleta.estrela, 0.25 * k * k)
}

/**
 * Ajusta o brilho/mistura de `cor` em busca binária (6 passos) até atingir `crMin` sobre `fundo`,
 * mantendo o matiz hue-shifted sem desaparecer em superfícies escuras.
 */
export function garantirContrasteMinimo(cor: Rgb, fundo: Rgb, crMin: number, referenciaClaro?: Rgb): Rgb {
  if (!Number.isFinite(crMin) || crMin <= 1) return cor
  if (razaoContraste(cor, fundo) >= crMin) return cor

  const [h, s, vInicial] = rgbParaHsv(cor)
  let baixo = vInicial
  let alto = 1
  let melhor = cor

  for (let i = 0; i < 6; i++) {
    const meio = (baixo + alto) * 0.5
    const candidato = hsvParaRgb([h, s, meio])
    if (razaoContraste(candidato, fundo) >= crMin) {
      melhor = candidato
      alto = meio
    } else {
      baixo = meio
    }
  }

  if (razaoContraste(melhor, fundo) >= crMin || referenciaClaro === undefined) return melhor

  let tBaixo = 0
  let tAlto = 1
  let resultado = melhor
  for (let i = 0; i < 6; i++) {
    const tMeio = (tBaixo + tAlto) * 0.5
    const candidato = misturarRgb(melhor, referenciaClaro, tMeio)
    if (razaoContraste(candidato, fundo) >= crMin) {
      resultado = candidato
      tAlto = tMeio
    } else {
      tBaixo = tMeio
    }
  }
  return resultado
}

/**
 * Monta uma rampa discreta de 7 degraus hue-shifted a partir de `base` e dos tokens de `paleta`,
 * garantindo contraste mínimo configurável nas sombras sobre `opcoes.fundo` (padrão `paleta.fundo`).
 */
export function criarRampaPixel(base: Rgb, paleta: PaletaPixel, opcoes?: OpcoesRampaPixel): RampaPixel {
  const fundo = opcoes?.fundo ?? paleta.fundo
  const crSombra = opcoes?.contrasteMinSombra ?? 2.5
  const crProfunda = opcoes?.contrasteMinProfunda ?? 1.8

  const profundaBruta = deslocarTom(base, paleta, -0.85)
  const sombraBruta = deslocarTom(base, paleta, -0.48)
  const profunda = garantirContrasteMinimo(profundaBruta, fundo, crProfunda, base)
  const sombra = garantirContrasteMinimo(sombraBruta, fundo, crSombra, base)
  const meioClaro = deslocarTom(base, paleta, 0.32)
  const claro = deslocarTom(base, paleta, 0.65)
  const pico = misturarRgb(claro, paleta.estrela, 0.68)

  return {
    profunda,
    sombra,
    base,
    meioClaro,
    claro,
    pico,
    degraus: [profunda, sombra, base, meioClaro, claro, pico, paleta.estrela],
  }
}

/**
 * Escolhe um degrau discreto da rampa sem interpolação linear no plano de cor (`at()` do pixelfx).
 */
export function escolherDegrauRampa(degraus: readonly Rgb[], t: number): Rgb {
  const total = degraus.length
  if (total === 0) return FALLBACK_RGB
  const k = t === Number.POSITIVE_INFINITY ? 1 : Number.isFinite(t) ? Math.min(1, Math.max(0, t)) : 0
  const idx = Math.min(total - 1, Math.floor(k * total))
  return degraus[idx] ?? FALLBACK_RGB
}

/**
 * Lê todas as cores `--color-sinapse-*` em runtime a partir de `raiz` (padrão `document.documentElement`).
 * Mantém conformidade estrita com G26 e degrada com segurança fora do navegador.
 */
export function lerPaletaPixel(raiz?: Element): PaletaPixel {
  const alvo = raiz ?? (typeof document !== 'undefined' ? document.documentElement : null)
  if (alvo !== null) {
    const cacheada = CACHE_PALETA.get(alvo)
    if (cacheada !== undefined) return cacheada
  }
  const estilo = alvo && typeof getComputedStyle === 'function' ? getComputedStyle(alvo) : null
  const ler = (token: string): string => (estilo ? estilo.getPropertyValue(`--color-sinapse-${token}`).trim() : '')

  const hex: Record<NomeCorPixel, string> = {
    fundoBaixo: ler('fundo-baixo'),
    fundo: ler('fundo'),
    fundoAlto: ler('fundo-alto'),
    ceu: ler('ceu'),
    azul: ler('azul'),
    linha: ler('linha'),
    poeira: ler('poeira'),
    acento: ler('acento'),
    brasa: ler('brasa'),
    pessego: ler('pessego'),
    dourado: ler('dourado'),
    rosa: ler('rosa'),
    estrela: ler('estrela'),
    ferrugem: ler('ferrugem'),
    marrom: ler('marrom'),
    texto: ler('texto'),
    textoSuave: ler('texto-suave'),
    logoLetra: ler('logo-letra'),
    logoAcento: ler('logo-acento'),
    whatsapp: ler('whatsapp'),
    whatsappEscuro: ler('whatsapp-escuro'),
  }

  const rgb: Record<NomeCorPixel, Rgb> = {
    fundoBaixo: hexParaRgb(hex.fundoBaixo),
    fundo: hexParaRgb(hex.fundo),
    fundoAlto: hexParaRgb(hex.fundoAlto),
    ceu: hexParaRgb(hex.ceu),
    azul: hexParaRgb(hex.azul),
    linha: hexParaRgb(hex.linha),
    poeira: hexParaRgb(hex.poeira),
    acento: hexParaRgb(hex.acento),
    brasa: hexParaRgb(hex.brasa),
    pessego: hexParaRgb(hex.pessego),
    dourado: hexParaRgb(hex.dourado),
    rosa: hexParaRgb(hex.rosa),
    estrela: hexParaRgb(hex.estrela),
    ferrugem: hexParaRgb(hex.ferrugem),
    marrom: hexParaRgb(hex.marrom),
    texto: hexParaRgb(hex.texto),
    textoSuave: hexParaRgb(hex.textoSuave),
    logoLetra: hexParaRgb(hex.logoLetra),
    logoAcento: hexParaRgb(hex.logoAcento),
    whatsapp: hexParaRgb(hex.whatsapp),
    whatsappEscuro: hexParaRgb(hex.whatsappEscuro),
  }

  const paleta: PaletaPixel = {
    ...rgb,
    rgb,
    hex,
  }

  if (alvo !== null && hex.fundo !== '') {
    CACHE_PALETA.set(alvo, paleta)
  }

  return paleta
}
