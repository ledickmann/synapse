// Gera folhas de contato PNG em `verificacao/folhas-contato/` em Node puro (zero dependências extras).
// Lê tokens reais de `app/tokens.css` (G26), renderiza sprites/mascotes/efeitos sobre os fundos da Carina
// em 5 colunas (`1X`, `2X`, `4X` nearest-neighbor, `SIL` 1-bit e `GRAY` luminância Rec. 709) para crítica visual.
// Uso: pnpm verificar:folhas
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { deflateSync } from 'node:zlib'

const RAIZ = path.resolve(import.meta.dirname, '..')
const ARQUIVO_TOKENS = path.join(RAIZ, 'app', 'tokens.css')
const PASTA_SAIDA = path.join(RAIZ, 'verificacao', 'folhas-contato')

// Permite importar módulos TypeScript do projeto com alias `@/` ou caminhos relativos sem extensão `.ts`.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('@/')) {
      const absoluto = path.join(RAIZ, specifier.slice(2))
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

const { desenharDende } = await import('../componentes/mascote/dende.ts')
const { criarQuadro, descarregarQuadro, limparQuadro } = await import('../componentes/pixel/buffer.ts')
const { criarInstanciaFx, desenharInstanciaFx } = await import('../componentes/pixel/efeitos.ts')
const { criarRampaPixel, hexParaRgb } = await import('../componentes/pixel/paleta.ts')
const { desenharSpriteNoQuadro } = await import('../componentes/pixel/spriteQuadro.ts')
const { ALTURA_OPERADOR, desenharAtuacaoOperador, LARGURA_OPERADOR } = await import('../componentes/rede/atuacao.ts')
const { CATALOGO_SPRITES } = await import('../lib/sprites/catalogo.ts')

type Rgb = readonly [number, number, number]
type Paleta = Awaited<ReturnType<typeof carregarPaleta>>

