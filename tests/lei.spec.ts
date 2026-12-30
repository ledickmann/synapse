// X10: toda ação tem um Dendê. As contas primeiro; a página, no fim.
import { expect, test, type Locator, type Page } from '@playwright/test'
import { ATOS } from '../componentes/mascote/atos.ts'
import {
  atoDe,
  escolherQuem,
  LEI,
  lerAcao,
  OFICIO,
  VALORES,
  type Acao,
  type TipoAcao,
} from '../componentes/mascote/lei.ts'
import { IDS_DENDE } from '../componentes/mascote/rede.ts'
import { focoDaEscrita } from '../componentes/memoria/foco.ts'
import { campoDe, type CampoMemoria } from '../componentes/memoria/mapa.ts'
import { criarMemoria } from '../componentes/memoria/memoria.ts'
import { deBytes, gravarAcao, type EstadoDaPagina } from '../componentes/memoria/pagina.ts'
import { CELULAR, DESKTOP, esperarEntrada, esperarRevelar, ligar } from './comum.ts'
import { lerPlaca } from './placa.ts'

const TIPOS = Object.keys(LEI) as TipoAcao[]
const acao = (texto: string): Acao => {
  const lida = lerAcao(texto)
  if (!lida) throw new Error(`Ação desconhecida: ${texto}`)
  return lida
}

const PAGINA: EstadoDaPagina = {
  ligada: true,
  bastidores: false,
  secao: 0,
  trabalhosAbertos: 0,
  filtroTrabalhos: 0,
  perguntasAbertas: 0,
  filtroPerguntas: 0,
  assunto: 0,
  formato: 0,
}

