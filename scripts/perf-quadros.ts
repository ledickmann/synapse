// Auditoria serial de orçamento de frames sob CPU 4x (mediana de 3 corridas em 390x844): site calmo, play, arte ligada
// parada e rolando, e desligada.
// Grava `verificacao/perf-quadros.json` para comparação objetiva contra a linha de base de `develop`.
// Uso: pnpm build && pnpm start --port 3100   e depois   $env:PORTA='3100'; pnpm verificar:perf-quadros
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { chromium, type Browser, type BrowserContextOptions } from '@playwright/test'
import { CELULAR, DESKTOP, esperarEntrada, esperarMundo, ligar } from '../tests/comum.ts'

const RAIZ = path.resolve(import.meta.dirname, '..')
const SAIDA = path.join(RAIZ, 'verificacao', 'perf-quadros.json')
const BASE = `http://localhost:${process.env.PORTA ?? 3000}`
const CORRIDAS = 3
const QUADRO_ROLANDO_MS = 8

type Corrida = {
  readonly tbtProxyMs: number
  readonly maxLongTaskBootMs: number
  readonly rafCalmo2s: number
  readonly maxLongTaskPlayMs: number
  readonly rafOcioso2s: number
  readonly quadroRolandoMs: number
  readonly quadroRolandoP95Ms: number
  readonly rafDesligado2s: number
  readonly longTasksOcioso50: number
}

function mediana(valores: readonly number[]): number {
  const ordenados = [...valores].sort((a, b) => a - b)
  const meio = Math.floor(ordenados.length / 2)
  return ordenados[meio] ?? 0
}

try {
  await fetch(`${BASE}/`)
} catch {
  console.error(`Servidor não respondeu em ${BASE}. Rode antes: pnpm build && pnpm start`)
  process.exit(1)
}

/** Tarefas acima de 50 ms do play até o mundo cobrir a tela, sem lentidão. */
async function contarLongasNaEntrada(navegador: Browser, aparelho: BrowserContextOptions): Promise<number> {
  const contexto = await navegador.newContext(aparelho)
  const page = await contexto.newPage()
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' })
  await esperarEntrada(page)
  await page.waitForTimeout(500)
  await page.evaluate(() => {
    const longas: number[] = []
    Object.assign(window, { __longas: longas })
    new PerformanceObserver((lista) => longas.push(...lista.getEntries().map((e) => e.duration))).observe({
      type: 'longtask',
    })
  })
  await ligar(page)
  await esperarMundo(page)
  await page.waitForTimeout(300)
  const longas = await page.evaluate(() => (window as unknown as { __longas: number[] }).__longas)
  await contexto.close()
  return longas.length
}

const navegador = await chromium.launch()
const corridas: Corrida[] = []
let longasNaEntrada = 0