function carregarPaleta() {
  const css = readFileSync(ARQUIVO_TOKENS, 'utf8')
  const mapa = new Map<string, string>()
  for (const m of css.matchAll(/--color-sinapse-([\w-]+)\s*:\s*(#[0-9a-fA-F]{3,8})\s*;/g)) {
    const k = m[1]
    const v = m[2]
    if (k && v) mapa.set(k, v)
  }
  const ler = (k: string): string => mapa.get(k) ?? ''
  const hex = {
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
  const rgb = {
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

// Encoder PNG RGBA 8-bit puro em Node (`node:zlib` + CRC32 IEEE), sem dependências externas.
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

function crc32(buf: Uint8Array): number {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) {
    const b = buf[i] ?? 0
    c = (TABELA_CRC[(c ^ b) & 0xff] ?? 0) ^ (c >>> 8)
  }
  return (c ^ 0xffffffff) >>> 0
}

function criarChunkPng(tipo: string, dados: Uint8Array): Buffer {
  const tamanho = Buffer.alloc(4)
  tamanho.writeUInt32BE(dados.length, 0)
  const cabecaTipo = Buffer.from(tipo, 'ascii')
  const corpo = Buffer.concat([cabecaTipo, Buffer.from(dados)])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(corpo), 0)
  return Buffer.concat([tamanho, corpo, crc])
}

function codificarPngRgba(rgba: Uint8ClampedArray, w: number, h: number): Buffer {
  const assinatura = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(w, 0)
  ihdr.writeUInt32BE(h, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  ihdr[10] = 0
  ihdr[11] = 0
  ihdr[12] = 0

  const bruto = Buffer.alloc((w * 4 + 1) * h)
  for (let y = 0; y < h; y++) {
    const destLinha = y * (w * 4 + 1)
    bruto[destLinha] = 0
    const origLinha = y * w * 4
    bruto.set(rgba.subarray(origLinha, origLinha + w * 4), destLinha + 1)
  }
  const comprimido = deflateSync(bruto, { level: 6 })
  return Buffer.concat([
    assinatura,
    criarChunkPng('IHDR', ihdr),
    criarChunkPng('IDAT', comprimido),
    criarChunkPng('IEND', Buffer.alloc(0)),
  ])
}

type TelaPng = {
  readonly w: number
  readonly h: number
  readonly dados: Uint8ClampedArray
}

function criarTela(w: number, h: number, fundo: Rgb): TelaPng {
  const dados = new Uint8ClampedArray(w * h * 4)
  for (let i = 0; i < dados.length; i += 4) {
    dados[i] = fundo[0]
    dados[i + 1] = fundo[1]
    dados[i + 2] = fundo[2]
    dados[i + 3] = 255
  }
  return { w, h, dados }
}

function pintarBloco(tela: TelaPng, x: number, y: number, w: number, h: number, cor: Rgb): void {
  const x0 = Math.max(0, Math.floor(x))
  const y0 = Math.max(0, Math.floor(y))
  const x1 = Math.min(tela.w, Math.floor(x + w))
  const y1 = Math.min(tela.h, Math.floor(y + h))
  for (let py = y0; py < y1; py++) {
    for (let px = x0; px < x1; px++) {
      const i = (py * tela.w + px) * 4
      tela.dados[i] = cor[0]
      tela.dados[i + 1] = cor[1]
      tela.dados[i + 2] = cor[2]
      tela.dados[i + 3] = 255
    }
  }
}

function colarRgbaAmpliado(
  tela: TelaPng,
  src: Uint8ClampedArray,
  sw: number,
  sh: number,
  ox: number,
  oy: number,
  escala: number,
  fundo: Rgb,
  modo: 'normal' | 'silhueta' | 'cinza',
  corSilhueta: Rgb,
): void {
  pintarBloco(tela, ox, oy, sw * escala, sh * escala, fundo)
  for (let sy = 0; sy < sh; sy++) {
    for (let sx = 0; sx < sw; sx++) {
      const si = (sy * sw + sx) * 4
      const sr = src[si] ?? 0
      const sg = src[si + 1] ?? 0
      const sb = src[si + 2] ?? 0
      const sa = src[si + 3] ?? 0
      if (sa === 0) continue

      let r: number
      let g: number
      let b: number
      if (modo === 'silhueta') {
        if (sa < 32) continue
        r = corSilhueta[0]
        g = corSilhueta[1]
        b = corSilhueta[2]
      } else {
        const a = sa / 255
        r = Math.min(255, Math.round(sr * a + fundo[0] * (1 - a)))
        g = Math.min(255, Math.round(sg * a + fundo[1] * (1 - a)))
        b = Math.min(255, Math.round(sb * a + fundo[2] * (1 - a)))
        if (modo === 'cinza') {
          const lum = Math.min(255, Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b))
          r = lum
          g = lum
          b = lum
        }
      }

      for (let dy = 0; dy < escala; dy++) {
        const py = oy + sy * escala + dy
        if (py < 0 || py >= tela.h) continue
        for (let dx = 0; dx < escala; dx++) {
          const px = ox + sx * escala + dx
          if (px < 0 || px >= tela.w) continue
          const di = (py * tela.w + px) * 4
          tela.dados[di] = r
          tela.dados[di + 1] = g
          tela.dados[di + 2] = b
          tela.dados[di + 3] = 255
        }
      }
    }
  }
}

type ItemFolha = {
  readonly w: number
  readonly h: number
  readonly rgba: Uint8ClampedArray
  readonly fundo: Rgb
}

function montarFolha5Colunas(itens: readonly ItemFolha[], paleta: Paleta): Buffer {
  const pad = 12
  const maxW = Math.max(...itens.map((i) => i.w))
  const maxH = Math.max(...itens.map((i) => i.h))
  const col1 = maxW
  const col2 = maxW * 2
  const col4 = maxW * 4
  const colSil = maxW * 2
  const colGray = maxW * 2
  const largura = pad * 6 + col1 + col2 + col4 + colSil + colGray
  const alturaLinha = maxH * 4 + pad
  const altura = pad + itens.length * alturaLinha
  const tela = criarTela(largura, altura, paleta.fundoBaixo)

  for (let idx = 0; idx < itens.length; idx++) {
    const item = itens[idx]
    if (!item) continue
    const yBase = pad + idx * alturaLinha
    let x = pad
    colarRgbaAmpliado(tela, item.rgba, item.w, item.h, x, yBase, 1, item.fundo, 'normal', paleta.estrela)
    x += col1 + pad
    colarRgbaAmpliado(tela, item.rgba, item.w, item.h, x, yBase, 2, item.fundo, 'normal', paleta.estrela)
    x += col2 + pad
    colarRgbaAmpliado(tela, item.rgba, item.w, item.h, x, yBase, 4, item.fundo, 'normal', paleta.estrela)
    x += col4 + pad
    colarRgbaAmpliado(tela, item.rgba, item.w, item.h, x, yBase, 2, paleta.fundoBaixo, 'silhueta', paleta.estrela)
    x += colSil + pad
    colarRgbaAmpliado(tela, item.rgba, item.w, item.h, x, yBase, 2, item.fundo, 'cinza', paleta.estrela)
  }

  return codificarPngRgba(tela.dados, tela.w, tela.h)
}

const paleta = carregarPaleta()
mkdirSync(PASTA_SAIDA, { recursive: true })

// 1. Folha do Dendê 32-bit em 5 variantes cromáticas hue-shifted + aceno wave=3.
const variantesDende = [
  { body: paleta.acento, tip: paleta.dourado, core: paleta.estrela, fundo: paleta.fundo, wave: 0 as const },
  { body: paleta.dourado, tip: paleta.azul, core: paleta.acento, fundo: paleta.fundoBaixo, wave: 0 as const },
  { body: paleta.rosa, tip: paleta.azul, core: paleta.rosa, fundo: paleta.fundoBaixo, wave: 0 as const },
  { body: paleta.pessego, tip: paleta.whatsapp, core: paleta.whatsapp, fundo: paleta.marrom, wave: 3 as const },
  { body: paleta.azul, tip: paleta.dourado, core: paleta.dourado, fundo: paleta.fundoBaixo, wave: 0 as const },
]
const itensDende: ItemFolha[] = variantesDende.map((v) => {
  const q = criarQuadro(40, 40)
  limparQuadro(q, v.fundo, 0)
  const rampa = criarRampaPixel(v.body, paleta, { fundo: v.fundo })
  desenharDende(q, 7, 8, {
    body: v.body,
    shadow: rampa.sombra,
    hi: rampa.claro,
    tip: v.tip,
    core: v.core,
    fundo: v.fundo,
    estrela: paleta.estrela,
    estado: v.wave === 3 ? 'happy' : 'idle',
    wave: v.wave,
    groundShadow: true,
  })
  const rgba = new Uint8ClampedArray(q.col.length)
  descarregarQuadro(q, rgba)
  return { w: q.w, h: q.h, rgba, fundo: v.fundo }
})
writeFileSync(path.join(PASTA_SAIDA, 'dende-variantes.png'), montarFolha5Colunas(itensDende, paleta))

// 2. Folha completa do catálogo declarativo `lib/sprites/catalogo.ts`.
const itensSprites: ItemFolha[] = CATALOGO_SPRITES.map((sprite) => {
  const q = criarQuadro(sprite.largura, sprite.altura)
  limparQuadro(q, paleta.fundoBaixo, 0)
  desenharSpriteNoQuadro(q, sprite, 0, 0, paleta, { corAtual: paleta.texto })
  const rgba = new Uint8ClampedArray(q.col.length)
  descarregarQuadro(q, rgba)
  return { w: q.w, h: q.h, rgba, fundo: paleta.fundoBaixo }
})
writeFileSync(path.join(PASTA_SAIDA, 'sprites-catalogo.png'), montarFolha5Colunas(itensSprites, paleta))

// 3. Folha do Operador 32-bit cobrindo carregando + hit-stop congelado (0 e 45 ms) + arco ativo.
const quadrosOperador = [
  { estagio: 'carregando' as const, progresso: 0.7, tempoMs: 120 },
  { estagio: 'disparando' as const, progresso: 0.05, tempoMs: 10 },
  { estagio: 'disparando' as const, progresso: 0.2, tempoMs: 65 },
  { estagio: 'disparando' as const, progresso: 0.55, tempoMs: 190 },
]
const itensOperador: ItemFolha[] = quadrosOperador.map((cfg) => {
  const q = criarQuadro(LARGURA_OPERADOR, ALTURA_OPERADOR)
  desenharAtuacaoOperador(q, paleta, {
    estagio: cfg.estagio,
    progresso: cfg.progresso,
    tempoMs: cfg.tempoMs,
    servico: 'site',
    lookX: 1,
    lookY: 0,
    movimento: true,
  })
  const rgba = new Uint8ClampedArray(q.col.length)
  descarregarQuadro(q, rgba)
  return { w: q.w, h: q.h, rgba, fundo: paleta.fundoBaixo }
})
writeFileSync(path.join(PASTA_SAIDA, 'operador-act.png'), montarFolha5Colunas(itensOperador, paleta))

// 4. Folha dos PixelFX (incluindo os novos `faisca` e `varredura`, mais `mira` e `ondas`).
const amostrasFx = [
  criarInstanciaFx({ tipo: 'mira', rect: { left: 24, top: 20, width: 72, height: 32 }, cor: 'dourado' }, 0, 1),
  criarInstanciaFx({ tipo: 'ondas', x: 60, y: 36, cor: 'azul' }, 0, 2),
  criarInstanciaFx({ tipo: 'faisca', x: 60, y: 36, cor: 'whatsapp' }, 0, 3),
  criarInstanciaFx({ tipo: 'varredura', rect: { left: 16, top: 16, width: 88, height: 40 }, cor: 'azul' }, 0, 4),
]
const itensFx: ItemFolha[] = amostrasFx.map((inst) => {
  const q = criarQuadro(64, 40)
  limparQuadro(q, paleta.fundoBaixo, 0)
  desenharInstanciaFx(q, inst, inst.duracaoMs * 0.35, 2, paleta)
  const rgba = new Uint8ClampedArray(q.col.length)
  descarregarQuadro(q, rgba)
  return { w: q.w, h: q.h, rgba, fundo: paleta.fundoBaixo }
})
writeFileSync(path.join(PASTA_SAIDA, 'efeitos-fx.png'), montarFolha5Colunas(itensFx, paleta))

console.log(`Folhas de contato PNG gravadas em ${path.relative(RAIZ, PASTA_SAIDA)} (4 arquivos).`)
