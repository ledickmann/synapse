// Utilitários puros de imagem PNG/APNG, paleta de `app/tokens.css` e resolvedor de imports para scripts Node.
// Compartilhado entre `scripts/folha-contato.ts` e `scripts/laboratorio.ts` sem dependências externas.
import { readFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { deflateSync } from 'node:zlib'
import { hexParaRgb, type NomeCorPixel, type PaletaPixel, type Rgb } from '../componentes/pixel/paleta.ts'

const RAIZ_PADRAO = path.resolve(import.meta.dirname, '..')
const ARQUIVO_TOKENS_PADRAO = path.join(RAIZ_PADRAO, 'app', 'tokens.css')
const ASSINATURA_PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

let resolvedorRegistrado = false

/**
 * Registra hooks de resolução do Node para permitir importar módulos TypeScript do projeto
 * com alias `@/` ou caminhos relativos sem extensão `.ts` a partir de scripts em `scripts/`.
 */
export function registrarResolvedorProjeto(raiz = RAIZ_PADRAO): void {
  if (resolvedorRegistrado) return
  resolvedorRegistrado = true
  registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier.startsWith('@/')) {
        const absoluto = path.join(raiz, specifier.slice(2))
        const comExt = /\.[a-z]+$/i.test(absoluto) ? absoluto : `${absoluto}.ts`
        return nextResolve(pathToFileURL(comExt).href, context)
      }
      try {
        return nextResolve(specifier, context)
      } catch (erro) {
        if (specifier.startsWith('.') && !/\.[a-z]+$/i.test(specifier)) {
          return nextResolve(`${specifier}.ts`, context)
        }
        throw erro
      }
    },
  })
}

/**
 * Lê os tokens `--color-sinapse-*` diretamente de `app/tokens.css` (G26)
 * e devolve uma `PaletaPixel` completa no mesmo formato de `lerPaletaPixel`.
 */
export function carregarPaleta(arquivoTokens = ARQUIVO_TOKENS_PADRAO): PaletaPixel {
  const css = readFileSync(arquivoTokens, 'utf8')
  const mapa = new Map<string, string>()
  for (const m of css.matchAll(/--color-sinapse-([\w-]+)\s*:\s*(#[0-9a-fA-F]{3,8})\s*;/g)) {
    const k = m[1]
    const v = m[2]
    if (k && v) mapa.set(k, v)
  }
  const ler = (k: string): string => mapa.get(k) ?? ''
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
  return { ...rgb, rgb, hex }
}

const TABELA_CRC = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    }
    t[n] = c >>> 0
  }
  return t
})()

/** Calcula o CRC32 IEEE 802.3 sem sinal (32 bits) usado em chunks PNG/APNG e hashes de quadros. */
export function crc32(buf: Uint8Array | Uint8ClampedArray): number {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) {
    const b = buf[i] ?? 0
    c = (TABELA_CRC[(c ^ b) & 0xff] ?? 0) ^ (c >>> 8)
  }
  return (c ^ 0xffffffff) >>> 0
}

/** Monta um chunk PNG/APNG binário completo (tamanho + tipo ASCII de 4 bytes + dados + CRC32). */
export function criarChunkPng(tipo: string, dados: Uint8Array): Buffer {
  const tamanho = Buffer.alloc(4)
  tamanho.writeUInt32BE(dados.length, 0)
  const cabecaTipo = Buffer.from(tipo, 'ascii')
  const corpo = Buffer.concat([cabecaTipo, Buffer.from(dados)])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(corpo), 0)
  return Buffer.concat([tamanho, corpo, crc])
}