try {
  for (const aparelho of [CELULAR, DESKTOP]) longasNaEntrada += await contarLongasNaEntrada(navegador, aparelho)
  for (let i = 0; i < CORRIDAS; i++) {
    const contexto = await navegador.newContext(CELULAR)
    const page = await contexto.newPage()
    const cdp = await contexto.newCDPSession(page)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })

    await page.addInitScript(() => {
      const w = window as unknown as {
        __rafCount: number
        __quadros: Map<number, number>
        __longTasks: Array<{ start: number; duration: number }>
      }
      w.__rafCount = 0
      w.__quadros = new Map()
      w.__longTasks = []
      const origRaf = window.requestAnimationFrame.bind(window)
      window.requestAnimationFrame = (cb) => {
        w.__rafCount += 1
        return origRaf((instante) => {
          const inicio = performance.now()
          cb(instante)
          w.__quadros.set(instante, (w.__quadros.get(instante) ?? 0) + performance.now() - inicio)
        })
      }
      try {
        const po = new PerformanceObserver((list) => {
          for (const e of list.getEntries()) {
            w.__longTasks.push({ start: e.startTime, duration: e.duration })
          }
        })
        po.observe({ type: 'longtask', buffered: true })
      } catch {
        // PerformanceObserver indisponível
      }
    })

    await page.goto(`${BASE}/`, { waitUntil: 'networkidle' })
    await esperarEntrada(page)
    await page.waitForTimeout(700)

    const lerTarefas = () =>
      page.evaluate(() => {
        const w = window as unknown as { __longTasks: Array<{ start: number; duration: number }> }
        const duracoes = w.__longTasks.map((t) => t.duration)
        w.__longTasks = []
        return {
          bloqueioMs: Math.round(duracoes.reduce((soma, d) => soma + Math.max(0, d - 50), 0)),
          maiorMs: Math.round(Math.max(0, ...duracoes)),
          acimaDe50: duracoes.filter((d) => d > 50).length,
        }
      })
    const contarQuadros2s = async () => {
      await page.evaluate(() => {
        const w = window as unknown as { __rafCount: number }
        w.__rafCount = 0
      })
      await page.waitForTimeout(2000)
      return page.evaluate(() => (window as unknown as { __rafCount: number }).__rafCount)
    }

    const abertura = await lerTarefas()
    const rafCalmo2s = await contarQuadros2s()

    await ligar(page)
    await esperarMundo(page)
    await page.waitForTimeout(700)
    const play = await lerTarefas()
    const rafOcioso2s = await contarQuadros2s()
    const ocioso = await lerTarefas()
    const quadros = await page.evaluate(async () => {
      const w = window as unknown as { __quadros: Map<number, number> }
      w.__quadros.clear()
      const fim = document.documentElement.scrollHeight - innerHeight
      for (let y = 0; y < fim; y += 100) {
        window.scrollTo({ top: y, behavior: 'instant' })
        await new Promise((seguir) => setTimeout(seguir, 16))
      }
      return [...w.__quadros.values()].sort((a, b) => a - b)
    })

    await page.getByTestId('ligar-animacoes').click()
    await page.waitForTimeout(250)
    const rafDesligado2s = await contarQuadros2s()

    corridas.push({
      tbtProxyMs: abertura.bloqueioMs,
      maxLongTaskBootMs: abertura.maiorMs,
      rafCalmo2s,
      maxLongTaskPlayMs: play.maiorMs,
      rafOcioso2s,
      quadroRolandoMs: Number(mediana(quadros).toFixed(1)),
      quadroRolandoP95Ms: Number((quadros[Math.floor(quadros.length * 0.95)] ?? 0).toFixed(1)),
      rafDesligado2s,
      longTasksOcioso50: ocioso.acimaDe50,
    })
    await contexto.close()
  }
} finally {
  await navegador.close()
}

const resumo = {
  geradoEm: new Date().toISOString(),
  longasNaEntrada,
  corridas,
  medianas: {
    tbtProxyMs: mediana(corridas.map((c) => c.tbtProxyMs)),
    maxLongTaskBootMs: mediana(corridas.map((c) => c.maxLongTaskBootMs)),
    rafCalmo2s: mediana(corridas.map((c) => c.rafCalmo2s)),
    maxLongTaskPlayMs: mediana(corridas.map((c) => c.maxLongTaskPlayMs)),
    rafOcioso2s: mediana(corridas.map((c) => c.rafOcioso2s)),
    quadroRolandoMs: mediana(corridas.map((c) => c.quadroRolandoMs)),
    quadroRolandoP95Ms: mediana(corridas.map((c) => c.quadroRolandoP95Ms)),
    rafDesligado2s: mediana(corridas.map((c) => c.rafDesligado2s)),
    longTasksOcioso50: mediana(corridas.map((c) => c.longTasksOcioso50)),
  },
}

mkdirSync(path.dirname(SAIDA), { recursive: true })
writeFileSync(SAIDA, JSON.stringify(resumo, null, 2), 'utf8')
console.log('Tarefas acima de 50 ms na entrada, sem lentidão (390 e 1440):', longasNaEntrada)
console.log('Medianas CPU 4x (390x844):', JSON.stringify(resumo.medianas))

const { rafCalmo2s, rafOcioso2s, quadroRolandoMs, rafDesligado2s, longTasksOcioso50 } = resumo.medianas
if (
  longasNaEntrada > 0 ||
  rafCalmo2s !== 0 ||
  rafOcioso2s > 40 ||
  quadroRolandoMs > QUADRO_ROLANDO_MS ||
  rafDesligado2s !== 0 ||
  longTasksOcioso50 > 0
) {
  console.error('Orçamento de frames CPU 4x excedido.')
  process.exitCode = 1
}
