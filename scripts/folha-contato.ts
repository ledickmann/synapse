// Gera folhas de contato PNG em `verificacao/folhas-contato/` em Node puro (zero dependências extras).
// Lê tokens reais de `app/tokens.css` (G26), renderiza sprites/mascotes/efeitos sobre os fundos da Carina
// em 5 colunas (`1X`, `2X`, `4X` nearest-neighbor, `SIL` 1-bit e `GRAY` luminância Rec. 709) para crítica visual.
// Uso: pnpm verificar:folhas
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import type { PaletaPixel, Rgb } from '../componentes/pixel/paleta.ts'
import { carregarPaleta, codificarPngRgba, registrarResolvedorProjeto } from './imagem.ts'

const RAIZ = path.resolve(import.meta.dirname, '..')
const PASTA_SAIDA = path.join(RAIZ, 'verificacao', 'folhas-contato')

registrarResolvedorProjeto(RAIZ)

const { desenharDende } = await import('../componentes/mascote/dende.ts')
const { montarFolhasDeAcoes } = await import('./folha-acoes.ts')
const { CONTRATOS_CENAS_DENDE, desenharCenaDendeLote3 } = await import('../componentes/mascote/cenas.ts')
const { CONTRATOS_BOTOES_LOTE1, desenharAnimacaoBotao } = await import('../componentes/pixel/botoes.ts')
const { CONTRATOS_ESTADOS_LOTE2, desenharAnimacaoEstado } = await import('../componentes/pixel/estados.ts')
const { CONTRATOS_PASSAGENS_LOTE4, desenharPassagemLote4 } = await import('../componentes/pixel/passagens.ts')
const { criarQuadro, descarregarQuadro, limparQuadro } = await import('../componentes/pixel/buffer.ts')
const { criarInstanciaFx, desenharInstanciaFx } = await import('../componentes/pixel/efeitos.ts')
const { desenharFendaPrisma } = await import('../componentes/pixel/fenda.ts')
const { criarRampaPixel } = await import('../componentes/pixel/paleta.ts')
const { desenharSpriteNoQuadro } = await import('../componentes/pixel/spriteQuadro.ts')
const { ALTURA_OPERADOR, desenharAtuacaoOperador, LARGURA_OPERADOR } = await import('../componentes/rede/atuacao.ts')
const { CATALOGO_SPRITES } = await import('../lib/sprites/extras.ts')

type Paleta = PaletaPixel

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

// 1. Folha do Dendê 32-bit em 5 variantes cromáticas hue-shifted + aceno wave=3 + 4 poses novas do Lote 3.
const variantesDende = [
  {
    body: paleta.acento,
    tip: paleta.dourado,
    core: paleta.estrela,
    fundo: paleta.fundo,
    wave: 0 as const,
    pose: 'padrao' as const,
  },
  {
    body: paleta.dourado,
    tip: paleta.azul,
    core: paleta.acento,
    fundo: paleta.fundoBaixo,
    wave: 0 as const,
    pose: 'padrao' as const,
  },
  {
    body: paleta.rosa,
    tip: paleta.azul,
    core: paleta.rosa,
    fundo: paleta.fundoBaixo,
    wave: 0 as const,
    pose: 'padrao' as const,
  },
  {
    body: paleta.pessego,
    tip: paleta.whatsapp,
    core: paleta.whatsapp,
    fundo: paleta.marrom,
    wave: 3 as const,
    pose: 'padrao' as const,
  },
  {
    body: paleta.azul,
    tip: paleta.dourado,
    core: paleta.dourado,
    fundo: paleta.fundoBaixo,
    wave: 0 as const,
    pose: 'padrao' as const,
  },
  {
    body: paleta.acento,
    tip: paleta.dourado,
    core: paleta.dourado,
    fundo: paleta.fundoBaixo,
    wave: 0 as const,
    pose: 'espreguicar' as const,
  },
  {
    body: paleta.acento,
    tip: paleta.dourado,
    core: paleta.dourado,
    fundo: paleta.fundoBaixo,
    wave: 0 as const,
    pose: 'polir' as const,
  },
  {
    body: paleta.dourado,
    tip: paleta.estrela,
    core: paleta.acento,
    fundo: paleta.fundoBaixo,
    wave: 0 as const,
    pose: 'tropeco' as const,
  },
  {
    body: paleta.rosa,
    tip: paleta.whatsapp,
    core: paleta.whatsapp,
    fundo: paleta.fundoBaixo,
    wave: 0 as const,
    pose: 'carimbo' as const,
  },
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
    estado: v.wave === 3 || v.pose === 'espreguicar' ? 'happy' : v.pose === 'tropeco' ? 'attention' : 'idle',
    pose: v.pose,
    wave: v.wave,
    groundShadow: true,
  })
  const rgba = new Uint8ClampedArray(q.col.length)
  descarregarQuadro(q, rgba)
  return { w: q.w, h: q.h, rgba, fundo: v.fundo }
})
writeFileSync(path.join(PASTA_SAIDA, 'dende-variantes.png'), montarFolha5Colunas(itensDende, paleta))

