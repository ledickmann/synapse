// A vida dos Dendês: os gestos de quem brinca com eles, a mania de cada um e o sono.
import { expect, test, type Page } from '@playwright/test'
import { descansarArmado } from '../componentes/mascote/acoes-vida.ts'
import { tonsDoDende } from '../componentes/mascote/cores.ts'
import { MANIAS } from '../componentes/mascote/manias.ts'
import { desenharGesto } from '../componentes/mascote/obras/gestos.ts'
import { criarTurnos } from '../componentes/mascote/obras/turnos.ts'
import { criarPincel, type Pincel } from '../componentes/mascote/pincel.ts'
import { maniaEm, piscando } from '../componentes/mascote/ritmo.ts'
import { CARGA_CHEIA_MS, criarContador, forcaDaCarga, ladoDaCarga, SEGURAR_MS } from '../componentes/mascote/toques.ts'
import { acertarCadeia, acesosEm, brilhoNaCadeia, CADEIA_MS } from '../componentes/mundo/cadeia.ts'
import { CHUVA_MS, chuvaEm, semearGotas } from '../componentes/mundo/sinapse.ts'
import { ladoNaPirueta, PIRUETA_MS } from '../componentes/mundo/voador.ts'
import { criarQuadro } from '../componentes/pixel/buffer.ts'
import { criarAgendaDaRede } from '../componentes/rede/obra.ts'
import { CELULAR, DESKTOP, esperarEntrada, esperarMundo, esperarRevelar, ligar } from './comum.ts'
import { PALETA_TESTE } from './paleta.ts'

/* ---------- Contas ---------- */

const SEMENTES = [0, 1, 2, 3, 4, 5, 6, 7]

/** Trechos em que `vale` é verdade, olhando a cada `passo` ms. */
function trechos(ateMs: number, passo: number, vale: (ms: number) => boolean) {
  const achados: { de: number; ate: number }[] = []
  let dentro = false
  for (let ms = 0; ms < ateMs; ms += passo) {
    if (vale(ms)) {
      if (!dentro) achados.push({ de: ms, ate: ms })
      const ultimo = achados.at(-1)
      if (ultimo) ultimo.ate = ms + passo
      dentro = true
    } else dentro = false
  }
  return achados
}

const intervalos = (achados: readonly { readonly de: number }[]) =>
  achados.slice(1).map(({ de }, i) => de - (achados[i]?.de ?? 0))

test('X17: cada Dendê pisca por 100 a 170 ms, em intervalos irregulares de 1,5 a 11 s', () => {
  const comecos = SEMENTES.map((semente) => {
    const piscadas = trechos(600_000, 4, (ms) => piscando(ms, semente))
    expect(piscadas.length).toBeGreaterThan(60)
    for (const { de, ate } of piscadas) {
      expect(ate - de).toBeGreaterThanOrEqual(100)
      expect(ate - de).toBeLessThanOrEqual(170)
    }
    const entre = intervalos(piscadas)
    expect(Math.min(...entre)).toBeGreaterThanOrEqual(1496)
    expect(Math.max(...entre)).toBeLessThanOrEqual(11_004)
    expect(Math.max(...entre) - Math.min(...entre), 'irregulares').toBeGreaterThan(4000)
    return piscadas.map(({ de }) => de).join()
  })
  expect(new Set(comecos).size, 'cada um no seu ritmo').toBe(SEMENTES.length)
})

test('X17: parado, cada um faz a mania dele a cada 8 a 14 s', () => {
  for (const semente of SEMENTES) {
    for (const { duracaoMs } of Object.values(MANIAS)) {
      const vezes = trechos(180_000, 20, (ms) => maniaEm(ms, semente, duracaoMs) !== null)
      expect(vezes[0]?.de ?? 0).toBeGreaterThanOrEqual(8000)
      expect(vezes[0]?.de ?? 0).toBeLessThanOrEqual(14_000)
      for (const espera of intervalos(vezes)) {
        expect(espera).toBeGreaterThanOrEqual(7980)
        expect(espera).toBeLessThanOrEqual(14_020)
      }
      expect(duracaoMs, 'acaba bem antes da próxima').toBeLessThan(4000)
    }
  }
  expect(maniaEm(Number.NaN, 0, 1000)).toBeNull()
})

