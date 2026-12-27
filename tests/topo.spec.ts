// O laranja que constrói o nome (X11), o balão dele (X8) e a obra em contas puras.
import { expect, test, type Page } from '@playwright/test'
import { ATOS, CAIXA_DO_ATO, type Ato } from '../componentes/mascote/atos.ts'
import { tonsDoDende } from '../componentes/mascote/cores.ts'
import { criarMancha, recortarMancha } from '../componentes/mascote/mancha.ts'
import {
  criarAgenda,
  falaDaVolta,
  letraNaVolta,
  medirTopo,
  puloDaLetra,
  PULO_MS,
  VOLTA_MS,
  VOLTAS,
} from '../componentes/mascote/obras/topo.ts'
import { criarPincel } from '../componentes/mascote/pincel.ts'
import { criarQuadro } from '../componentes/pixel/buffer.ts'
import { CELULAR, esperarEntrada, ligar } from './comum.ts'
import { PALETA_TESTE } from './paleta.ts'

const CASA = { palavra: 2, letra: 7 }

test.describe('Obra do topo (componentes/mascote/obras/topo.ts)', () => {
  test('ele prega a letra três vezes, deixa no lugar e descansa', () => {
    const agenda = criarAgenda(CASA)
    agenda.entrar(1000)
    const falas = new Set<number | null>()
    for (let ms = 0; ms < VOLTAS * VOLTA_MS; ms += 66) {
      const momento = agenda.em(1000 + ms)
      expect(momento.vez.tipo).toBe('obra')
      expect(momento.letras.every(({ letra }) => letra === CASA)).toBe(true)
      falas.add(falaDaVolta(momento))
    }
    expect([...falas], 'uma fala por volta').toEqual([null, 0, 1, 2])
    const fim = agenda.em(1000 + VOLTAS * VOLTA_MS)
    expect(fim.vez.tipo).toBe('descanso')
    expect(fim.letras).toEqual([])
    expect(agenda.em(9e6).vez.tipo, 'não recomeça sozinho').toBe('descanso')
  })

  test('a letra começa solta, desce a cada golpe e termina no lugar', () => {
    const alturas = [500, 1100, 1300, 1900, 2380, VOLTA_MS - 1].map((ms) => letraNaVolta(ms).sobe)
    expect(alturas).toEqual([6, 6, 4, 2, 0, 0])
    expect(puloDaLetra(0).sobe).toBe(9)
    expect(puloDaLetra(PULO_MS)).toEqual({ sobe: 0, gira: 0 })
    for (const ms of [Number.NaN, -1, Number.POSITIVE_INFINITY]) {
      expect(puloDaLetra(ms)).toEqual({ sobe: 0, gira: 0 })
      expect(letraNaVolta(ms)).toEqual({ sobe: 0, gira: 0 })
    }
  })

  test('com a marreta no ar, o toque seguinte espera ela voltar, vale o último, e a primeira letra assenta', () => {
    const agenda = criarAgenda(CASA)
    const [primeira, segunda, terceira] = [0, 1, 2].map((letra) => ({ palavra: 0, letra }))
    if (!primeira || !segunda || !terceira) throw new Error('sem letras')
    agenda.entrar(0)
    agenda.tocarLetra(primeira, 100)
    expect(agenda.em(100).letras, 'o toque larga a obra com a letra no lugar').toEqual([])
    agenda.tocarLetra(segunda, 300)
    agenda.tocarLetra(terceira, 400)
    expect(agenda.em(600).letras.map(({ letra }) => letra)).toEqual([primeira])
    expect(agenda.em(759).vez).toMatchObject({ tipo: 'lance', letra: primeira })
    expect(agenda.em(770).vez).toMatchObject({ tipo: 'lance', letra: terceira })
    expect(agenda.em(770 + 420).letras.map(({ letra }) => letra)).toEqual([terceira])
    agenda.tocarLetra(CASA, 3000)
    expect(agenda.em(3000).vez.tipo, 'a letra dele leva a marretada direto').toBe('golpe')
    expect(agenda.em(3000 + 300).letras.map(({ letra }) => letra)).toEqual([CASA])
  })

  test('o canvas não alarga a página, e sem letras medidas não há obra', () => {
    const linha = (y: number, letras: number) =>
      Array.from({ length: letras }, (_, i) => ({ x0: i * 24, x1: i * 24 + 24, alto: y, base: y + 26 }))
    const nome = [linha(40, 5), linha(72, 5), linha(104, 8)]
    for (const [largura, k] of [
      [320, 1],
      [767, 1],
      [768, 2],
      [1920, 2],
    ] as const) {
      const medida = medirTopo(nome, largura, { x0: -20, x1: largura - 20 })
      if (!medida) throw new Error('sem medida')
      const { tela, corpo } = medida
      expect(tela.k).toBe(k)
      expect(tela.x).toBeGreaterThanOrEqual(-20)
      expect(tela.x + tela.w * k).toBeLessThanOrEqual(largura - 20)
      const pes = tela.y + (corpo[1] + 28) * k
      expect(pes, 'os pés no alto da letra').toBe(k === 1 ? 40 : 104)
      expect([medida.botao.w, medida.botao.h].every((lado) => lado >= 44)).toBe(true)
    }
    expect(medirTopo([], 1280, { x0: 0, x1: 1280 })).toBeNull()
    expect(medirTopo([[{ x0: Number.NaN, x1: 1, alto: 0, base: 1 }]], 1280, { x0: 0, x1: 1280 })).toBeNull()
  })

  test('a área enviada para a tela cobre tudo o que cada ação pinta', () => {
    const { w, h, corpoX, corpoY } = CAIXA_DO_ATO
    const fora: string[] = []
    for (const ato of Object.keys(ATOS) as Ato[]) {
      for (let tMs = 0; tMs < Math.max(ATOS[ato].duracaoMs, 900); tMs += 60) {
        const quadro = criarQuadro(w, h)
        const mancha = criarMancha()
        const p = criarPincel(quadro, PALETA_TESTE, tonsDoDende('azul', PALETA_TESTE), [corpoX, corpoY], mancha)
        ATOS[ato].desenhar(p, tMs, {})
        const suja = recortarMancha(mancha, w, h)
        for (let i = 0; i < w * h; i++) {
          const [x, y] = [i % w, Math.floor(i / w)]
          const dentro = suja && x >= suja.x && x < suja.x + suja.w && y >= suja.y && y < suja.y + suja.h
          const luz = (quadro.lit[i * 4] ?? 0) + (quadro.lit[i * 4 + 1] ?? 0) + (quadro.lit[i * 4 + 2] ?? 0)
          if (!dentro && (quadro.col[i * 4 + 3] ?? 0) + luz > 0) fora.push(`${ato} aos ${tMs} ms em ${x},${y}`)
        }
      }
    }
    expect(fora.slice(0, 6)).toEqual([])
  })
})