test.describe('X10: a lei da reação (componentes/mascote/lei.ts)', () => {
  test('X10: cada ação tem quem reaja e um ato que existe', () => {
    for (const tipo of TIPOS) {
      const { quem, ato } = LEI[tipo]
      for (const cada of ato === 'oficio' ? Object.values(OFICIO) : [ato])
        expect(Object.keys(ATOS), tipo).toContain(cada)
      expect([...IDS_DENDE, 'mais-perto', 'ele-mesmo'], tipo).toContain(quem)
    }
  })

  test('X10: só o que está na tabela é lido', () => {
    for (const tipo of TIPOS) {
      const valores: readonly string[] | null = VALORES[tipo]
      if (!valores) expect(lerAcao(tipo)).toEqual({ tipo, indice: 0 })
      else valores.forEach((valor, indice) => expect(lerAcao(`${tipo}:${valor}`)).toEqual({ tipo, indice }))
      expect(lerAcao(valores ? tipo : `${tipo}:0`), tipo).toBeNull()
    }
    for (const texto of [
      '',
      'rede',
      'chip:8',
      'chip:-1',
      'chip:5:1',
      'pergunta:',
      'constructor',
      '__proto__',
      'secao:lua',
    ])
      expect(lerAcao(texto), texto).toBeNull()
  })

  test('X10: reage o da tabela; sem ele na tela, o mais perto; sem ninguém, o que voa', () => {
    const azul = { id: 'operador', x: 100, y: 500 } as const
    const rosa = { id: 'leitor', x: 900, y: 300 } as const
    const voador = { id: 'voador', x: 890, y: 290 } as const
    const alvo = { x: 880, y: 280 }
    const quem = (texto: string, naTela: Parameters<typeof escolherQuem>[2]) => escolherQuem(acao(texto), alvo, naTela)
    expect(quem('acender', [rosa, azul, voador])).toBe('operador')
    expect(quem('acender', [rosa, voador])).toBe('leitor')
    expect(quem('ponto', [azul, rosa, voador]), 'o que voa mora no fundo: não concorre').toBe('leitor')
    expect(quem('dende:operador', [azul, rosa])).toBe('operador')
    expect(quem('dende:voador', [azul, voador])).toBe('voador')
    expect(quem('pergunta:3', [])).toBe('voador')
    expect(quem('pergunta:3', [voador])).toBe('voador')

    expect(atoDe(acao('acender'), 'operador')).toBe('bater')
    expect(atoDe(acao('acender'), 'leitor'), 'quem substitui lança a marreta').toBe('lancar')
    expect(atoDe(acao('whatsapp'), 'leitor')).toBe('arremessar')
    expect(atoDe(acao('whatsapp'), 'voador')).toBe('lancar')
    expect(atoDe(acao('dende:voador'), 'voador')).toBe('assustar')
    expect(atoDe(acao('repetir:leitor'), 'leitor'), 'dois toques: o ofício de cada um').toBe('erguer')
    expect(atoDe(acao('repetir:leitor'), 'operador')).toBe('lancar')
    expect(atoDe(acao('carga:voador'), 'voador')).toBe('arremessar')
  })

  test('X10: a memória muda como a lei diz: só o campo da ação, e as contas de cliques e ações', () => {
    const CAMPO: Partial<Record<TipoAcao, CampoMemoria>> = {
      secao: 'secao',
      bastidores: 'estado',
      detalhes: 'trabalhos',
      'filtro-trabalhos': 'filtros',
      pergunta: 'perguntas',
      'filtro-perguntas': 'filtros',
      assunto: 'contato',
      formato: 'contato',
    }
    for (const tipo of TIPOS) {
      const valores: readonly string[] | null = VALORES[tipo]
      for (let indice = 0; indice < (valores?.length ?? 1); indice++) {
        const memoria = criarMemoria()
        gravarAcao(memoria, acao('ligar'), PAGINA, false)
        const escritas = gravarAcao(memoria, { tipo, indice }, PAGINA, true)
        const mudaram = [...new Set(escritas.map(({ endereco }) => campoDe(endereco)))]
        const campo = CAMPO[tipo]
        // O primeiro valor da lista é o que já estava lá: escolher de novo não muda nada.
        const muda = campo && (indice > 0 || !['secao', 'filtros', 'contato'].includes(campo)) ? [campo] : []
        expect(mudaram.sort(), `${tipo}:${indice}`).toEqual(['acoes', 'cliques', ...muda].sort())
      }
    }
  })

  test('X10: os bytes da página, um a um', () => {
    const memoria = criarMemoria()
    const pagina = { ...PAGINA, trabalhosAbertos: 0b111, perguntasAbertas: 0b1_0000_0001 }
    expect(gravarAcao(memoria, acao('ligar'), { ...PAGINA, ligada: false }, false).map(({ depois }) => depois)).toEqual(
      [1, 1],
    )
    gravarAcao(memoria, acao('pergunta:3'), pagina, true)
    expect(Array.from(memoria.lerCampo('perguntas')), 'a 9ª pergunta fica no segundo byte').toEqual([0b1001, 1])
    gravarAcao(memoria, acao('filtro-perguntas:tecnico'), pagina, true)
    expect(Array.from(memoria.lerCampo('perguntas')), 'filtrar fecha todas').toEqual([0, 0])
    expect(memoria.ler(0x400d)).toBe(0x03)
    gravarAcao(memoria, acao('filtro-trabalhos:sistema'), { ...pagina, filtroPerguntas: 3 }, true)
    expect(memoria.ler(0x400d)).toBe(0x23)
    expect(memoria.ler(0x400c).toString(2).replaceAll('0', ''), 'só o trabalho que ficou continua aberto').toBe('1')
    gravarAcao(memoria, acao('formato:distancia'), { ...pagina, assunto: 1 }, true)
    expect(memoria.ler(0x4037)).toBe(0x12)
    gravarAcao(memoria, acao('bastidores'), pagina, true)
    expect(memoria.ler(0x4004)).toBe(0b11)

    expect(deBytes(memoria.lerCampo('cliques'))).toBe(5)
    expect(deBytes(memoria.lerCampo('acoes'))).toBe(6)
    memoria.escrever({ cliques: Uint8Array.of(0xff, 0xff), acoes: Uint8Array.of(0xff, 0, 0, 0) })
    gravarAcao(memoria, acao('ponto'), pagina, true)
    expect(Array.from(memoria.lerCampo('cliques')), 'dá a volta').toEqual([0, 0])
    expect(Array.from(memoria.lerCampo('acoes')), 'o vai um passa ao byte seguinte').toEqual([0, 1, 0, 0])
  })

  test('X10: a placa destaca o que a pessoa mudou, não a rolagem nem o play', () => {
    const memoria = criarMemoria()
    const destaque = (texto: string, antes = PAGINA) => focoDaEscrita(gravarAcao(memoria, acao(texto), antes, true))
    expect(destaque('ligar', { ...PAGINA, ligada: false })).toBeNull()
    expect(destaque('secao:quem')).toBeNull()
    expect(destaque('ponto', { ...PAGINA, secao: 3 })).toBeNull()
    expect(destaque('bastidores', { ...PAGINA, secao: 3 })).toMatchObject({ endereco: 0x4004, modo: 'escrita' })
    expect(destaque('detalhes:1', { ...PAGINA, secao: 3, bastidores: true })).toMatchObject({ endereco: 0x400c })
  })
})

/* ---------- Na página ---------- */

const INTERATIVOS = '.sinapse-invol :is(a, button, summary)'
/** Onde cada Dendê está na página. O que voa fica de fora: ele só vem quando não há outro. */
const LUGARES = {
  pouso: '.sinapse-pouso-btn',
  passeio: '.sinapse-passeio-btn',
  operador: '.sinapse-operador-canvas',
  trabalhos: '.sinapse-trabalhos-mascote-btn',
  leitor: '.sinapse-ram-mascote-btn',
  perguntas: '.sinapse-balancim-btn',
  aceno: '.sinapse-aceno-btn',
} as const