test('X17: um toque reage, dois em 300 ms repetem, e o quinto seguido acende os neurônios', () => {
  const ler = (toques: readonly (readonly [indice: number, ms: number])[]) => {
    const contar = criarContador()
    return toques.map(([indice, ms]) => contar(indice, ms))
  }
  expect(ler([[0, 1000]])).toEqual(['dende'])
  expect(
    ler([
      [0, 1000],
      [0, 1300],
    ]),
  ).toEqual(['dende', 'repetir'])
  expect(
    ler([
      [0, 1000],
      [0, 1301],
    ]),
    'devagar demais',
  ).toEqual(['dende', 'dende'])
  expect(
    ler([
      [0, 1000],
      [1, 1100],
    ]),
    'em dois Dendês',
  ).toEqual(['dende', 'dende'])
  expect(ler([0, 200, 400, 600, 800, 1000].map((ms) => [3, ms] as const))).toEqual([
    'dende',
    'repetir',
    'dende',
    'dende',
    'cadeia',
    'dende',
  ])
  expect(ler([0, 200, 400, 600, 1200].map((ms) => [3, ms] as const)).at(-1), 'parou no meio').toBe('dende')
})

test('X17: o bloco cresce de 400 a 1600 ms, sempre centrado', () => {
  expect([0, SEGURAR_MS, 1000, CARGA_CHEIA_MS, 9000].map(forcaDaCarga)).toEqual([0, 0, 0.5, 1, 1])
  let antes = 0
  for (let ms = SEGURAR_MS; ms <= CARGA_CHEIA_MS; ms += 10) {
    const lado = ladoDaCarga(forcaDaCarga(ms))
    expect(lado % 2, `lado ímpar aos ${ms} ms`).toBe(1)
    expect(lado).toBeGreaterThanOrEqual(antes)
    antes = lado
  }
  expect([ladoDaCarga(0), ladoDaCarga(1)]).toEqual([3, 13])
})

test('X17: um quadro que atrasa não aproxima dois clarões nem pula um neurônio', () => {
  for (const atrasos of [
    [60, 0],
    [0, 120, 0, 40],
    [900, 0, 0],
  ]) {
    let [desdeMs, acesos, agoraMs] = [1000, 0, 0]
    const quando: number[] = []
    for (let passo = 0; passo * 66 < CADEIA_MS * 3; passo++) {
      const atraso = atrasos[Math.floor(passo / 6) % atrasos.length] ?? 0
      agoraMs = Math.max(agoraMs, 1000 + passo * 66 + atraso)
      desdeMs = acertarCadeia(desdeMs, acesos, agoraMs)
      const agora = acesosEm(agoraMs - desdeMs)
      expect(agora - acesos, 'um por vez').toBeLessThanOrEqual(1)
      if (agora > acesos) quando.push(agoraMs)
      acesos = agora
    }
    expect(quando).toHaveLength(7)
    for (const [i, ms] of quando.slice(1).entries()) expect(ms - (quando[i] ?? 0)).toBeGreaterThanOrEqual(334)
  }
})

test('X17: na cadeia, cada neurônio acende uma vez, com pelo menos 334 ms de um clarão ao outro', () => {
  const comecos = [0, 1, 2, 3, 4, 5, 6].map((vez) => {
    const acesos = trechos(CADEIA_MS + 1000, 2, (ms) => brilhoNaCadeia(ms, vez) > 0)
    expect(acesos.length, `neurônio ${vez}`).toBe(1)
    const [{ de, ate } = { de: 0, ate: 0 }] = acesos
    let caiu = false
    for (let ms = de; ms < ate; ms += 2) {
      const [agora, depois] = [brilhoNaCadeia(ms, vez), brilhoNaCadeia(ms + 2, vez)]
      expect(agora).toBeLessThanOrEqual(1)
      if (depois < agora) caiu = true
      expect(caiu && depois > agora, 'não pisca: sobe uma vez e desce').toBe(false)
    }
    return de
  })
  // O relógio desenha de 66 em 66 ms: o intervalo que a pessoa vê é o da grade dele.
  for (let fase = 0; fase < 66; fase += 3) {
    const vistos = comecos.map((ms) => Math.ceil((ms - fase) / 66) * 66)
    for (const [i, ms] of vistos.slice(1).entries()) expect(ms - (vistos[i] ?? 0)).toBeGreaterThanOrEqual(334)
  }
  expect(brilhoNaCadeia(CADEIA_MS, 6)).toBe(0)
  expect([acesosEm(-1), acesosEm(0), acesosEm(CADEIA_MS)]).toEqual([0, 1, 7])
})

test('X17: na pirueta, o que voa dá duas voltas e termina virado para onde ia', () => {
  for (const rumo of [-1, 1] as const) {
    const lados = Array.from({ length: PIRUETA_MS / 66 }, (_, i) => ladoNaPirueta(i * 66, rumo))
    expect(lados[0]).toBe(-rumo)
    expect(lados.at(-1)).toBe(rumo)
    expect(lados.filter((lado, i) => i > 0 && lado !== lados[i - 1])).toHaveLength(3)
  }
})

