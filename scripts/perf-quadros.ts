// Auditoria serial de orçamento de frames sob CPU 4x (mediana de 3 corridas em 390x844).
// Grava `verificacao/perf-quadros.json` para comparação objetiva contra a linha de base de `develop`.
// Uso: pnpm build && pnpm start --port 3100   e depois   $env:PORTA='3100'; pnpm verificar:perf-quadros
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { chromium } from '@playwright/test'
import { CELULAR, esperarEntrada } from '../tests/comum.ts'

const RAIZ = path.resolve(import.meta.dirname, '..')
const SAIDA = path.join(RAIZ, 'verificacao', 'perf-quadros.json')
const BASE = `http://localhost:${process.env.PORTA ?? 3000}`
const CORRIDAS = 3

type Corrida = {
  readonly tbtProxyMs: number
  readonly maxLongTaskBootMs: number
  readonly rafOcioso2s: number
  readonly rafPausado2s: number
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

const navegador = await chromium.launch()
const corridas: Corrida[] = []

try {
  for (let i = 0; i < CORRIDAS; i++) {
    const contexto = await navegador.newContext(CELULAR)
    const page = await contexto.newPage()
    const cdp = await contexto.newCDPSession(page)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })

    await page.addInitScript(() => {
      const w = window as unknown as {
        __rafCount: number
        __longTasks: Array<{ start: number; duration: number }>
      }
      w.__rafCount = 0
      w.__longTasks = []
      const origRaf = window.requestAnimationFrame.bind(window)
      window.requestAnimationFrame = (cb) => {
        w.__rafCount += 1
        return origRaf(cb)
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

    const bootStats = await page.evaluate(() => {
      const w = window as unknown as { __longTasks: Array<{ start: number; duration: number }> }
      const tarefas = w.__longTasks
      let tbt = 0
      let maxDur = 0
      for (const t of tarefas) {
        if (t.duration > 50) tbt += t.duration - 50
        if (t.duration > maxDur) maxDur = t.duration
      }
      w.__longTasks = []
      return { tbtProxyMs: Math.round(tbt), maxLongTaskBootMs: Math.round(maxDur) }
    })

    await page.evaluate(() => {
      const w = window as unknown as { __rafCount: number; __longTasks: Array<{ start: number; duration: number }> }
      w.__rafCount = 0
      w.__longTasks = []
    })
    await page.waitForTimeout(2000)

    const ocioso = await page.evaluate(() => {
      const w = window as unknown as { __rafCount: number; __longTasks: Array<{ start: number; duration: number }> }
      return {
        rafOcioso2s: w.__rafCount,
        longTasksOcioso50: w.__longTasks.filter((t) => t.duration > 50).length,
      }
    })

    await page.getByTestId('pausar-animacoes').click()
    await page.waitForTimeout(250)
    await page.evaluate(() => {
      const w = window as unknown as { __rafCount: number }
      w.__rafCount = 0
    })
    await page.waitForTimeout(2000)
    const rafPausado2s = await page.evaluate(() => (window as unknown as { __rafCount: number }).__rafCount)

    corridas.push({
      tbtProxyMs: bootStats.tbtProxyMs,
      maxLongTaskBootMs: bootStats.maxLongTaskBootMs,
      rafOcioso2s: ocioso.rafOcioso2s,
      rafPausado2s,
      longTasksOcioso50: ocioso.longTasksOcioso50,
    })
    await contexto.close()
  }
} finally {
  await navegador.close()
}

const resumo = {
  geradoEm: new Date().toISOString(),
  corridas,
  medianas: {
    tbtProxyMs: mediana(corridas.map((c) => c.tbtProxyMs)),
    maxLongTaskBootMs: mediana(corridas.map((c) => c.maxLongTaskBootMs)),
    rafOcioso2s: mediana(corridas.map((c) => c.rafOcioso2s)),
    rafPausado2s: mediana(corridas.map((c) => c.rafPausado2s)),
    longTasksOcioso50: mediana(corridas.map((c) => c.longTasksOcioso50)),
  },
}

mkdirSync(path.dirname(SAIDA), { recursive: true })
writeFileSync(SAIDA, JSON.stringify(resumo, null, 2), 'utf8')
console.log('Medianas CPU 4x (390x844):', JSON.stringify(resumo.medianas))

if (resumo.medianas.rafOcioso2s > 40 || resumo.medianas.rafPausado2s !== 0 || resumo.medianas.longTasksOcioso50 > 0) {
  console.error('Orçamento de frames CPU 4x excedido.')
  process.exitCode = 1
}
