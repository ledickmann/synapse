import { expect, test, type Page } from '@playwright/test'
import { ALVO_DO_APERTO } from '../componentes/mascote/acoes-montar.ts'
import { medirPlugue, pontaDoPlugue, VOLTA_DO_PLUGUE_MS } from '../componentes/mascote/obras/contato.ts'
import {
  bitsPousados,
  caminhoAteACelula,
  FIM_DOS_BITS_MS,
  LADO_DO_BIT,
  medirMemoria,
  noCaminho,
  pousadosNaVolta,
  VOLTA_DA_MEMORIA_MS,
} from '../componentes/mascote/obras/memoria.ts'
import { colunaNaVolta, medirMenu, VOLTA_DO_MENU_MS } from '../componentes/mascote/obras/menu.ts'
import { medirBalancim } from '../componentes/mascote/obras/perguntas.ts'
import {
  medirQuadro,
  quadroNaVolta,
  quadroPregado,
  VOLTA_DO_QUADRO_MS,
} from '../componentes/mascote/obras/trabalhos.ts'
import { criarTurnos, VOLTAS } from '../componentes/mascote/obras/turnos.ts'
import { FONTE_GRANDE, FONTE_PEQUENA } from '../componentes/memoria/digitos.ts'
import { criarMemoria } from '../componentes/memoria/memoria.ts'
import { focoDaEscrita } from '../componentes/memoria/foco.ts'
import { criarPlaca, legendaDo, noMeioDaTroca } from '../componentes/memoria/placa.ts'
import { CELULAR, DESKTOP, esperarEntrada, esperarRevelar, ligar } from './comum.ts'
import { lerPlaca } from './placa.ts'

/* ---------- Contas ---------- */

test('X11: o quadro nunca passa de 2,4°, o pé dele não chega ao vizinho, e toda volta termina reta', () => {
  const quadro = (h: number) => ({ x: 20, y: 200, w: 350, h, linha: 200 })
  for (const h of [300, 640, 900, 1600]) {
    const torto = medirQuadro([quadro(h)], 390, 390)?.torto ?? Number.NaN
    expect(torto).toBeLessThanOrEqual(2.4)
    for (let ms = 0; ms <= VOLTA_DO_QUADRO_MS; ms += 11) {
      const { graus } = quadroNaVolta(ms, torto)
      expect(graus).toBeGreaterThanOrEqual(0)
      expect(graus).toBeLessThanOrEqual(2.4)
      expect(Math.tan((graus * Math.PI) / 180) * h, `pé do quadro de ${h} px aos ${ms} ms`).toBeLessThanOrEqual(24)
    }
    expect(quadroNaVolta(VOLTA_DO_QUADRO_MS - 1, torto).graus).toBe(0)
    for (let ms = 0; ms <= 1200; ms += 11)
      expect(quadroPregado(ms, { graus: torto, prego: 8 }, torto).graus).toBeLessThanOrEqual(torto)
    expect(quadroPregado(1200, { graus: torto, prego: 8 }, torto).graus).toBe(0)
  }
  const lado = (x: number, y: number) => ({ x, y, w: 370, h: 640, linha: y })
  expect(medirQuadro([lado(64, 200), lado(456, 200), lado(848, 200)], 1280, 1280)?.qual, 'três na linha').toBe(1)
  expect(medirQuadro([lado(20, 200), lado(20, 900)], 390, 390)?.qual, 'um embaixo do outro').toBe(0)
  expect(medirQuadro([], 390, 390)).toBeNull()
})

test('X11: uma coisa por vez: a obra dá três voltas e descansa, e o pedido passa na frente', () => {
  const turnos = criarTurnos({ pregar: { duracaoMs: 500, impactoMs: 200 } }, 1000)
  turnos.entrar(100)
  expect(turnos.em(100 + 2500)).toEqual({ tipo: 'obra', ms: 500, volta: 2 })
  expect(turnos.em(100 + VOLTAS * 1000).tipo).toBe('descanso')
  turnos.entrar(5000)
  turnos.pedir('pregar', 5300, 7)
  expect([turnos.em(5499).tipo, turnos.golpeDado()]).toEqual(['pregar', 0])
  expect([turnos.em(5500).tipo, turnos.golpeDado()]).toEqual(['pregar', 7])
  turnos.entrar(5600)
  expect(turnos.em(5600).tipo, 'entrar não interrompe o pedido').toBe('pregar')
  expect(turnos.em(5800).tipo).toBe('descanso')
})

