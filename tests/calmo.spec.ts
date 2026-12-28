// X12 (docs/especificacao.md §5): a página abre calma, o play liga a arte e desligar volta ao começo.
import { expect, test, type Page } from '@playwright/test'
import { CELULAR, DESKTOP, esperarEntrada, ligar, textoDoMain } from './comum.ts'

const TELAS = [
  ['390×844', CELULAR],
  ['1440×900', DESKTOP],
] as const

const invol = (page: Page) => page.locator('.sinapse-invol')
const tecla = (page: Page) => page.getByTestId('ligar-animacoes')

/** Peças de arte que a pessoa vê fora da tecla: canvas e tudo o que leva `data-arte`. */
async function arteVisivel(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    Array.from(document.querySelectorAll('canvas, [data-arte]'))
      .filter((el) => !el.closest('.sinapse-tecla'))
      .filter((el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
      .map((el) => `${el.tagName.toLowerCase()}.${el.getAttribute('class')}`),
  )
}

const animacoesRodando = (page: Page) =>
  page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)

/** Endereços de script pedidos pela página que não estão no HTML dela. */
async function vigiarScripts(page: Page): Promise<() => Promise<string[]>> {
  const pedidos = new Set<string>()
  page.on('request', (pedido) => {
    if (new URL(pedido.url()).pathname.endsWith('.js')) pedidos.add(new URL(pedido.url()).pathname)
  })
  return async () => {
    const html = await (await page.request.get('/')).text()
    return [...pedidos].filter((caminho) => !html.includes(caminho))
  }
}

async function descerPagina(page: Page): Promise<void> {
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.8) {
      window.scrollTo({ top: y, behavior: 'instant' })
      await new Promise((seguir) => requestAnimationFrame(() => requestAnimationFrame(seguir)))
    }
    window.scrollTo({ top: 0, behavior: 'instant' })
  })
}

for (const [tela, opcoes] of TELAS) {
  test.describe(`X12 (${tela})`, () => {
    test.use(opcoes)

    test(`X12 ${tela}: abre calma, sem arte, sem movimento e sem pedir script de arte`, async ({ page }) => {
      const tardios = await vigiarScripts(page)
      await page.goto('/')
      await esperarEntrada(page)
      await expect(invol(page)).toHaveAttribute('data-modo', 'calmo')
      await expect(invol(page)).toHaveAttribute('data-motion', 'reduzido')
      await expect(tecla(page)).toHaveAttribute('aria-pressed', 'false')
      expect(await arteVisivel(page), 'arte à vista fora da tecla').toEqual([])
      expect(await animacoesRodando(page), 'animações rodando').toBe(0)

      const antes = await page.screenshot()
      await page.waitForTimeout(3000)
      expect((await page.screenshot()).equals(antes), 'duas capturas com 3 s de intervalo iguais').toBe(true)

      await descerPagina(page)
      expect(await arteVisivel(page), 'arte à vista depois de descer a página').toEqual([])
      expect(await tardios(), 'scripts pedidos além dos que o HTML lista').toEqual([])
    })

    test(`X12 ${tela}: desligar volta ao calmo no quadro seguinte`, async ({ page }) => {
      await page.addInitScript(() => {
        const original = window.requestAnimationFrame.bind(window)
        Object.assign(window, { __quadros: 0 })
        window.requestAnimationFrame = (aoQuadro) => {
          const janela = window as unknown as { __quadros: number }
          janela.__quadros += 1
          return original(aoQuadro)
        }
      })
      await page.goto('/')
      await esperarEntrada(page)
      await ligar(page)
      expect(await animacoesRodando(page), 'a arte está viva antes de desligar').toBeGreaterThan(0)

      const quadroSeguinte = await tecla(page).evaluate(async (el) => {
        if (el instanceof HTMLElement) el.click()
        await new Promise<void>((seguir) => requestAnimationFrame(() => seguir()))
        return {
          modo: document.querySelector('.sinapse-invol')?.getAttribute('data-modo'),
          canvas: document.querySelectorAll('canvas').length,
          rodando: document.getAnimations().filter((a) => a.playState === 'running').length,
        }
      })
      expect(quadroSeguinte).toEqual({ modo: 'calmo', canvas: 0, rodando: 0 })
      expect(await arteVisivel(page)).toEqual([])

      const quadros = await page.evaluate(async () => {
        const janela = window as unknown as { __quadros: number }
        await new Promise((seguir) => setTimeout(seguir, 250))
        janela.__quadros = 0
        await new Promise((seguir) => setTimeout(seguir, 2000))
        return janela.__quadros
      })
      expect(quadros, 'requestAnimationFrame em 2 s').toBe(0)
    })
  })
}