// 2. Folha completa do catálogo declarativo `lib/sprites/` (home + servidor/404).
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

// 4. Folha dos PixelFX (incluindo os refatorados `feixe` R-01=A e `varredura` R-03=A, mais `mira`, `ondas` e `faisca`).
const amostrasFx = [
  criarInstanciaFx({ tipo: 'mira', rect: { left: 24, top: 20, width: 72, height: 32 }, cor: 'dourado' }, 0, 1),
  criarInstanciaFx({ tipo: 'ondas', x: 60, y: 36, cor: 'azul' }, 0, 2),
  criarInstanciaFx({ tipo: 'faisca', x: 60, y: 36, cor: 'whatsapp' }, 0, 3),
  criarInstanciaFx({ tipo: 'feixe', rect: { left: 16, top: 12, width: 92, height: 52 }, cor: 'acento' }, 0, 4),
  criarInstanciaFx({ tipo: 'varredura', rect: { left: 16, top: 16, width: 88, height: 40 }, cor: 'azul' }, 0, 5),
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

// 5. Folha das animações de botões e CTAs do Lote 1 (repouso/subida, pico, pausa e queda de B-01..B-05).
const pontosBotao = [0, 0.32, 0.56, 0.84] as const
const itensBotoes: ItemFolha[] = []
for (const contrato of CONTRATOS_BOTOES_LOTE1) {
  const fundo = paleta[contrato.fundo]
  for (const p of pontosBotao) {
    const q = criarQuadro(contrato.sprite.largura, contrato.sprite.altura)
    limparQuadro(q, fundo, 0)
    desenharAnimacaoBotao(q, contrato, 0, 0, p, paleta)
    const rgba = new Uint8ClampedArray(q.col.length)
    descarregarQuadro(q, rgba)
    itensBotoes.push({ w: q.w, h: q.h, rgba, fundo })
  }
}
writeFileSync(path.join(PASTA_SAIDA, 'botoes-ctas.png'), montarFolha5Colunas(itensBotoes, paleta))

// 6. Folha das animações de estados sem retorno do Lote 2 (E-06 standby, E-07 404).
const pontosEstado = [0, 0.3, 0.55, 0.82] as const
const itensEstados: ItemFolha[] = []
for (const contrato of CONTRATOS_ESTADOS_LOTE2) {
  const fundo = paleta[contrato.fundo]
  const amostras = contrato.loop === 'estatico' ? ([0] as const) : pontosEstado
  for (const p of amostras) {
    const q = criarQuadro(contrato.sprite.largura, contrato.sprite.altura)
    limparQuadro(q, fundo, 0)
    desenharAnimacaoEstado(q, contrato, 0, 0, p, paleta)
    const rgba = new Uint8ClampedArray(q.col.length)
    descarregarQuadro(q, rgba)
    itensEstados.push({ w: q.w, h: q.h, rgba, fundo })
  }
}
writeFileSync(path.join(PASTA_SAIDA, 'estados-retorno.png'), montarFolha5Colunas(itensEstados, paleta))

// 7. Folha das cenas vencedoras do Dendê no Lote 3 (D-01..D-04 em antecipação, pico, pausa e queda).
const pontosDende = [0.1, 0.35, 0.56, 0.8] as const
const itensCenasDende: ItemFolha[] = []
for (const contrato of Object.values(CONTRATOS_CENAS_DENDE)) {
  for (const p of pontosDende) {
    const q = criarQuadro(contrato.largura, contrato.altura)
    limparQuadro(q, paleta.fundoBaixo, 0)
    desenharCenaDendeLote3(contrato.id, q, 0, 0, p, paleta)
    const rgba = new Uint8ClampedArray(q.col.length)
    descarregarQuadro(q, rgba)
    itensCenasDende.push({ w: q.w, h: q.h, rgba, fundo: paleta.fundoBaixo })
  }
}
writeFileSync(path.join(PASTA_SAIDA, 'dende-cenas.png'), montarFolha5Colunas(itensCenasDende, paleta))

// 8. Folha das passagens entre seções do Lote 4 (P-01..P-03 em antecipação, pico, pausa e queda).
const pontosPassagem = [0.1, 0.36, 0.56, 0.8] as const
const itensPassagens: ItemFolha[] = []
for (const contrato of Object.values(CONTRATOS_PASSAGENS_LOTE4)) {
  for (const p of pontosPassagem) {
    const q = criarQuadro(contrato.largura, contrato.altura)
    limparQuadro(q, paleta.fundoBaixo, 0)
    desenharPassagemLote4(contrato.id, q, 0, 0, p, paleta, 1337)
    const rgba = new Uint8ClampedArray(q.col.length)
    descarregarQuadro(q, rgba)
    itensPassagens.push({ w: q.w, h: q.h, rgba, fundo: paleta.fundoBaixo })
  }
}
writeFileSync(path.join(PASTA_SAIDA, 'passagens-secoes.png'), montarFolha5Colunas(itensPassagens, paleta))

// 9. Folha da Fenda de Prisma 32-bit refatorada (Lâmina Facetada R-02=A em azul, dourado e pêssego).
const amostrasFenda = [
  { cor: 'azul' as const, progressoX: 0.25, progressoY: 0.48, intensidade: 0.85, tempoMs: 120 },
  { cor: 'azul' as const, progressoX: 0.55, progressoY: 0.44, intensidade: 1, tempoMs: 360 },
  { cor: 'dourado' as const, progressoX: 0.5, progressoY: 0.46, intensidade: 1, tempoMs: 450 },
  { cor: 'pessego' as const, progressoX: 0.72, progressoY: 0.5, intensidade: 0.9, tempoMs: 630 },
]
const itensFenda: ItemFolha[] = amostrasFenda.map((estado) => {
  const q = criarQuadro(64, 48)
  limparQuadro(q, paleta.fundoBaixo, 0)
  desenharFendaPrisma(q, paleta, estado)
  const rgba = new Uint8ClampedArray(q.col.length)
  descarregarQuadro(q, rgba)
  return { w: q.w, h: q.h, rgba, fundo: paleta.fundoBaixo }
})
writeFileSync(path.join(PASTA_SAIDA, 'fenda-prisma.png'), montarFolha5Colunas(itensFenda, paleta))

// 10. As 24 ações, em duas folhas, para pôr ao lado das da maquete.
montarFolhasDeAcoes(paleta).forEach((folha, i) => {
  const escala = 3
  const tela = criarTela(folha.w * escala, folha.h * escala, folha.fundo)
  colarRgbaAmpliado(tela, folha.rgba, folha.w, folha.h, 0, 0, escala, folha.fundo, 'normal', paleta.estrela)
  writeFileSync(path.join(PASTA_SAIDA, `acoes-${i + 1}.png`), codificarPngRgba(tela.dados, tela.w, tela.h))
})

console.log(`Folhas de contato PNG gravadas em ${path.relative(RAIZ, PASTA_SAIDA)} (11 arquivos).`)
