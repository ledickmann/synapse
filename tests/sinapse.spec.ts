// A sinapse, o cabo, o Dendê que voa e a entrada do mundo (componentes/mundo/).
import { expect, test, type Page } from '@playwright/test'
import { calcularCabo, comprimentoDoCabo, pintarCabo, posicoesDosPulsos } from '../componentes/mundo/cabo.ts'
import { DURACAO_ENTRADA_MS, linhaDoAnel, raioDaEntrada } from '../componentes/mundo/entrada.ts'
import { gotasEm, pintarReceptor, pintarTerminal, semearGotas } from '../componentes/mundo/sinapse.ts'
import { CAIXA_VOADOR, rotaDoVoador, VOLTA_MS, zonaLivre, type Retangulo } from '../componentes/mundo/voador.ts'
import { anotarEntrada, esperarEntrada, esperarMundo, esperarRevelar, ligar } from './comum.ts'

test.describe('Sinapse: desenho (componentes/mundo/sinapse.ts)', () => {
  test('o terminal e o receptor são iguais em toda visita e cabem na caixa', () => {
    for (const pintar of [
      () => pintarTerminal(1),
      () => pintarTerminal(0.42),
      () => pintarTerminal(0.6),
      () => pintarReceptor(1),
      () => pintarReceptor(0.6),
    ]) {
      const a = pintar()
      expect(pintar()).toEqual(a)
      expect(a.celulas).toHaveLength(a.w * a.h)
      const cheias = a.celulas.reduce((soma, celula) => soma + (celula > 0 ? 1 : 0), 0)
      expect(cheias / a.celulas.length, 'parte da caixa desenhada').toBeGreaterThan(0.2)
      const lados = [0, a.w - 1].flatMap((x) => Array.from({ length: a.h }, (_, y) => a.celulas[y * a.w + x] ?? 0))
      expect(Math.max(...lados), 'nada cortado nos lados').toBe(0)
    }
  })

  test('as gotas caem do terminal ao receptor, sempre dentro do vão', () => {
    const gotas = semearGotas(58)
    for (let t = 0; t < 6000; t += 66) {
      for (const { x, y } of gotasEm(t, gotas, 36, 40)) {
        expect(Math.abs(x)).toBeLessThanOrEqual(54)
        expect(y).toBeGreaterThanOrEqual(0)
        expect(y).toBeLessThanOrEqual(40)
      }
    }
    expect(gotasEm(0, gotas, 36, 40)).toEqual(gotasEm(0, semearGotas(58), 36, 40))
  })
})