test('X17: a chuva cai dentro do vão da sinapse e acaba', () => {
  const sementes = semearGotas(120)
  let maior = 0
  for (let ms = 0; ms <= CHUVA_MS; ms += 33) {
    const gotas = chuvaEm(ms, sementes, 20, 90)
    maior = Math.max(maior, gotas.length)
    for (const { x, y } of gotas) {
      expect(y).toBeGreaterThanOrEqual(0)
      expect(y).toBeLessThanOrEqual(90)
      expect(Math.abs(x)).toBeLessThanOrEqual(45)
    }
  }
  expect(maior).toBeGreaterThan(40)
  expect([chuvaEm(-1, sementes, 20, 90).length, chuvaEm(CHUVA_MS, sementes, 20, 90).length]).toEqual([0, 0])
})

test('X17: segurado, o azul larga até a demonstração, e nada toma o lugar do bloco', () => {
  const agenda = criarAgendaDaRede()
  agenda.anotar(3)
  agenda.pedir({ tipo: 'regravar' }, 1000)
  expect(agenda.gesticular('agrado', 1200), 'um gesto comum espera').toBe(false)
  expect(agenda.gesticular('carga', 1300)).toBe(true)
  expect(agenda.em(1400).tipo).toBe('carga')
  expect(agenda.golpeDado(1400), 'a reação interrompida fica respondida').toBe(3)
  agenda.anotar(4)
  expect(agenda.pedir({ tipo: 'bater', lin: 3, col: 5 }, 2000), 'a peça encaixa sozinha').toEqual({
    comecoMs: 2000,
    encaixeMs: 2600,
  })
  expect(agenda.gesticular('comemorar', 2100)).toBe(false)
  expect(agenda.em(9000).tipo).toBe('carga')
  expect(agenda.golpeDado(9000)).toBe(4)
  agenda.largar(9100)
  expect(agenda.em(9200).tipo).toBe('descanso')
  expect(agenda.gesticular('envio', 9300)).toBe(true)
})

test('X17: segurado, o Dendê de uma seção não larga o bloco para atender outro pedido', () => {
  const turnos = criarTurnos({ pregar: { duracaoMs: 500, impactoMs: 200 } }, 1000)
  turnos.pedir('pregar', 0, 1)
  turnos.pedir('carga', 100)
  turnos.pedir('pregar', 300, 2)
  expect(turnos.em(5000).tipo).toBe('carga')
  expect(turnos.golpeDado(), 'a reação não fica sem resposta').toBe(2)
  turnos.largar(5100)
  turnos.pedir('envio', 5200)
  expect(turnos.em(5300).tipo).toBe('envio')
})

/** Células do corpo que `desenhar` pinta em todos os instantes, ou em algum deles. */
function celulas(desenhar: (p: Pincel, ms: number) => void, instantes: readonly number[], quando: 'sempre' | 'alguma') {
  const [w, h] = [26, 28]
  const vezes = new Map<string, number>()
  for (const ms of instantes) {
    const quadro = criarQuadro(w, h)
    desenhar(criarPincel(quadro, PALETA_TESTE, tonsDoDende('laranja', PALETA_TESTE), [0, 0]), ms)
    for (let i = 0; i < w * h; i++)
      if (quadro.col[i * 4 + 3] === 255) {
        const celula = `${i % w},${Math.floor(i / w)}`
        vezes.set(celula, (vezes.get(celula) ?? 0) + 1)
      }
  }
  const pede = quando === 'sempre' ? instantes.length : 1
  return new Set([...vezes].flatMap(([celula, n]) => (n >= pede ? [celula] : [])))
}

const DE_66_EM_66 = Array.from({ length: 40 }, (_, i) => i * 66)

/** As mãos erguidas de quem segura o bloco: o que só essa pose pinta. */
function maosErguidas(): readonly (readonly [number, number])[] {
  const parado = celulas((p, ms) => descansarArmado(p, ms, {}, 0), DE_66_EM_66, 'alguma')
  const segurando = celulas((p, ms) => desenharGesto(p, 'carga', ms, 1), DE_66_EM_66, 'sempre')
  return [...segurando].flatMap((celula) => {
    const [x = 0, y = 0] = celula.split(',').map(Number)
    return parado.has(celula) ? [] : [[x, y] as const]
  })
}

test('X17: a pose de quem segura o bloco se distingue da de quem descansa', () => {
  const colunas = maosErguidas().map(([x]) => x)
  expect(colunas.filter((x) => x < 3).length, 'mão esquerda').toBeGreaterThanOrEqual(2)
  expect(colunas.filter((x) => x > 22).length, 'mão direita').toBeGreaterThanOrEqual(2)
})

/* ---------- Na página ---------- */

type Modo = 'toque' | 'mouse' | 'teclado'