test('X13: o valor só muda quando pousa o bit trocado, e a legenda diz "recebendo" até o oitavo', () => {
  expect([0, 1, 2, 3, 8].map((bits) => noMeioDaTroca(0x01, 0x41, bits))).toEqual([0x01, 0x01, 0x41, 0x41, 0x41])
  const memoria = criarMemoria()
  const escrita = memoria.trocarBit(0x4015, 0x40)
  const placa = criarPlaca(memoria, focoDaEscrita([escrita]))
  expect([placa.estado().bytes[5], legendaDo(placa.estado())]).toEqual([0x41, 'chip 5 recebeu 41'])
  placa.receber()
  const visto = [0, 1, 2, 7, 8].map((bits) => {
    placa.pousar(bits)
    return [placa.estado().bytes[5], legendaDo(placa.estado())]
  })
  expect(visto).toEqual([
    [0x01, 'chip 5 recebendo'],
    [0x01, 'chip 5 recebendo'],
    [0x41, 'chip 5 recebendo'],
    [0x41, 'chip 5 recebendo'],
    [0x41, 'chip 5 recebeu 41'],
  ])
  placa.tocarChip(2)
  placa.pousar(3)
  expect(legendaDo(placa.estado()), 'uma leitura não volta a receber').toContain('chip 2 guarda')
  expect([pousadosNaVolta(0), pousadosNaVolta(VOLTA_DA_MEMORIA_MS)]).toEqual([0, 8])
})

test('X11: em toda largura de vão, o dourado do menu anda sem encostar na marca nem no primeiro item', () => {
  expect(medirMenu({ x0: 0, x1: 40, base: 48 }, { x0: 40, x1: 700 }, 64), 'vão sem lugar').toBeNull()
  for (let vao = 60; vao <= 1000; vao += 1) {
    const medida = medirMenu({ x0: 0, x1: vao, base: 48 }, { x0: vao + 12, x1: vao + 700 }, 64)
    if (!medida) throw new Error(`sem lugar num vão de ${vao} px`)
    for (let ms = 0; ms < VOLTA_DO_MENU_MS; ms += 200) {
      const x = colunaNaVolta(medida.pista, ms)
      expect(x - 9, `botão à esquerda, vão de ${vao}`).toBeGreaterThanOrEqual(0)
      expect(x + 35, `botão à direita, vão de ${vao}`).toBeLessThanOrEqual(vao)
    }
  }
})

test('X11: o balancim cabe na margem de cada tela, e a primeira pergunta fica embaixo da prancha', () => {
  for (const [listaX, largura] of [
    [14, 320],
    [20, 390],
    [40, 768],
    [102, 1024],
    [310, 1440],
  ] as const) {
    const medida = medirBalancim(
      { y: 300, h: 560 },
      [0, 1].map((i) => ({ pergunta: i, x: listaX + 28, y: 329 + i * 60 })),
      largura,
      0,
    )
    if (!medida) throw new Error(`sem balancim em ${largura}`)
    expect(medida.tela.x, `borda da tela de ${largura}`).toBeGreaterThanOrEqual(0)
    expect(medida.paradas[0]?.y ?? 0).toBeGreaterThanOrEqual(medida.teto + 4)
  }
})

test('X11: o plugue termina na borda do botão', () => {
  const medida = medirPlugue({ x: 20, y: 100, w: 296, h: 64 }, 390, 390)
  if (!medida) throw new Error('sem plugue')
  const naPagina = (ms: number) => medida.tela.x + pontaDoPlugue(medida, { tipo: 'obra', ms, volta: 0 }) * medida.tela.k
  expect(naPagina(0) - 316).toBe(3)
  for (const ms of [1125, 2000, VOLTA_DO_PLUGUE_MS - 1]) expect(naPagina(ms)).toBe(316)
})

/* ---------- Na página ---------- */

async function abrir(page: Page): Promise<void> {
  await page.goto('/')
  await esperarEntrada(page)
  await ligar(page)
}

/** Rola na hora e espera as peças da seção chegarem ao lugar. */
async function rolarAte(page: Page, seletor: string, acima: number): Promise<void> {
  const peca = page.locator(seletor).first()
  await peca.evaluate(
    (el, dy) => scrollTo({ top: el.getBoundingClientRect().top + scrollY - dy, behavior: 'instant' }),
    acima,
  )
  await expect(page.locator('section', { has: peca })).toHaveAttribute('data-visto', 'true')
  await esperarRevelar(page)
}