test.describe('Cabo (componentes/mundo/cabo.ts)', () => {
  const casos = [
    { nome: 'largo', cabo: { base: [335, 226], botao: [128, 229] } },
    { nome: 'largo e comprido', cabo: { base: [553, 226], botao: [222, 229] } },
    { nome: 'pela margem', cabo: { base: [146, 63], botao: [157, 436], margem: 189 } },
    { nome: 'pela margem, com botão longe', cabo: { base: [220, 54], botao: [122, 240], margem: 249 } },
  ] as const

  for (const { nome, cabo } of casos) {
    test(`${nome}: sai do receptor, chega ao botão e não tem salto`, () => {
      const pontos = calcularCabo(cabo)
      expect(pontos[0]).toEqual([...cabo.base])
      const fim = pontos.at(-1) ?? [0, 0]
      expect(Math.hypot(fim[0] - cabo.botao[0], fim[1] - cabo.botao[1])).toBeLessThan(0.01)
      const passos = pontos
        .slice(1)
        .map(([x, y], i) => Math.hypot(x - (pontos[i]?.[0] ?? 0), y - (pontos[i]?.[1] ?? 0)))
      expect(Math.max(...passos), 'maior passo, em células').toBeLessThanOrEqual(2.5)
      expect(comprimentoDoCabo(pontos)).toBeCloseTo(
        passos.reduce((soma, passo) => soma + passo, 0),
        6,
      )
      if ('margem' in cabo) expect(Math.max(...pontos.map(([x]) => x))).toBeLessThanOrEqual(cabo.margem + 0.01)
    })
  }

  test('o desenho guarda a distância de cada célula, para o pulso correr por ele', () => {
    const pontos = calcularCabo({ base: [335, 226], botao: [128, 229] })
    const { celulas, w, percurso } = pintarCabo(pontos, { w: 430, h: 260, raioInicial: 8.4, raioFinal: 2.2 })
    expect(percurso.length).toBeGreaterThan(1000)
    const distancias = percurso.map(({ distancia }) => distancia)
    expect(distancias).toEqual([...distancias].sort((a, b) => a - b))
    expect(percurso.every(({ x, y }) => (celulas[y * w + x] ?? 0) > 0)).toBe(true)
  })

  test('o pulso dá a volta em 2300 ms e recomeça sem salto', () => {
    const comprimento = 215
    for (const quantos of [2, 3]) {
      const inicio = posicoesDosPulsos(0, comprimento, quantos, 30)
      const fim = posicoesDosPulsos(2299.99, comprimento, quantos, 30)
      expect(posicoesDosPulsos(2300, comprimento, quantos, 30)).toEqual(inicio)
      // O que chega ao fim já saiu inteiro do cabo; os outros continuam de onde estavam.
      const ordenar = (lista: readonly number[]) => [...lista].sort((a, b) => a - b)
      expect(ordenar(fim).at(-1)).toBeGreaterThan(comprimento + 29)
      for (const [i, posicao] of ordenar(fim).slice(0, -1).entries()) {
        expect(posicao).toBeCloseTo(ordenar(inicio)[i + 1] ?? 0, 1)
      }
    }
  })
})

test.describe('Dendê que voa (componentes/mundo/voador.ts)', () => {
  test('faz um oito dentro da zona, a cada 7,2 s', () => {
    const zona = { x: 280, y: 60, ax: 26, ay: 11 }
    expect(rotaDoVoador(VOLTA_MS, zona).x).toBeCloseTo(rotaDoVoador(0, zona).x, 6)
    for (let i = 0; i < 40; i++) {
      const { x, y, lado } = rotaDoVoador((i / 40) * VOLTA_MS, zona)
      expect(Math.abs(x - zona.x)).toBeLessThanOrEqual(zona.ax)
      expect(Math.abs(y - zona.y)).toBeLessThanOrEqual(zona.ay)
      expect([-1, 1]).toContain(lado)
    }
  })

  test('acha o maior vão livre, sem encostar em nenhuma peça', () => {
    // Do cabeçalho até a faixa: é entre o nome e a sinapse que ele voa no topo.
    const area: Retangulo = { x0: 0, y0: 64, x1: 1280, y1: 340 }
    const pecas: Retangulo[] = [
      { x0: 64, y0: 63, x1: 625, y1: 332 },
      { x0: 0, y0: 340, x1: 1280, y1: 390 },
      { x0: 460, y0: 400, x1: 1110, y1: 660 },
      { x0: 985, y0: 0, x1: 1280, y1: 700 },
    ]
    const caixa = { w: CAIXA_VOADOR.w * 3, h: CAIXA_VOADOR.h * 3 }
    const zona = zonaLivre(area, pecas, caixa, 6)
    expect(zona).not.toBeNull()
    if (!zona) return
    expect(zona.x1 - zona.x0).toBeGreaterThanOrEqual(caixa.w)
    expect(zona.y1 - zona.y0).toBeGreaterThanOrEqual(caixa.h)
    for (const peca of pecas) {
      const encosta = zona.x0 < peca.x1 && zona.x1 > peca.x0 && zona.y0 < peca.y1 && zona.y1 > peca.y0
      expect(encosta, JSON.stringify(peca)).toBe(false)
    }
    expect(zona.x0, 'entre a tecla e a sinapse').toBeGreaterThan(625)
    expect(zonaLivre({ x0: 0, y0: 0, x1: 80, y1: 80 }, [], caixa, 6), 'sem lugar, sem voo').toBeNull()
  })
})