const DENDES = [
  { nome: 'topo', botao: '.sinapse-pouso-btn', peca: '#topo', acima: 0, oficio: 'martelar' },
  { nome: 'rede', botao: '.sinapse-operador-btn', peca: '.sinapse-rede', acima: 120, oficio: 'bater' },
  {
    nome: 'Trabalhos',
    botao: '.sinapse-trabalhos .sinapse-dende-btn',
    peca: '.sinapse-trabalhos-filtros',
    acima: 160,
    oficio: 'martelar',
  },
  { nome: 'Quem faz', botao: '.sinapse-ram-mascote-btn', peca: '.sinapse-ram', acima: 300, oficio: 'erguer' },
  { nome: 'Perguntas', botao: '.sinapse-balancim-btn', peca: '.sinapse-pergunta', acima: 300, oficio: 'apertar' },
  { nome: 'Contato', botao: '.sinapse-aceno-btn', peca: '.sinapse-contato-cta', acima: 420, oficio: 'carimbar' },
] as const

async function abrir(page: Page): Promise<void> {
  await page.goto('/')
  await esperarEntrada(page)
  await ligar(page)
}

async function rolarAte(page: Page, seletor: string, acima: number): Promise<void> {
  await page
    .locator(seletor)
    .first()
    .evaluate((el, dy) => scrollTo({ top: el.getBoundingClientRect().top + scrollY - dy, behavior: 'instant' }), acima)
  // A revelação só começa quando o observador vê a seção: até lá, não há animação nenhuma para esperar.
  await page.waitForFunction(() =>
    [...document.querySelectorAll('[data-visto="false"]')].every((el) => {
      const { top, bottom } = el.getBoundingClientRect()
      return top > innerHeight * 0.9 || bottom < 0
    }),
  )
  await esperarRevelar(page)
}

const marcas = (page: Page) =>
  page.locator('.sinapse-invol').evaluate(({ dataset }) => ({
    reacoes: Number(dataset.reacoes ?? 0),
    golpe: Number(dataset.golpe ?? 0),
    ato: dataset.ato ?? '',
    quem: dataset.quem ?? '',
  }))

const meioDo = async (page: Page, seletor: string) => {
  const caixa = await page.locator(seletor).boundingBox()
  if (!caixa) throw new Error(`${seletor} fora da página`)
  const { width } = page.viewportSize() ?? { width: 0 }
  // No celular, parte do botão do balancim passa da borda da tela.
  const [x0, x1] = [Math.max(0, caixa.x), Math.min(width, caixa.x + caixa.width)]
  return { x: (x0 + x1) / 2, y: caixa.y + caixa.height / 2 }
}