const reacoesEGolpe = (page: Page) =>
  page
    .locator('.sinapse-invol')
    .evaluate(({ dataset }) => ({ reacoes: Number(dataset.reacoes ?? 0), golpe: Number(dataset.golpe ?? 0) }))

/** Espera o golpe da reação mais nova. */
const esperarGolpe = (page: Page) =>
  expect
    .poll(async () => {
      const { reacoes, golpe } = await reacoesEGolpe(page)
      return golpe >= reacoes
    })
    .toBe(true)

type Caixa = { readonly x0: number; readonly y0: number; readonly x1: number; readonly y1: number }

/** Pixels pintados do canvas de uma obra que caem dentro das letras de `textos`. */
async function pintadosSobreTexto(page: Page, canvas: string, textos: string): Promise<readonly string[]> {
  return page.evaluate(
    ([doCanvas, dosTextos]) => {
      const tela = document.querySelector<HTMLCanvasElement>(doCanvas)
      const ctx = tela?.getContext('2d')
      if (!tela || !ctx) return ['sem canvas']
      const { left, top, width } = tela.getBoundingClientRect()
      const k = width / tela.width
      return Array.from(document.querySelectorAll(dosTextos)).flatMap((el) => {
        const linhas = Array.from(el.childNodes).filter(
          (no) => no.nodeType === Node.TEXT_NODE && no.textContent?.trim(),
        )
        return linhas.flatMap((no) => {
          const faixa = document.createRange()
          faixa.selectNodeContents(no)
          return Array.from(faixa.getClientRects()).flatMap((caixa) => {
            const x0 = Math.max(0, Math.ceil((caixa.left - left) / k))
            const x1 = Math.min(tela.width, Math.floor((caixa.right - left) / k))
            const y0 = Math.max(0, Math.ceil((caixa.top - top) / k))
            const y1 = Math.min(tela.height, Math.floor((caixa.bottom - top) / k))
            if (x1 <= x0 || y1 <= y0) return []
            const { data } = ctx.getImageData(x0, y0, x1 - x0, y1 - y0)
            return data.some((valor, i) => i % 4 === 3 && valor > 0) ? [no.textContent ?? ''] : []
          })
        })
      })
    },
    [canvas, textos] as const,
  )
}