test.describe('Entrada do mundo (componentes/mundo/entrada.ts)', () => {
  test('o anel cresce do toque até passar da tela, e nunca encolhe', () => {
    expect(DURACAO_ENTRADA_MS).toBeLessThanOrEqual(1200)
    expect(raioDaEntrada(0, 500)).toBe(0)
    expect(raioDaEntrada(1, 500)).toBeGreaterThan(500)
    let antes = 0
    for (let p = 0; p <= 1; p += 0.02) {
      const raio = raioDaEntrada(p, 500)
      expect(raio).toBeGreaterThanOrEqual(antes)
      antes = raio
    }
  })

  test('cada linha do anel tem o miolo cheio e a borda desfeita em Bayer', () => {
    const linha = new Uint8Array(200)
    linhaDoAnel(linha, 50, { x: 100, y: 50, raio: 40 })
    expect(
      linha.slice(75, 126).every((v) => v === 1),
      'miolo',
    ).toBe(true)
    expect(
      linha.slice(0, 50).every((v) => v === 0),
      'fora',
    ).toBe(true)
    linhaDoAnel(linha, 120, { x: 100, y: 50, raio: 40 })
    expect(
      linha.every((v) => v === 0),
      'linha fora do anel',
    ).toBe(true)
  })
})

/** Textos sem fundo opaco, molduras e botões de uma parte da página, em pixels da tela, pela árvore da página. */
async function pecasDaTela(page: Page, seletor: string) {
  return page.evaluate((alvo) => {
    const raiz = document.querySelector(alvo)
    const pincel = document.createElement('canvas').getContext('2d')
    const textos: { nome: string; x0: number; y0: number; x1: number; y1: number }[] = []
    const molduras: typeof textos = []
    if (!raiz || !pincel) return { textos, molduras }
    const guardar = (destino: typeof textos, nome: string, { left, top, right, bottom }: DOMRect) =>
      destino.push({ nome: nome.slice(0, 30), x0: left, y0: top, x1: right, y1: bottom })
    const andar = (el: Element) => {
      const estilo = getComputedStyle(el)
      const some = estilo.display === 'none' || estilo.visibility === 'hidden' || estilo.opacity === '0'
      if (some || el.matches('.sinapse-so-leitor, svg')) return
      const caixa = el.getBoundingClientRect()
      // A tela de um Dendê é quase toda vazia: a peça é ele, no lugar do botão.
      if (el.matches('.sinapse-obra')) return
      if (el.matches('.sinapse-dende-btn')) guardar(molduras, el.className, caixa)
      if (el instanceof HTMLCanvasElement) {
        guardar(molduras, `canvas ${el.className}`, caixa)
        return
      }
      const temFundo = !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(estilo.backgroundColor)
      if (el !== raiz && caixa.width > 0 && (temFundo || Number.parseFloat(estilo.borderTopWidth) > 0)) {
        guardar(molduras, `${el.className}`, caixa)
        return
      }
      for (const no of el.childNodes) {
        if (no instanceof Element) andar(no)
        const texto = no.nodeType === Node.TEXT_NODE ? (no.textContent ?? '').trim() : ''
        if (texto === '') continue
        const faixa = document.createRange()
        faixa.selectNodeContents(no)
        for (const linha of faixa.getClientRects()) {
          pincel.font = `${estilo.fontWeight} ${estilo.fontSize} ${estilo.fontFamily}`
          const medida = pincel.measureText(estilo.textTransform === 'uppercase' ? texto.toUpperCase() : texto)
          const base = linha.top + medida.fontBoundingBoxAscent
          const topo = base - medida.actualBoundingBoxAscent
          guardar(
            textos,
            texto,
            new DOMRect(linha.left, topo, linha.width, base + medida.actualBoundingBoxDescent - topo),
          )
        }
      }
    }
    andar(raiz)
    return { textos, molduras }
  }, seletor)
}

