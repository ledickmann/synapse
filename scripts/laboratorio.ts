// Laboratório de variantes pixel art: filma cada variante em tiras 2X/4X, SIL, GRAY e APNG 2X/4X,
// mede custo/área/distinção/clarões (WCAG 2.3.1), valida as 7 regras do contrato de quadro (§3)
// e gera `verificacao/laboratorio/index.html` para comparação visual.
// Uso: pnpm verificar:laboratorio   ou   pnpm verificar:laboratorio --alvo B-01
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { performance } from 'node:perf_hooks'
import { pathToFileURL } from 'node:url'
import type { QuadroDual } from '../componentes/pixel/buffer.ts'
import type { NomeCorPixel, PaletaPixel, Rgb } from '../componentes/pixel/paleta.ts'
import {
  carregarPaleta,
  cinzaRec709,
  codificarApng,
  codificarPngRgba,
  comporSobreFundo,
  crc32,
  escalarVizinho,
  registrarResolvedorProjeto,
  silhueta,
} from './imagem.ts'
import { CRITERIOS_RUBRICA, type CamadaRender, type Metafora, type VarianteLaboratorio } from './laboratorio-tipos.ts'

const RAIZ = path.resolve(import.meta.dirname, '..')
const PASTA_LAB = path.join(RAIZ, 'verificacao', 'laboratorio')
const PASTA_VARIANTES = path.join(PASTA_LAB, 'variantes')
const ARQUIVO_HTML = path.join(PASTA_LAB, 'index.html')

const SEMENTE_PADRAO = 1337
const SEMENTE_DETERMINISMO = 42
const CORRIDAS_PERF = 50
const MARGEM_VAZAMENTO = 8

const ORDEM_LETRAS: readonly VarianteLaboratorio['letra'][] = ['0', 'A', 'B', 'C', 'D']
const METAFORAS_VALIDAS = new Set<Metafora>(['neuronio', 'hardware', 'cosmos', 'script'])
const CAMADAS_VALIDAS = new Set<CamadaRender>(['canvas-quadro-dual', 'svg-compilado', 'css-steps'])
const REGEX_ALVO_SEGURO = /^[A-Za-z0-9_-]+$/

registrarResolvedorProjeto(RAIZ)

const { criarQuadro, descarregarQuadro, limparQuadro } = await import('../componentes/pixel/buffer.ts')
const { criarRampaPixel, luminanciaRelativa, razaoContraste } = await import('../componentes/pixel/paleta.ts')
const { janelasDeDuracoes } = await import('../componentes/pixel/tempo.ts')

type ResultadoConferencia = {
  readonly nome: string
  readonly ok: boolean
  readonly detalhe: string
}

type MedicoesVariante = {
  readonly medianaMsPorQuadro: number
  readonly areaMediaPx: number
  readonly areaMaxPx: number
  readonly areaTotalPx: number
  readonly areaMediaPct: number
  readonly areaMaxPct: number
  readonly quadrosDistintos: number
  readonly totalQuadros: number
  readonly maxInversoesClarao1s: number
  readonly alertaClarao: boolean
}

type ResultadoVariante = {
  readonly variante: VarianteLaboratorio
  readonly slug: string
  readonly caminhoTira: string
  readonly caminhoSil: string
  readonly caminhoGray: string
  readonly caminhoApng2x: string
  readonly caminhoApng4x: string
  readonly duracaoMs: number
  readonly medicoes: MedicoesVariante
  readonly conferencias: readonly ResultadoConferencia[]
  readonly todasAprovadas: boolean
}

function lerFiltroAlvo(argv: readonly string[]): string | null {
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (!arg) continue
    if (arg === '--alvo') {
      const proximo = argv[i + 1]
      if (!proximo) throw new Error('A flag --alvo exige um identificador (ex.: --alvo B-01).')
      if (!REGEX_ALVO_SEGURO.test(proximo)) {
        throw new Error(`Identificador de alvo inválido: "${proximo}".`)
      }
      return proximo
    }
    if (arg.startsWith('--alvo=')) {
      const valor = arg.slice('--alvo='.length)
      if (!REGEX_ALVO_SEGURO.test(valor)) {
        throw new Error(`Identificador de alvo inválido: "${valor}".`)
      }
      return valor
    }
  }
  return null
}

function ehObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null
}

function ehCorPaleta(nome: unknown, paleta: PaletaPixel): nome is NomeCorPixel {
  return typeof nome === 'string' && Object.hasOwn(paleta.rgb, nome)
}

function ehVarianteLaboratorio(valor: unknown, paleta: PaletaPixel): valor is VarianteLaboratorio {
  if (!ehObjeto(valor)) return false
  if (typeof valor.alvo !== 'string' || !REGEX_ALVO_SEGURO.test(valor.alvo)) return false
  if (typeof valor.letra !== 'string' || !ORDEM_LETRAS.includes(valor.letra as VarianteLaboratorio['letra'])) {
    return false
  }
  if (typeof valor.nome !== 'string' || valor.nome.trim() === '') return false
  if (typeof valor.ideia !== 'string' || valor.ideia.trim() === '') return false
  if (typeof valor.metafora !== 'string' || !METAFORAS_VALIDAS.has(valor.metafora as Metafora)) return false
  if (!ehCorPaleta(valor.fundo, paleta)) return false
  if (typeof valor.desenhar !== 'function') return false

  if (!ehObjeto(valor.contrato)) return false
  const c = valor.contrato
  if (typeof c.camada !== 'string' || !CAMADAS_VALIDAS.has(c.camada as CamadaRender)) return false
  if (typeof c.largura !== 'number' || !Number.isInteger(c.largura) || c.largura < 1) return false
  if (typeof c.altura !== 'number' || !Number.isInteger(c.altura) || c.altura < 1) return false
  if (!ehObjeto(c.ancora) || typeof c.ancora.x !== 'number' || typeof c.ancora.y !== 'number') return false
  if (typeof c.linhaBase !== 'number') return false
  if (!ehObjeto(c.fasesMs)) return false
  if (
    typeof c.fasesMs.subida !== 'number' ||
    typeof c.fasesMs.pico !== 'number' ||
    typeof c.fasesMs.pausa !== 'number' ||
    typeof c.fasesMs.queda !== 'number'
  ) {
    return false
  }
  if (c.loop !== 'one-shot' && c.loop !== 'ciclico') return false
  if (typeof c.fps !== 'number') return false
  if (!Array.isArray(c.coresPermitidas) || c.coresPermitidas.length === 0) return false
  for (const cor of c.coresPermitidas) {
    if (!ehCorPaleta(cor, paleta)) return false
  }

  if (!ehObjeto(valor.rubrica)) return false
  for (const criterio of CRITERIOS_RUBRICA) {
    const entrada = valor.rubrica[criterio]
    if (!ehObjeto(entrada)) return false
    const nota = entrada.nota
    if (typeof nota !== 'number' || !Number.isInteger(nota) || nota < 1 || nota > 5) return false
    if (typeof entrada.porque !== 'string' || entrada.porque.trim() === '') return false
  }
  return true
}