for (const [tela, opcoes] of [
  ['390×844', CELULAR],
  ['1440×900', DESKTOP],
] as const) {
  test.describe(`As obras das seções (${tela})`, () => {
    test.use(opcoes)

    test(`X11 ${tela}: o dourado prega um quadro só, que termina reto, e nada mais sai do lugar`, async ({ page }) => {
      await abrir(page)
      const lugares = () =>
        page.locator('.sinapse-trabalho').evaluateAll((els) =>
          els.map((el) => {
            let [x, y] = [0, 0]
            for (let no: Element | null = el; no instanceof HTMLElement; no = no.offsetParent) {
              x += no.offsetLeft
              y += no.offsetTop
            }
            return [x, y]
          }),
        )
      await rolarAte(page, '.sinapse-trabalhos-filtros', 130)
      const antes = await lugares()
      const vistos = await page.evaluate(
        () =>
          new Promise<{ graus: number[]; tortos: string[] }>((pronto) => {
            const graus: number[] = []
            const tortos = new Set<string>()
            const comeco = performance.now()
            const olhar = (agora: number) => {
              for (const [i, el] of document.querySelectorAll<HTMLElement>('.sinapse-trabalho').entries()) {
                const giro = Number.parseFloat(getComputedStyle(el).rotate) || 0
                if (giro !== 0) tortos.add(String(i))
                graus.push(giro)
              }
              if (agora - comeco < 3000) requestAnimationFrame(olhar)
              else pronto({ graus, tortos: [...tortos] })
            }
            requestAnimationFrame(olhar)
          }),
      )
      expect(vistos.tortos, 'quadros que giram').toEqual([tela === '390×844' ? '0' : '1'])
      expect(Math.max(...vistos.graus)).toBeGreaterThan(1)
      expect(Math.max(...vistos.graus)).toBeLessThanOrEqual(2.4)
      expect(await lugares()).toEqual(antes)

      for (const filtro of ['sistema', 'todos']) {
        await page.locator(`.sinapse-trabalhos-filtro[data-categoria="${filtro}"]`).click()
        await esperarGolpe(page)
      }
      await expect
        .poll(() =>
          page.locator('.sinapse-trabalho').evaluateAll((els) => els.map((el) => getComputedStyle(el).rotate)),
        )
        .toEqual(['none', 'none', 'none'])
    })

    test(`X11 ${tela}: nas nove perguntas, a chave para no "+" sem o balancim tocar em texto`, async ({ page }) => {
      test.slow()
      await abrir(page)
      const perguntas = page.locator('.sinapse-pergunta summary')
      await expect(perguntas).toHaveCount(9)
      // As duas pontas da lista primeiro: a distância não muda o prazo.
      for (const i of [0, 8, 1, 7, 2, 6, 3, 5, 4]) {
        const titulo = perguntas.nth(i)
        await rolarAte(page, `.sinapse-pergunta:nth-of-type(${i + 1})`, 320)
        await expect(page.locator('.sinapse-balancim-btn')).toBeAttached()
        const { reacoes } = await reacoesEGolpe(page)
        const comecoMs = Date.now()
        await titulo.click()
        await expect(titulo.locator('xpath=..')).toHaveAttribute('open', '')
        await expect.poll(async () => (await reacoesEGolpe(page)).golpe, { intervals: [30] }).toBeGreaterThan(reacoes)
        expect(Date.now() - comecoMs, `golpe na pergunta ${i}`).toBeLessThan(1500)
        const erro = await titulo.evaluate((el, [alvoX, alvoY]) => {
          const mais = el.querySelector('.sinapse-pergunta-mais')?.getBoundingClientRect()
          const botao = document.querySelector('.sinapse-balancim-btn')?.getBoundingClientRect()
          const canvas = document.querySelector<HTMLCanvasElement>('.sinapse-balancim canvas')
          if (!mais || !botao || !canvas) return 99
          const k = canvas.getBoundingClientRect().width / canvas.width
          const x = botao.left + botao.width / 2 + (alvoX - 13) * k
          const y = botao.top + botao.height / 2 + (alvoY - 14) * k
          return Math.max(Math.abs(x - (mais.left + mais.right) / 2), Math.abs(y - (mais.top + mais.bottom) / 2))
        }, ALVO_DO_APERTO)
        expect(erro, `da boca da chave ao "+" da pergunta ${i}`).toBeLessThanOrEqual(2)
        expect(
          await pintadosSobreTexto(
            page,
            '.sinapse-balancim canvas',
            '.sinapse-pergunta summary, .sinapse-pergunta p, .sinapse-perguntas-filtro, #perguntas h2',
          ),
        ).toEqual([])
      }
    })

    test(`X11 ${tela}: assunto e formato fazem o creme carimbar, com o balão na tela e longe do formulário`, async ({
      page,
    }) => {
      await abrir(page)
      await rolarAte(page, '.sinapse-contato-cta', (page.viewportSize()?.height ?? 0) - 110)
      await expect(page.locator('.sinapse-aceno-btn')).toBeInViewport()
      for (const chip of ['[data-valor="sistema"]', '[data-valor="presencial"]']) {
        await page.locator(`.sinapse-montador-chip${chip}`).click()
        await expect(page.locator('.sinapse-invol')).toHaveAttribute('data-ato', 'carimbar')
        await esperarGolpe(page)
        const balao = page.locator('.sinapse-aceno-balao')
        await expect(balao).toHaveAttribute('data-visivel', 'true')
        const caixas = await page.evaluate(() =>
          ['.sinapse-aceno-balao', '.sinapse-montador', '#contato .sinapse-botao-grande', '.sinapse-aceno-btn'].map(
            (seletor): Caixa => {
              const caixa = document.querySelector(seletor)?.getBoundingClientRect() ?? new DOMRect()
              return { x0: caixa.left, y0: caixa.top, x1: caixa.right, y1: caixa.bottom }
            },
          ),
        )
        const [fala, ...pecas] = caixas
        if (!fala) throw new Error('sem balão')
        expect(fala.x1).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0)
        for (const [i, peca] of pecas.entries()) {
          const longe =
            fala.x0 >= peca.x1 - 1 || fala.x1 <= peca.x0 + 1 || fala.y0 >= peca.y1 - 1 || fala.y1 <= peca.y0 + 1
          expect(longe, `balão sobre a peça ${i}`).toBe(true)
        }
      }
    })
  })
}