type Registro = Record<'reacoes' | 'quem' | 'ato' | 'alvo' | 'golpe', string> & {
  readonly quandoMs: number
  /** Quantos pixels acesos dos canvas dos Dendês há a até 6 px do alvo. */
  readonly acesos: number
}

/** Abre a página ligada, sem deixar nenhum link sair dela, e anota cada mudança das marcas da lei. */
async function abrirVigiada(page: Page): Promise<void> {
  await page.goto('/')
  await esperarEntrada(page)
  await ligar(page)
  await page.evaluate(() => {
    const raiz = document.querySelector<HTMLElement>('.sinapse-invol')
    const diario: unknown[] = []
    const cliques: number[] = []
    Object.assign(window, { __lei: { diario, cliques } })
    if (!raiz) return
    const acesosEm = (alvo: string) => {
      const [x = 0, y = 0] = alvo.split(',').map(Number)
      return Array.from(document.querySelectorAll<HTMLCanvasElement>('.sinapse-voo:not([hidden])'), (tela) => {
        const { left, top, width } = tela.getBoundingClientRect()
        const k = width / tela.width
        const [cx, cy, lado] = [Math.floor((x - left - 6) / k), Math.floor((y - top - 6) / k), Math.ceil(12 / k)]
        const pixels = tela.getContext('2d')?.getImageData(cx, cy, lado, lado).data ?? []
        return pixels.filter((valor, i) => i % 4 === 3 && valor > 0).length
      }).reduce((soma, n) => soma + n, 0)
    }
    new MutationObserver(() => {
      const { reacoes = '', quem = '', ato = '', alvo = '', golpe = '' } = raiz.dataset
      diario.push({ reacoes, quem, ato, alvo, golpe, quandoMs: performance.now(), acesos: acesosEm(alvo) })
    }).observe(raiz, { attributes: true, attributeFilter: ['data-reacoes', 'data-golpe'] })
    addEventListener('click', () => cliques.push(performance.now()), { capture: true })
    addEventListener('click', (evento) => {
      if (evento.target instanceof Element && evento.target.closest('a')) evento.preventDefault()
    })
  })
}

const lerMarca = (page: Page, marca: string) =>
  page.locator('.sinapse-invol').evaluate((raiz, nome) => Number(raiz.dataset[nome] ?? 0), marca)

/** Quem está à vista. `folga` conta também quem está a esses pixels da borda da janela. */
const naTela = (page: Page, folga = 0) =>
  page.evaluate(
    ([lugares, sobra]) =>
      Object.entries(lugares).flatMap(([id, seletor]) => {
        const caixa = document.querySelector(seletor)?.getBoundingClientRect()
        if (!caixa || caixa.width === 0) return []
        const [x, y] = [(caixa.left + caixa.right) / 2, (caixa.top + caixa.bottom) / 2]
        const dentro = x >= -sobra && x <= innerWidth + sobra && y >= -sobra && y <= innerHeight + sobra
        return dentro ? [{ id, x, y }] : []
      }),
    [LUGARES, folga] as const,
  )

const balancimAVista = (page: Page) =>
  page.locator('.sinapse-balancim canvas').evaluate((el) => {
    const { top, bottom } = el.getBoundingClientRect()
    return bottom > 0 && top < innerHeight
  })

/** Aciona e devolve a reação: quem, o quê, onde e quanto demorou. */
async function reagirA(page: Page, acionar: () => Promise<void>) {
  const antes = await lerMarca(page, 'reacoes')
  await acionar()
  await expect.poll(() => lerMarca(page, 'reacoes')).toBeGreaterThan(antes)
  const seq = await lerMarca(page, 'reacoes')
  await expect.poll(() => lerMarca(page, 'golpe'), { intervals: [50] }).toBeGreaterThanOrEqual(seq)
  return page.evaluate((qual) => {
    const { diario, cliques } = (window as unknown as { __lei: { diario: Registro[]; cliques: number[] } }).__lei
    const comeco = diario.find(({ reacoes }) => reacoes === String(qual))
    const golpe = diario.find((marca) => Number(marca.golpe) >= qual)
    const clique = cliques.at(-1) ?? 0
    return {
      quem: comeco?.quem ?? '',
      ato: comeco?.ato ?? '',
      alvo: (comeco?.alvo ?? '').split(',').map(Number),
      comecouMs: (comeco?.quandoMs ?? Infinity) - clique,
      golpeMs: (golpe?.quandoMs ?? Infinity) - clique,
      acesos: golpe?.acesos ?? 0,
    }
  }, seq)
}