function sanitizarSlug(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function chaveRgb(rgb: Rgb): string {
  return `${rgb[0]},${rgb[1]},${rgb[2]}`
}

function buffersIguais(a: Uint8ClampedArray, b: Uint8ClampedArray): boolean {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false
  }
  return true
}

function litTodoZerado(lit: Uint8ClampedArray): boolean {
  for (let i = 0; i < lit.length; i++) {
    if ((lit[i] ?? 0) !== 0) return false
  }
  return true
}

function mediana(valores: readonly number[]): number {
  if (valores.length === 0) return 0
  const ordenados = [...valores].sort((a, b) => a - b)
  const meio = Math.floor(ordenados.length / 2)
  if (ordenados.length % 2 === 1) return ordenados[meio] ?? 0
  return ((ordenados[meio - 1] ?? 0) + (ordenados[meio] ?? 0)) * 0.5
}

function contarPixelsTocados(q: QuadroDual): number {
  let total = 0
  for (let i = 0; i + 3 < q.col.length; i += 4) {
    const a = q.col[i + 3] ?? 0
    const lr = q.lit[i] ?? 0
    const lg = q.lit[i + 1] ?? 0
    const lb = q.lit[i + 2] ?? 0
    if (a > 0 || lr > 0 || lg > 0 || lb > 0) total += 1
  }
  return total
}

function linhaMaisBaixaCol(q: QuadroDual, limiarAlfa = 32): number {
  for (let y = q.h - 1; y >= 0; y--) {
    const base = y * q.w
    for (let x = 0; x < q.w; x++) {
      const a = q.col[(base + x) * 4 + 3] ?? 0
      if (a >= limiarAlfa) return y
    }
  }
  return -1
}

function medirClaraoWcag(
  quadrosCompostos: readonly Uint8ClampedArray[],
  w: number,
  h: number,
  atrasoMs: number,
  ciclico: boolean,
): number {
  const n = quadrosCompostos.length
  if (n < 2) return 0

  const totalPixels = w * h
  const luminancias: Float32Array[] = quadrosCompostos.map((buf) => {
    const lum = new Float32Array(totalPixels)
    for (let p = 0; p < totalPixels; p++) {
      const i = p * 4
      lum[p] = luminanciaRelativa([buf[i] ?? 0, buf[i + 1] ?? 0, buf[i + 2] ?? 0])
    }
    return lum
  })

  const duracaoCicloMs = n * atrasoMs
  const repeticoes = ciclico && duracaoCicloMs < 1200 ? Math.ceil(1400 / Math.max(1, duracaoCicloMs)) + 1 : 1
  const totalPassos = n * repeticoes
  const eventos: Array<{ readonly tempoMs: number; readonly direcao: 1 | -1 }> = []

  for (let passo = 1; passo < totalPassos; passo++) {
    const prev = luminancias[(passo - 1) % n]
    const curr = luminancias[passo % n]
    if (!prev || !curr) continue
    let subidas = 0
    let descidas = 0
    for (let p = 0; p < totalPixels; p++) {
      const delta = (curr[p] ?? 0) - (prev[p] ?? 0)
      if (delta >= 0.1) subidas += 1
      else if (delta <= -0.1) descidas += 1
    }
    const tempoMs = passo * atrasoMs
    if (subidas / totalPixels > 0.25) {
      eventos.push({ tempoMs, direcao: 1 })
    } else if (descidas / totalPixels > 0.25) {
      eventos.push({ tempoMs, direcao: -1 })
    }
  }

  let maxInversoes = 0
  for (let i = 0; i < eventos.length; i++) {
    const inicio = eventos[i]
    if (!inicio) continue
    let dirAtual = inicio.direcao
    let inversoes = 0
    for (let j = i + 1; j < eventos.length; j++) {
      const ev = eventos[j]
      if (!ev || ev.tempoMs - inicio.tempoMs > 1000) break
      if (ev.direcao !== dirAtual) {
        inversoes += 1
        dirAtual = ev.direcao
      }
    }
    if (inversoes > maxInversoes) maxInversoes = inversoes
  }
  return maxInversoes
}

function colarBloco(
  dest: Uint8ClampedArray,
  dw: number,
  dh: number,
  src: Uint8ClampedArray,
  sw: number,
  sh: number,
  ox: number,
  oy: number,
): void {
  for (let sy = 0; sy < sh; sy++) {
    const py = oy + sy
    if (py < 0 || py >= dh) continue
    const origLinha = sy * sw * 4
    const destLinha = (py * dw + ox) * 4
    if (ox >= 0 && ox + sw <= dw) {
      dest.set(src.subarray(origLinha, origLinha + sw * 4), destLinha)
    }
  }
}

