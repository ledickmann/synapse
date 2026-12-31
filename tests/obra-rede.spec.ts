import { expect, test, type Page } from '@playwright/test'
import { atoDe, lerAcao } from '../componentes/mascote/lei.ts'
import { contaDaEscrita } from '../componentes/memoria/conta.ts'
import { codificarCamposDaRede } from '../componentes/memoria/codificar.ts'
import { criarMemoria } from '../componentes/memoria/memoria.ts'
import { comPixel, trocadosDe } from '../componentes/rede/edicao.ts'
import { calcularGeometria } from '../componentes/rede/geometria.ts'
import { ICONES, passadaGrade } from '../componentes/rede/modelo.ts'
import { criarAgendaDaRede, REGRAVACAO_MS } from '../componentes/rede/obra.ts'
import { CELULAR, DESKTOP, esperarEntrada, esperarRolagem, ligar } from './comum.ts'
import { lerPlaca } from './placa.ts'

/* ---------- A agenda do azul (contas puras) ---------- */

test('X10 rede: um toque leva o elevador à linha em 240 ms, bate aos 410 e encaixa aos 600', () => {
  const agenda = criarAgendaDaRede()
  agenda.anotar(7)
  expect(agenda.pedir({ tipo: 'bater', lin: 3, col: 5 }, 1000)).toEqual({ comecoMs: 1000, encaixeMs: 1600 })
  expect(agenda.em(1000).linha).toBe(6)
  expect(agenda.em(1240)).toMatchObject({ tipo: 'bater', linha: 3, ms: 240 })
  expect(agenda.golpeDado(1409)).toBe(0)
  expect(agenda.golpeDado(1410)).toBe(7)
  expect(agenda.em(1780).tipo).toBe('descanso')
  expect(agenda.em(9000).linha, 'fica onde trabalhou').toBe(3)
})

test('X10 rede: a regravação desce uma linha a cada 130 ms, de cima para baixo', () => {
  const agenda = criarAgendaDaRede()
  const { comecoMs, encaixeMs } = agenda.pedir({ tipo: 'regravar' }, 0)
  expect(REGRAVACAO_MS).toBe(1560)
  expect(encaixeMs - comecoMs).toBe(240 + 1560)
  expect(agenda.em(240).linha).toBe(0)
  for (let l = 1; l < 12; l++) expect(agenda.em(240 + l * 130).linha).toBeCloseTo(l)
  expect(agenda.em(1799).linha).toBe(11)
  expect(agenda.em(3000)).toMatchObject({ tipo: 'descanso', linha: 11 })
})

test('X10 rede: pedido novo passa na frente, menos do golpe que já está caindo, e chega em até 600 ms', () => {
  for (let espera = 0; espera <= 900; espera += 10) {
    const agenda = criarAgendaDaRede()
    agenda.anotar(1)
    agenda.pedir({ tipo: 'bater', lin: 0, col: 0 }, 0)
    agenda.em(espera)
    agenda.anotar(2)
    const { comecoMs } = agenda.pedir({ tipo: 'puxar', lin: 11, col: 11 }, espera)
    const golpeMs = comecoMs + 410
    expect(golpeMs - espera, `clique ${espera} ms depois`).toBeLessThanOrEqual(600)
    expect(agenda.golpeDado(golpeMs - 1), 'o primeiro só conta se a marreta já caía').toBe(espera >= 330 ? 1 : 0)
    expect(agenda.golpeDado(golpeMs)).toBe(2)
    expect(agenda.em(golpeMs)).toMatchObject({ tipo: 'puxar', linha: 11 })
  }
})

test('X10 rede: vinte cliques seguidos terminam no último quadradinho', () => {
  for (const passo of [16, 50, 120, 300]) {
    const agenda = criarAgendaDaRede()
    let ultimo = 0
    for (let i = 1; i <= 20; i++) {
      agenda.anotar(i)
      ultimo = agenda.pedir({ tipo: 'bater', lin: (i * 5) % 12, col: (i * 7) % 12 }, i * passo).encaixeMs
    }
    expect(agenda.golpeDado(ultimo), `um clique a cada ${passo} ms`).toBe(20)
    expect(agenda.em(ultimo)).toMatchObject({ trabalho: { lin: 100 % 12, col: 140 % 12 }, linha: 100 % 12 })
  }
})