const centralizar = async (alvo: Locator) => {
  await alvo.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await alvo.page().evaluate(() => new Promise((seguir) => requestAnimationFrame(() => requestAnimationFrame(seguir))))
}

for (const [tela, opcoes] of [
  ['390×844', CELULAR],
  ['1440×900', DESKTOP],
] as const) {
  test.describe(`A lei na página (${tela})`, () => {
    test.use(opcoes)

    test(`X10 ${tela}: nenhum elemento interativo sem lei`, async ({ page }) => {
      const semLei = () =>
        page.locator(INTERATIVOS).evaluateAll((els) => els.map((el) => [el.getAttribute('data-acao'), el.outerHTML]))
      await page.goto('/')
      await esperarEntrada(page)
      for (const modo of ['calmo', 'ligado']) {
        if (modo === 'ligado') await ligar(page)
        const burger = page.locator('.sinapse-burger')
        if (await burger.isVisible()) await burger.click()
        const lidos = await semLei()
        expect(lidos.length).toBeGreaterThan(40)
        for (const [texto, html] of lidos)
          expect(lerAcao(texto ?? ''), `${modo}: ${html?.slice(0, 120)}`).not.toBeNull()
        if (await burger.isVisible()) await burger.click()
      }
    })

    test(`X10 ${tela}: cada um deles reage, pelo teclado e no prazo`, async ({ page }) => {
      test.setTimeout(240_000)
      await abrirVigiada(page)
      const visiveis = await page.locator(INTERATIVOS).evaluateAll((els) =>
        els.flatMap((el, i) => {
          const acao = el.getAttribute('data-acao') ?? ''
          // Filtrar tira itens da página, e rever a abertura recomeça o mundo: ficam para o fim.
          const depois = /^filtro/.test(acao) || el.matches('.sinapse-rodape-botao, .sinapse-burger')
          const fora = acao === 'ligar' || !el.checkVisibility()
          el.setAttribute('data-teste', String(i))
          return fora ? [] : [{ i, acao, depois }]
        }),
      )
      expect(visiveis.length).toBeGreaterThan(35)
      const atrasos: string[] = []
      const fila = [...visiveis.filter(({ depois }) => !depois), ...visiveis.filter(({ depois }) => depois)]
      for (const { i, acao: texto } of fila) {
        const alvo = page.locator(`[data-teste="${i}"]`)
        if ((await alvo.count()) === 0) continue
        await centralizar(alvo)
        await alvo.focus()
        // Antes de acionar: a resposta que se abre empurra a página, e com ela quem estava à vista.
        const presentes = await naTela(page)
        const aceitos: string[] = (await naTela(page, 12)).map(({ id }) => id)
        if (presentes.length === 0) aceitos.push('voador')
        // O balancim percorre a lista inteira: ele atende mesmo partindo de fora da tela.
        if (/pergunta/.test(texto) && (await balancimAVista(page))) aceitos.splice(0, Infinity, 'perguntas')
        const { quem, ato, comecouMs, golpeMs } = await reagirA(page, () => page.keyboard.press('Enter'))
        expect(aceitos, texto).toContain(quem)
        expect(ato, `${texto}, por ${quem}`).toBe(atoDe(acao(texto), quem as Parameters<typeof atoDe>[1]))
        const prazo = quem === 'leitor' ? 1200 : 600
        if (comecouMs > 100 || golpeMs > prazo) atrasos.push(`${texto}: ${comecouMs | 0} e ${golpeMs | 0} ms`)
      }
      // A máquina que roda os testes engasga de vez em quando; um atraso de verdade se repete.
      expect(atrasos.length, atrasos.join('; ')).toBeLessThanOrEqual(Math.ceil(fila.length * 0.05))
    })

    test(`X10 ${tela}: um ponto vazio chama o Dendê mais perto, em cada seção`, async ({ page }) => {
      test.slow()
      await abrirVigiada(page)
      for (const secao of ['topo', 'servicos', 'trabalhos', 'quem', 'perguntas', 'contato']) {
        await page
          .locator(`#${secao}`)
          .evaluate((el) => scrollTo({ top: el.getBoundingClientRect().top + scrollY - 40, behavior: 'instant' }))
        await page.waitForTimeout(300)
        const vazio = await page.evaluate((id) => {
          const dendes = Array.from(document.querySelectorAll('canvas[data-mascote], .sinapse-dende-btn'), (el) =>
            el.matches('.sinapse-obra') ? null : el.getBoundingClientRect(),
          )
          for (let y = 120; y < innerHeight - 40; y += 14) {
            for (let x = innerWidth - 12; x > 12; x -= 14) {
              const sob = document.elementFromPoint(x, y)
              const noDende = dendes.some(
                (r) => r && x > r.left - 8 && x < r.right + 8 && y > r.top - 8 && y < r.bottom + 8,
              )
              if (sob?.closest(`#${id}`) && !sob.closest('[data-acao]') && !noDende) return { x, y }
            }
          }
          return null
        }, secao)
        if (!vazio) throw new Error(`sem ponto vazio em ${secao}`)
        const presentes = await naTela(page)
        const { quem, ato, alvo, golpeMs, acesos } = await reagirA(page, () => page.mouse.click(vazio.x, vazio.y))
        // O que voa atrás pode estar no ponto tocado, à vista: aí é ele quem leva o susto.
        if (quem === 'voador' && ato === 'assustar') continue
        expect(acesos, `${secao}: golpe desenhado no alvo`).toBeGreaterThan(8)
        expect(ato, secao).toBe('lancar')
        expect(Math.hypot((alvo[0] ?? 0) - vazio.x, (alvo[1] ?? 0) - vazio.y), secao).toBeLessThanOrEqual(2)
        const longe = ({ x, y }: { x: number; y: number }) => Math.hypot(x - vazio.x, y - vazio.y)
        const perto = [...presentes].sort((a, b) => longe(a) - longe(b))
        // O do menu passeia: com dois quase à mesma distância, vale qualquer um.
        const aceitos = perto.filter((dende) => longe(dende) - longe(perto[0] ?? dende) < 30).map(({ id }) => id)
        expect(aceitos.length > 0 ? aceitos : ['voador'], secao).toContain(quem)
        expect(golpeMs, secao).toBeLessThanOrEqual(600)
      }
    })

    test(`X10 ${tela}: a memória guarda o que está aberto, filtrado e escolhido`, async ({ page }) => {
      test.slow()
      await page.goto('/')
      await esperarEntrada(page)
      // Abrir e filtrar mudam a altura da página por alguns quadros: um clique no meio disso cairia ao lado.
      const tocar = async (seletor: string) => {
        await esperarRevelar(page)
        await page.locator(seletor).click()
      }
      // Aberta ainda no calmo: ao ligar, a memória lê a página como ela está.
      await tocar('[data-acao="pergunta:8"]')
      await ligar(page)
      await tocar('[data-acao="pergunta:1"]')
      await tocar('[data-acao="detalhes:0"]')
      await tocar('[data-acao="detalhes:2"]')
      await tocar('[data-acao="filtro-trabalhos:sistema"]')
      await tocar('.sinapse-montador-chip[data-acao="assunto:sistema"]')
      await tocar('.sinapse-montador-chip[data-acao="formato:distancia"]')
      await tocar('[data-acao="bastidores"]')
      // As etiquetas técnicas empurram a página, e o ponteiro parado acabaria sobre a linha direta.
      await page.mouse.move(2, 400)
      await expect(page.locator('.sinapse-ram-endereco')).toHaveAttribute('data-endereco', '0x4004')
      await expect(page.locator('.sinapse-ram-legenda')).toHaveAttribute('data-legenda', 'chip 4 recebeu 03')
      const bytes = await lerPlaca(page)
      const aberto = await page
        .locator('.sinapse-trabalho-detalhes-bloco')
        .evaluateAll((els) =>
          els.map((el) => [el.querySelector('summary')?.getAttribute('data-acao'), (el as HTMLDetailsElement).open]),
        )
      expect(aberto, 'só o trabalho filtrado ficou').toEqual([['detalhes:2', true]])
      expect(bytes[0x04], 'ligada e com os bastidores').toBe(0b11)
      expect(bytes[0x05], 'Quem faz').toBe(3)
      expect(bytes[0x0c], 'detalhes do trabalho 2').toBe(0b100)
      expect(bytes[0x0d], 'filtro Sistema em Trabalhos, Todas em Perguntas').toBe(0x20)
      expect([bytes[0x0e], bytes[0x0f]], 'perguntas 1 e 8').toEqual([0b10, 1])
      expect(bytes[0x37], 'Sistema, à distância').toBe(0x12)
      const cliques = (bytes[0x06] ?? 0) + (bytes[0x07] ?? 0) * 256
      expect(cliques, 'a tecla e os sete toques, pelo menos').toBeGreaterThanOrEqual(8)
      expect((bytes[0x08] ?? 0) + (bytes[0x09] ?? 0) * 256).toBeGreaterThanOrEqual(cliques)
    })

    test(`X10 ${tela}: com menos movimento, a ação conta e nada voa`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await abrirVigiada(page)
      const demoras: number[] = []
      for (let i = 0; i < 3; i++) {
        const { quem, golpeMs } = await reagirA(page, () => page.locator('[data-acao="letra:0"]').click())
        expect(quem).toBe('pouso')
        demoras.push(golpeMs)
      }
      // A máquina que roda os testes engasga de vez em quando; um atraso de verdade se repete.
      expect(demoras.sort((a, b) => a - b)[1], demoras.join('; ')).toBeLessThan(100)
      await expect(page.locator(':is(.sinapse-voo, .sinapse-visita):not([hidden])')).toHaveCount(0)
    })
  })
}