const rolarAte = (page: Page, seletor: string, folga = 0) =>
  page.evaluate(
    async ([alvo, sobra]) => {
      const el = document.querySelector(alvo)
      window.scrollTo({ top: (el?.getBoundingClientRect().top ?? 0) + scrollY - sobra, behavior: 'instant' })
      await new Promise((seguir) => requestAnimationFrame(() => requestAnimationFrame(seguir)))
    },
    [seletor, folga] as const,
  )

type Peca = Awaited<ReturnType<typeof pecasDaTela>>['textos'][number]

/** Onde o cabo chega ao botão do Contato e o que ele cruza no caminho, pelos pixels do canvas. */
async function medirCabo(page: Page, pecas: readonly Peca[]) {
  return page.evaluate((soltos) => {
    const tela = document.querySelector<HTMLCanvasElement>('[data-fio="larga"], [data-fio="contato"]')
    const botao = document.querySelector('#contato .sinapse-botao-grande')?.getBoundingClientRect()
    const dados = tela?.getContext('2d')?.getImageData(0, 0, tela.width, tela.height).data
    if (!tela || !botao || !dados) return null
    const { left, top, width: largura } = tela.getBoundingClientRect()
    const lado = largura / tela.width
    const cheia = (px: number, py: number) => {
      const [x, y] = [Math.floor((px - left) / lado), Math.floor((py - top) / lado)]
      if (x < 0 || y < 0 || x >= tela.width || y >= tela.height) return false
      return (dados[(y * tela.width + x) * 4 + 3] ?? 0) === 255
    }
    const contar = (x0: number, y0: number, x1: number, y1: number) => {
      let total = 0
      for (let y = y0 + 1; y < y1 - 1; y += lado)
        for (let x = x0 + 1; x < x1 - 1; x += lado) if (cheia(x, y)) total += 1
      return total
    }
    const meio = (botao.top + botao.bottom) / 2
    const colunas = Array.from({ length: 40 }, (_, i) => meio - 20 + i).filter((y) => cheia(botao.right + 1, y))
    return {
      porBaixoDoBotao: contar(botao.left, botao.top, botao.right - lado * 5, botao.bottom),
      meioDoCabo: colunas.length > 0 ? ((colunas[0] ?? 0) + (colunas.at(-1) ?? 0)) / 2 - meio : null,
      cruzados: soltos.filter(({ x0, y0, x1, y1 }) => contar(x0, y0, x1, y1) > 0).map(({ nome }) => nome),
      sobra: document.documentElement.scrollWidth - innerWidth,
    }
  }, pecas)
}

/** A revelação começa um instante depois de a seção aparecer: espera o botão parar no lugar dele. */
async function esperarBotaoParar(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    for (let el = document.querySelector('#contato .sinapse-botao-grande'); el; el = el.parentElement) {
      if (!new DOMMatrixReadOnly(getComputedStyle(el).transform).isIdentity) return false
    }
    return true
  })
}

const LARGURAS = [
  [320, 640],
  [360, 740],
  [390, 844],
  [430, 900],
  [532, 850],
  [768, 1024],
  [900, 800],
  [1024, 768],
  [1280, 800],
  [1440, 900],
  [1920, 1080],
] as const