function montarTira2x4x(quadrosCompostos: readonly Uint8ClampedArray[], w: number, h: number, borda: Rgb): Buffer {
  const pad = 8
  const gap = 4
  const gapFaixa = 8
  const n = quadrosCompostos.length
  const w2 = w * 2
  const h2 = h * 2
  const w4 = w * 4
  const h4 = h * 4

  const largura2x = n * w2 + Math.max(0, n - 1) * gap
  const largura4x = n * w4 + Math.max(0, n - 1) * gap
  const larguraTotal = pad * 2 + Math.max(largura2x, largura4x)
  const alturaTotal = pad * 2 + h2 + gapFaixa + h4

  const tela = new Uint8ClampedArray(larguraTotal * alturaTotal * 4)
  for (let i = 0; i < tela.length; i += 4) {
    tela[i] = borda[0]
    tela[i + 1] = borda[1]
    tela[i + 2] = borda[2]
    tela[i + 3] = 255
  }

  for (let i = 0; i < n; i++) {
    const quadro = quadrosCompostos[i]
    if (!quadro) continue
    const q2 = escalarVizinho(quadro, w, h, 2)
    colarBloco(tela, larguraTotal, alturaTotal, q2.rgba, q2.w, q2.h, pad + i * (w2 + gap), pad)
    const q4 = escalarVizinho(quadro, w, h, 4)
    colarBloco(tela, larguraTotal, alturaTotal, q4.rgba, q4.w, q4.h, pad + i * (w4 + gap), pad + h2 + gapFaixa)
  }

  return codificarPngRgba(tela, larguraTotal, alturaTotal)
}