test.describe('A lei no celular', () => {
  test.use(CELULAR)

  test('X10: sem ninguém à vista, o que voa entra pela borda, lança e some em até 1,2 s', async ({ page }) => {
    await abrirVigiada(page)
    await centralizar(page.locator('.sinapse-sobre-trajetoria'))
    expect(await naTela(page)).toEqual([])
    for (const [x, borda] of [
      [90, 'direita'],
      [300, 'esquerda'],
    ] as const) {
      await page.evaluate(() => {
        const visto: { esquerda: number; direita: number; quandoMs: number }[] = []
        Object.assign(window, { __visita: visto })
        const olhar = () => {
          const caixa = document.querySelector('.sinapse-visita:not([hidden])')?.getBoundingClientRect()
          if (caixa) visto.push({ esquerda: caixa.left, direita: caixa.right, quandoMs: performance.now() })
          requestAnimationFrame(olhar)
        }
        olhar()
      })
      const { quem, ato, golpeMs } = await reagirA(page, () => page.touchscreen.tap(x, 400))
      expect([quem, ato]).toEqual(['voador', 'lancar'])
      expect(golpeMs).toBeLessThanOrEqual(600)
      await page.waitForTimeout(1300)
      const visto = await page.evaluate(
        () => (window as unknown as { __visita: { esquerda: number; direita: number; quandoMs: number }[] }).__visita,
      )
      expect(visto.length).toBeGreaterThan(5)
      for (const { esquerda, direita } of visto)
        expect(borda === 'direita' ? direita > 390 && esquerda > 270 : esquerda < 0 && direita < 120, borda).toBe(true)
      expect((visto.at(-1)?.quandoMs ?? Infinity) - (visto[0]?.quandoMs ?? 0)).toBeLessThanOrEqual(1200)
    }
  })

  test('X10: na gaveta do menu, cada item também reage', async ({ page }) => {
    await abrirVigiada(page)
    const itens = page.locator('.sinapse-gaveta-mobile [data-acao]')
    for (let i = 0; i < 6; i++) {
      await page.locator('.sinapse-burger').click()
      if (i >= (await itens.count())) break
      const { golpeMs } = await reagirA(page, () => itens.nth(i).click())
      expect(golpeMs).toBeLessThanOrEqual(600)
    }
  })
})