for (const [width, height] of LARGURAS) {
  test.describe(`Sinapse na página (${width} px)`, () => {
    test.use({ viewport: { width, height }, isMobile: width < 768, hasTouch: width < 768 })

    test(`X16: o cabo termina no botão do Contato e o Dendê voa num vão livre, em ${width} px`, async ({ page }) => {
      await page.goto('/')
      await ligar(page)
      await esperarMundo(page)

      const larga = width >= 1024
      const voador = page.locator('.sinapse-voador')
      const k = width < 768 ? 2 : 3
      // O balão do Dendê do topo abre e fecha sozinho. No celular, o voador sai de cena com ele aberto; no computador, os
      // dois aparecem juntos, e o balão conta como peça.
      await page.addStyleTag({
        content: `.sinapse-balao { opacity: ${larga ? 1 : 0} !important }`,
      })
      // Em 1024 px, o balancim ocupa a margem de Perguntas inteira, e o voador passa por trás da lista.
      const comVao = ['topo', 'trabalhos', ...(width >= 1200 ? ['perguntas'] : []), 'contato']
      for (const secao of larga ? comVao : ['topo']) {
        await rolarAte(page, `#${secao}`, secao === 'topo' ? 0 : 40)
        await expect(voador, `zona de voo em ${secao}`).toHaveAttribute('data-zona', /^[-\d]+(,\d+){4}$/)
        await esperarRevelar(page)
        const [x = 0, y = 0, ax = 0, ay = 0, h = 0] = ((await voador.getAttribute('data-zona')) ?? '')
          .split(',')
          .map(Number)
        const caixa = { w: CAIXA_VOADOR.w, h }
        const { textos, molduras } = await pecasDaTela(page, `#${secao}`)
        expect(textos.length + molduras.length, `peças em ${secao}`).toBeGreaterThan(2)
        if (secao === 'topo') {
          const nomes = molduras.map(({ nome }) => nome).join()
          expect(nomes).toContain('sinapse-dende-btn')
          if (larga) expect(nomes).toContain('sinapse-balao')
        }
        const batidas = new Set<string>()
        for (let i = 0; i < 40; i++) {
          const lugar = rotaDoVoador((i / 40) * VOLTA_MS, { x, y, ax, ay })
          const [x0, y0] = [lugar.x - (caixa.w * k) / 2, lugar.y - (caixa.h * k) / 2]
          for (const peca of [...textos, ...molduras]) {
            const longe =
              x0 >= peca.x1 - 1 ||
              x0 + caixa.w * k <= peca.x0 + 1 ||
              y0 >= peca.y1 - 1 ||
              y0 + caixa.h * k <= peca.y0 + 1
            if (!longe) batidas.add(`${secao}: ${peca.nome}`)
          }
        }
        expect([...batidas], 'peças em que o voador encosta').toEqual([])
      }

      await rolarAte(page, '#contato .sinapse-botao-grande', height * 0.6)
      await esperarBotaoParar(page)
      const { textos, molduras } = await pecasDaTela(page, '#contato')
      // Pela margem do celular, o cabo também não passa por trás do formulário. O creme segura a ponta dele.
      const caixas = larga
        ? []
        : molduras.filter(({ nome }) => !/^(sinapse-botao|canvas|sinapse-dende-btn) /.test(nome))
      const cabo = await medirCabo(page, [...textos, ...caixas])
      expect(cabo).not.toBeNull()
      expect(cabo?.meioDoCabo, 'o cabo encosta na borda do botão').not.toBeNull()
      expect(Math.abs(cabo?.meioDoCabo ?? 99), 'do meio do cabo ao meio do botão').toBeLessThanOrEqual(2)
      expect(cabo?.porBaixoDoBotao, 'cabo por baixo do botão').toBe(0)
      expect(cabo?.cruzados, 'textos que o cabo cruza').toEqual([])
      expect(cabo?.sobra, 'rolagem horizontal').toBeLessThanOrEqual(0)
    })
  })
}