for (const [largura, altura] of [
  [320, 640],
  [390, 844],
  [768, 1024],
  [1024, 768],
  [1440, 900],
  [1920, 1080],
] as const) {
  test.describe(`As obras em ${largura} px`, () => {
    test.use({ viewport: { width: largura, height: altura }, isMobile: largura < 768, hasTouch: largura < 768 })

    test(`X13 ${largura} px: em 20 instantes da queda, nenhum bit passa por cima de um número do visor`, async ({
      page,
    }) => {
      await abrir(page)
      const pente = await page.locator('.sinapse-ram').evaluate((el) => {
        const canto = el.getBoundingClientRect()
        const caixa = (outro: Element | null | undefined) => {
          const { left, top, width, height } = outro?.getBoundingClientRect() ?? new DOMRect()
          return { x: left - canto.left, y: top - canto.top, w: width, h: height }
        }
        const chips = Array.from(el.querySelectorAll('.sinapse-ram-chip'))
        const primeiro = caixa(chips[0])
        const visor = el.querySelector('.sinapse-ram-visor')
        return {
          w: canto.width,
          visor: caixa(visor),
          digitos: caixa(visor?.querySelector('canvas')),
          chips: chips.map(caixa),
          celulas: Array.from(chips[0]?.querySelectorAll('i') ?? [], (i): [number, number] => {
            const { x, y, w, h } = caixa(i)
            return [x + w / 2 - primeiro.x, y + h / 2 - primeiro.y]
          }),
          coordenadasX1:
            (document.querySelector('.sinapse-coordenadas')?.getBoundingClientRect().right ?? 0) - canto.left,
        }
      })
      const medida = medirMemoria(pente, largura)
      if (!medida) throw new Error('sem medida')
      const { k } = medida.tela
      const fonte = largura < 768 ? FONTE_PEQUENA : FONTE_GRANDE
      const alto = Math.floor((Math.round(pente.digitos.h / 2) - fonte.altura * 3) / 2)
      const numeros = [0, 1].flatMap((batida) =>
        pente.chips.map(({ x, w }) => ({
          x0: x + w / 2 - fonte.largura * 2 - 1,
          x1: x + w / 2 + fonte.largura * 2 + 1,
          y0: pente.digitos.y + (alto + batida * fonte.altura * 2) * 2,
          y1: pente.digitos.y + (alto + batida * fonte.altura * 2 + fonte.altura) * 2,
        })),
      )
      const meioDoBit = ((k === 2 ? LADO_DO_BIT.grande : LADO_DO_BIT.pequeno) * k) / 2
      const batidas: string[] = []
      for (let chip = 0; chip < 8; chip++)
        for (let celula = 0; celula < 16; celula++)
          for (let i = 0; i <= 20; i++) {
            const caminho = caminhoAteACelula(medida, [medida.limites[0] + 20, medida.trilho], chip, celula)
            const [cx, cy] = noCaminho(caminho, i / 20)
            const [x, y] = [cx * k, medida.tela.y + cy * k]
            for (const { x0, x1, y0, y1 } of numeros) {
              const fora = x + meioDoBit <= x0 || x - meioDoBit >= x1 || y + meioDoBit <= y0 || y - meioDoBit >= y1
              if (!fora) batidas.push(`chip ${chip}, célula ${celula}, passo ${i}`)
            }
          }
      expect(batidas).toEqual([])
      expect([bitsPousados(0), bitsPousados(FIM_DOS_BITS_MS)]).toEqual([0, 8])
    })

    test(`X11 ${largura} px: o plugue encosta no botão sem cobrir o rótulo, e ninguém fica sobre texto`, async ({
      page,
    }) => {
      await abrir(page)
      await rolarAte(page, '.sinapse-contato-cta', altura * 0.6)
      await page.locator('.sinapse-aceno-btn').click()
      await expect(page.locator('.sinapse-aceno-balao')).toHaveAttribute('data-visivel', 'true')
      const folga = await page.evaluate(() => {
        const canvas = document.querySelector<HTMLCanvasElement>('.sinapse-aceno canvas')
        const botao = document.querySelector('#contato .sinapse-botao-grande')?.getBoundingClientRect()
        const ctx = canvas?.getContext('2d')
        if (!canvas || !botao || !ctx) return 99
        const { left, top, width } = canvas.getBoundingClientRect()
        const k = width / canvas.width
        const meio = Math.round(((botao.top + botao.bottom) / 2 - top) / k)
        const { data } = ctx.getImageData(0, meio - 5, canvas.width, 10)
        const coluna = Array.from({ length: canvas.width }, (_, x) => x).find((x) =>
          Array.from({ length: 10 }, (_, y) => data[(y * canvas.width + x) * 4 + 3] ?? 0).some((alfa) => alfa === 255),
        )
        return left + (coluna ?? 99) * k - botao.right
      })
      expect(Math.abs(folga), 'da ponta do plugue à borda do botão').toBeLessThanOrEqual(1)
      const textos =
        '#contato p, #contato button, #contato h2, #contato .sinapse-botao-grande, #contato .sinapse-botao-grande span'
      expect(await pintadosSobreTexto(page, '.sinapse-aceno canvas', textos)).toEqual([])

      await rolarAte(page, '.sinapse-ram', altura * 0.4)
      await expect(page.locator('.sinapse-ram-mascote-btn')).toBeInViewport()
      await page.waitForTimeout(1400)
      const daPlaca = '.sinapse-coordenada, .sinapse-direta-etiqueta, #quem p'
      expect(await pintadosSobreTexto(page, '.sinapse-ram-mascote canvas', daPlaca)).toEqual([])
    })
  })
}