test('X10: o link do WhatsApp abre na hora, e a lei não segura a navegação', async ({ page }) => {
  await page.route('https://wa.me/**', (rota) => rota.fulfill({ contentType: 'text/html', body: '<p>conversa</p>' }))
  await page.goto('/')
  await esperarEntrada(page)
  await ligar(page)
  const custoMs = await page.evaluate(
    () =>
      new Promise<number>((pronto) => {
        let comeco = 0
        addEventListener('click', () => (comeco = performance.now()), { capture: true, once: true })
        addEventListener(
          'click',
          (evento) => {
            const barrou = evento.defaultPrevented
            evento.preventDefault()
            pronto(barrou ? Infinity : performance.now() - comeco)
          },
          { once: true },
        )
        document.querySelector<HTMLElement>('[data-testid="whatsapp-hero"]')?.click()
      }),
  )
  expect(custoMs, 'tempo gasto no clique').toBeLessThan(50)
  await page.locator('[data-testid="whatsapp-hero"]').click()
  await page.waitForURL('https://wa.me/**', { timeout: 3000 })
})

test('X10: o que voa some da tela quando acaba', async ({ page }) => {
  await page.goto('/')
  await ligar(page)
  await expect.poll(() => lerMarca(page, 'golpe')).toBe(1)
  // O que se vê, e não só o atributo `hidden`: uma regra de estilo pode anulá-lo.
  const noAr = page.locator('.sinapse-voos canvas:visible')
  await expect(noAr, 'antes').toHaveCount(0)
  await page.locator('.sinapse-pouso-btn').click()
  await expect(noAr, 'os bits').toHaveCount(1)
  await expect(noAr, 'depois dos bits').toHaveCount(0)
  await page.mouse.click(1200, 640)
  await expect(noAr.first(), 'a marreta').toBeVisible()
  await expect(noAr, 'depois da marreta').toHaveCount(0)
})