test.describe('X12 play', () => {
  test.use(DESKTOP)

  for (const meio of ['clique', 'Enter', 'Espaço'] as const) {
    test(`X12: o play liga por ${meio}, na hora, e a tecla troca de desenho`, async ({ page }) => {
      await page.goto('/')
      await esperarEntrada(page)
      const quadroDoIcone = () =>
        page
          .locator('.sinapse-pausa-metamorfose-tira')
          .evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m41 / 16)
      /** Quanto a capa desceu no poço, em pixels: 0 é a tecla para cima. */
      const descida = () =>
        page.locator('.sinapse-tecla-capa').evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m42)
      expect(await quadroDoIcone(), 'desenho de play com a tecla solta').toBeCloseTo(0)
      expect(await descida(), 'desligada, a tecla fica para cima').toBe(0)
      await expect(tecla(page)).toHaveAccessibleName('Ligar animações')

      await page.evaluate(() => {
        const invol = document.querySelector('.sinapse-invol')
        const registro = { acao: 0, modo: 0, canvas: 0 }
        Object.assign(window, { __play: registro })
        const pintado = (canvas: HTMLCanvasElement) => {
          const dados = canvas.getContext('2d')?.getImageData(0, 0, canvas.width, canvas.height).data ?? []
          for (let i = 3; i < dados.length; i += 4) if ((dados[i] ?? 0) > 0) return true
          return false
        }
        const olhar = () => {
          if (Array.from(document.querySelectorAll('canvas')).some(pintado)) registro.canvas = performance.now()
          else requestAnimationFrame(olhar)
        }
        document.addEventListener(
          'click',
          () => {
            registro.acao = performance.now()
            olhar()
          },
          { capture: true, once: true },
        )
        if (invol) {
          new MutationObserver(() => {
            if (invol.getAttribute('data-modo') === 'ligado' && registro.modo === 0) registro.modo = performance.now()
          }).observe(invol, { attributes: true, attributeFilter: ['data-modo'] })
        }
      })

      if (meio === 'clique') await tecla(page).click()
      else {
        await tecla(page).focus()
        await page.keyboard.press(meio === 'Enter' ? 'Enter' : 'Space')
      }
      await expect(invol(page)).toHaveAttribute('data-modo', 'ligado')
      await expect(invol(page)).toHaveAttribute('data-motion', 'normal')
      await expect(tecla(page)).toHaveAttribute('aria-pressed', 'true')
      const lerTempos = () =>
        page.evaluate(() => (window as unknown as { __play: { acao: number; modo: number; canvas: number } }).__play)
      await expect.poll(async () => (await lerTempos()).canvas, 'algum canvas pintado').toBeGreaterThan(0)
      const tempos = await lerTempos()
      expect(tempos.modo - tempos.acao, 'da ação ao modo ligado (ms)').toBeLessThanOrEqual(100)
      expect(tempos.canvas - tempos.acao, 'da ação ao primeiro canvas pintado (ms)').toBeLessThanOrEqual(1200)
      await expect.poll(quadroDoIcone, 'desenho de pausa com a tecla ligada').toBeCloseTo(-4)
      await page.mouse.move(0, 0)
      await tecla(page).evaluate((el) => el.blur())
      await expect.poll(descida, 'ligada, a tecla fica apertada').toBe(8)
    })
  }

  for (const meio of ['mouse', 'foco', 'dedo'] as const) {
    test(`X12: chegar na tecla (${meio}) já começa a baixar a arte, sem ligar`, async ({ page }) => {
      const tardios = await vigiarScripts(page)
      await page.goto('/')
      await esperarEntrada(page)
      expect(await tardios()).toEqual([])
      if (meio === 'mouse') await tecla(page).hover()
      else if (meio === 'foco') await tecla(page).focus()
      // Só o encostar: o toque inteiro já ligaria.
      else await tecla(page).dispatchEvent('pointerover', { pointerType: 'touch', isPrimary: true })
      await expect.poll(async () => (await tardios()).length, 'scripts adiantados').toBeGreaterThan(0)
      await expect(invol(page)).toHaveAttribute('data-modo', 'calmo')
    })
  }

  test('X12: ligar não move o menu nem o botão do cabeçalho, e a palavra WhatsApp fica no meio dele', async ({
    page,
  }) => {
    const medir = () =>
      page.locator('.sinapse-cabecalho').evaluate((cabecalho) => {
        const linha = document.createRange()
        const texto = (el: Element | null) => {
          if (!el) return Number.NaN
          const no = Array.from(el.childNodes).find((n) => n.nodeType === Node.TEXT_NODE)
          if (no) linha.selectNode(no)
          else linha.selectNodeContents(el)
          return linha.getBoundingClientRect()
        }
        const botao = cabecalho.querySelector('.sinapse-cabecalho-whatsapp')
        const caixa = botao?.getBoundingClientRect()
        const palavra = texto(botao)
        return {
          lugares: [
            ...Array.from(cabecalho.querySelectorAll('.sinapse-nav-link > span:nth-child(2)')).map(
              (el) => el.getBoundingClientRect().left,
            ),
            caixa?.left ?? Number.NaN,
            caixa?.right ?? Number.NaN,
          ],
          desvio:
            caixa && typeof palavra !== 'number'
              ? Math.abs((palavra.left + palavra.right) / 2 - (caixa.left + caixa.right) / 2)
              : Number.NaN,
        }
      })
    for (const width of [768, 1024, 1280, 1440]) {
      await page.setViewportSize({ width, height: 800 })
      await page.goto('/')
      await esperarEntrada(page)
      const calmo = await medir()
      expect(calmo.desvio, `palavra no meio do botão em ${width} px`).toBeLessThanOrEqual(1)
      await ligar(page)
      const ligado = await medir()
      expect(ligado.lugares).toHaveLength(calmo.lugares.length)
      calmo.lugares.forEach((lugar, i) => {
        expect(Math.abs((ligado.lugares[i] ?? Number.NaN) - lugar), `item ${i} em ${width} px`).toBeLessThanOrEqual(0.5)
      })
    }
  })

  test('X12: no calmo, o mouse e o foco só mudam cor e contorno', async ({ page }) => {
    await page.goto('/')
    await esperarEntrada(page)
    const efeitos = page.locator('main [data-efeito]')
    const total = await efeitos.count()
    expect(total).toBeGreaterThan(10)
    const andaram: string[] = []
    for (let i = 0; i < total; i++) {
      const el = efeitos.nth(i)
      await el.scrollIntoViewIfNeeded()
      const ler = () =>
        el.evaluate((no) => {
          const cartao = no.closest('article') ?? no
          return [no, cartao].map((alvo) => {
            const { left, top, width, height } = alvo.getBoundingClientRect()
            return [left, top + scrollY, width, height].map((n) => Math.round(n * 10) / 10).join(' ')
          })
        })
      const parado = await ler()
      await el.hover()
      await expect(el).toHaveAttribute('data-ativo', 'true')
      const comMouse = await ler()
      if (comMouse.join() !== parado.join()) andaram.push(`${i}: ${parado.join()} para ${comMouse.join()}`)
      await page.mouse.move(0, 0)
    }
    expect(andaram, 'elementos que mudaram de lugar ou de tamanho com o mouse').toEqual([])
    await expect.poll(() => animacoesRodando(page), 'a troca de cor acaba').toBe(0)
  })

  test('X12: no calmo, a chave da rede liga o site e já executa a escolha; o mouse no cartão não', async ({ page }) => {
    await page.goto('/')
    await esperarEntrada(page)
    const grade = page.locator('.sinapse-servicos-grade')
    await expect(page.locator('.sinapse-rede-telemetria')).toHaveText(
      'Toque num serviço: a rede tenta reconhecer o desenho dele.',
    )
    await page.locator('.sinapse-servico[data-servico="manutencao"]').hover()
    await expect(page.locator('.sinapse-servico[data-servico="manutencao"]')).toHaveAttribute('data-ativo', 'true')
    await expect(grade).toHaveAttribute('data-lendo', 'nenhum')
    await expect(invol(page)).toHaveAttribute('data-modo', 'calmo')

    await page.locator('.sinapse-rede-chave[data-servico="sistema"]').click()
    await expect(invol(page)).toHaveAttribute('data-modo', 'ligado')
    await expect(grade).toHaveAttribute('data-vencedora', 'sistema', { timeout: 5000 })

    await tecla(page).click()
    await expect(invol(page)).toHaveAttribute('data-modo', 'calmo')
    await page.locator('.sinapse-rede-acao').click()
    await expect(invol(page)).toHaveAttribute('data-modo', 'ligado')
    await expect(page.locator('.sinapse-rede-telemetria')).toContainText('pixels alterados', { timeout: 5000 })

    await tecla(page).click()
    await expect(page.locator('.sinapse-rede-telemetria'), 'desligar devolve o começo').toHaveText(
      'Toque num serviço: a rede tenta reconhecer o desenho dele.',
    )
    await expect(page.locator('.sinapse-rede-restaurar')).toHaveAttribute('aria-disabled', 'true')
  })

  test('X12: ligar de novo não repete o que a pessoa fez antes', async ({ page }) => {
    await page.goto('/')
    await esperarEntrada(page)
    await ligar(page)
    await page.locator('.sinapse-rede-chave[data-servico="sistema"]').click()
    await expect(page.locator('.sinapse-servicos-grade')).toHaveAttribute('data-vencedora', 'sistema', {
      timeout: 5000,
    })
    await page.locator('.sinapse-ram-mascote-btn').click()
    await expect(page.locator('.sinapse-ram-chip[aria-pressed="true"]')).toHaveCount(1)
    await tecla(page).click()
    await expect(invol(page)).toHaveAttribute('data-modo', 'calmo')
    await page.evaluate(() => {
      const visto = { trilhos: new Set<string>(), chips: 0 }
      Object.assign(window, { __visto: visto })
      const olhar = () => {
        const trilhos = document.querySelector('.sinapse-trilhos-jaco')
        if (trilhos instanceof HTMLCanvasElement) visto.trilhos.add(`${trilhos.width} ${trilhos.toDataURL()}`)
        visto.chips += document.querySelectorAll('.sinapse-ram-chip[aria-pressed="true"]').length
        requestAnimationFrame(olhar)
      }
      olhar()
    })
    await ligar(page)
    const visto = await page.evaluate(() => {
      const { trilhos, chips } = (window as unknown as { __visto: { trilhos: Set<string>; chips: number } }).__visto
      return { trilhos: trilhos.size, chips }
    })
    // Dois desenhos: o canvas vazio, ao montar, e os trilhos parados.
    expect.soft(visto.trilhos, 'desenhos diferentes dos trilhos').toBeLessThanOrEqual(2)
    expect.soft(visto.chips, 'chips escolhidos sem ninguém tocar').toBe(0)
  })

  test('X12: Rever abertura liga o site quando ele está calmo', async ({ page }) => {
    await page.goto('/')
    await esperarEntrada(page)
    await page.getByRole('button', { name: 'Rever abertura' }).click()
    await expect(invol(page)).toHaveAttribute('data-modo', 'ligado')
    await expect(invol(page)).toHaveAttribute('data-entrada', 'fim')
    await expect(page.locator('canvas.sinapse-fundo')).toHaveAttribute('data-mundo', 'pronto')
  })

  test('X12: play e desliga dez vezes seguidas termina no estado do último clique', async ({ page }) => {
    const erros: string[] = []
    page.on('pageerror', (erro) => erros.push(erro.message))
    await page.goto('/')
    await esperarEntrada(page)
    const alternar = (vezes: number, pausaMs: number) =>
      tecla(page).evaluate(
        async (el, { n, ms }) => {
          for (let i = 0; i < n; i++) {
            if (el instanceof HTMLElement) el.click()
            if (ms > 0) await new Promise((seguir) => setTimeout(seguir, ms))
          }
        },
        { n: vezes, ms: pausaMs },
      )
    for (const ms of [0, 40, 130]) {
      await alternar(10, ms)
      await expect(invol(page)).toHaveAttribute('data-modo', 'calmo')
      await expect(page.locator('canvas')).toHaveCount(0)
      expect(await arteVisivel(page), `arte presa na tela, ${ms} ms entre cliques`).toEqual([])
    }
    await alternar(11, 40)
    await expect(page.locator('[data-modo="ligado"][data-camadas="todas"]')).toBeAttached()
    await expect(page.locator('canvas.sinapse-fundo')).toHaveCount(1)
    expect(erros, 'erros da página').toEqual([])
  })

  test('X12: sem internet depois de abrir, o play não quebra o site', async ({ page, context }) => {
    const erros: string[] = []
    page.on('pageerror', (erro) => erros.push(erro.message))
    await page.goto('/')
    await esperarEntrada(page)
    const { visivel } = await textoDoMain(page)
    await context.setOffline(true)
    await tecla(page).click()
    await expect(page.locator('[data-modo="ligado"][data-camadas="todas"]')).toBeAttached()
    await expect(page.locator('#sinapse-h1')).toBeVisible()
    expect((await textoDoMain(page)).visivel, 'texto da página').toBe(visivel)
    expect(erros, 'erros da página').toEqual([])
    await tecla(page).click()
    await expect(invol(page)).toHaveAttribute('data-modo', 'calmo')
  })
})