function conferirContrato(
  variante: VarianteLaboratorio,
  paleta: PaletaPixel,
  progressoTira: readonly number[],
  pPico: number,
  duracaoMs: number,
): readonly ResultadoConferencia[] {
  const { contrato } = variante
  const { largura: w, altura: h, ancora, linhaBase, fps, fasesMs, loop, coresPermitidas } = contrato
  const fundoRgb = paleta.rgb[variante.fundo]
  const resultados: ResultadoConferencia[] = []

  // 1. Vazamento: desenha deslocado com margem e verifica pixels fora da caixa w x h em col e lit.
  const psVazamento = new Set<number>([...progressoTira, pPico])
  for (let passo = 0; passo <= 20; passo++) psVazamento.add(passo / 20)
  const qMaior = criarQuadro(w + MARGEM_VAZAMENTO * 2, h + MARGEM_VAZAMENTO * 2)
  let erroVazamento: string | null = null
  for (const p of psVazamento) {
    limparQuadro(qMaior, fundoRgb, 0)
    variante.desenhar(qMaior, MARGEM_VAZAMENTO, MARGEM_VAZAMENTO, p, paleta, SEMENTE_PADRAO)
    for (let y = 0; y < qMaior.h && erroVazamento === null; y++) {
      const foraY = y < MARGEM_VAZAMENTO || y >= MARGEM_VAZAMENTO + h
      for (let x = 0; x < qMaior.w; x++) {
        const foraX = x < MARGEM_VAZAMENTO || x >= MARGEM_VAZAMENTO + w
        if (!foraX && !foraY) continue
        const idx = (y * qMaior.w + x) * 4
        const colA = qMaior.col[idx + 3] ?? 0
        const litSoma = (qMaior.lit[idx] ?? 0) + (qMaior.lit[idx + 1] ?? 0) + (qMaior.lit[idx + 2] ?? 0)
        if (colA > 0 || litSoma > 0) {
          const rx = x - MARGEM_VAZAMENTO
          const ry = y - MARGEM_VAZAMENTO
          erroVazamento = `pixel em (${rx}, ${ry}) no progresso p=${p.toFixed(2)} (colA=${colA}, lit=${litSoma})`
          break
        }
      }
    }
    if (erroVazamento !== null) break
  }
  resultados.push({
    nome: 'Vazamento',
    ok: erroVazamento === null,
    detalhe: erroVazamento ?? `0 pixels fora de ${w}×${h} em ${psVazamento.size} instantes`,
  })

  // 2. Deriva: âncora e linhaBase válidas e constantes em todo quadro.
  const ancoraOk =
    Number.isInteger(ancora.x) &&
    Number.isInteger(ancora.y) &&
    Number.isInteger(linhaBase) &&
    ancora.x >= 0 &&
    ancora.x < w &&
    ancora.y >= 0 &&
    ancora.y < h &&
    linhaBase >= 0 &&
    linhaBase < h
  let erroDeriva: string | null = ancoraOk
    ? null
    : `âncora (${ancora.x}, ${ancora.y}) ou linhaBase=${linhaBase} fora de ${w}×${h}`
  if (erroDeriva === null) {
    const qBase = criarQuadro(w, h)
    limparQuadro(qBase, fundoRgb, 0)
    variante.desenhar(qBase, 0, 0, 0, paleta, SEMENTE_PADRAO)
    const maxY0 = linhaMaisBaixaCol(qBase)
    const ancoradaNoInicio = maxY0 >= 0
    if (ancoradaNoInicio && maxY0 !== linhaBase) {
      erroDeriva = `p=0 termina em y=${maxY0}, diferente de linhaBase=${linhaBase}`
    }
    for (const p of [...progressoTira, pPico]) {
      if (erroDeriva !== null) break
      limparQuadro(qBase, fundoRgb, 0)
      variante.desenhar(qBase, 0, 0, p, paleta, SEMENTE_PADRAO)
      const maxY = linhaMaisBaixaCol(qBase)
      if (maxY > linhaBase) {
        erroDeriva = `p=${p.toFixed(2)} ultrapassou linhaBase=${linhaBase} (y=${maxY})`
      } else if (ancoradaNoInicio && maxY >= 0 && maxY !== linhaBase) {
        erroDeriva = `deriva vertical em p=${p.toFixed(2)}: linha mais baixa y=${maxY}, esperado ${linhaBase}`
      }
    }
  }
  resultados.push({
    nome: 'Deriva',
    ok: erroDeriva === null,
    detalhe: erroDeriva ?? `âncora (${ancora.x}, ${ancora.y}) e linhaBase=${linhaBase} constantes`,
  })

  // 3. Paleta: todo pixel opaco de col pertence às rampas de coresPermitidas.
  const permitidas = new Set<string>()
  for (const token of coresPermitidas) {
    const rgbToken = paleta.rgb[token]
    permitidas.add(chaveRgb(rgbToken))
    for (const degrau of criarRampaPixel(rgbToken, paleta, { fundo: fundoRgb }).degraus) {
      permitidas.add(chaveRgb(degrau))
    }
    for (const degrau of criarRampaPixel(rgbToken, paleta).degraus) {
      permitidas.add(chaveRgb(degrau))
    }
  }
  const qPal = criarQuadro(w, h)
  let erroPaleta: string | null = null
  for (const p of [...progressoTira, pPico]) {
    if (erroPaleta !== null) break
    limparQuadro(qPal, fundoRgb, 0)
    variante.desenhar(qPal, 0, 0, p, paleta, SEMENTE_PADRAO)
    for (let y = 0; y < h && erroPaleta === null; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4
        if ((qPal.col[i + 3] ?? 0) !== 255) continue
        const rgb: Rgb = [qPal.col[i] ?? 0, qPal.col[i + 1] ?? 0, qPal.col[i + 2] ?? 0]
        if (!permitidas.has(chaveRgb(rgb))) {
          erroPaleta = `rgb(${rgb[0]},${rgb[1]},${rgb[2]}) fora das rampas em (${x},${y}), p=${p.toFixed(2)}`
          break
        }
      }
    }
  }
  resultados.push({
    nome: 'Paleta',
    ok: erroPaleta === null,
    detalhe: erroPaleta ?? `100% nas rampas de [${coresPermitidas.join(', ')}]`,
  })

  // 4. Contraste: cor de leitura no quadro de pico sobre o fundo >= 3:1.
  const qPico = criarQuadro(w, h)
  limparQuadro(qPico, fundoRgb, 0)
  variante.desenhar(qPico, 0, 0, pPico, paleta, SEMENTE_PADRAO)
  const contagemCores = new Map<string, { readonly rgb: Rgb; count: number }>()
  const chaveFundo = chaveRgb(fundoRgb)
  for (let i = 0; i + 3 < qPico.col.length; i += 4) {
    if ((qPico.col[i + 3] ?? 0) !== 255) continue
    const rgb: Rgb = [qPico.col[i] ?? 0, qPico.col[i + 1] ?? 0, qPico.col[i + 2] ?? 0]
    const chave = chaveRgb(rgb)
    if (chave === chaveFundo) continue
    const atual = contagemCores.get(chave)
    if (atual) atual.count += 1
    else contagemCores.set(chave, { rgb, count: 1 })
  }
  let predominante: { readonly rgb: Rgb; readonly count: number } | null = null
  for (const item of contagemCores.values()) {
    if (predominante === null || item.count > predominante.count) {
      predominante = item
    }
  }
  if (predominante === null) {
    resultados.push({
      nome: 'Contraste',
      ok: false,
      detalhe: `nenhum pixel opaco distinto de "${variante.fundo}" no quadro de pico`,
    })
  } else {
    const cr = razaoContraste(predominante.rgb, fundoRgb)
    resultados.push({
      nome: 'Contraste',
      ok: cr >= 3,
      detalhe: `${cr.toFixed(2)}:1 sobre "${variante.fundo}" (mínimo 3,00:1)`,
    })
  }

  // 5. Ritmo: fps entre 8 e 15 e fases válidas com duração total > 0.
  const fasesValidas =
    Number.isFinite(fasesMs.subida) &&
    fasesMs.subida >= 0 &&
    Number.isFinite(fasesMs.pico) &&
    fasesMs.pico >= 0 &&
    Number.isFinite(fasesMs.pausa) &&
    fasesMs.pausa >= 0 &&
    Number.isFinite(fasesMs.queda) &&
    fasesMs.queda >= 0 &&
    duracaoMs > 0
  const ritmoOk = Number.isFinite(fps) && fps >= 8 && fps <= 15 && fasesValidas
  resultados.push({
    nome: 'Ritmo',
    ok: ritmoOk,
    detalhe: `${fps} fps, total ${duracaoMs} ms (${fasesMs.subida}/${fasesMs.pico}/${fasesMs.pausa}/${fasesMs.queda})`,
  })

  // 6. Fim: ciclico fecha igual (p=0 == p=1); one-shot assenta em repouso.
  const q0 = criarQuadro(w, h)
  const q1 = criarQuadro(w, h)
  const q1b = criarQuadro(w, h)
  limparQuadro(q0, fundoRgb, 0)
  limparQuadro(q1, fundoRgb, 0)
  limparQuadro(q1b, fundoRgb, 0)
  variante.desenhar(q0, 0, 0, 0, paleta, SEMENTE_PADRAO)
  variante.desenhar(q1, 0, 0, 1, paleta, SEMENTE_PADRAO)
  variante.desenhar(q1b, 0, 0, 1.1, paleta, SEMENTE_PADRAO)
  const fechaIgual = buffersIguais(q0.col, q1.col) && buffersIguais(q0.lit, q1.lit)
  const estavelFim = buffersIguais(q1.col, q1b.col) && buffersIguais(q1.lit, q1b.lit)
  const litApagadoFim = litTodoZerado(q1.lit)
  const fimOk = loop === 'ciclico' ? fechaIgual : estavelFim && (fechaIgual || litApagadoFim)
  const detalheFim =
    loop === 'ciclico'
      ? fechaIgual
        ? 'p=0 idêntico a p=1 (laço fechado)'
        : 'p=0 difere de p=1 em animação cíclica'
      : fimOk
        ? fechaIgual
          ? 'p=1 retorna ao repouso inicial e estabiliza'
          : 'p=1 estabiliza em repouso com plano lit zerado'
        : !estavelFim
          ? 'p=1 difere de p=1.1 (sem assento)'
          : 'p=1 manteve brilho residual em lit sem voltar ao repouso'
  resultados.push({ nome: 'Fim', ok: fimOk, detalhe: detalheFim })

  // 7. Determinismo: mesma semente gera o mesmo hash.
  const qDetA = criarQuadro(w, h)
  const qDetB = criarQuadro(w, h)
  limparQuadro(qDetA, fundoRgb, 0)
  limparQuadro(qDetB, fundoRgb, 0)
  variante.desenhar(qDetA, 0, 0, pPico, paleta, SEMENTE_DETERMINISMO)
  variante.desenhar(qDetB, 0, 0, pPico, paleta, SEMENTE_DETERMINISMO)
  const detOk = buffersIguais(qDetA.col, qDetB.col) && buffersIguais(qDetA.lit, qDetB.lit)
  const rgbaDet = new Uint8ClampedArray(w * h * 4)
  descarregarQuadro(qDetA, rgbaDet)
  const hashHex = crc32(rgbaDet).toString(16).padStart(8, '0')
  resultados.push({
    nome: 'Determinismo',
    ok: detOk,
    detalhe: detOk
      ? `CRC32 ${hashHex} reproduzido com semente ${SEMENTE_DETERMINISMO}`
      : 'saída divergiu com a mesma semente',
  })

  return resultados
}