/** Um jeito de encostar e soltar, igual para o dedo, o mouse e o teclado. */
async function criarDedo(page: Page, modo: Modo, seletor: string) {
  const cdp = modo === 'toque' ? await page.context().newCDPSession(page) : null
  const toque = (type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel', ponto?: { x: number; y: number }) =>
    cdp?.send('Input.dispatchTouchEvent', { type, touchPoints: ponto ? [ponto] : [] })
  let onde = { x: 0, y: 0 }
  const mirar = async () => {
    onde = await meioDo(page, seletor)
    if (modo === 'mouse') await page.mouse.move(onde.x, onde.y)
    else if (modo === 'teclado') await page.locator(seletor).focus()
  }
  const apertar = async () => {
    if (modo === 'toque') await toque('touchStart', onde)
    else if (modo === 'mouse') await page.mouse.down()
    else await page.keyboard.down(' ')
  }
  return {
    mirar,
    apertar,
    async encostar() {
      await mirar()
      await apertar()
    },
    async soltar() {
      if (modo === 'toque') await toque('touchEnd')
      else if (modo === 'mouse') await page.mouse.up()
      else await page.keyboard.up(' ')
    },
    async arrastar(dx: number) {
      const ponto = { x: onde.x + dx, y: onde.y }
      if (modo === 'toque') await toque('touchMove', ponto)
      else await page.mouse.move(ponto.x, ponto.y)
    },
    cancelar: () => toque('touchCancel'),
  }
}

/** Encosta e solta `vezes` vezes. Vai tudo junto: um a um, com a máquina ocupada, dois toques já não são seguidos. */
async function tocar(page: Page, modo: Modo, seletor: string, vezes: number): Promise<void> {
  const dedo = await criarDedo(page, modo, seletor)
  await dedo.mirar()
  await Promise.all(Array.from({ length: vezes }, () => [dedo.apertar(), dedo.soltar()]).flat())
}

const esperarGolpe = (page: Page) =>
  expect
    .poll(async () => {
      const { reacoes, golpe } = await marcas(page)
      return golpe >= reacoes
    })
    .toBe(true)

/**
 * Mede uma tela a cada passo do relógio, até o teste acabar: quantas células estão pintadas, o brilho somado delas e
 * quantas são azuis. `marca` guarda o atributo que diz o que a página pensa que está mostrando.
 */
async function gravarTela(page: Page, seletor: string, marca = '') {
  await page.evaluate(
    ([alvo, atributo]) => {
      const amostras: { marca: string | null; pintadas: number; brilho: number; azuis: number }[] = []
      Object.assign(window, { amostras })
      setInterval(() => {
        const tela = document.querySelector<HTMLCanvasElement>(alvo)
        if (!tela?.width) return
        const dados = tela.getContext('2d')?.getImageData(0, 0, tela.width, tela.height).data ?? []
        let [pintadas, brilho, azuis] = [0, 0, 0]
        for (let i = 0; i < dados.length; i += 4) {
          const [r = 0, g = 0, b = 0, alfa = 0] = [dados[i], dados[i + 1], dados[i + 2], dados[i + 3]]
          if (alfa === 0) continue
          pintadas += 1
          brilho += r + g + b
          if (b > r + 40) azuis += 1
        }
        amostras.push({ marca: atributo ? tela.getAttribute(atributo) : null, pintadas, brilho, azuis })
      }, 66)
    },
    [seletor, marca] as const,
  )
  return () =>
    page.evaluate(
      () =>
        (
          window as unknown as {
            amostras: { marca: string | null; pintadas: number; brilho: number; azuis: number }[]
          }
        ).amostras,
    )
}

const carga = '.sinapse-carga:visible'
const MENU = { nome: 'menu', botao: '.sinapse-passeio-btn' } as const

/**
 * Espera o bloco crescer até `lado` e diz o que se vê de quem o segura: o bloco pintado, e as mãos erguidas do Dendê logo
 * abaixo dele. O prazo das mãos corre na página: contado de fora, uma máquina ocupada o gasta sozinha.
 */
const verCarga = (page: Page, lado: number) =>
  page.evaluate(
    async ([maos, ladoPedido]) => {
      const pintado = (tela: HTMLCanvasElement, x: number, y: number) =>
        (tela.getContext('2d')?.getImageData(Math.round(x), Math.round(y), 1, 1).data[3] ?? 0) > 200
      const ler = () => {
        const bloco = document.querySelector<HTMLCanvasElement>('.sinapse-carga')
        if (!bloco || bloco.hidden) return null
        const { left, bottom, width } = bloco.getBoundingClientRect()
        const k = width / bloco.width
        const dados = bloco.getContext('2d')?.getImageData(0, 0, bloco.width, bloco.height).data ?? []
        const [x0, y0] = [left + width / 2 - 13 * k, bottom]
        const erguidas = [...document.querySelectorAll<HTMLCanvasElement>('canvas[data-mascote]')].map((tela) => {
          const canto = tela.getBoundingClientRect()
          return maos.filter(([x, y]) => pintado(tela, (x0 - canto.left) / k + x, (y0 - canto.top) / k + y)).length
        })
        return {
          lado: Number(bloco.dataset.lado),
          cheias: Array.from(dados).filter((alfa, i) => i % 4 === 3 && alfa === 255).length,
          maos: Math.max(...erguidas),
        }
      }
      const inicio = performance.now()
      let cresceuMs = Number.POSITIVE_INFINITY
      for (;;) {
        const visto = ler()
        const agora = performance.now()
        if (visto && visto.lado >= ladoPedido) cresceuMs = Math.min(cresceuMs, agora)
        const ergueu = agora >= cresceuMs && visto?.maos === maos.length
        if (ergueu || agora - cresceuMs > 300 || agora - inicio > 5000) return visto
        await new Promise(requestAnimationFrame)
      }
    },
    [maosErguidas(), lado] as const,
  )

for (const [tela, opcoes, modos] of [
  ['390×844', CELULAR, ['toque', 'teclado']],
  ['1440×900', DESKTOP, ['mouse', 'teclado']],
] as const) {
  test.describe(`Brincar com os Dendês (${tela})`, () => {
    test.use(opcoes)

    for (const modo of modos) {
      test(`X17 ${tela}, ${modo}: um toque reage, e dois repetem o ofício de cada um`, async ({ page }) => {
        test.slow()
        await abrir(page)
        for (const { nome, botao, peca, acima, oficio } of DENDES) {
          await rolarAte(page, peca, acima)
          await expect(page.locator(botao), nome).toBeInViewport()
          const antes = await marcas(page)
          await tocar(page, modo, botao, 1)
          await expect.poll(async () => (await marcas(page)).reacoes, nome).toBe(antes.reacoes + 1)
          expect((await marcas(page)).ato, nome).toBe('assustar')
          await esperarGolpe(page)
          // Mais que o intervalo em que dois toques ainda contam como seguidos.
          await page.waitForTimeout(600)
          await tocar(page, modo, botao, 2)
          await expect.poll(async () => (await marcas(page)).reacoes, `${nome}, dois toques`).toBe(antes.reacoes + 3)
          expect((await marcas(page)).ato, `${nome}, dois toques`).toBe(oficio)
          await esperarGolpe(page)
        }
      })

      test(`X17 ${tela}, ${modo}: segurar junta um bloco, e soltar o lança na sinapse, que chove`, async ({ page }) => {
        await abrir(page)
        const { botao } = DENDES[0]
        await expect.poll(async () => (await marcas(page)).golpe).toBeGreaterThan(0)
        const ler = await gravarTela(page, '[data-fio]', 'data-chuva')
        const antes = await marcas(page)
        const dedo = await criarDedo(page, modo, botao)
        await dedo.encostar()
        await expect(page.locator(carga)).toHaveCount(1)
        expect((await marcas(page)).reacoes, 'segurar ainda não é ação').toBe(antes.reacoes)
        await expect(page.locator(carga)).toHaveAttribute('data-lado', '13')
        const [bloco, dele] = [await page.locator(carga).boundingBox(), await page.locator(botao).boundingBox()]
        expect((bloco?.x ?? 0) + (bloco?.width ?? 0) / 2, 'bloco sobre a cabeça').toBeCloseTo(
          (dele?.x ?? 0) + (dele?.width ?? 0) / 2,
          -1,
        )
        await dedo.soltar()
        await expect(page.locator(carga)).toHaveCount(0)
        await expect.poll(async () => (await marcas(page)).reacoes).toBe(antes.reacoes + 1)
        expect(await marcas(page)).toMatchObject({ ato: 'arremessar', quem: 'pouso' })
        await expect(page.locator('[data-fio][data-chuva]')).toHaveCount(1)
        await esperarGolpe(page)
        await expect(page.locator('[data-fio][data-chuva]')).toHaveCount(0)
        const amostras = await ler()
        const gotas = (chovendo: boolean) =>
          Math.max(...amostras.flatMap(({ marca, pintadas }) => ((marca !== null) === chovendo ? [pintadas] : [])))
        expect(gotas(true) - gotas(false), 'gotas a mais na tela').toBeGreaterThanOrEqual(30)
        expect((await marcas(page)).reacoes, 'soltar é uma ação só').toBe(antes.reacoes + 1)
      })

      test(`X17 ${tela}, ${modo}: segurar qualquer um deles põe o bloco sobre as mãos dele, na hora`, async ({
        page,
      }) => {
        test.slow()
        await abrir(page)
        for (const dende of [...(tela === '1440×900' ? [MENU] : []), ...DENDES]) {
          if ('peca' in dende) await rolarAte(page, dende.peca, dende.acima)
          await expect(page.locator(dende.botao), dende.nome).toBeInViewport()
          const antes = await marcas(page)
          const dedo = await criarDedo(page, modo, dende.botao)
          await dedo.encostar()
          for (const lado of [5, 11]) {
            const visto = await verCarga(page, lado)
            expect(visto?.lado ?? 0, dende.nome).toBeGreaterThanOrEqual(lado)
            expect(visto?.maos, `${dende.nome}, mãos`).toBe(maosErguidas().length)
            expect(visto?.cheias, `${dende.nome}, bloco`).toBeGreaterThanOrEqual(lado * lado)
          }
          await dedo.soltar()
          await expect(page.locator(carga), dende.nome).toHaveCount(0)
          await expect.poll(async () => (await marcas(page)).reacoes, dende.nome).toBeGreaterThan(antes.reacoes)
          await esperarGolpe(page)
        }
      })

      test(`X17 ${tela}, ${modo}: carga cancelada não dispara`, async ({ page }) => {
        await abrir(page)
        const { botao } = DENDES[0]
        await expect.poll(async () => (await marcas(page)).golpe).toBeGreaterThan(0)
        const antes = await marcas(page)
        const dedo = await criarDedo(page, modo, botao)
        const desistir = {
          esc: () => page.keyboard.press('Escape'),
          arrasto: () => dedo.arrastar(9),
          interrompido: () => dedo.cancelar(),
        }
        const jeitos =
          modo === 'toque'
            ? (['arrasto', 'interrompido'] as const)
            : modo === 'mouse'
              ? (['esc', 'arrasto'] as const)
              : (['esc'] as const)
        for (const jeito of jeitos) {
          await dedo.encostar()
          await expect(page.locator(carga), jeito).toHaveCount(1)
          await desistir[jeito]()
          await expect(page.locator(carga), jeito).toHaveCount(0)
          if (jeito !== 'interrompido') await dedo.soltar()
          await page.waitForTimeout(300)
          expect((await marcas(page)).reacoes, jeito).toBe(antes.reacoes)
        }
        await tocar(page, modo, botao, 1)
        await expect.poll(async () => (await marcas(page)).reacoes, 'o toque seguinte vale').toBe(antes.reacoes + 1)
      })
    }

    test(`X17 ${tela}: nada deixa o bloco preso nem come um clique de verdade`, async ({ page }) => {
      await abrir(page)
      const { botao } = DENDES[0]
      await expect.poll(async () => (await marcas(page)).golpe).toBeGreaterThan(0)
      const pergunta = page.locator('.sinapse-pergunta').first()
      const clicarNaPergunta = () => pergunta.locator('summary').evaluate((el) => (el as HTMLElement).click())
      const espaco = await criarDedo(page, 'teclado', botao)
      const bloco = page.locator(carga)

      await espaco.encostar()
      await expect(bloco, 'o mouse que passa não cancela a barra de espaço').toHaveCount(1)
      await page.mouse.move(20, 400)
      await page.mouse.move(60, 420)
      await expect(bloco).toHaveAttribute('data-lado', '13')
      const antes = await marcas(page)
      await page.keyboard.press('Enter')
      await expect(bloco, 'Enter no meio').toHaveCount(0)
      await espaco.soltar()
      await page.waitForTimeout(300)
      expect((await marcas(page)).reacoes, 'e nenhum dos dois vira toque').toBe(antes.reacoes)

      await espaco.encostar()
      await expect(bloco).toHaveCount(1)
      await clicarNaPergunta()
      await expect(bloco, 'um clique em outro lugar').toHaveCount(0)
      await expect(pergunta, 'vale na primeira vez').toHaveJSProperty('open', true)
      await espaco.soltar()

      await espaco.encostar()
      await expect(bloco).toHaveCount(1)
      const { width, height } = page.viewportSize() ?? { width: 0, height: 0 }
      await page.setViewportSize({ width: width - 40, height })
      await expect(bloco, 'a janela muda de tamanho').toHaveCount(0)
      await espaco.soltar()
      await page.setViewportSize({ width, height })

      const mouse = await criarDedo(page, 'mouse', botao)
      await mouse.encostar()
      await expect(bloco).toHaveCount(1)
      await page.evaluate(() =>
        document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })),
      )
      await expect(bloco, 'Esc com o foco fora do botão, como no Safari').toHaveCount(0)
      await mouse.soltar()
      await clicarNaPergunta()
      await expect(pergunta, 'o clique seguinte vale').toHaveJSProperty('open', false)
    })

    test(`X17 ${tela}: Enter que fica apertado é um toque só`, async ({ page }) => {
      await abrir(page)
      await expect.poll(async () => (await marcas(page)).golpe).toBeGreaterThan(0)
      const antes = await marcas(page)
      await page.locator(DENDES[0].botao).focus()
      for (let i = 0; i < 12; i++) await page.keyboard.down('Enter')
      await page.keyboard.up('Enter')
      await page.waitForTimeout(300)
      expect((await marcas(page)).reacoes).toBe(antes.reacoes + 1)
      await page.keyboard.press('Enter')
      await expect.poll(async () => (await marcas(page)).reacoes, 'o toque seguinte vale').toBe(antes.reacoes + 2)
    })

    test(`X17 ${tela}: cinco toques acendem os sete neurônios, um de cada vez`, async ({ page }) => {
      await abrir(page)
      await expect.poll(async () => (await marcas(page)).golpe).toBeGreaterThan(0)
      await page.evaluate(() => {
        const mundo = document.querySelector<HTMLElement>('.sinapse-fundo')
        const quando: number[] = []
        if (!mundo) return
        new MutationObserver(() => {
          if (mundo.dataset.acesos) quando.push(performance.now())
          mundo.dataset.quando = quando.join()
        }).observe(mundo, { attributeFilter: ['data-acesos'] })
      })
      await esperarMundo(page)
      const ler = await gravarTela(page, '.sinapse-fundo', 'data-acesos')
      await tocar(page, modos[0], DENDES[0].botao, 5)
      await expect.poll(async () => (await marcas(page)).ato).toBe('comemorar')
      await expect(page.locator('.sinapse-fundo')).toHaveAttribute('data-acesos', '7')
      await expect(page.locator('.sinapse-fundo'), 'e apagam').not.toHaveAttribute('data-acesos')
      const quando = (await page.locator('.sinapse-fundo').getAttribute('data-quando'))?.split(',').map(Number) ?? []
      expect(quando).toHaveLength(7)
      for (const espera of quando.slice(1).map((ms, i) => ms - (quando[i] ?? 0)))
        expect(espera, 'de um clarão ao outro').toBeGreaterThanOrEqual(334)
      const amostras = await ler()
      const brilho = (vez: string | null) =>
        Math.max(...amostras.flatMap((amostra) => (amostra.marca === vez ? [amostra.brilho] : [])))
      for (const vez of ['1', '2', '3', '4', '5', '6', '7'])
        expect(brilho(vez), `o fundo mais claro com ${vez}`).toBeGreaterThan(brilho(null) * 1.005)
    })

    test(`X17 ${tela}: um minuto sem ação e todos dormem, sem pedir quadro; qualquer ação acorda`, async ({ page }) => {
      await page.clock.install()
      await abrir(page)
      await page.evaluate(() => {
        const janela = window as unknown as { quadros: number }
        janela.quadros = 0
        const pedir = window.requestAnimationFrame
        window.requestAnimationFrame = (aoQuadro) => {
          janela.quadros++
          return pedir.call(window, aoQuadro)
        }
      })
      const quadrosEm = async (ms: number) => {
        const antes = await page.evaluate(() => (window as unknown as { quadros: number }).quadros)
        await page.clock.runFor(ms)
        return (await page.evaluate(() => (window as unknown as { quadros: number }).quadros)) - antes
      }
      const raiz = page.locator('.sinapse-invol')
      const desenho = () =>
        page.locator('.sinapse-pouso canvas').evaluate((el) => (el as HTMLCanvasElement).toDataURL().length)
      for (const acordar of [
        () => page.mouse.move(40, 300),
        () => page.keyboard.press('Shift'),
        () => page.evaluate(() => scrollBy({ top: 1, behavior: 'instant' })),
        // Um leitor de tela clica sem ponteiro nem tecla.
        () => page.locator(DENDES[0].botao).evaluate((el) => (el as HTMLElement).click()),
      ]) {
        await page.clock.fastForward(57_000)
        await expect(raiz).not.toHaveAttribute('data-sono')
        expect(await quadrosEm(1000), 'acordados').toBeGreaterThan(2)
        await page.clock.fastForward(4000)
        await expect(raiz).toHaveAttribute('data-sono', 'true')
        await page.clock.runFor(3000)
        expect(await quadrosEm(2000), 'quadros em 2 s de sono').toBe(0)
        const dormindo = await desenho()
        await acordar()
        await expect(raiz).not.toHaveAttribute('data-sono')
        expect(await quadrosEm(100), 'acordaram em até 100 ms').toBeGreaterThan(0)
        expect(await desenho(), 'o desenho mudou').not.toBe(dormindo)
      }
    })
  })
}