test('X10 rede: no arrasto o elevador segue o dedo, a marreta não para, e cada quadradinho tem golpe em até 600 ms', () => {
  for (const passo of [16, 90, 400, 700]) {
    const agenda = criarAgendaDaRede()
    agenda.anotar(1)
    agenda.pedir({ tipo: 'bater', lin: 2, col: 1 }, 0)
    for (let i = 1; i <= 8; i++) {
      const agoraMs = i * passo
      agenda.em(agoraMs)
      agenda.anotar(i + 1)
      agenda.pedir({ tipo: 'arrastar', lin: 2 + i, col: 1 }, agoraMs)
    }
    const fim = 8 * passo
    expect(agenda.golpeDado(fim + 600), `um quadradinho a cada ${passo} ms`).toBe(9)
    expect(agenda.em(fim + 240).linha).toBe(10)
    expect(agenda.em(fim + 1600).tipo).toBe('descanso')
  }
})

test('X10 rede: gesto não interrompe trabalho, e trabalho interrompe gesto', () => {
  const agenda = criarAgendaDaRede()
  expect(agenda.gesticular('comemorar', 0)).toBe(true)
  agenda.pedir({ tipo: 'baguncar', celulas: [{ lin: 1, col: 1 }] }, 100)
  expect(agenda.em(120).tipo).toBe('baguncar')
  expect(agenda.gesticular('longe', 200)).toBe(false)
  expect(agenda.em(200).tipo).toBe('baguncar')
  expect(agenda.gesticular('corda', 2000, 5)).toBe(true)
  expect([agenda.golpeDado(2319), agenda.golpeDado(2320)]).toEqual([0, 5])
})

test('X10 rede: o golpe de quem perdeu a vez para a página passa a quem a tomou', () => {
  const agenda = criarAgendaDaRede()
  agenda.gesticular('corda', 0, 7)
  agenda.pedir({ tipo: 'regravar' }, 200)
  expect(agenda.golpeDado(200 + 600)).toBe(7)
  agenda.gesticular('corda', 5000, 8)
  agenda.gesticular('comemorar', 5100)
  expect(agenda.golpeDado(5000 + 600)).toBe(8)
})

test('X13: o painel da rede mostra o byte de antes, a troca, o que ficou e onde', () => {
  const memoria = criarMemoria()
  expect(contaDaEscrita([memoria.trocarBit(0x4015, 0x40)])).toEqual({
    endereco: 0x4015,
    antes: 0x01,
    mascara: 0x40,
    depois: 0x41,
    hex: '0x4015',
    lugar: 'linha 4, coluna 6',
  })
  expect(contaDaEscrita([{ endereco: 0x4010, antes: 0, mascara: 0xc0, depois: 0xc0 }])?.lugar).toBe('linha 1')
  expect(contaDaEscrita([{ endereco: 0x4011, antes: 0, mascara: 0x18, depois: 0x18 }])?.lugar).toBe('linhas 1 e 2')
  expect(contaDaEscrita([{ endereco: 0x4022, antes: 0, mascara: 1, depois: 1 }]), 'só contas').toBeNull()
})

/* ---------- Na página ---------- */

const doOperador = (texto: string) => {
  const acao = lerAcao(texto)
  if (!acao) throw new Error(texto)
  return atoDe(acao, 'operador')
}

const marcas = (page: Page) =>
  page.locator('.sinapse-invol').evaluate(({ dataset }) => ({
    reacoes: Number(dataset.reacoes ?? 0),
    golpe: Number(dataset.golpe ?? 0),
    quem: dataset.quem,
    ato: dataset.ato,
    alvo: (dataset.alvo ?? '').split(',').map(Number),
  }))

/** Abre a rede já na tela, com a demonstração automática cancelada: o que mudar daqui em diante é do teste. */
async function abrirRede(page: Page): Promise<void> {
  await page.goto('/')
  await esperarEntrada(page)
  await ligar(page)
  await page.locator('.sinapse-rede-barra').evaluate((el) => {
    scrollTo({ top: el.getBoundingClientRect().top + scrollY - 80, behavior: 'instant' })
  })
  await page.locator('.sinapse-rede-chave[data-servico="site"]').click()
  await expect.poll(async () => (await marcas(page)).golpe).toBeGreaterThanOrEqual(2)
  await responder(page)
}