function filmarVariante(variante: VarianteLaboratorio, paleta: PaletaPixel): ResultadoVariante {
  const { contrato } = variante
  const { largura: w, altura: h, fasesMs, fps, loop } = contrato
  const fundoRgb = paleta.rgb[variante.fundo]

  const duracaoMs =
    Math.max(0, Number.isFinite(fasesMs.subida) ? fasesMs.subida : 0) +
    Math.max(0, Number.isFinite(fasesMs.pico) ? fasesMs.pico : 0) +
    Math.max(0, Number.isFinite(fasesMs.pausa) ? fasesMs.pausa : 0) +
    Math.max(0, Number.isFinite(fasesMs.queda) ? fasesMs.queda : 0)
  const fpsSeguro = Number.isFinite(fps) && fps > 0 ? fps : 12
  const atrasoMs = Math.max(16, Math.round(1000 / fpsSeguro))
  const totalQuadros = Math.max(2, Math.round((duracaoMs * fpsSeguro) / 1000) + 1)

  const progressoTira: number[] = []
  for (let i = 0; i < totalQuadros; i++) {
    progressoTira.push(totalQuadros > 1 ? i / (totalQuadros - 1) : 0)
  }

  const janelas = janelasDeDuracoes(fasesMs)
  const pPico =
    janelas.pico > janelas.subida ? (janelas.subida + janelas.pico) * 0.5 : janelas.subida > 0 ? janelas.subida : 0.5

  const q = criarQuadro(w, h)
  const rgbaScratch = new Uint8ClampedArray(w * h * 4)
  const quadrosCompostos: Uint8ClampedArray[] = []
  const hashes = new Set<number>()
  let somaArea = 0
  let maxArea = 0

  for (const p of progressoTira) {
    limparQuadro(q, fundoRgb, 0)
    variante.desenhar(q, 0, 0, p, paleta, SEMENTE_PADRAO)
    const tocados = contarPixelsTocados(q)
    somaArea += tocados
    if (tocados > maxArea) maxArea = tocados
    descarregarQuadro(q, rgbaScratch)
    const composto = comporSobreFundo(rgbaScratch, w, h, fundoRgb)
    quadrosCompostos.push(composto)
    hashes.add(crc32(composto))
  }

  // Quadro-chave de pico em 1X para SIL e GRAY.
  limparQuadro(q, fundoRgb, 0)
  variante.desenhar(q, 0, 0, pPico, paleta, SEMENTE_PADRAO)
  descarregarQuadro(q, rgbaScratch)
  const rgbaPico = new Uint8ClampedArray(rgbaScratch)
  const bufSil = silhueta(rgbaPico, w, h, paleta.estrela, paleta.fundoBaixo)
  const bufGray = cinzaRec709(rgbaPico, w, h, fundoRgb)

  // Medição de tempo em 50 corridas completas.
  const temposPorQuadro: number[] = []
  for (let corrida = 0; corrida < CORRIDAS_PERF; corrida++) {
    const t0 = performance.now()
    for (const p of progressoTira) {
      limparQuadro(q, fundoRgb, 0)
      variante.desenhar(q, 0, 0, p, paleta, SEMENTE_PADRAO)
      descarregarQuadro(q, rgbaScratch)
    }
    const dt = performance.now() - t0
    temposPorQuadro.push(dt / totalQuadros)
  }

  // Sequência de quadros para o APNG (em cíclico omite p=1 duplicado; em one-shot segura o último quadro 4x para leitura).
  const quadrosApng =
    loop === 'ciclico' && quadrosCompostos.length > 2
      ? quadrosCompostos.slice(0, quadrosCompostos.length - 1)
      : quadrosCompostos
  const atrasosApng = quadrosApng.map((_, idx) =>
    loop === 'one-shot' && idx === quadrosApng.length - 1 ? atrasoMs * 4 : atrasoMs,
  )

  const maxInversoesClarao1s = medirClaraoWcag(quadrosApng, w, h, atrasoMs, loop === 'ciclico')
  const areaTotalPx = w * h
  const areaMediaPx = Math.round(somaArea / totalQuadros)
  const medicoes: MedicoesVariante = {
    medianaMsPorQuadro: mediana(temposPorQuadro),
    areaMediaPx,
    areaMaxPx: maxArea,
    areaTotalPx,
    areaMediaPct: (areaMediaPx / areaTotalPx) * 100,
    areaMaxPct: (maxArea / areaTotalPx) * 100,
    quadrosDistintos: hashes.size,
    totalQuadros,
    maxInversoesClarao1s,
    alertaClarao: maxInversoesClarao1s > 3,
  }

  const conferencias = conferirContrato(variante, paleta, progressoTira, pPico, duracaoMs)
  const todasAprovadas = conferencias.every((c) => c.ok)

  // Gravação das saídas em `verificacao/laboratorio/<alvo>/`.
  const pastaAlvo = path.join(PASTA_LAB, variante.alvo)
  mkdirSync(pastaAlvo, { recursive: true })
  const slug = `${variante.letra}-${sanitizarSlug(variante.nome)}`

  const nomeTira = `${slug}-tira.png`
  const nomeSil = `${slug}-chave-sil.png`
  const nomeGray = `${slug}-chave-gray.png`
  const nomeApng2x = `${slug}-2x.apng`
  const nomeApng4x = `${slug}-4x.apng`

  writeFileSync(path.join(pastaAlvo, nomeTira), montarTira2x4x(quadrosCompostos, w, h, paleta.fundoBaixo))
  writeFileSync(path.join(pastaAlvo, nomeSil), codificarPngRgba(bufSil, w, h))
  writeFileSync(path.join(pastaAlvo, nomeGray), codificarPngRgba(bufGray, w, h))

  const quadros2x = quadrosApng.map((buf) => escalarVizinho(buf, w, h, 2).rgba)
  const quadros4x = quadrosApng.map((buf) => escalarVizinho(buf, w, h, 4).rgba)
  writeFileSync(path.join(pastaAlvo, nomeApng2x), codificarApng(quadros2x, w * 2, h * 2, atrasosApng))
  writeFileSync(path.join(pastaAlvo, nomeApng4x), codificarApng(quadros4x, w * 4, h * 4, atrasosApng))

  return {
    variante,
    slug,
    caminhoTira: `${variante.alvo}/${nomeTira}`,
    caminhoSil: `${variante.alvo}/${nomeSil}`,
    caminhoGray: `${variante.alvo}/${nomeGray}`,
    caminhoApng2x: `${variante.alvo}/${nomeApng2x}`,
    caminhoApng4x: `${variante.alvo}/${nomeApng4x}`,
    duracaoMs,
    medicoes,
    conferencias,
    todasAprovadas,
  }
}