test.describe('X12 menos movimento', () => {
  test.use({ ...DESKTOP, reducedMotion: 'reduce' })
  test('X12: com "menos movimento", abre calma e o play mostra todos os Dendês parados', async ({ page }) => {
    await page.goto('/')
    await esperarEntrada(page)
    await expect(invol(page)).toHaveAttribute('data-modo', 'calmo')
    expect(await arteVisivel(page)).toEqual([])

    await ligar(page)
    await expect(invol(page)).toHaveAttribute('data-motion', 'reduzido')
    const dendes = page.locator('canvas[data-mascote]')
    await expect(dendes).toHaveCount(7)
    for (let i = 0; i < 7; i++) {
      const dende = dendes.nth(i)
      // O azul da rede só aparece quando a rede é montada, na rolagem: até lá, rola-se até quem o contém.
      await dende.evaluate((el) => el.parentElement?.scrollIntoView({ block: 'center', behavior: 'instant' }))
      const ler = () =>
        dende.evaluate((el) => {
          if (!(el instanceof HTMLCanvasElement)) return { pintados: 0, quadro: '' }
          const dados = el.getContext('2d')?.getImageData(0, 0, el.width, el.height).data ?? new Uint8ClampedArray()
          let pintados = 0
          for (let p = 3; p < dados.length; p += 4) if ((dados[p] ?? 0) > 0) pintados += 1
          return { pintados, quadro: dados.join() }
        })
      await expect.poll(async () => (await ler()).pintados, `Dendê ${i} desenhado`).toBeGreaterThan(20)
      const antes = (await ler()).quadro
      await page.waitForTimeout(400)
      expect((await ler()).quadro, `Dendê ${i} parado`).toBe(antes)
    }
    expect(await animacoesRodando(page)).toBe(0)
  })

  test('X12: a entrada não toca sozinha quando o aparelho deixa de pedir menos movimento', async ({ page }) => {
    await page.goto('/')
    await esperarEntrada(page)
    await ligar(page)
    await page.evaluate(() => {
      const registro = { entradas: 0 }
      Object.assign(window, { __registro: registro })
      const pagina = document.querySelector('.sinapse-invol')
      if (!pagina) return
      new MutationObserver(() => {
        if (pagina.getAttribute('data-entrada') === 'tocando') registro.entradas += 1
      }).observe(pagina, { attributes: true, attributeFilter: ['data-entrada'] })
    })
    const entradas = () =>
      page.evaluate(() => (window as unknown as { __registro: { entradas: number } }).__registro.entradas)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await expect(invol(page)).toHaveAttribute('data-motion', 'normal')
    await expect(page.locator('canvas.sinapse-fundo')).toHaveCount(1)
    expect(await entradas(), 'entrada sem ninguém pedir').toBe(0)

    await page.getByRole('button', { name: 'Rever abertura' }).click()
    await expect.poll(entradas, 'entrada pedida').toBe(1)
  })
})

test.describe('X12 sem JavaScript', () => {
  test.use({ ...CELULAR, javaScriptEnabled: false })
  test('X12: sem JavaScript, a página é a calma e a tecla não aparece', async ({ page }) => {
    await page.goto('/')
    await expect(invol(page)).toHaveAttribute('data-modo', 'calmo')
    await expect(tecla(page)).toBeHidden()
    await expect(page.locator('#sinapse-h1')).toBeVisible()
    await expect(page.locator('canvas')).toHaveCount(0)
  })
})