test('X10: rolar no meio de um voo não o tira do lugar da página', async ({ page }) => {
  await page.goto('/')
  await ligar(page)
  const voo = page.locator('.sinapse-voo:not([hidden])')
  await expect(voo).toHaveCount(0)
  // Dentro da página e antes do clique: o voo dura menos de um segundo, e um pedido do teste pode chegar depois dele.
  const subiu = page.evaluate(
    () =>
      new Promise<number>((pronto) => {
        const olhar = () => {
          const noAr = document.querySelector('.sinapse-voo:not([hidden])')
          if (!noAr) return void requestAnimationFrame(olhar)
          const antes = noAr.getBoundingClientRect().top
          scrollTo({ top: 120, behavior: 'instant' })
          pronto(antes - noAr.getBoundingClientRect().top)
        }
        requestAnimationFrame(olhar)
      }),
  )
  await page.mouse.click(1200, 640)
  expect(await subiu).toBeCloseTo(120, 0)
  await expect(voo).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'X1').toBeLessThanOrEqual(0)
})

test('X10: mudar de seção ao rolar faz o Dendê do menu lançar um bloco no item, sem contar como ação da visita', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await ligar(page)
  await expect.poll(() => lerMarca(page, 'golpe')).toBe(1)
  /** Rola até a seção e mede quanto o bloco demora para acender o item dela, a contar de o menu mudar. */
  const demora = (secao: string) =>
    page.evaluate(
      (id) =>
        new Promise<number>((pronto) => {
          const canvas = document.querySelector<HTMLCanvasElement>('.sinapse-passeio-obra canvas')
          const item = document.querySelector(`.sinapse-nav-link[href="#${id}"]`)
          const quadradinho = item?.querySelector('.sinapse-nav-neuronio')?.getBoundingClientRect()
          const ctx = canvas?.getContext('2d')
          if (!canvas || !quadradinho || !ctx) return pronto(Infinity)
          const { left, top } = canvas.getBoundingClientRect()
          const [x, y] = [
            quadradinho.left + quadradinho.width / 2 - left,
            quadradinho.top + quadradinho.height / 2 - top,
          ]
          let mudouMs = 0
          const olhar = (agora: number) => {
            if (mudouMs === 0 && item?.hasAttribute('aria-current')) mudouMs = agora
            const { data } = ctx.getImageData(Math.round(x) - 1, Math.round(y) - 1, 3, 3)
            if (mudouMs > 0 && data.some((valor, i) => i % 4 === 3 && valor > 0)) return pronto(agora - mudouMs)
            if (mudouMs > 0 && agora - mudouMs > 3000) return pronto(Infinity)
            requestAnimationFrame(olhar)
          }
          requestAnimationFrame(olhar)
          document.getElementById(id)?.scrollIntoView({ behavior: 'instant' })
        }),
      secao,
    )
  for (const secao of ['trabalhos', 'quem', 'perguntas']) {
    expect(await demora(secao), secao).toBeLessThanOrEqual(630)
    await page.waitForTimeout(1500)
  }
  expect(await lerMarca(page, 'reacoes')).toBe(1)
})

test('X10: cada clique num ponto vazio conta, por mais rápidos que sejam', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await abrirVigiada(page)
  await expect.poll(() => lerMarca(page, 'golpe')).toBe(1)
  for (const secao of ['topo', 'quem', 'perguntas']) {
    await page
      .locator(`#${secao}`)
      .evaluate((el) => scrollTo({ top: el.getBoundingClientRect().top + scrollY - 40, behavior: 'instant' }))
    await page.waitForTimeout(200)
    for (const [x, y] of [
      [40, 420],
      [1300, 600],
    ] as const) {
      const antes = await lerMarca(page, 'reacoes')
      for (let i = 0; i < 3; i++) await page.mouse.dblclick(x, y)
      expect(await lerMarca(page, 'reacoes'), `${secao}, em ${x},${y}`).toBe(antes + 6)
    }
  }
})

test('X10: quem aperta num lugar e solta em outro não chamou ninguém', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await abrirVigiada(page)
  await expect.poll(() => lerMarca(page, 'golpe')).toBe(1)
  const arrastar = async (de: Locator, dx: number, dy: number) => {
    await centralizar(de)
    const caixa = await de.boundingBox()
    if (!caixa) throw new Error('sem caixa')
    const [x, y] = [caixa.x + 12, caixa.y + caixa.height / 2]
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + dx, y + dy, { steps: 4 })
    await page.mouse.up()
  }
  await arrastar(page.locator('.sinapse-rede-acao'), 0, 90)
  await arrastar(page.locator('.sinapse-rede-legenda'), 160, 0)
  await page.waitForTimeout(200)
  expect(await lerMarca(page, 'reacoes'), 'desistiu do botão; selecionou um texto').toBe(1)
  const antes = await page.evaluate(
    () => new Promise<number>((lido) => requestAnimationFrame(() => lido(performance.now()))),
  )
  await arrastar(page.locator('.sinapse-sensor-toque'), -160, 0)
  await page.waitForTimeout(200)
  const atos = await page.evaluate((desde) => {
    const { diario } = (window as unknown as { __lei: { diario: Registro[] } }).__lei
    return diario.filter(({ quandoMs }) => quandoMs > desde).map(({ ato }) => ato)
  }, antes)
  expect(atos.length, 'pintar conta').toBeGreaterThan(0)
  expect(atos, 'soltar fora não lança a marreta').not.toContain('lancar')
})