test('X17: depois de descansar, o laranja do topo abre a planta, e a guarda', async ({ browser }) => {
  const contexto = await browser.newContext(DESKTOP)
  const page = await contexto.newPage()
  await page.clock.install()
  await abrir(page)
  const ler = await gravarTela(page, '.sinapse-pouso canvas')
  await page.clock.runFor(35_000)
  // Menos azul que o papel da planta: só o fio de aço da marreta.
  const aberta = (await ler()).map(({ azuis }) => azuis > 100)
  const primeira = aberta.indexOf(true)
  expect(primeira * 66, 'só depois de trabalhar e descansar 8 s').toBeGreaterThan(8000)
  expect(aberta.indexOf(false, primeira) - primeira, 'aberta por mais de 1 s').toBeGreaterThan(15)
  await contexto.close()
})

test('X17: com menos movimento, os toques contam na memória, e nada cresce, chove nem dorme', async ({ browser }) => {
  const contexto = await browser.newContext({ ...DESKTOP, reducedMotion: 'reduce' })
  const page = await contexto.newPage()
  await page.clock.install()
  await abrir(page)
  const antes = await marcas(page)
  const { botao } = DENDES[0]
  const dedo = await criarDedo(page, 'mouse', botao)
  await dedo.encostar()
  await page.clock.runFor(1500)
  await expect(page.locator(carga)).toHaveCount(0)
  await dedo.soltar()
  await expect.poll(async () => (await marcas(page)).reacoes).toBe(antes.reacoes + 1)
  await tocar(page, 'mouse', botao, 4)
  await expect.poll(async () => (await marcas(page)).reacoes).toBe(antes.reacoes + 5)
  await expect(page.locator('.sinapse-fundo')).not.toHaveAttribute('data-acesos')
  await page.clock.fastForward(70_000)
  await expect(page.locator('.sinapse-invol')).not.toHaveAttribute('data-sono')
  await contexto.close()
})