/** A leitura acabou quando nenhuma chave está sendo lida. */
const responder = (page: Page) =>
  expect(page.locator('.sinapse-servicos-grade')).toHaveAttribute('data-lendo', 'nenhum', { timeout: 6000 })

async function caixaDe(page: Page, seletor: string) {
  const caixa = await page.locator(seletor).first().boundingBox()
  if (!caixa) throw new Error(`${seletor} sem caixa`)
  return caixa
}

async function meioDaCelula(page: Page, lin: number, col: number) {
  const { x, y, width, height } = await caixaDe(page, '.sinapse-sensor-toque')
  return { x: x + ((col + 0.5) * width) / 12, y: y + ((lin + 0.5) * height) / 12 }
}

/** O desenho como está pintado no canvas: cada quadradinho, aceso ou apagado. */
async function desenhoNaTela(page: Page): Promise<readonly string[]> {
  return page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('.sinapse-rede')
    const sensor = document.querySelector('.sinapse-sensor-toque')?.getBoundingClientRect()
    const ctx = canvas?.getContext('2d')
    if (!canvas || !sensor || !ctx) return []
    const { left, top, width } = canvas.getBoundingClientRect()
    const escala = canvas.width / width
    return Array.from({ length: 12 }, (_, lin) =>
      Array.from({ length: 12 }, (_celula, col) => {
        const x = (sensor.left - left + ((col + 0.5) * sensor.width) / 12) * escala
        const y = (sensor.top - top + ((lin + 0.5) * sensor.height) / 12) * escala
        const [r = 0, g = 0, b = 0] = ctx.getImageData(Math.round(x), Math.round(y), 1, 1).data
        return Math.max(r, g, b) > 150 ? '#' : '.'
      }).join(''),
    )
  })
}

/** Os 39 bytes que a rede grava, vistos na placa como a pessoa os vê. */
async function lerRedeNaPlaca(page: Page): Promise<readonly number[]> {
  await page.locator('.sinapse-ram').scrollIntoViewIfNeeded()
  const bytes = await lerPlaca(page)
  return [...bytes.slice(0x10, 0x37)]
}

function bytesDe(grade: readonly string[], servico: 'site' | 'sistema' | 'manutencao'): readonly number[] {
  const memoria = criarMemoria()
  memoria.escrever(codificarCamposDaRede(passadaGrade(grade, trocadosDe(grade, servico))))
  return Array.from({ length: 39 }, (_, i) => memoria.ler(0x4010 + i))
}