for (const largura of [1024, 1280, 1920]) {
  test.describe(`O dourado do menu (${largura} px)`, () => {
    test.use({ viewport: { width: largura, height: 900 } })

    test(`X11 ${largura} px: ele não toca na marca nem em item, e o bloco pousa no quadradinho`, async ({ page }) => {
      await abrir(page)
      const encosta = await page.evaluate(
        () =>
          new Promise<string[]>((pronto) => {
            const batidas = new Set<string>()
            const comeco = performance.now()
            const olhar = (agora: number) => {
              const dele = document.querySelector('.sinapse-passeio-btn')?.getBoundingClientRect()
              if (!dele || dele.width < 44) batidas.add('sem Dendê')
              for (const el of document.querySelectorAll('.sinapse-marca, .sinapse-nav-link')) {
                const { left, right } = el.getBoundingClientRect()
                if (dele && dele.left < right && dele.right > left) batidas.add(el.textContent ?? '')
              }
              if (agora - comeco < 6000) requestAnimationFrame(olhar)
              else pronto([...batidas])
            }
            requestAnimationFrame(olhar)
          }),
      )
      expect(encosta).toEqual([])

      const itens = page.locator('.sinapse-nav-link')
      for (const i of [4, 0, 2]) {
        await itens.nth(i).click()
        const { reacoes } = await reacoesEGolpe(page)
        await expect
          .poll(async () => (await reacoesEGolpe(page)).golpe, { intervals: [20] })
          .toBeGreaterThanOrEqual(reacoes)
        const erro = await itens.nth(i).evaluate((el) => {
          const canvas = document.querySelector<HTMLCanvasElement>('.sinapse-passeio-obra canvas')
          const quadradinho = el.querySelector('.sinapse-nav-neuronio')?.getBoundingClientRect()
          const ctx = canvas?.getContext('2d')
          if (!canvas || !ctx || !quadradinho) return 99
          const { left, top, width } = canvas.getBoundingClientRect()
          const k = width / canvas.width
          // O clarão nasce onde o bloco pousou: o meio dele é o lugar do pouso.
          const x0 = Math.max(0, Math.round((quadradinho.left - left) / k) - 24)
          const { data } = ctx.getImageData(x0, 0, 64, canvas.height)
          let [soma, x, y] = [0, 0, 0]
          for (let p = 0; p < data.length / 4; p++) {
            const alfa = data[p * 4 + 3] ?? 0
            soma += alfa
            x += alfa * ((p % 64) + 0.5)
            y += alfa * (Math.floor(p / 64) + 0.5)
          }
          if (soma === 0) return 98
          const [px, py] = [left + (x0 + x / soma) * k, top + (y / soma) * k]
          const [qx, qy] = [(quadradinho.left + quadradinho.right) / 2, (quadradinho.top + quadradinho.bottom) / 2]
          return Math.max(Math.abs(px - qx), Math.abs(py - qy))
        })
        expect(erro, `do pouso ao quadradinho do item ${i}`).toBeLessThanOrEqual(2)
      }
      let [antes, agora] = [-1, -2]
      await expect
        .poll(async () => {
          ;[antes, agora] = [agora, await page.evaluate(() => scrollY)]
          return antes === agora
        }, 'a página parou de rolar')
        .toBe(true)
      await expect(itens.nth(2)).toHaveAttribute('aria-current', 'location')
      expect((await lerPlaca(page))[5], 'secao na memória').toBe(3)
    })
  })
}