/** Canto e largura de cada letra do nome, em pixels da tela. */
const medirLetras = (page: Page) =>
  page.evaluate(() =>
    Array.from(document.querySelectorAll('.sinapse-nome [data-letra]'), (letra) => {
      const linha = document.createRange()
      linha.selectNodeContents(letra)
      const { left, top, width } = linha.getBoundingClientRect()
      return [left, top + scrollY, width]
    }),
  )

/** Espera a obra acabar: ninguém mexe nas letras, e a marreta está na mão. */
const esperarLetras = (page: Page) =>
  expect
    .poll(() => page.locator('.sinapse-nome [data-letra][style*="inline-block"]').count(), { timeout: 15_000 })
    .toBe(0)

const desvios = (antes: readonly number[][], depois: readonly number[][]) =>
  antes.flatMap((letra, i) =>
    letra.flatMap((valor, lado) => {
      const quanto = Math.abs((depois[i]?.[lado] ?? Number.NaN) - valor)
      return quanto <= 0.5 ? [] : [`letra ${i}, ${['x', 'y', 'largura'][lado]}: ${quanto.toFixed(2)} px`]
    }),
  )

test('X11: ligar não move o nome', async ({ page }) => {
  test.slow()
  const erros: string[] = []
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [768, 1024],
    [1280, 800],
    [1440, 900],
  ] as const) {
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await esperarEntrada(page)
    await page.evaluate(() => document.fonts.ready)
    const calmo = await medirLetras(page)
    expect(calmo).toHaveLength(18)
    await ligar(page)
    // A obra solta a última letra de propósito: tocar nele a interrompe, com tudo no lugar.
    await page.locator('.sinapse-pouso-btn').click()
    await esperarLetras(page)
    erros.push(...desvios(calmo, await medirLetras(page)).map((erro) => `${width} px, ${erro}`))
  }
  expect(erros).toEqual([])
})