for (const [tela, opcoes] of [
  ['390×844', CELULAR],
  ['1440×900', DESKTOP],
] as const) {
  test.describe(`O azul constrói a rede (${tela})`, () => {
    test.use(opcoes)

    test(`X10 rede ${tela}: cada ação dela faz o azul agir no ponto certo`, async ({ page }) => {
      test.setTimeout(180_000)
      await abrirRede(page)
      const larguraDaRede = (await caixaDe(page, '.sinapse-rede')).width
      const alturaDaRede = (await caixaDe(page, '.sinapse-rede')).height
      const geo = calcularGeometria(larguraDaRede, alturaDaRede, null, false)
      const clicar = async (x: number, y: number) => {
        if (tela === '390×844') await page.touchscreen.tap(x, y)
        else await page.mouse.click(x, y)
      }
      let doAzul = 0
      /** Com o azul à vista, é ele quem age; sem ele, outro lança a marreta. */
      const conferir = async (acao: string, alvo: { x: number; y: number } | null, acionar: () => Promise<void>) => {
        const { reacoes: antes } = await marcas(page)
        const [aVista, noFimDaDescida] = await page.locator('.sinapse-operador-btn').evaluate(
          (el, meioCorpo) => {
            const { top, bottom } = el.getBoundingClientRect()
            return [top + meioCorpo, bottom - meioCorpo].map((y) => y >= 0 && y <= innerHeight)
          },
          tela === '390×844' ? 14 : 28,
        )
        // Com o elevador cortado pela borda, a vez dele dependeria da linha em que ele está neste instante.
        expect(aVista, `${acao}: elevador inteiro à vista, ou inteiro fora`).toBe(noFimDaDescida)
        await acionar()
        await expect.poll(async () => (await marcas(page)).reacoes, { intervals: [30] }).toBeGreaterThan(antes)
        const visto = await marcas(page)
        if (aVista) expect([visto.quem, visto.ato], acao).toEqual(['operador', doOperador(acao)])
        else expect([visto.quem === 'operador', visto.ato], acao).toEqual([false, 'lancar'])
        doAzul += aVista ? 1 : 0
        if (alvo) {
          const [x = 0, y = 0] = visto.alvo
          expect(Math.hypot(x - alvo.x, y - alvo.y), `${acao}: alvo`).toBeLessThanOrEqual(2)
        }
        await expect
          .poll(async () => (await marcas(page)).golpe, { intervals: [50] })
          .toBeGreaterThanOrEqual(visto.reacoes)
        await responder(page)
      }
      const conferirDesenho = async (qual: string, grade: readonly string[]) =>
        expect(await desenhoNaTela(page), qual).toEqual(grade)

      for (const id of ['sistema', 'manutencao', 'site'] as const) {
        await conferir(`servico:${id}`, null, () => page.locator(`.sinapse-rede-chave[data-servico="${id}"]`).click())
        await conferirDesenho(id, ICONES[id])
      }

      const cheia = await meioDaCelula(page, 0, 0)
      await conferir('apagar', cheia, () => clicar(cheia.x, cheia.y))
      await conferirDesenho('apagar', comPixel(ICONES.site, { lin: 0, col: 0 }, '.'))
      await conferir('acender', cheia, () => clicar(cheia.x, cheia.y))
      await conferirDesenho('acender', ICONES.site)
      await conferir('baguncar', null, () => page.locator('.sinapse-rede-acao').click())
      expect(trocadosDe(await desenhoNaTela(page), 'site').length, 'bagunçar').toBeGreaterThan(0)
      await conferir('restaurar', null, () => page.locator('.sinapse-rede-restaurar').click())
      await conferirDesenho('restaurar', ICONES.site)
      expect(doAzul, 'as sete primeiras foram dele').toBe(7)

      for (const [i, id] of (['site', 'sistema', 'manutencao'] as const).entries()) {
        await page.locator('.sinapse-rede').evaluate((el) => el.scrollIntoView({ block: 'end', behavior: 'instant' }))
        await esperarRolagem(page)
        const rede = await caixaDe(page, '.sinapse-rede')
        const x =
          tela === '390×844'
            ? rede.x + (rede.width * (i * 2 + 1)) / 6
            : (await caixaDe(page, `.sinapse-servico[data-servico="${id}"]`)).x + 120
        await conferir(`servico:${id}`, null, () => clicar(x, rede.y + rede.height - 40))
        await conferirDesenho(`saída de ${id}`, ICONES[id])
      }

      // Com os cartões à vista, só uma janela mais alta ainda mostra o elevador inteiro.
      const janela = page.viewportSize()
      if (janela && tela === '1440×900') await page.setViewportSize({ ...janela, height: 1100 })
      for (const por of tela === '390×844' ? (['Tab'] as const) : (['mouse', 'Tab'] as const)) {
        // Uma tecla antes: sem ela, o navegador trata o foco como vindo do toque, e o cartão não acende.
        if (por === 'Tab') await page.keyboard.press('Shift')
        for (const id of ['sistema', 'manutencao', 'site'] as const) {
          const cartao = page.locator(`.sinapse-servico[data-servico="${id}"]`)
          await cartao.evaluate((el) => el.scrollIntoView({ block: 'end', behavior: 'instant' }))
          await esperarRolagem(page)
          await conferir(`servico:${id}`, null, () => (por === 'mouse' ? cartao.hover() : cartao.focus()))
        }
        await page.mouse.move(4, 400)
      }
      if (janela) await page.setViewportSize(janela)

      for (const k of [0, 1, 2] as const) {
        const no = geo.posicoes[k][5]
        if (!no) throw new Error('sem neurônio')
        await page
          .locator('.sinapse-rede')
          .evaluate(
            (el, y) =>
              scrollTo({ top: el.getBoundingClientRect().top + scrollY + y - innerHeight * 0.7, behavior: 'instant' }),
            no.y,
          )
        await esperarRolagem(page)
        const rede = await caixaDe(page, '.sinapse-rede')
        const alvo = { x: rede.x + no.x, y: rede.y + no.y }
        await conferir('neuronio', alvo, () => clicar(alvo.x, alvo.y))
      }
    })

    test(`X10 rede ${tela}: vinte cliques rápidos deixam a memória igual ao desenho, com o golpe no último`, async ({
      page,
    }) => {
      test.slow()
      await abrirRede(page)
      let grade: readonly string[] = ICONES.site
      const { x, y, width, height } = await caixaDe(page, '.sinapse-sensor-toque')
      for (let i = 0; i < 20; i++) {
        const [lin, col] = [(i * 5) % 12, (i * 7) % 12]
        const ponto = [x + ((col + 0.5) * width) / 12, y + ((lin + 0.5) * height) / 12] as const
        if (tela === '390×844') await page.touchscreen.tap(...ponto)
        else await page.mouse.click(...ponto)
        grade = comPixel(grade, { lin, col }, grade[lin]?.[col] === '#' ? '.' : '#')
      }
      const { reacoes, alvo } = await marcas(page)
      const ultimo = await meioDaCelula(page, (19 * 5) % 12, (19 * 7) % 12)
      expect(Math.hypot((alvo[0] ?? 0) - ultimo.x, (alvo[1] ?? 0) - ultimo.y)).toBeLessThanOrEqual(2)
      await expect.poll(async () => (await marcas(page)).golpe, { intervals: [50] }).toBe(reacoes)
      await responder(page)
      expect(await lerRedeNaPlaca(page)).toEqual(bytesDe(grade, 'site'))
    })

    test(`X10 rede ${tela}: uma ação em cima da outra termina com tela, frase e memória iguais`, async ({ page }) => {
      test.setTimeout(180_000)
      await abrirRede(page)
      const chave = (id: string) => page.locator(`.sinapse-rede-chave[data-servico="${id}"]`).click()
      const baguncar = () => page.locator('.sinapse-rede-acao').click()
      const restaurar = () => page.locator('.sinapse-rede-restaurar').click({ force: true })
      const tocar = async (lin: number, col: number) => {
        const { x, y } = await meioDaCelula(page, lin, col)
        await page.mouse.click(x, y)
      }
      const frase = page.locator('.sinapse-rede-telemetria')
      const sequencias: readonly {
        readonly nome: string
        readonly passos: readonly (() => Promise<void>)[]
        readonly servico: 'site' | 'sistema'
        readonly grade?: readonly string[]
      }[] = [
        { nome: 'bagunçar e restaurar', passos: [baguncar, restaurar], servico: 'site', grade: ICONES.site },
        { nome: 'pintar e restaurar', passos: [() => tocar(3, 5), restaurar], servico: 'site', grade: ICONES.site },
        { nome: 'bagunçar duas vezes', passos: [baguncar, baguncar], servico: 'site' },
        {
          nome: 'bagunçar e trocar',
          passos: [baguncar, () => chave('sistema')],
          servico: 'sistema',
          grade: ICONES.sistema,
        },
        {
          nome: 'trocar e bagunçar',
          passos: [() => chave('site'), baguncar, restaurar],
          servico: 'site',
          grade: ICONES.site,
        },
      ]
      for (const { nome, passos, servico, grade } of sequencias) {
        for (const passo of passos) {
          await passo()
          await page.waitForTimeout(120)
        }
        await responder(page)
        const naTela = await desenhoNaTela(page)
        if (grade) expect(naTela, nome).toEqual(grade)
        const trocados = trocadosDe(naTela, servico).length
        if (trocados > 0) await expect(frase, nome).toContainText(`${trocados} pixels alterados`)
        else await expect(frase, nome).not.toContainText('alterado')
        await expect(page.locator('.sinapse-rede-restaurar')).toHaveAttribute('aria-disabled', String(trocados === 0))
        expect(await lerRedeNaPlaca(page), nome).toEqual(bytesDe(naTela, servico))
        await page.locator('.sinapse-rede-barra').scrollIntoViewIfNeeded()
      }
    })

    test(`X10 rede ${tela}: no meio da regravação, Restaurar apagado não muda nada, e o toque inverte o que se vê`, async ({
      page,
    }) => {
      await abrirRede(page)
      const frase = page.locator('.sinapse-rede-telemetria')
      await page.locator('.sinapse-rede-chave[data-servico="sistema"]').click()
      const antes = await frase.textContent()
      await page.waitForTimeout(300)
      await page.locator('.sinapse-rede-restaurar').click({ force: true })
      await responder(page)
      await expect(frase).toHaveText(antes ?? '')
      expect(await desenhoNaTela(page)).toEqual(ICONES.sistema)

      const [lin, col] = [10, 1]
      expect([ICONES.sistema[lin]?.[col], ICONES.site[lin]?.[col]], 'aceso antes, apagado depois').toEqual(['#', '.'])
      const { x, y } = await meioDaCelula(page, lin, col)
      await page.locator('.sinapse-rede-chave[data-servico="site"]').click()
      await page.waitForTimeout(200)
      await page.mouse.click(x, y)
      expect((await marcas(page)).ato).toBe(doOperador('apagar'))
      await responder(page)
      expect(await desenhoNaTela(page), 'apagado, como a pessoa pediu').toEqual(ICONES.site)
    })

    test(`X10 rede ${tela}: trocar "menos movimento" não tira o foco do azul`, async ({ page }) => {
      await abrirRede(page)
      await page.locator('.sinapse-operador-btn').focus()
      for (const reducedMotion of ['reduce', 'no-preference'] as const) {
        await page.emulateMedia({ reducedMotion })
        await expect(page.locator('.sinapse-invol')).toHaveAttribute(
          'data-motion',
          reducedMotion === 'reduce' ? 'reduzido' : 'normal',
        )
        await page.waitForTimeout(200)
        await expect(page.locator('.sinapse-operador-btn')).toBeFocused()
      }
    })

    test(`X10 rede ${tela}: arrastar grava tudo na hora, e o azul segue o dedo`, async ({ page, context }) => {
      test.slow()
      await abrirRede(page)
      const { reacoes: antes } = await marcas(page)
      const pontos = await Promise.all([4, 5, 6, 7, 8].map((col) => meioDaCelula(page, 1, col)))
      const [primeiro] = pontos
      if (!primeiro) throw new Error('sem ponto')
      if (tela === '390×844') {
        const cdp = await context.newCDPSession(page)
        const toque = (type: 'touchStart' | 'touchMove' | 'touchEnd', touchPoints: { x: number; y: number }[]) =>
          cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
        await toque('touchStart', [primeiro])
        for (const ponto of pontos.slice(1)) await toque('touchMove', [ponto])
        await toque('touchEnd', [])
      } else {
        await page.mouse.move(primeiro.x, primeiro.y)
        await page.mouse.down()
        for (const { x, y } of pontos.slice(1)) await page.mouse.move(x, y, { steps: 3 })
        await page.mouse.up()
      }
      const visto = await marcas(page)
      expect(visto.reacoes).toBe(antes + 5)
      expect([visto.quem, visto.ato]).toEqual(['operador', 'bater'])
      await expect.poll(async () => (await marcas(page)).golpe, { intervals: [50] }).toBe(visto.reacoes)
      await responder(page)
      const valor = ICONES.site[1]?.[4] === '#' ? '.' : '#'
      const grade = [4, 5, 6, 7, 8].reduce<readonly string[]>(
        (g, col) => comPixel(g, { lin: 1, col }, valor),
        ICONES.site,
      )
      expect(await lerRedeNaPlaca(page)).toEqual(bytesDe(grade, 'site'))
      if (tela !== '390×844') return

      // Sem mouse, ninguém tira o destaque do último quadradinho: ele sai com o dedo.
      const quadro = () => page.locator('canvas.sinapse-rede').evaluate((el) => (el as HTMLCanvasElement).toDataURL())
      const depois = await quadro()
      await page.locator('canvas.sinapse-rede').dispatchEvent('pointerleave', { pointerType: 'mouse' })
      await page.locator('canvas.sinapse-rede').dispatchEvent('pointerout', { pointerType: 'mouse' })
      await page.evaluate(() => new Promise((seguir) => requestAnimationFrame(() => requestAnimationFrame(seguir))))
      expect((await quadro()) === depois, 'nada em destaque depois do arrasto').toBe(true)
    })

    test(`X13 ${tela}: pintar a linha 4, coluna 6 mostra a conta 01, 40 e 41 em 0x4015`, async ({ page }) => {
      await abrirRede(page)
      const { x, y } = await meioDaCelula(page, 3, 5)
      await page.mouse.click(x, y)
      if (tela === '390×844') {
        await expect(page.locator('.sinapse-conta')).toBeHidden()
        await expect(page.locator('.sinapse-conta-resumo')).toHaveAttribute('data-texto', '0x4015: 01 vira 41')
        return
      }
      await expect(page.locator('.sinapse-conta')).toBeVisible()
      await expect(page.locator('.sinapse-conta-faixa')).toBeHidden()
      const endereco = page.locator('.sinapse-conta-endereco')
      await expect(endereco).toHaveAttribute('data-texto', '0x4015')
      await expect(endereco).toHaveAttribute('data-lugar', 'linha 4, coluna 6')
      const linhas = await page
        .locator('.sinapse-conta-linha')
        .evaluateAll((els) =>
          els.map((el) => [
            Array.from(el.querySelectorAll('[data-bit]'), (bit) => bit.getAttribute('data-bit')).join(''),
            el.querySelector('b')?.dataset.texto,
          ]),
        )
      expect(linhas).toEqual([
        ['00000001', '01'],
        ['01000000', '40'],
        ['01000001', '41'],
      ])
    })
  })
}