test('X10: o Dendê do menu lança até o canto oposto da tela sem canvas gigante', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await abrirVigiada(page)
  await page.locator('#trabalhos').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }))
  await expect(page.locator('.sinapse-nav-link[aria-current="location"]')).toHaveText('Trabalhos')
  await page.evaluate(() => {
    Object.assign(window, { __maior: 0 })
    for (const tela of document.querySelectorAll<HTMLCanvasElement>('.sinapse-voo'))
      new MutationObserver(() => {
        const alvo = window as unknown as { __maior: number }
        alvo.__maior = Math.max(alvo.__maior, tela.width * tela.height)
      }).observe(tela, { attributes: true })
  })
  const { acesos, golpeMs } = await reagirA(page, () => page.mouse.click(1425, 885))
  expect(acesos).toBeGreaterThan(8)
  expect(golpeMs).toBeLessThanOrEqual(600)
  expect(await page.evaluate(() => (window as unknown as { __maior: number }).__maior)).toBeLessThanOrEqual(20_000)
})

test('X10: a memória fica com a seção em que a página parou, e ninguém repete a que já avisou', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await abrirVigiada(page)
  const itemAtual = page.locator('.sinapse-nav-link[aria-current="location"]')
  await page.locator('#trabalhos').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }))
  await expect(itemAtual).toHaveText('Trabalhos')
  await itemAtual.click()
  await page.waitForTimeout(300)
  await page.locator('#quem').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }))
  await expect(itemAtual).toHaveText('Quem')
  await page.waitForTimeout(1700)
  await page.mouse.move(2, 400)
  await page.locator('.sinapse-ram').scrollIntoViewIfNeeded()
  await page.locator('[data-acao="chip:0"]').click()
  expect((await lerPlaca(page))[0x05], 'seção em 0x4005').toBe(3)

  await page.locator('.sinapse-rodape-botao').click()
  const antes = await page.evaluate(() => {
    const voos: string[] = []
    Object.assign(window, { __voos: voos })
    for (const tela of document.querySelectorAll('.sinapse-voo'))
      new MutationObserver(() => {
        if (!tela.hasAttribute('hidden')) voos.push(tela.getAttribute('data-quem') ?? '')
      }).observe(tela, { attributes: true, attributeFilter: ['data-quem'] })
    return voos.length
  })
  expect(antes).toBe(0)
  await page.locator('[data-entrada="fim"]').waitFor({ state: 'attached' })
  await page.waitForTimeout(900)
  expect(await page.evaluate(() => (window as unknown as { __voos: string[] }).__voos)).not.toContain('passeio')
})

test('X10: escondido atrás de uma moldura, o que voa não leva susto', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await abrirVigiada(page)
  await centralizar(page.locator('.sinapse-processo'))
  await expect.poll(() => lerMarca(page, 'golpe')).toBe(1)
  const susto = () =>
    page.locator('.sinapse-processo').evaluate((quadro) => {
      const { left, top, right, bottom } = quadro.getBoundingClientRect()
      const raiz = document.querySelector<HTMLElement>('.sinapse-invol')
      for (let y = top + 8; y < bottom; y += 36)
        for (let x = left + 8; x < right; x += 36) {
          document
            .elementFromPoint(x, y)
            ?.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: x, clientY: y, detail: 1 }))
          if (raiz?.dataset.ato === 'assustar') return `${x},${y}`
        }
      return ''
    })
  for (let volta = 0; volta < 8; volta++) {
    expect(await susto()).toBe('')
    await page.waitForTimeout(400)
  }
})

test('X10: tocar um serviço na faixa conta uma vez só', async ({ page }) => {
  await abrirVigiada(page)
  await expect.poll(() => lerMarca(page, 'golpe')).toBe(1)
  await page.locator('#topo .sinapse-papel-link:not([aria-hidden="true"] *)').first().focus()
  await page.keyboard.press('Enter')
  await page.waitForTimeout(600)
  expect(await lerMarca(page, 'reacoes')).toBe(2)
})