for (const [tela, opcoes] of [
  ['390×844', CELULAR],
  ['1440×900', { viewport: { width: 1440, height: 900 } }],
] as const) {
  test.describe(`Letras (${tela})`, () => {
    test.use(opcoes)
    test(`X11 ${tela}: o martelo só mexe na letra tocada, em até 450 ms, e ela volta ao lugar`, async ({ page }) => {
      test.slow()
      await page.goto('/')
      await ligar(page)
      await page.locator('.sinapse-pouso-btn').click()
      await esperarLetras(page)
      const antes = await medirLetras(page)

      await page.evaluate(() => {
        const letras = Array.from(document.querySelectorAll<HTMLElement>('.sinapse-nome [data-letra]'))
        const lugares = letras.map((letra) => letra.getBoundingClientRect().left)
        const registro = { mexeram: new Map<number, number>(), empurradas: new Set<number>(), desde: 0 }
        Object.assign(window, { registro })
        document.addEventListener(
          'click',
          () => {
            registro.mexeram.clear()
            registro.empurradas.clear()
            registro.desde = performance.now()
          },
          { capture: true },
        )
        new MutationObserver(() => {
          letras.forEach((letra, i) => {
            const solta = letra.style.transform !== ''
            if (solta && !registro.mexeram.has(i)) registro.mexeram.set(i, performance.now() - registro.desde)
            const desvio = Math.abs(letra.getBoundingClientRect().left - (lugares[i] ?? 0))
            if (!solta && desvio > 0.5) registro.empurradas.add(i)
          })
        }).observe(document.querySelector('.sinapse-nome') ?? document.body, {
          attributes: true,
          attributeFilter: ['style'],
          subtree: true,
        })
      })
      const ler = () =>
        page.evaluate(() => {
          const { mexeram, empurradas } = (
            window as unknown as { registro: { mexeram: Map<number, number>; empurradas: Set<number> } }
          ).registro
          return { mexeram: [...mexeram], empurradas: [...empurradas] }
        })

      const falhas: string[] = []
      for (const [i, [x = 0, y = 0, largura = 0]] of antes.entries()) {
        const altura = await page
          .locator('.sinapse-nome [data-letra]')
          .nth(i)
          .evaluate((el) => el.getBoundingClientRect().height)
        const [cx, cy] = [x + largura / 2, y + altura * 0.6]
        if ('hasTouch' in opcoes) await page.touchscreen.tap(cx, cy)
        else await page.mouse.click(cx, cy)
        await expect.poll(async () => (await ler()).mexeram.length).toBeGreaterThan(0)
        await esperarLetras(page)
        // Só depois de a marreta voltar para a mão ele atende o toque seguinte.
        await page.waitForTimeout(400)
        const { mexeram, empurradas } = await ler()
        const [qual, quando] = mexeram[0] ?? [-1, Number.NaN]
        if (mexeram.length !== 1 || qual !== i) falhas.push(`toque na ${i}: mexeram ${mexeram.map(([n]) => n).join()}`)
        if (!(quando <= 450)) falhas.push(`letra ${i}: pulou aos ${quando.toFixed(0)} ms`)
        if (empurradas.length > 0) falhas.push(`toque na ${i}: empurrou ${empurradas.join()}`)
      }
      expect(falhas).toEqual([])
      expect(desvios(antes, await medirLetras(page))).toEqual([])
    })
  })
}

test('X11: pelo teclado, a marreta vai à letra do meio da palavra, e com menos movimento nada se mexe', async ({
  page,
}) => {
  await page.goto('/')
  await ligar(page)
  await page.locator('.sinapse-pouso-btn').click()
  await esperarLetras(page)
  await page.locator('.sinapse-palavra-btn').first().focus()
  await page.keyboard.press('Enter')
  const soltas = () =>
    page
      .locator('.sinapse-nome [data-letra]')
      .evaluateAll((letras) =>
        letras.flatMap((letra, i) => (letra instanceof HTMLElement && letra.style.transform !== '' ? [i] : [])),
      )
  await expect.poll(soltas).toEqual([2])
  await expect.poll(soltas).toEqual([])

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.locator('.sinapse-invol')).toHaveAttribute('data-motion', 'reduzido')
  await expect(page.locator('.sinapse-balao'), 'parado, o balão fica aberto').toHaveAttribute('data-aberto', 'true')
  await page.locator('.sinapse-palavra-btn').nth(1).click()
  await page.waitForTimeout(500)
  expect(await soltas()).toEqual([])
})

test('X8: a partir de 768 px, o balão do Dendê do topo não encosta em letra, tecla nem cabeçalho', async ({ page }) => {
  test.slow()
  const batidas: string[] = []
  for (const [width, height] of [
    [768, 1024],
    [900, 700],
    [1024, 768],
    [1280, 720],
    [1366, 768],
    [1440, 900],
    [1920, 1080],
  ] as const) {
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await ligar(page)
    const balao = page.locator('.sinapse-balao')
    for (let fala = 0; fala < 4; fala++) {
      await page.locator('.sinapse-pouso-btn').click()
      await expect(balao).toHaveAttribute('data-aberto', 'true')
      const encosta = await balao.evaluate((el) => {
        const caixa = el.getBoundingClientRect()
        const alvos = document.querySelectorAll('.sinapse-nome [data-letra], .sinapse-tecla, header')
        const linha = document.createRange()
        return Array.from(alvos).flatMap((alvo) => {
          if (alvo.matches('[data-letra]')) linha.selectNodeContents(alvo)
          const { left, right, top, bottom } = (alvo.matches('[data-letra]') ? linha : alvo).getBoundingClientRect()
          const longe = left >= caixa.right || right <= caixa.left || top >= caixa.bottom || bottom <= caixa.top
          return longe ? [] : [alvo.textContent?.slice(0, 8) || alvo.className]
        })
      })
      batidas.push(...encosta.map((qual) => `${width}×${height}, fala ${fala}: ${qual}`))
    }
  }
  expect(batidas).toEqual([])
})