test.describe('Entrada na página', () => {
  test('X16: o anel nasce da tecla, e fora dele ainda se vê a página calma', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/')
    await ligar(page)
    await esperarMundo(page)
    await page.getByTestId('ligar-animacoes').click()
    await expect(page.locator('.sinapse-invol')).toHaveAttribute('data-modo', 'calmo')
    const visto = await page.evaluate(async () => {
      const tecla = document.querySelector<HTMLElement>('[data-testid="ligar-animacoes"]')
      const caixa = tecla?.getBoundingClientRect()
      if (!caixa) return null
      const [cx, cy] = [caixa.x + caixa.width / 2, caixa.y + caixa.height / 2]
      const alfas = (...pontos: readonly (readonly [x: number, y: number])[]) => {
        const tela = document.querySelector<HTMLCanvasElement>('canvas.sinapse-fundo')
        const k = tela ? tela.getBoundingClientRect().width / tela.width : 1
        const ctx = tela?.getContext('2d')
        return pontos.map(([x, y]) => ctx?.getImageData(Math.floor(x / k), Math.floor(y / k), 1, 1).data[3] ?? 0)
      }
      const naTecla = () => alfas([cx, cy], [cx - 24, cy], [cx + 24, cy], [cx, cy - 24], [cx, cy + 24])
      tecla?.click()
      // O anel só sai quando o mundo fica pronto, e isso depende da máquina.
      const limite = performance.now() + 10_000
      do await new Promise(requestAnimationFrame)
      while (performance.now() < limite && naTecla().some((alfa) => alfa < 255))
      const voador = document.querySelector('.sinapse-voador')
      return {
        naTecla: naTecla(),
        nosCantos: alfas([4, 4], [1276, 4], [4, 790], [1276, 790]),
        voador: voador && getComputedStyle(voador).visibility,
      }
    })
    expect(visto).toEqual({ naTecla: Array(5).fill(255), nosCantos: Array(4).fill(0), voador: 'hidden' })
  })

  for (const [width, height] of [
    [1024, 768],
    [1280, 800],
    [1440, 900],
  ] as const) {
    test(`X16: do topo ao rodapé, em ${width} px, o voador nunca voa por trás de texto sem moldura`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height })
      await page.goto('/')
      await ligar(page)
      await esperarMundo(page)
      const voador = page.locator('.sinapse-voador')
      const fim = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)
      const batidas: string[] = []
      for (let y = 0; y <= fim; y += 160) {
        // A cada passo ele escreve a zona, mesmo igual: a primeira escrita depois da rolagem já é a do lugar novo.
        await voador.evaluate(
          (el, top) =>
            new Promise<void>((pronto) => {
              const olhar = new MutationObserver(() => {
                olhar.disconnect()
                pronto()
              })
              olhar.observe(el, { attributeFilter: ['data-zona'] })
              scrollTo({ top, behavior: 'instant' })
            }),
          y,
        )
        await esperarRevelar(page)
        const zona = (await voador.getAttribute('data-zona')) ?? ''
        if (zona === '') continue
        const [x = 0, meio = 0, ax = 0, ay = 0, h = 0] = zona.split(',').map(Number)
        const [w2, h2] = [ax + (CAIXA_VOADOR.w * 3) / 2, ay + (h * 3) / 2]
        const { textos } = await pecasDaTela(page, 'main')
        for (const { nome, x0, y0, x1, y1 } of textos)
          if (x + w2 > x0 + 1 && x - w2 < x1 - 1 && meio + h2 > y0 + 1 && meio - h2 < y1 - 1)
            batidas.push(`rolagem ${y}: ${nome}`)
      }
      expect(batidas).toEqual([])
      if (width < 1280) return
      await rolarAte(page, '#servicos', 40)
      await expect(voador, 'ao lado do título de Serviços').toHaveAttribute('data-zona', /^[-\d]+(,\d+){4}$/)
    })
  }

  for (const [width, height] of [
    [390, 844],
    [1440, 900],
  ] as const) {
    test(`X16: enquanto o anel não chega, o Contato continua marrom, em ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await page.goto('/')
      await esperarEntrada(page)
      const rever = page.getByRole('button', { name: 'Rever abertura' })
      await rever.scrollIntoViewIfNeeded()
      const { y = 0 } = (await page.locator('#contato .sinapse-botao-grande').boundingBox()) ?? {}
      /** Cor de um ponto da margem esquerda, longe de onde o anel nasce. */
      const cor = async () => {
        const png = await page.screenshot({ clip: { x: 2, y, width: 1, height: 1 } })
        return `data:image/png;base64,${png.toString('base64')}`
      }
      const lerCor = (url: string) =>
        page.evaluate(async (src) => {
          const imagem = new Image()
          imagem.src = src
          await imagem.decode()
          const ctx = document.createElement('canvas').getContext('2d')
          ctx?.drawImage(imagem, 0, 0)
          return Array.from(ctx?.getImageData(0, 0, 1, 1).data ?? [])
        }, url)
      const calma = await cor()
      // Parado no meio da entrada, o quadro não depende da velocidade da máquina.
      await page.evaluate(() => {
        const pagina = document.querySelector<HTMLElement>('.sinapse-invol')
        const visto = { feito: false }
        Object.assign(window, { visto })
        const orig = window.requestAnimationFrame.bind(window)
        window.requestAnimationFrame = (cb) =>
          orig((ms) => {
            if (pagina?.dataset.entrada !== 'tocando') cb(ms)
            else visto.feito = true
          })
      })
      await rever.click()
      await page.waitForFunction(() => (window as unknown as { visto: { feito: boolean } }).visto.feito)
      // As camadas aumentam a página, e a captura lê a rolagem antes de fotografar: no meio disso, sai outra seção.
      await page.locator('[data-entrada="tocando"][data-camadas="todas"]').waitFor({ state: 'attached' })
      const entrando = await cor()
      expect(await lerCor(entrando)).toEqual(await lerCor(calma))
    })
  }

  test('X16: Rever abertura tira o voador de cena até o anel passar', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/')
    await ligar(page)
    await esperarMundo(page)
    const voador = page.locator('.sinapse-voador')
    await expect(voador).toBeVisible()
    const saiuDeCena = await page.getByRole('button', { name: 'Rever abertura' }).evaluate(
      (botao: HTMLElement) =>
        new Promise<boolean>((pronto) => {
          const pagina = document.querySelector<HTMLElement>('.sinapse-invol')
          const voador = document.querySelector<HTMLElement>('.sinapse-voador')
          let [tocou, saiu] = [false, false]
          const olhar = () => {
            if (pagina?.dataset.entrada === 'tocando') {
              tocou = true
              saiu ||= voador?.style.visibility === 'hidden'
            } else if (tocou) return pronto(saiu)
            requestAnimationFrame(olhar)
          }
          botao.click()
          olhar()
        }),
    )
    expect(saiuDeCena).toBe(true)
    await expect(page.locator('.sinapse-invol')).toHaveAttribute('data-entrada', 'fim')
    await expect(voador).toBeVisible()
  })

  test('X16: o mundo nasce em até 1,2 s, da tecla, e Rever abertura repete', async ({ page }) => {
    await page.goto('/')
    await ligar(page)
    await esperarMundo(page)
    // Na segunda vez, o mundo já está preparado: o que se mede é só o anel.
    const pagina = page.locator('.sinapse-invol')
    await page.getByTestId('ligar-animacoes').click()
    await expect(pagina).toHaveAttribute('data-modo', 'calmo')
    const duracao = await page.evaluate(async () => {
      const invol = document.querySelector('.sinapse-invol')
      const inicio = performance.now()
      document.querySelector<HTMLElement>('[data-testid="ligar-animacoes"]')?.click()
      while (invol?.getAttribute('data-entrada') !== 'fim') await new Promise(requestAnimationFrame)
      return performance.now() - inicio
    })
    expect(duracao).toBeLessThanOrEqual(1200)
    const entradas = await anotarEntrada(page)
    await page.getByRole('button', { name: 'Rever abertura' }).click()
    await expect.poll(entradas, 'Rever abertura repete a entrada').toEqual(['tocando', 'fim'])
  })

  test('X16: nas partes sem vão, o voador passa atrás das molduras, e com o balão aberto ele sai do celular', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')
    await ligar(page)
    await esperarMundo(page)
    const camada = (seletor: string) => page.locator(seletor).evaluate((el) => Number(getComputedStyle(el).zIndex))
    expect(await camada('.sinapse-voador')).toBeLessThan(await camada('main'))
    await page.locator('.sinapse-pouso-btn').click()
    await expect(page.locator('.sinapse-balao')).toHaveAttribute('data-aberto', 'true')
    await expect(page.locator('.sinapse-voador')).toHaveAttribute('data-zona', '')
  })

  test('X16: girar o aparelho, mudar a janela e abrir uma pergunta levam o cabo junto com o botão', async ({
    page,
  }) => {
    const erros: string[] = []
    page.on('pageerror', (erro) => erros.push(erro.message))
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')
    await ligar(page)
    await esperarMundo(page)
    const montadas = () => page.locator('[data-fio]').evaluateAll((els) => els.map((el) => el.getAttribute('data-fio')))
    /** Do pé do canvas do cabo ao meio do botão, na página: só muda com o tamanho da célula. */
    const folga = () =>
      page.evaluate(() => {
        const altoDe = (el: Element | null) => (el?.getBoundingClientRect().top ?? 0) + scrollY
        const tela = document.querySelector<HTMLElement>('[data-fio="contato"]')
        const botao = document.querySelector<HTMLElement>('#contato .sinapse-contato-cta')
        return altoDe(tela) + (tela?.offsetHeight ?? 0) - altoDe(botao)
      })
    await expect.poll(montadas).toEqual(['topo', 'contato'])
    const antes = await folga()
    await page
      .locator('#perguntas details')
      .first()
      .evaluate((el: HTMLDetailsElement) => {
        el.open = true
      })
    await expect.poll(async () => Math.abs((await folga()) - antes)).toBeLessThanOrEqual(2)

    await page.setViewportSize({ width: 1280, height: 800 })
    await expect.poll(montadas).toEqual(['larga'])
    await page.setViewportSize({ width: 844, height: 390 })
    await expect.poll(montadas).toEqual(['topo', 'contato'])
    expect(erros).toEqual([])
  })

  test('X16: rolar não congela o voador, e ele volta a voar quando o aparelho deixa de pedir menos movimento', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await ligar(page)
    await esperarMundo(page)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await expect(page.locator('.sinapse-invol')).toHaveAttribute('data-motion', 'normal')
    await rolarAte(page, '#trabalhos', 40)
    await expect(page.locator('.sinapse-voador')).toBeInViewport()
    const passos = await page.evaluate(async () => {
      const voador = document.querySelector<HTMLElement>('.sinapse-voador')
      const lugares = new Set<string>()
      const inicio = performance.now()
      while (performance.now() - inicio < 1500) {
        window.scrollBy({ top: 2, behavior: 'instant' })
        await new Promise(requestAnimationFrame)
        lugares.add(voador?.style.transform ?? '')
      }
      return lugares.size
    })
    expect(passos, 'lugares do voador em 1,5 s rolando').toBeGreaterThan(6)
  })

  test('X16: fechar tudo de uma vez numa tela alta não solta o cabo do botão', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1200 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await ligar(page)
    await esperarMundo(page)
    const abrirTudo = (aberto: boolean) =>
      page.locator('main details').evaluateAll((els, valor) => {
        for (const el of els) if (el instanceof HTMLDetailsElement) el.open = valor
      }, aberto)
    const altura = () => page.evaluate(() => document.documentElement.scrollHeight)
    const fechada = await altura()
    await abrirTudo(true)
    await expect.poll(altura).toBeGreaterThan(fechada + 400)
    await abrirTudo(false)
    await expect.poll(altura).toBe(fechada)
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }))
    await expect.poll(async () => Math.abs((await medirCabo(page, []))?.meioDoCabo ?? 99)).toBeLessThanOrEqual(2)
  })
})