test('X11: nada da rede sai do lugar, seja qual for a ação, em 12 larguras', async ({ page }) => {
  test.setTimeout(300_000)
  const problemas: string[] = []
  for (const width of [320, 375, 390, 440, 480, 520, 560, 600, 640, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await abrirRede(page)
    const medir = () =>
      page.evaluate(() =>
        [
          '.sinapse-rede-moldura',
          '.sinapse-rede-palco',
          '.sinapse-servico',
          '.sinapse-rede-acao',
          '.sinapse-rede-restaurar',
          '.sinapse-conta-caixa',
          '.sinapse-operador-canvas',
        ].map((seletor) => {
          const r = document.querySelector(seletor)?.getBoundingClientRect()
          return [r?.left ?? 0, (r?.top ?? 0) + scrollY, r?.width ?? 0, r?.height ?? 0]
        }),
      )
    const antes = await medir()
    const conferir = async (qual: string) => {
      for (const [i, medida] of (await medir()).entries())
        for (const [j, valor] of medida.entries())
          if (Math.abs(valor - (antes[i]?.[j] ?? 0)) > 0.5) problemas.push(`${width}, ${qual}: peça ${i}, medida ${j}`)
    }
    const { x, y } = await meioDaCelula(page, 3, 5)
    await page.mouse.click(x, y)
    await conferir('pintar')
    // O byte vai de FF a 7F: as letras do hexadecimal não têm a largura dos números.
    const canto = await meioDaCelula(page, 0, 0)
    await page.mouse.click(canto.x, canto.y)
    await conferir('valor com letra')
    await page.locator('.sinapse-rede-acao').click()
    await conferir('bagunçar')
    await responder(page)
    await conferir('resposta')
    await page.locator('.sinapse-rede-restaurar').click()
    await conferir('restaurar')
    await page.locator('.sinapse-rede-chave[data-servico="sistema"]').click()
    await responder(page)
    await conferir('serviço')

    const cruza = await page.evaluate(() => {
      const caixa = (seletor: string) => document.querySelector(seletor)?.getBoundingClientRect()
      const [conta, palco, azul, sensor] = [
        '.sinapse-conta',
        '.sinapse-rede-palco',
        '.sinapse-operador-btn',
        '.sinapse-sensor-toque',
      ].map(caixa)
      if (!conta || !palco || !azul || !sensor) return 'faltou peça'
      if (azul.right > sensor.left) return 'o azul cobre o quadriculado'
      if (azul.left < palco.left) return 'o azul sai do painel'
      return conta.width > 0 && conta.right > palco.right ? 'a conta sai do painel' : ''
    })
    if (cruza) problemas.push(`${width}: ${cruza}`)
  }
  expect(problemas).toEqual([])
})