function criarIhdr(w: number, h: number): Buffer {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(w, 0)
  ihdr.writeUInt32BE(h, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  ihdr[10] = 0
  ihdr[11] = 0
  ihdr[12] = 0
  return ihdr
}

function comprimirScanlinesRgba(rgba: Uint8ClampedArray, w: number, h: number): Buffer {
  const bruto = Buffer.alloc((w * 4 + 1) * h)
  for (let y = 0; y < h; y++) {
    const destLinha = y * (w * 4 + 1)
    bruto[destLinha] = 0
    const origLinha = y * w * 4
    bruto.set(rgba.subarray(origLinha, origLinha + w * 4), destLinha + 1)
  }
  return deflateSync(bruto, { level: 6 })
}

/** Codifica um buffer RGBA 8-bit (`w * h * 4`) em um arquivo PNG estático em Node puro. */
export function codificarPngRgba(rgba: Uint8ClampedArray, w: number, h: number): Buffer {
  const comprimido = comprimirScanlinesRgba(rgba, w, h)
  return Buffer.concat([
    ASSINATURA_PNG,
    criarChunkPng('IHDR', criarIhdr(w, h)),
    criarChunkPng('IDAT', comprimido),
    criarChunkPng('IEND', Buffer.alloc(0)),
  ])
}

/**
 * Codifica uma sequência de quadros RGBA 8-bit (`w * h * 4`) em APNG com laço contínuo (`acTL`, `fcTL`, `IDAT`/`fdAT`).
 * O laço contínuo (`num_plays = 0`) é exclusivo do laboratório de inspeção visual.
 */
export function codificarApng(
  quadros: readonly Uint8ClampedArray[],
  w: number,
  h: number,
  atrasoMs: number | readonly number[],
): Buffer {
  if (quadros.length === 0 || w < 1 || h < 1) {
    throw new Error(
      `codificarApng requer ao menos 1 quadro com dimensões válidas (recebido ${quadros.length}, ${w}x${h}).`,
    )
  }
  const chunks: Buffer[] = [ASSINATURA_PNG, criarChunkPng('IHDR', criarIhdr(w, h))]

  const actl = Buffer.alloc(8)
  actl.writeUInt32BE(quadros.length, 0)
  actl.writeUInt32BE(0, 4)
  chunks.push(criarChunkPng('acTL', actl))

  let sequencia = 0
  for (let i = 0; i < quadros.length; i++) {
    const quadro = quadros[i]
    if (!quadro) continue
    const msBruto = typeof atrasoMs === 'number' ? atrasoMs : (atrasoMs[i] ?? atrasoMs[atrasoMs.length - 1] ?? 100)
    const atrasoSeguro = Number.isFinite(msBruto) ? Math.max(1, Math.min(65535, Math.round(msBruto))) : 100

    const fctl = Buffer.alloc(26)
    fctl.writeUInt32BE(sequencia, 0)
    sequencia += 1
    fctl.writeUInt32BE(w, 4)
    fctl.writeUInt32BE(h, 8)
    fctl.writeUInt32BE(0, 12)
    fctl.writeUInt32BE(0, 16)
    fctl.writeUInt16BE(atrasoSeguro, 20)
    fctl.writeUInt16BE(1000, 22)
    fctl[24] = 0
    fctl[25] = 0
    chunks.push(criarChunkPng('fcTL', fctl))

    const comprimido = comprimirScanlinesRgba(quadro, w, h)
    if (i === 0) {
      chunks.push(criarChunkPng('IDAT', comprimido))
    } else {
      const fdat = Buffer.alloc(4 + comprimido.length)
      fdat.writeUInt32BE(sequencia, 0)
      sequencia += 1
      comprimido.copy(fdat, 4)
      chunks.push(criarChunkPng('fdAT', fdat))
    }
  }

  chunks.push(criarChunkPng('IEND', Buffer.alloc(0)))
  return Buffer.concat(chunks)
}

/** Imagem RGBA com dimensões inteiras explicitadas. */
export type ImagemRgba = {
  readonly w: number
  readonly h: number
  readonly rgba: Uint8ClampedArray
}

/**
 * Amplia um buffer RGBA por um fator inteiro `k >= 1` via vizinho mais próximo (nearest-neighbor),
 * preservando bordas nítidas sem mixels nem borramento.
 */
export function escalarVizinho(rgba: Uint8ClampedArray, w: number, h: number, k: number): ImagemRgba {
  const fator = Number.isFinite(k) ? Math.max(1, Math.floor(k)) : 1
  const nw = Math.max(1, Math.floor(w)) * fator
  const nh = Math.max(1, Math.floor(h)) * fator
  const saida = new Uint8ClampedArray(nw * nh * 4)

  for (let sy = 0; sy < h; sy++) {
    for (let sx = 0; sx < w; sx++) {
      const si = (sy * w + sx) * 4
      const r = rgba[si] ?? 0
      const g = rgba[si + 1] ?? 0
      const b = rgba[si + 2] ?? 0
      const a = rgba[si + 3] ?? 0
      for (let dy = 0; dy < fator; dy++) {
        const py = sy * fator + dy
        const baseLinha = py * nw
        for (let dx = 0; dx < fator; dx++) {
          const di = (baseLinha + sx * fator + dx) * 4
          saida[di] = r
          saida[di + 1] = g
          saida[di + 2] = b
          saida[di + 3] = a
        }
      }
    }
  }
  return { w: nw, h: nh, rgba: saida }
}

/** Compõe um buffer RGBA sobre um fundo opaco `Rgb`, devolvendo um novo buffer 100% opaco. */
export function comporSobreFundo(rgba: Uint8ClampedArray, w: number, h: number, fundo: Rgb): Uint8ClampedArray {
  const total = w * h * 4
  const saida = new Uint8ClampedArray(total)
  for (let i = 0; i + 3 < total; i += 4) {
    const sr = rgba[i] ?? 0
    const sg = rgba[i + 1] ?? 0
    const sb = rgba[i + 2] ?? 0
    const sa = rgba[i + 3] ?? 0
    if (sa === 0) {
      saida[i] = fundo[0]
      saida[i + 1] = fundo[1]
      saida[i + 2] = fundo[2]
      saida[i + 3] = 255
    } else if (sa === 255) {
      saida[i] = sr
      saida[i + 1] = sg
      saida[i + 2] = sb
      saida[i + 3] = 255
    } else {
      const a = sa / 255
      saida[i] = Math.min(255, Math.round(sr * a + fundo[0] * (1 - a)))
      saida[i + 1] = Math.min(255, Math.round(sg * a + fundo[1] * (1 - a)))
      saida[i + 2] = Math.min(255, Math.round(sb * a + fundo[2] * (1 - a)))
      saida[i + 3] = 255
    }
  }
  return saida
}

/**
 * Converte um buffer RGBA em silhueta binária (1-bit) sobre `fundo` para auditoria de leitura de forma (`SIL`).
 */
export function silhueta(
  rgba: Uint8ClampedArray,
  w: number,
  h: number,
  corSilhueta: Rgb,
  fundo: Rgb,
  limiarAlfa = 32,
): Uint8ClampedArray {
  const total = w * h * 4
  const saida = new Uint8ClampedArray(total)
  const limiar = Number.isFinite(limiarAlfa) ? Math.max(1, Math.min(255, Math.round(limiarAlfa))) : 32
  for (let i = 0; i + 3 < total; i += 4) {
    const sa = rgba[i + 3] ?? 0
    const cor = sa >= limiar ? corSilhueta : fundo
    saida[i] = cor[0]
    saida[i + 1] = cor[1]
    saida[i + 2] = cor[2]
    saida[i + 3] = 255
  }
  return saida
}

/**
 * Converte um buffer RGBA para escala de cinza por luminância Rec. 709 (`0.2126 R + 0.7152 G + 0.0722 B`),
 * compondo antes sobre `fundo` quando fornecido, para auditoria de separação de valores (`GRAY`).
 */
export function cinzaRec709(rgba: Uint8ClampedArray, w: number, h: number, fundo?: Rgb): Uint8ClampedArray {
  const base = fundo ? comporSobreFundo(rgba, w, h, fundo) : rgba
  const total = w * h * 4
  const saida = new Uint8ClampedArray(total)
  for (let i = 0; i + 3 < total; i += 4) {
    const r = base[i] ?? 0
    const g = base[i + 1] ?? 0
    const b = base[i + 2] ?? 0
    const lum = Math.min(255, Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b))
    saida[i] = lum
    saida[i + 1] = lum
    saida[i + 2] = lum
    saida[i + 3] = 255
  }
  return saida
}