function escapeHtml(texto: string): string {
  return texto
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function gerarHtmlLaboratorio(
  porAlvo: ReadonlyMap<string, readonly ResultadoVariante[]>,
  paleta: PaletaPixel,
  filtroAlvo: string | null,
): string {
  const totalAlvos = porAlvo.size
  let totalVariantes = 0
  let totalFalhas = 0
  for (const lista of porAlvo.values()) {
    totalVariantes += lista.length
    totalFalhas += lista.filter((r) => !r.todasAprovadas).length
  }

  const secoesHtml: string[] = []
  for (const [alvo, resultados] of porAlvo.entries()) {
    const colunasHtml = resultados
      .map((res) => {
        const { variante, medicoes, conferencias } = res
        const { contrato, rubrica } = variante
        const corFundoReal = paleta.hex[variante.fundo]
        const somaNotas = CRITERIOS_RUBRICA.reduce((acc, c) => acc + rubrica[c].nota, 0)
        const mediaNotas = (somaNotas / CRITERIOS_RUBRICA.length).toFixed(1)

        const linhasConf = conferencias
          .map(
            (c) =>
              `<li class="conf-item ${c.ok ? 'ok' : 'falha'}"><span class="badge">${c.ok ? 'OK' : 'FALHA'}</span><strong>${escapeHtml(c.nome)}:</strong> ${escapeHtml(c.detalhe)}</li>`,
          )
          .join('')

        const linhasRubrica = CRITERIOS_RUBRICA.map((criterio) => {
          const item = rubrica[criterio]
          return `<tr><th>${escapeHtml(criterio)}</th><td class="nota">${item.nota}/5</td><td>${escapeHtml(item.porque)}</td></tr>`
        }).join('')

        const largura2x = contrato.largura * 2
        const altura2x = contrato.altura * 2
        const largura4x = contrato.largura * 4
        const altura4x = contrato.altura * 4

        return `
        <article class="variante ${res.todasAprovadas ? '' : 'com-falha'}">
          <header class="var-topo">
            <span class="letra">${escapeHtml(variante.letra)}</span>
            <div>
              <h3>${escapeHtml(variante.nome)}</h3>
              <p class="tags">
                <span class="tag">${escapeHtml(variante.metafora)}</span>
                <span class="tag">${escapeHtml(contrato.camada)}</span>
                <span class="tag">${escapeHtml(contrato.loop)}</span>
              </p>
            </div>
          </header>
          <p class="ideia">${escapeHtml(variante.ideia)}</p>

          <section class="palco-apng" style="background: ${escapeHtml(corFundoReal)};">
            <figure>
              <img src="${escapeHtml(res.caminhoApng2x)}" width="${largura2x}" height="${altura2x}" alt="APNG 2X ${escapeHtml(variante.nome)}" />
              <figcaption><strong>tamanho real</strong> (2X, ${largura2x}×${altura2x} px CSS)</figcaption>
            </figure>
            <figure>
              <img src="${escapeHtml(res.caminhoApng4x)}" width="${largura4x}" height="${altura4x}" alt="APNG 4X ${escapeHtml(variante.nome)}" />
              <figcaption>4X (${largura4x}×${altura4x} px)</figcaption>
            </figure>
          </section>

          <section class="chaves">
            <figure>
              <img src="${escapeHtml(res.caminhoSil)}" width="${contrato.largura}" height="${contrato.altura}" alt="Silhueta 1X" />
              <figcaption>SIL 1X (${contrato.largura}×${contrato.altura})</figcaption>
            </figure>
            <figure>
              <img src="${escapeHtml(res.caminhoSil)}" width="${largura2x}" height="${altura2x}" alt="Silhueta 2X" />
              <figcaption>SIL 2X</figcaption>
            </figure>
            <figure>
              <img src="${escapeHtml(res.caminhoGray)}" width="${largura2x}" height="${altura2x}" alt="Cinza Rec. 709 2X" />
              <figcaption>GRAY Rec. 709 (2X)</figcaption>
            </figure>
          </section>

          <section class="bloco">
            <h4>Tira completa (2X acima, 4X abaixo)</h4>
            <div class="tira-wrap">
              <img src="${escapeHtml(res.caminhoTira)}" alt="Tira de quadros de ${escapeHtml(variante.nome)}" />
            </div>
          </section>

          <section class="bloco">
            <h4>Contrato de quadro</h4>
            <dl class="contrato">
              <div><dt>Grade</dt><dd>${contrato.largura}×${contrato.altura} lógico (U=2 px)</dd></div>
              <div><dt>Âncora / Base</dt><dd>(${contrato.ancora.x}, ${contrato.ancora.y}) / y=${contrato.linhaBase}</dd></div>
              <div><dt>Fases (ms)</dt><dd>${contrato.fasesMs.subida} / ${contrato.fasesMs.pico} / ${contrato.fasesMs.pausa} / ${contrato.fasesMs.queda} (total ${res.duracaoMs} ms)</dd></div>
              <div><dt>Ritmo</dt><dd>${contrato.fps} fps, fundo ${escapeHtml(variante.fundo)}</dd></div>
              <div><dt>Cores</dt><dd>${escapeHtml(contrato.coresPermitidas.join(', '))}</dd></div>
            </dl>
          </section>

          <section class="bloco">
            <h4>Medições (50 corridas Node)</h4>
            <ul class="medicoes">
              <li><strong>Tempo/quadro (mediana):</strong> ${medicoes.medianaMsPorQuadro.toFixed(3)} ms</li>
              <li><strong>Área tocada:</strong> média ${medicoes.areaMediaPx}/${medicoes.areaTotalPx} px (${medicoes.areaMediaPct.toFixed(1)}%), pico ${medicoes.areaMaxPx} px (${medicoes.areaMaxPct.toFixed(1)}%)</li>
              <li><strong>Quadros distintos:</strong> ${medicoes.quadrosDistintos} de ${medicoes.totalQuadros}</li>
              <li class="${medicoes.alertaClarao ? 'alerta-clarao' : ''}"><strong>Clarão WCAG 2.3.1:</strong> ${medicoes.alertaClarao ? `ALERTA (${medicoes.maxInversoesClarao1s} inversões/s > 3)` : `OK (${medicoes.maxInversoesClarao1s} inversões/s)`}</li>
            </ul>
          </section>

          <section class="bloco">
            <h4>Conferências do contrato</h4>
            <ul class="conferencias">${linhasConf}</ul>
          </section>

          <section class="bloco">
            <h4>Rubrica (${somaNotas}/35, média ${mediaNotas})</h4>
            <table class="rubrica">
              <tbody>${linhasRubrica}</tbody>
            </table>
          </section>
        </article>`
      })
      .join('')

    secoesHtml.push(`
      <section class="alvo" id="${escapeHtml(alvo)}">
        <div class="alvo-topo">
          <h2>Alvo ${escapeHtml(alvo)}</h2>
          <span>${resultados.length} variante(s)</span>
        </div>
        <div class="variantes-grid">${colunasHtml}</div>
      </section>`)
  }

  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Laboratório Sinapse — Variantes Pixel Art</title>
  <style>
    :root {
      --fundo-baixo: ${escapeHtml(paleta.hex.fundoBaixo)};
      --fundo: ${escapeHtml(paleta.hex.fundo)};
      --fundo-alto: ${escapeHtml(paleta.hex.fundoAlto)};
      --ceu: ${escapeHtml(paleta.hex.ceu)};
      --azul: ${escapeHtml(paleta.hex.azul)};
      --linha: ${escapeHtml(paleta.hex.linha)};
      --poeira: ${escapeHtml(paleta.hex.poeira)};
      --acento: ${escapeHtml(paleta.hex.acento)};
      --brasa: ${escapeHtml(paleta.hex.brasa)};
      --dourado: ${escapeHtml(paleta.hex.dourado)};
      --rosa: ${escapeHtml(paleta.hex.rosa)};
      --estrela: ${escapeHtml(paleta.hex.estrela)};
      --texto: ${escapeHtml(paleta.hex.texto)};
      --texto-suave: ${escapeHtml(paleta.hex.textoSuave)};
      --whatsapp: ${escapeHtml(paleta.hex.whatsapp)};
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px;
      background: var(--fundo-baixo);
      color: var(--texto);
      font-family: system-ui, -apple-system, sans-serif;
      line-height: 1.45;
    }
    img { image-rendering: pixelated; display: block; }
    header.pagina-topo {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: baseline;
      gap: 12px;
      border-bottom: 2px solid var(--linha);
      padding-bottom: 14px;
      margin-bottom: 24px;
    }
    header.pagina-topo h1 { margin: 0; font-size: 24px; color: var(--estrela); }
    .resumo-global { color: var(--texto-suave); font-size: 14px; }
    .resumo-global .erro { color: var(--brasa); font-weight: 700; }
    .alvo { margin-bottom: 40px; }
    .alvo-topo {
      display: flex;
      align-items: baseline;
      gap: 12px;
      margin-bottom: 14px;
    }
    .alvo-topo h2 { margin: 0; font-size: 20px; color: var(--dourado); }
    .alvo-topo span { color: var(--poeira); font-size: 13px; }
    .variantes-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(360px, 1fr));
      gap: 20px;
      align-items: start;
    }
    .variante {
      background: var(--fundo);
      border: 2px solid var(--linha);
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .variante.com-falha { border-color: var(--brasa); }
    .var-topo { display: flex; align-items: center; gap: 12px; }
    .letra {
      width: 36px;
      height: 36px;
      display: grid;
      place-items: center;
      font-size: 18px;
      font-weight: 800;
      background: var(--acento);
      color: var(--fundo-baixo);
      flex: 0 0 auto;
    }
    .var-topo h3 { margin: 0; font-size: 17px; color: var(--estrela); }
    .tags { margin: 4px 0 0; display: flex; flex-wrap: wrap; gap: 6px; }
    .tag {
      font-size: 11px;
      padding: 2px 6px;
      background: var(--fundo-alto);
      border: 1px solid var(--ceu);
      color: var(--azul);
    }
    .ideia { margin: 0; color: var(--texto); font-size: 14px; }
    .palco-apng {
      display: flex;
      flex-wrap: wrap;
      gap: 18px;
      align-items: flex-end;
      padding: 16px;
      border: 1px solid var(--linha);
    }
    figure { margin: 0; display: flex; flex-direction: column; gap: 6px; }
    figcaption { font-size: 12px; color: var(--texto-suave); }
    .chaves {
      display: flex;
      flex-wrap: wrap;
      gap: 16px;
      align-items: flex-end;
      padding: 12px;
      background: var(--fundo-baixo);
      border: 1px solid var(--linha);
    }
    .bloco h4 {
      margin: 0 0 8px;
      font-size: 13px;
      color: var(--dourado);
      border-bottom: 1px solid var(--linha);
      padding-bottom: 4px;
    }
    .tira-wrap {
      overflow-x: auto;
      padding: 8px;
      background: var(--fundo-baixo);
      border: 1px solid var(--linha);
    }
    dl.contrato {
      margin: 0;
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 8px;
      font-size: 12px;
    }
    dl.contrato dt { color: var(--poeira); font-weight: 600; }
    dl.contrato dd { margin: 2px 0 0; color: var(--texto); }
    ul.medicoes, ul.conferencias {
      margin: 0;
      padding: 0;
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: 6px;
      font-size: 12px;
    }
    .conf-item { padding: 4px 6px; background: var(--fundo-baixo); border-left: 3px solid var(--whatsapp); }
    .conf-item.falha { border-left-color: var(--brasa); color: var(--estrela); background: var(--brasa); }
    .conf-item .badge {
      display: inline-block;
      margin-right: 6px;
      padding: 1px 5px;
      font-weight: 700;
      font-size: 11px;
      background: var(--whatsapp);
      color: var(--fundo-baixo);
    }
    .conf-item.falha .badge { background: var(--fundo-baixo); color: var(--estrela); }
    .alerta-clarao { color: var(--estrela); background: var(--brasa); padding: 4px 6px; font-weight: 700; }
    table.rubrica { width: 100%; border-collapse: collapse; font-size: 12px; }
    table.rubrica th, table.rubrica td {
      text-align: left;
      padding: 4px 6px;
      border-bottom: 1px solid var(--linha);
      vertical-align: top;
    }
    table.rubrica th { color: var(--azul); width: 92px; }
    table.rubrica td.nota { color: var(--dourado); font-weight: 700; width: 42px; white-space: nowrap; }
  </style>
</head>
<body>
  <header class="pagina-topo">
    <h1>Laboratório Sinapse — Variantes Pixel Art</h1>
    <div class="resumo-global">
      ${filtroAlvo ? `Filtro: <strong>${escapeHtml(filtroAlvo)}</strong> | ` : ''}
      ${totalAlvos} alvo(s) | ${totalVariantes} variante(s) |
      ${totalFalhas > 0 ? `<span class="erro">${totalFalhas} com falha de contrato</span>` : 'todos os contratos aprovados'} |
      gerado em ${escapeHtml(new Date().toISOString())}
    </div>
  </header>
  ${secoesHtml.join('\n')}
</body>
</html>
`
}

async function executar(): Promise<void> {
  const filtroAlvo = lerFiltroAlvo(process.argv.slice(2))
  const paleta = carregarPaleta()

  if (!existsSync(PASTA_VARIANTES)) {
    if (filtroAlvo !== null) {
      console.error(`Pasta de variantes ausente (${path.relative(RAIZ, PASTA_VARIANTES)}) para o alvo ${filtroAlvo}.`)
      process.exitCode = 1
      return
    }
    console.log(`Nenhuma pasta de variantes encontrada em ${path.relative(RAIZ, PASTA_VARIANTES)}.`)
    return
  }

  const pastasAlvos = readdirSync(PASTA_VARIANTES, { withFileTypes: true })
    .filter((d) => d.isDirectory() && REGEX_ALVO_SEGURO.test(d.name))
    .map((d) => d.name)
    .filter((nome) => filtroAlvo === null || nome === filtroAlvo)
    .sort((a, b) => a.localeCompare(b))

  if (pastasAlvos.length === 0) {
    if (filtroAlvo !== null) {
      console.error(`Alvo "${filtroAlvo}" não encontrado em ${path.relative(RAIZ, PASTA_VARIANTES)}.`)
      process.exitCode = 1
      return
    }
    console.log('Nenhum alvo com variantes encontrado no laboratório.')
    return
  }

  const porAlvo = new Map<string, ResultadoVariante[]>()
  let houveFalhaContrato = false

  for (const alvo of pastasAlvos) {
    const dirAlvo = path.join(PASTA_VARIANTES, alvo)
    const arquivos = readdirSync(dirAlvo, { withFileTypes: true })
      .filter((e) => e.isFile() && e.name.endsWith('.ts'))
      .map((e) => e.name)
      .sort((a, b) => a.localeCompare(b))

    const variantesCarregadas: VarianteLaboratorio[] = []
    for (const arq of arquivos) {
      const caminhoAbs = path.join(dirAlvo, arq)
      const mod: unknown = await import(pathToFileURL(caminhoAbs).href)
      const candidato = ehObjeto(mod) ? (mod.default ?? mod.variante) : null
      if (!ehVarianteLaboratorio(candidato, paleta)) {
        throw new Error(`Variante inválida em ${path.relative(RAIZ, caminhoAbs)}: contrato/rubrica incompletos.`)
      }
      if (candidato.alvo !== alvo) {
        throw new Error(
          `Variante em ${path.relative(RAIZ, caminhoAbs)} declara alvo "${candidato.alvo}", esperado "${alvo}".`,
        )
      }
      variantesCarregadas.push(candidato)
    }

    variantesCarregadas.sort((a, b) => ORDEM_LETRAS.indexOf(a.letra) - ORDEM_LETRAS.indexOf(b.letra))

    const resultadosAlvo: ResultadoVariante[] = []
    for (const variante of variantesCarregadas) {
      const res = filmarVariante(variante, paleta)
      resultadosAlvo.push(res)
      if (!res.todasAprovadas) houveFalhaContrato = true

      const falhas = res.conferencias.filter((c) => !c.ok)
      const status = falhas.length === 0 ? 'OK' : `FALHA (${falhas.map((f) => f.nome).join(', ')})`
      console.log(
        `[${variante.alvo}/${variante.letra}] ${variante.nome} — ${status} | ` +
          `${res.medicoes.medianaMsPorQuadro.toFixed(3)} ms/q | ` +
          `área ${res.medicoes.areaMediaPct.toFixed(1)}% (pico ${res.medicoes.areaMaxPct.toFixed(1)}%) | ` +
          `${res.medicoes.quadrosDistintos}/${res.medicoes.totalQuadros} quadros distintos | ` +
          `clarão=${res.medicoes.maxInversoesClarao1s}/s`,
      )
      for (const f of falhas) {
        console.error(`   ↳ ${f.nome}: ${f.detalhe}`)
      }
    }

    if (resultadosAlvo.length > 0) {
      porAlvo.set(alvo, resultadosAlvo)
    }
  }

  mkdirSync(PASTA_LAB, { recursive: true })
  writeFileSync(ARQUIVO_HTML, gerarHtmlLaboratorio(porAlvo, paleta, filtroAlvo), 'utf8')
  console.log(`Relatório do laboratório gravado em ${path.relative(RAIZ, ARQUIVO_HTML)}.`)

  if (houveFalhaContrato) {
    console.error('Uma ou mais variantes falharam nas conferências do contrato de quadro.')
    process.exitCode = 1
  }
}

await executar()
