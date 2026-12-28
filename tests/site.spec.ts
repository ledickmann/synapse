// Critérios de aceite de `/` (docs/especificacao.md §5), contra `pnpm start`.
// Uso: pnpm build && pnpm verificar:testes   (um só: pnpm verificar:testes tests/site.spec.ts -g "X2")
import { existsSync } from 'node:fs'
import path from 'node:path'
import { expect, test, type BrowserContext, type BrowserContextOptions, type Page } from '@playwright/test'
import { linkWhatsApp, montarMensagemWhatsApp, NUMERO_WHATSAPP } from '../lib/contato.ts'
import { MUNICIPIO, NOME_COMPLETO } from '../lib/marca.ts'
import { DESCRICAO, OG_ALT, OG_ALTURA, OG_IMAGEM_CAMINHO, OG_LARGURA, TITULO } from '../lib/metadados.ts'
import { CIDADES_REGIAO, HORARIO_ATENDIMENTO, PERFIL_LINKEDIN, SERVICOS } from '../lib/oferta.ts'
import { ERRO_RECARREGAR, ERRO_TEXTO, ERRO_TITULO, NAV, REDE_TELEMETRIA_PADRAO } from '../lib/texto.ts'
import { TRABALHOS_REAIS } from '../lib/trabalhos.ts'
import {
  CELULAR,
  CELULAR_375,
  CELULAR_455,
  DESKTOP,
  esperarEntrada,
  esperarMundo,
  esperarRevelar,
  ligar,
  textoDoMain,
  type TextoDoMain,
} from './comum.ts'

const RAIZ_PROJETO = path.resolve(import.meta.dirname, '..')
/** Os dois modos do site: calmo, como ele abre, e com a arte ligada pela tecla (X12). */
const MODOS = ['calmo', 'ligado'] as const

async function abrir(page: Page, modo: (typeof MODOS)[number]): Promise<void> {
  await page.goto('/')
  await esperarEntrada(page)
  if (modo === 'ligado') await ligar(page)
}

const ASSINATURA_PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] as const

type RegistroJson = Record<string, unknown>

function ehRegistroJson(valor: unknown): valor is RegistroJson {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
}

function lerStringJson(registro: RegistroJson, chave: string): string | null {
  const valor = registro[chave]
  return typeof valor === 'string' ? valor : null
}

function lerListaRegistros(valor: unknown): RegistroJson[] {
  if (!Array.isArray(valor)) return []
  return valor.filter(ehRegistroJson)
}

async function conferirLinksWhatsApp(page: Page, minimo: number): Promise<void> {
  const hrefs = await page.evaluate(() =>
    Array.from(document.querySelectorAll('a[href]'))
      .map((a) => a.getAttribute('href') ?? '')
      .filter((href) => /wa\.me|whatsapp\.com/i.test(href)),
  )
  const waMe = hrefs.filter((href) => href.startsWith('https://wa.me/'))
  expect(waMe.length, 'links https://wa.me/ na página').toBeGreaterThanOrEqual(minimo)
  expect(
    hrefs.filter((href) => href !== linkWhatsApp()),
    'links de WhatsApp diferentes de linkWhatsApp()',
  ).toEqual([])
}

/**
 * Lugares da página em que o telefone aparece fora do `href` de um link do WhatsApp, com ou sem DDI, DDD e separadores.
 * Devolve só o lugar, nunca o número: a mensagem de falha vai para o log público do CI.
 */
async function lugaresComTelefone(page: Page): Promise<string[]> {
  const padrao = NUMERO_WHATSAPP.slice(-8).split('').join('[\\s().+/-]{0,3}')
  return page.evaluate((fonte) => {
    const telefone = new RegExp(fonte)
    const lugares: string[] = []
    const nos = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT)
    let texto = ''
    while (nos.nextNode()) {
      const pai = nos.currentNode.parentElement
      const codigo =
        pai?.tagName === 'STYLE' || (pai?.tagName === 'SCRIPT' && pai.getAttribute('type') !== 'application/ld+json')
      if (!codigo) texto += nos.currentNode.nodeValue ?? ''
    }
    if (telefone.test(texto)) lugares.push('texto ou JSON-LD')
    for (const el of document.querySelectorAll('*')) {
      for (const { name, value } of Array.from(el.attributes)) {
        const linkDoWhatsApp = el.tagName === 'A' && name === 'href' && value.startsWith('https://wa.me/')
        if (!linkDoWhatsApp && telefone.test(value)) lugares.push(`${el.tagName.toLowerCase()}[${name}]`)
      }
    }
    return lugares
  }, padrao)
}

/** Algum elemento do seletor está visível e inteiro dentro da viewport. */
async function algumDentroDaViewport(page: Page, seletor: string): Promise<boolean> {
  return page.evaluate((sel) => {
    return Array.from(document.querySelectorAll(sel)).some((el) => {
      const r = el.getBoundingClientRect()
      const visivel = el.checkVisibility({ opacityProperty: true, visibilityProperty: true })
      return (
        visivel &&
        r.width > 0 &&
        r.height > 0 &&
        r.left >= -0.5 &&
        r.top >= -0.5 &&
        r.right <= innerWidth + 0.5 &&
        r.bottom <= innerHeight + 0.5
      )
    })
  }, seletor)
}

const palavras = (texto: string) => new Set(texto.toLocaleLowerCase('pt-BR').match(/[\p{L}\p{N}]+/gu) ?? [])

test.describe('G4 links de WhatsApp', () => {
  test('G4: todos os links de WhatsApp iguais a linkWhatsApp(), pelo menos 1', async ({ page }) => {
    await page.goto('/')
    await conferirLinksWhatsApp(page, 1)
  })
})

test.describe('G7 movimento reduzido', () => {
  test.use({ ...CELULAR, reducedMotion: 'reduce' })
  test('G7: data-motion="reduzido" e duas capturas com 3 s de intervalo quase iguais', async ({
    page,
    context,
  }, testInfo) => {
    await abrir(page, 'ligado')
    await expect(page.locator('.sinapse-invol')).toHaveAttribute('data-motion', 'reduzido')
    await expect(page.locator('.sinapse-tecla-balao'), 'a explicação do toque já sumiu').toBeHidden()
    await esperarMundo(page)
    // D-05 Opção A: toda a página, inclusive os mascotes, permanece estática sem mascaramento.
    const antes = await page.screenshot()
    await page.waitForTimeout(3000)
    const depois = await page.screenshot()
    await testInfo.attach('antes', { body: antes, contentType: 'image/png' })
    await testInfo.attach('depois', { body: depois, contentType: 'image/png' })

    const comparador = await context.newPage()
    const fracao = await comparador.evaluate(
      async ({ a, b }) => {
        const carregar = (base64: string) =>
          new Promise<HTMLImageElement>((resolver, rejeitar) => {
            const imagem = new Image()
            imagem.onload = () => resolver(imagem)
            imagem.onerror = rejeitar
            imagem.src = `data:image/png;base64,${base64}`
          })
        const [ia, ib] = await Promise.all([carregar(a), carregar(b)])
        const largura = ia.naturalWidth
        const altura = ia.naturalHeight
        if (largura !== ib.naturalWidth || altura !== ib.naturalHeight) return 1
        const canvas = document.createElement('canvas')
        canvas.width = largura
        canvas.height = altura
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        if (!ctx) return 1
        ctx.drawImage(ia, 0, 0)
        const da = ctx.getImageData(0, 0, largura, altura).data
        ctx.clearRect(0, 0, largura, altura)
        ctx.drawImage(ib, 0, 0)
        const db = ctx.getImageData(0, 0, largura, altura).data
        let diferentes = 0
        for (let i = 0; i < da.length; i += 4) {
          if (
            Math.abs(da[i] - db[i]) > 16 ||
            Math.abs(da[i + 1] - db[i + 1]) > 16 ||
            Math.abs(da[i + 2] - db[i + 2]) > 16 ||
            Math.abs(da[i + 3] - db[i + 3]) > 16
          ) {
            diferentes++
          }
        }
        return diferentes / (largura * altura)
      },
      { a: antes.toString('base64'), b: depois.toString('base64') },
    )
    await comparador.close()
    console.log(`G7: ${(fracao * 100).toFixed(3)} % dos pixels diferentes`)
    expect(fracao).toBeLessThan(0.005)
  })
})

test.describe('G10 orçamento de transferência e de JS (390×844)', () => {
  test.use(CELULAR)
  for (const { modo, limiteTotal } of [
    { modo: 'calmo', limiteTotal: 320_000 },
    { modo: 'ligado', limiteTotal: 900_000 },
  ] as const) {
    test(`G10 ${modo}: total ≤ ${limiteTotal / 1000} kB, JS inicial ≤ 200 kB, JS depois do HTML ≤ 350 kB`, async ({
      page,
    }) => {
      type Registro = { url: string; corpo: number; total: number; codificacao: string }
      const registros: Registro[] = []
      const pendentes: Promise<void>[] = []
      page.on('requestfinished', (requisicao) => {
        pendentes.push(
          (async () => {
            const tamanhos = await requisicao.sizes()
            const cabecalhos = (await requisicao.response())?.headers() ?? {}
            registros.push({
              url: requisicao.url(),
              corpo: tamanhos.responseBodySize,
              total: tamanhos.responseBodySize + tamanhos.responseHeadersSize,
              codificacao: cabecalhos['content-encoding'] ?? '',
            })
          })(),
        )
      })
      const navegacao = await page.goto('/')
      expect(navegacao, 'resposta da navegação').not.toBeNull()
      const html = await navegacao!.text()
      await esperarEntrada(page)
      if (modo === 'ligado') await ligar(page)
      let contadas = 0
      await expect
        .poll(
          () => {
            const iguais = contadas > 0 && pendentes.length === contadas
            contadas = pendentes.length
            return iguais
          },
          { message: 'respostas da página pararam de chegar', intervals: [1_000] },
        )
        .toBe(true)
      await Promise.all(pendentes)

      // Scripts referenciados no HTML inicial (<script src> e <link rel=preload|modulepreload as=script>).
      const iniciais = new Set<string>()
      for (const tag of html.match(/<(?:script|link)\b[^>]*>/gi) ?? []) {
        const atributo = (nome: string) =>
          tag.match(new RegExp(`\\s${nome}="([^"]*)"`, 'i'))?.[1]?.replace(/&amp;/g, '&')
        const ehLink = /^<link/i.test(tag)
        if (ehLink && !(atributo('as') === 'script' || atributo('rel') === 'modulepreload')) continue
        // <script nomodule> (polyfills) não é baixado por navegador moderno.
        if (!ehLink && /\snomodule\b/i.test(tag)) continue
        const endereco = ehLink ? atributo('href') : atributo('src')
        if (!endereco) continue
        const url = new URL(endereco, page.url())
        if (url.pathname.endsWith('.js')) iniciais.add(url.href)
      }
      const ehJs = (url: string) => new URL(url).pathname.endsWith('.js')
      const porUrl = new Map(registros.map((r) => [r.url, r]))
      const naoCarregados = [...iniciais].filter((url) => !porUrl.has(url))
      const jsInicial = [...iniciais].reduce((soma, url) => soma + (porUrl.get(url)?.corpo ?? 0), 0)
      const tardios = registros.filter((r) => ehJs(r.url) && !iniciais.has(r.url))
      const jsDepois = tardios.reduce((soma, r) => soma + r.corpo, 0)
      const total = registros.reduce((soma, r) => soma + r.total, 0)
      const kb = (bytes: number) => `${(bytes / 1000).toFixed(1)} kB`
      const codificacoes = [...new Set(registros.filter((r) => ehJs(r.url)).map((r) => r.codificacao || 'nenhuma'))]
      console.log(
        `G10 ${modo}: transferência total ${kb(total)} (${registros.length} respostas); ` +
          `JS inicial ${kb(jsInicial)} (${iniciais.size} arquivos); JS depois do HTML ${kb(jsDepois)} (${tardios.length} arquivos); ` +
          `codificação do JS: ${codificacoes.join(', ')}`,
      )
      expect(naoCarregados, 'scripts do HTML inicial que o navegador não baixou').toEqual([])
      expect(total, 'transferência total (bytes)').toBeLessThanOrEqual(limiteTotal)
      expect(jsInicial, 'JS inicial codificado (bytes)').toBeLessThanOrEqual(200_000)
      expect(jsDepois, 'JS carregado depois do HTML (bytes)').toBeLessThanOrEqual(350_000)
    })
  }
})

test.describe('G12 foco visível (1440)', () => {
  test.use(DESKTOP)
  test('G12: outline ≥ 3 px em 5 elementos focados com Tab', async ({ page }, testInfo) => {
    await page.goto('/')
    await esperarEntrada(page)
    type Foco = { id: number; descricao: string; largura: number; estilo: string }
    const focados: Foco[] = []
    for (let i = 0; i < 40 && focados.length < 5; i++) {
      await page.keyboard.press('Tab')
      const foco = await page.evaluate(() => {
        const el = document.activeElement
        if (!el || el === document.body || el === document.documentElement) return null
        const estilo = getComputedStyle(el)
        const texto = (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40)
        return {
          id: Array.from(document.querySelectorAll('*')).indexOf(el),
          descricao: `<${el.tagName.toLowerCase()}> ${texto}`,
          largura: Number.parseFloat(estilo.outlineWidth),
          estilo: estilo.outlineStyle,
        }
      })
      if (foco && !focados.some((f) => f.id === foco.id)) focados.push(foco)
    }
    // Na pasta do teste, em verificacao/test-results/: a foco-1440.png de verificacao/screenshots/ é a do G25.
    await page.screenshot({ path: testInfo.outputPath('foco.png') })
    expect(focados.length, 'elementos focados com Tab').toBeGreaterThanOrEqual(5)
    for (const foco of focados) {
      expect(foco.largura, `outline-width de ${foco.descricao}`).toBeGreaterThanOrEqual(3)
      expect(foco.estilo, `outline-style de ${foco.descricao}`).not.toBe('none')
    }
  })
})

for (const [tela, opcoes] of [
  ['390×844', CELULAR],
  ['1440×900', DESKTOP],
] as const) {
  test.describe(`G12 foco não encoberto pelo cabeçalho fixo (${tela})`, () => {
    test.use(opcoes)
    for (const modo of MODOS)
      test(`G12 ${tela}, ${modo}: 0 elementos fora de header encobertos ao navegar com Tab e Shift+Tab (WCAG 2.4.11)`, async ({
        page,
      }) => {
        await abrir(page, modo)

        const metricaInicial = await page.evaluate(() => {
          const header = document.querySelector('header')
          const headerBottom = header ? header.getBoundingClientRect().bottom : 0
          const scrollPaddingTop = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
          return { headerBottom, scrollPaddingTop }
        })
        expect(metricaInicial.headerBottom, 'altura do cabeçalho fixo').toBeGreaterThan(0)
        expect(metricaInicial.scrollPaddingTop, `scroll-padding-top no html em ${tela}`).toBeGreaterThanOrEqual(
          metricaInicial.headerBottom + 15,
        )

        type ViolacaoFoco = { direcao: string; descricao: string; top: number; bottom: number; headerBottom: number }
        const lerFocoForaCabecalho = () =>
          page.evaluate(() => {
            const el = document.activeElement
            if (!(el instanceof Element) || el === document.body || el === document.documentElement) return null
            const dentroHeader = Boolean(el.closest('header'))
            const ehSkipLink = el.classList.contains('sinapse-pular-conteudo')
            const ehAssinatura = Boolean(el.closest('.ldk-story'))
            const header = document.querySelector('header')
            const headerBottom = header ? header.getBoundingClientRect().bottom : 0
            const r = el.getBoundingClientRect()
            const texto = (el.getAttribute('aria-label') ?? el.textContent ?? '')
              .trim()
              .replace(/\s+/g, ' ')
              .slice(0, 40)
            return {
              dentroHeader,
              ehSkipLink,
              ehAssinatura,
              descricao: `<${el.tagName.toLowerCase()}> ${texto}`,
              top: Math.round(r.top * 10) / 10,
              bottom: Math.round(r.bottom * 10) / 10,
              width: r.width,
              height: r.height,
              headerBottom: Math.round(headerBottom * 10) / 10,
            }
          })

        const encobertos: ViolacaoFoco[] = []
        let visitadosDescendo = 0
        for (let i = 0; i < 90; i++) {
          await page.keyboard.press('Tab')
          const estado = await lerFocoForaCabecalho()
          if (!estado) continue
          if (!estado.dentroHeader && !estado.ehSkipLink && estado.width > 0 && estado.height > 0) {
            visitadosDescendo += 1
            if (estado.top < estado.headerBottom - 0.5 || estado.bottom <= estado.headerBottom) {
              encobertos.push({
                direcao: 'Tab',
                descricao: estado.descricao,
                top: estado.top,
                bottom: estado.bottom,
                headerBottom: estado.headerBottom,
              })
            }
          }
          if (estado.ehAssinatura) break
        }

        let visitadosSubindo = 0
        for (let i = 0; i < 90; i++) {
          await page.keyboard.press('Shift+Tab')
          const estado = await lerFocoForaCabecalho()
          if (!estado) continue
          if (estado.dentroHeader || estado.ehSkipLink) {
            if (visitadosSubindo > 0) break
            continue
          }
          if (estado.width > 0 && estado.height > 0) {
            visitadosSubindo += 1
            if (estado.top < estado.headerBottom - 0.5 || estado.bottom <= estado.headerBottom) {
              encobertos.push({
                direcao: 'Shift+Tab',
                descricao: estado.descricao,
                top: estado.top,
                bottom: estado.bottom,
                headerBottom: estado.headerBottom,
              })
            }
          }
        }

        expect(visitadosDescendo, `elementos fora do header visitados com Tab em ${tela}`).toBeGreaterThanOrEqual(10)
        expect(visitadosSubindo, `elementos fora do header visitados com Shift+Tab em ${tela}`).toBeGreaterThanOrEqual(
          10,
        )
        expect(encobertos, `elementos encobertos pelo cabeçalho fixo em ${tela}`).toEqual([])
      })
  })
}

test.describe('Acessibilidade: skip link, links externos e opacidade legível (T-08)', () => {
  test('Skip link foca no primeiro Tab acima do cabeçalho, leva a #conteudo-principal e todos target="_blank" informam nova aba', async ({
    page,
  }) => {
    await page.goto('/')
    await esperarEntrada(page)

    await page.keyboard.press('Tab')
    const skip = page.locator('a.sinapse-pular-conteudo')
    await expect(skip).toBeFocused()
    await expect(skip).toBeVisible()
    await expect(skip).toHaveAccessibleName('Pular para o conteúdo')
    await expect(skip).toHaveAttribute('href', '#conteudo-principal')

    const metricasSkip = await skip.evaluate((el) => {
      const estilo = getComputedStyle(el)
      const header = document.querySelector('header')
      const zHeader = header ? Number.parseInt(getComputedStyle(header).zIndex, 10) || 0 : 0
      const zSkip = Number.parseInt(estilo.zIndex, 10) || 0
      const caixa = el.getBoundingClientRect()
      return {
        zHeader,
        zSkip,
        largura: caixa.width,
        altura: caixa.height,
        top: caixa.top,
        outlineWidth: Number.parseFloat(estilo.outlineWidth) || 0,
      }
    })
    expect(metricasSkip.zSkip, 'z-index do skip link acima do cabeçalho').toBeGreaterThan(metricasSkip.zHeader)
    expect(metricasSkip.largura, 'largura visível do skip link').toBeGreaterThan(80)
    expect(metricasSkip.altura, 'altura mínima do skip link').toBeGreaterThanOrEqual(44)
    expect(metricasSkip.top, 'skip link dentro da viewport').toBeGreaterThanOrEqual(0)
    expect(metricasSkip.outlineWidth, 'outline do skip link ≥ 3 px').toBeGreaterThanOrEqual(3)

    await page.keyboard.press('Enter')
    await expect(page.locator('main#conteudo-principal')).toBeFocused()

    // Todo link externo target="_blank" na página informa "(abre em nova aba)" no nome acessível.
    const linksExternos = page.locator('a[target="_blank"]')
    const totalExternos = await linksExternos.count()
    expect(totalExternos, 'links externos com target="_blank"').toBeGreaterThanOrEqual(6)
    for (let i = 0; i < totalExternos; i++) {
      await expect(linksExternos.nth(i), `link externo ${i} anuncia nova aba`).toHaveAccessibleName(/nova aba/i)
    }

    // Links "Ver código" informam de qual projeto são no nome acessível (WCAG 2.4.4).
    const linksCodigo = page.locator('#trabalhos a.sinapse-trabalho-codigo')
    await expect(linksCodigo).toHaveCount(2)
    await expect(linksCodigo.nth(0)).toHaveAccessibleName(/Ver código de Mãos de Tesoura.*nova aba/i)
    await expect(linksCodigo.nth(1)).toHaveAccessibleName(/Ver código de Smash Burger.*nova aba/i)
  })

  for (const [tela, opcoes] of [
    ['390×844', CELULAR],
    ['1440×900', DESKTOP],
  ] as const) {
    test(`Legibilidade na rolagem (${tela}): nenhum texto visível na viewport dentro de main fica com opacity < 0.6`, async ({
      browser,
      baseURL,
    }) => {
      const contexto = await browser.newContext({ ...opcoes, baseURL })
      try {
        const page = await contexto.newPage()
        await abrir(page, 'ligado')

        // Rola por passos curtos até o fim e valida que textos visíveis em seções reveladas não caem abaixo de 0.6.
        const violacoes: { y: number; seletor: string; texto: string; opacidade: number }[] = []
        const alturaTotal = await page.evaluate(() => document.documentElement.scrollHeight)
        const passo = Math.round((opcoes.viewport?.height ?? 844) * 0.65)
        for (let y = 0; y <= alturaTotal; y += passo) {
          await page.evaluate((posY) => window.scrollTo({ top: posY, behavior: 'instant' }), y)
          await page.waitForTimeout(120)
          const encontradas = await page.evaluate((posY) => {
            const lista: { y: number; seletor: string; texto: string; opacidade: number }[] = []
            const alvos = document.querySelectorAll('main .sinapse-letra, main .sinapse-frase-palavra')
            for (const el of Array.from(alvos)) {
              const secao = el.closest('section')
              if (secao && secao.getAttribute('data-visto') === 'false') continue
              const r = el.getBoundingClientRect()
              if (r.width <= 0 || r.height <= 0 || r.bottom <= 64 || r.top >= window.innerHeight - 16) continue
              const op = Number.parseFloat(getComputedStyle(el).opacity)
              if (Number.isFinite(op) && op < 0.6) {
                lista.push({
                  y: posY,
                  seletor: `${el.tagName.toLowerCase()}.${Array.from(el.classList).join('.')}`,
                  texto: (el.textContent ?? '').trim(),
                  opacidade: Math.round(op * 100) / 100,
                })
              }
            }
            return lista
          }, y)
          violacoes.push(...encontradas)
        }
        expect(violacoes, `textos visíveis em main com opacity < 0.6 em ${tela}`).toEqual([])
      } finally {
        await contexto.close()
      }
    })
  }
})

test.describe('G13 prévia social Open Graph e WhatsApp', () => {
  test('G13: prévia social 1200×630 (< 600 KB) em og:image e twitter:image com PNG válido e head < 300 KB', async ({
    page,
    request,
  }) => {
    const respostaHtml = await request.get('/')
    expect(respostaHtml.status(), 'status de /').toBe(200)
    const html = await respostaHtml.text()
    const fimHead = html.toLowerCase().indexOf('</head>')
    expect(fimHead, 'tag </head> presente no HTML').toBeGreaterThan(0)
    const bytesHead = Buffer.byteLength(html.slice(0, fimHead + '</head>'.length), 'utf8')
    expect(bytesHead, 'tamanho do <head> abaixo do limite de 300 KB do WhatsApp').toBeLessThan(300_000)

    await page.goto('/')
    const lerMeta = async (seletor: string): Promise<string | null> =>
      page.locator(seletor).first().getAttribute('content')

    const ogImage = await lerMeta('meta[property="og:image"]')
    const ogWidth = await lerMeta('meta[property="og:image:width"]')
    const ogHeight = await lerMeta('meta[property="og:image:height"]')
    const ogType = await lerMeta('meta[property="og:image:type"]')
    const ogAlt = await lerMeta('meta[property="og:image:alt"]')
    const twitterImage = await lerMeta('meta[name="twitter:image"]')
    const twitterAlt = await lerMeta('meta[name="twitter:image:alt"]')

    expect(ogImage, 'meta og:image presente').toBeTruthy()
    expect(twitterImage, 'meta twitter:image presente').toBeTruthy()
    expect(ogWidth, 'og:image:width').toBe(String(OG_LARGURA))
    expect(ogHeight, 'og:image:height').toBe(String(OG_ALTURA))
    expect(ogType, 'og:image:type').toBe('image/png')
    expect(ogAlt, 'og:image:alt').toBe(OG_ALT)
    expect(twitterAlt, 'twitter:image:alt').toBe(OG_ALT)
    if (!ogImage || !twitterImage) return

    const urlOg = new URL(ogImage)
    const urlTwitter = new URL(twitterImage)
    expect(['http:', 'https:'], 'protocolo absoluto em og:image').toContain(urlOg.protocol)
    expect(['http:', 'https:'], 'protocolo absoluto em twitter:image').toContain(urlTwitter.protocol)
    expect(urlOg.pathname, 'caminho de og:image').toBe(OG_IMAGEM_CAMINHO)
    expect(urlTwitter.pathname, 'caminho de twitter:image').toBe(OG_IMAGEM_CAMINHO)

    const respostaImg = await request.get(urlOg.pathname)
    expect(respostaImg.status(), `status de ${urlOg.pathname}`).toBe(200)
    const tipoImg = (respostaImg.headers()['content-type'] ?? '').split(';')[0]?.trim() ?? ''
    expect(tipoImg, 'Content-Type da imagem OG').toBe('image/png')

    const corpo = await respostaImg.body()
    expect(corpo.length, 'tamanho da imagem OG > 0').toBeGreaterThan(24)
    expect(corpo.length, 'peso da imagem OG abaixo do limite de 600 KB do WhatsApp').toBeLessThan(600_000)
    for (let i = 0; i < ASSINATURA_PNG.length; i++) {
      expect(corpo[i], `assinatura PNG byte ${i}`).toBe(ASSINATURA_PNG[i])
    }
    expect(corpo.readUInt32BE(16), 'largura IHDR do PNG').toBe(OG_LARGURA)
    expect(corpo.readUInt32BE(20), 'altura IHDR do PNG').toBe(OG_ALTURA)
  })
})

test.describe('G14 fontes self-hosted', () => {
  test('G14: nenhuma requisição a fonts.googleapis.com ou fonts.gstatic.com', async ({ page }) => {
    const externas: string[] = []
    page.on('request', (requisicao) => {
      const url = requisicao.url()
      if (/^https?:\/\/fonts\.(googleapis|gstatic)\.com\//i.test(url)) externas.push(url)
    })
    await page.goto('/')
    await esperarEntrada(page)
    await page.waitForLoadState('networkidle')
    expect(externas).toEqual([])
  })
})

test.describe('G15 rolagem nativa', () => {
  test.use(DESKTOP)
  test('G15: mouse.wheel rola, sem preventDefault em wheel/touchmove, body sem overflow hidden', async ({ page }) => {
    await page.addInitScript(() => {
      const registro: string[] = []
      ;(window as unknown as { __preventDefaultRolagem: string[] }).__preventDefaultRolagem = registro
      const original = Event.prototype.preventDefault
      Event.prototype.preventDefault = function (this: Event) {
        if (this.type === 'wheel' || this.type === 'mousewheel' || this.type === 'touchmove') registro.push(this.type)
        return original.call(this)
      }
    })
    await abrir(page, 'ligado')
    const antes = await page.evaluate(() => scrollY)
    await page.mouse.move(720, 450)
    await page.mouse.wheel(0, 600)
    await expect.poll(() => page.evaluate(() => scrollY), { timeout: 5000 }).not.toBe(antes)
    const registro = await page.evaluate(
      () => (window as unknown as { __preventDefaultRolagem: string[] }).__preventDefaultRolagem,
    )
    expect(registro, 'preventDefault chamado em wheel/touchmove').toEqual([])
    const overflow = await page.evaluate(() => {
      const estilo = getComputedStyle(document.body)
      return { x: estilo.overflowX, y: estilo.overflowY }
    })
    expect(['hidden', 'clip'], 'overflow-x do body').not.toContain(overflow.x)
    expect(['hidden', 'clip'], 'overflow-y do body').not.toContain(overflow.y)
  })
})

test('G19: html[lang="pt-BR"]', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR')
})

/** Candidatos a LCP, na ordem do navegador. Vale o último: ele só anuncia outro quando é maior que o anterior. */
async function candidatosLcp(page: Page): Promise<string[]> {
  return page.evaluate(
    () =>
      new Promise<string[]>((resolver) => {
        new PerformanceObserver((lista) => {
          const candidatos = lista.getEntries().filter((entrada) => entrada instanceof LargestContentfulPaint)
          resolver(candidatos.map(({ element, size }) => `${element?.tagName} ${element?.className} (${size} px²)`))
        }).observe({ type: 'largest-contentful-paint', buffered: true })
      }),
  )
}

for (const opcoes of [
  CELULAR_375,
  CELULAR,
  { ...CELULAR, viewport: { width: 412, height: 844 } },
  CELULAR_455,
] as const) {
  const { width: largura, height: altura } = opcoes.viewport
  test.describe(`G23 elemento de LCP no celular (${largura}×${altura})`, () => {
    test.use(opcoes)
    test(`G23 ${largura} px: o último elemento de LCP é o h1`, async ({ page }) => {
      await page.goto('/')
      await esperarEntrada(page)
      const candidatos = await candidatosLcp(page)
      expect(candidatos.at(-1), `candidatos a LCP: ${candidatos.join(', ')}`).toMatch(/^H1 /)
    })
  })
}

test.describe('G27 cabeçalhos e 404 da exportação', () => {
  test('G27: cabeçalhos de segurança/CSP em /, cache em /_next/static e /trabalhos/*, e 404 em português', async ({
    page,
    request,
  }) => {
    const pagina = await request.get('/')
    expect(pagina.status(), 'status de /').toBe(200)
    const cabecalhosPagina = pagina.headers()
    expect(cabecalhosPagina['x-content-type-options'], 'X-Content-Type-Options em /').toBe('nosniff')
    expect(cabecalhosPagina['referrer-policy'], 'Referrer-Policy em /').toBe('strict-origin-when-cross-origin')
    expect(cabecalhosPagina['x-frame-options'], 'X-Frame-Options em /').toBe('DENY')
    expect(cabecalhosPagina['permissions-policy'], 'Permissions-Policy em /').toBe(
      'camera=(), microphone=(), geolocation=()',
    )
    const csp = cabecalhosPagina['content-security-policy'] ?? ''
    expect(csp, 'Content-Security-Policy em /').toContain("default-src 'self'")
    expect(csp, 'CSP restringe object-src').toContain("object-src 'none'")
    expect(csp, 'CSP restringe frame-ancestors').toContain("frame-ancestors 'none'")
    expect(csp, 'CSP restringe base-uri').toContain("base-uri 'self'")

    const script = (await pagina.text()).match(/<script\b[^>]*\ssrc="(\/_next\/static\/[^"]+\.js)"/i)?.[1]
    expect(script, 'script de /_next/static no HTML de /').toBeDefined()
    if (!script) return
    const estatico = await request.get(script)
    expect(estatico.status(), `status de ${script}`).toBe(200)
    // Vem do public/_headers; sem ele, o Pages manda o padrão, max-age=0.
    expect(estatico.headers()['cache-control'], `Cache-Control de ${script}`).toBe(
      'public, max-age=31536000, immutable',
    )

    const imagemTrabalho = await request.get('/trabalhos/belezuura-colecoes-640.webp')
    expect(imagemTrabalho.status(), 'status de /trabalhos/belezuura-colecoes-640.webp').toBe(200)
    expect(
      imagemTrabalho.headers()['content-type'],
      'Content-Type de /trabalhos/belezuura-colecoes-640.webp',
    ).toContain('image/webp')
    expect(imagemTrabalho.headers()['cache-control'], 'Cache-Control de /trabalhos/*').toBe(
      'public, max-age=604800, stale-while-revalidate=86400',
    )

    // Sem o 404.html, o Pages (e o scripts/servir.ts) serve / com 200 em qualquer caminho.
    const inexistente = await request.get('/nao-existe')
    expect(inexistente.status(), 'status de /nao-existe').toBe(404)
    expect(inexistente.headers()['content-type'], 'Content-Type de /nao-existe').toContain('text/html')
    const html404 = await inexistente.text()
    expect(html404, '404 em português').toContain('Página não encontrada')
    expect(html404, '404 sem texto padrão em inglês do Next.js').not.toContain('This page could not be found')

    // Confere 0 erros de console/CSP e pageerror na home sob Content-Security-Policy.
    const errosHomeConsole: string[] = []
    const errosHomePagina: string[] = []
    const aoConsoleHome = (msg: { type: () => string; text: () => string }) => {
      if (msg.type() === 'error') errosHomeConsole.push(msg.text())
    }
    const aoErroHome = (erro: Error) => errosHomePagina.push(erro.message)
    page.on('console', aoConsoleHome)
    page.on('pageerror', aoErroHome)
    await abrir(page, 'ligado')
    page.off('console', aoConsoleHome)
    page.off('pageerror', aoErroHome)
    expect(errosHomeConsole, 'zero console.error em / sob CSP').toEqual([])
    expect(errosHomePagina, 'zero pageerror em / sob CSP').toEqual([])

    // Navega na rota 404 real no browser conferindo idioma, links úteis e 0 erros além do próprio 404 HTTP.
    const erros404Console: string[] = []
    const erros404Pagina: string[] = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') erros404Console.push(msg.text())
    })
    page.on('pageerror', (erro) => erros404Pagina.push(erro.message))

    const respostaNavegacao = await page.goto('/nao-existe')
    expect(respostaNavegacao?.status(), 'status HTTP ao abrir /nao-existe').toBe(404)
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR')
    await expect(page.locator('h1')).toHaveText('Página não encontrada')
    await expect(page.locator('a[href="/"]', { hasText: 'Voltar para o início' })).toBeVisible()
    await expect(page.locator('[data-testid="whatsapp-404"]')).toHaveAttribute('href', linkWhatsApp())
    const errosInesperados404 = erros404Console.filter((texto) => !/status of 404 \(Not Found\)/i.test(texto))
    expect(errosInesperados404, 'zero console.error inesperado/CSP na página 404').toEqual([])
    expect(erros404Pagina, 'zero pageerror na página 404 sob CSP').toEqual([])
  })
})

test.describe('G28 favicon, ícones e manifesto', () => {
  test('G28: o <head> aponta os ícones de app/ e o manifesto, e cada arquivo responde 200 com o tipo certo', async ({
    page,
    request,
  }) => {
    const TIPOS: Record<string, string> = {
      '.ico': 'image/x-icon',
      '.svg': 'image/svg+xml',
      '.png': 'image/png',
      '.json': 'application/json',
    }
    const conferir = async (endereco: string) => {
      const resposta = await request.get(endereco)
      expect(resposta.status(), `status de ${endereco}`).toBe(200)
      const extensao = new URL(endereco, 'http://x').pathname.match(/\.\w+$/)?.[0] ?? ''
      const tipo = (resposta.headers()['content-type'] ?? '').split(';')[0].trim()
      expect(tipo, `Content-Type de ${endereco}`).toBe(TIPOS[extensao])
      return resposta
    }

    await page.goto('/')
    // O Next põe um hash de cache na query (/icon0.svg?icon0.<hash>.svg): compara só o caminho.
    const links = await page.evaluate(() =>
      Array.from(
        document.head.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"], link[rel="manifest"]'),
      ).map((link) => ({ rel: link.getAttribute('rel') ?? '', href: link.getAttribute('href') ?? '' })),
    )
    const caminhos = (rel: string) =>
      links.filter((link) => link.rel === rel).map((link) => new URL(link.href, 'http://x').pathname)
    expect(caminhos('icon').sort(), 'link rel="icon" no <head>').toEqual(['/favicon.ico', '/icon0.svg', '/icon1.png'])
    expect(caminhos('apple-touch-icon'), 'link rel="apple-touch-icon" no <head>').toEqual(['/apple-icon.png'])
    expect(caminhos('manifest'), 'link rel="manifest" no <head>').toEqual(['/manifest.json'])
    for (const link of links) await conferir(link.href)

    const manifesto = await (await conferir('/manifest.json')).json()
    expect(manifesto.name, 'name do manifesto').toBe(NOME_COMPLETO)
    const icones: string[] = (manifesto.icons ?? []).map((icone: { src: string }) => icone.src)
    expect(icones, 'ícones do manifesto').toEqual(['/web-app-manifest-192x192.png', '/web-app-manifest-512x512.png'])
    for (const icone of icones) await conferir(icone)

    // O gerador do favicon põe blocos <metadata> (o crédito dele e as credenciais C2PA do SVG de origem): 15 kB que a
    // aba não usa.
    expect(await (await request.get('/icon0.svg')).text(), 'icon0.svg').not.toContain('<metadata')
  })
})

test.describe('G29 SEO técnico, rastreamento e JSON-LD Schema.org', () => {
  test('G29: robots.txt, sitemap.xml, canonical, metadados sociais e JSON-LD válido', async ({ page, request }) => {
    // 1. robots.txt sem Disallow: / e com Sitemap:.
    const respRobots = await request.get('/robots.txt')
    expect(respRobots.status(), 'status de /robots.txt').toBe(200)
    expect(respRobots.headers()['content-type'] ?? '', 'Content-Type de /robots.txt').toContain('text/plain')
    const textoRobots = await respRobots.text()
    expect(textoRobots, 'Allow: / em robots.txt').toMatch(/^Allow:\s*\/$/m)
    expect(textoRobots, 'ausência de Disallow: / em robots.txt').not.toMatch(/^Disallow:\s*\/$/m)
    expect(textoRobots, 'Sitemap em robots.txt').toMatch(/^Sitemap:\s*https?:\/\/\S+\/sitemap\.xml$/m)

    // 2. sitemap.xml limpo (sem changefreq nem priority).
    const respSitemap = await request.get('/sitemap.xml')
    expect(respSitemap.status(), 'status de /sitemap.xml').toBe(200)
    expect(respSitemap.headers()['content-type'] ?? '', 'Content-Type de /sitemap.xml').toContain('application/xml')
    const textoSitemap = await respSitemap.text()
    expect(textoSitemap, '<urlset em sitemap.xml').toContain('<urlset')
    expect(textoSitemap, '<loc> da home canônica em sitemap.xml').toMatch(/<loc>https?:\/\/[^<]+\/<\/loc>/)
    expect(textoSitemap, 'sem <changefreq> em sitemap.xml').not.toContain('<changefreq>')
    expect(textoSitemap, 'sem <priority> em sitemap.xml').not.toContain('<priority>')

    // 3. Artefatos gerados presentes na exportação estática (out/).
    expect(existsSync(path.join(RAIZ_PROJETO, 'out', 'robots.txt')), 'out/robots.txt existe').toBe(true)
    expect(existsSync(path.join(RAIZ_PROJETO, 'out', 'sitemap.xml')), 'out/sitemap.xml existe').toBe(true)
    expect(
      existsSync(path.join(RAIZ_PROJETO, 'out', OG_IMAGEM_CAMINHO.replace(/^\//, ''))),
      'imagem OG existe em out/',
    ).toBe(true)

    // 4. Hidratação sem console.error nem pageerror + metadados on-page e sociais.
    const errosConsole: string[] = []
    const errosPagina: string[] = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') errosConsole.push(msg.text())
    })
    page.on('pageerror', (erro) => errosPagina.push(erro.message))

    await page.goto('/')
    await esperarEntrada(page)
    expect(errosConsole, 'console.error na hidratação').toEqual([])
    expect(errosPagina, 'pageerror na hidratação').toEqual([])

    const lerMeta = async (seletor: string): Promise<string | null> =>
      page.locator(seletor).first().getAttribute('content')

    await expect(page).toHaveTitle(TITULO)
    const canonical = await page.locator('link[rel="canonical"]').first().getAttribute('href')
    expect(canonical, 'link rel="canonical" presente').toBeTruthy()
    if (canonical) {
      const urlCanonical = new URL(canonical)
      expect(['http:', 'https:'], 'canonical absoluto').toContain(urlCanonical.protocol)
    }

    const descricao = await lerMeta('meta[name="description"]')
    expect(descricao, 'meta description').toBe(DESCRICAO)
    expect(descricao?.length ?? 0, 'comprimento de meta description ≤ 165').toBeLessThanOrEqual(165)

    const robotsMeta = (await lerMeta('meta[name="robots"]')) ?? ''
    const googlebotMeta = (await lerMeta('meta[name="googlebot"]')) ?? ''
    expect(`${robotsMeta} ${googlebotMeta}`, 'max-image-preview:large presente').toContain('max-image-preview:large')

    expect(await lerMeta('meta[property="og:title"]'), 'og:title').toBe(TITULO)
    expect(await lerMeta('meta[property="og:description"]'), 'og:description').toBe(DESCRICAO)
    expect(await lerMeta('meta[property="og:site_name"]'), 'og:site_name').toBe(NOME_COMPLETO)
    expect(await lerMeta('meta[property="og:locale"]'), 'og:locale').toBe('pt_BR')
    expect(await lerMeta('meta[name="twitter:card"]'), 'twitter:card').toBe('summary_large_image')
    expect(await lerMeta('meta[name="twitter:title"]'), 'twitter:title').toBe(TITULO)
    expect(await lerMeta('meta[name="twitter:description"]'), 'twitter:description').toBe(DESCRICAO)

    // 5. Exatamente 1 bloco JSON-LD válido e validado por type guards explícitos.
    const blocosJsonLd = page.locator('script[type="application/ld+json"]')
    await expect(blocosJsonLd).toHaveCount(1)
    const brutoJsonLd = (await blocosJsonLd.first().textContent()) ?? ''
    expect(brutoJsonLd.trim().length, 'conteúdo JSON-LD não vazio').toBeGreaterThan(0)

    for (const proibido of [
      'ProfessionalService',
      'LocalBusiness',
      'streetAddress',
      'postalCode',
      'aggregateRating',
      'review',
      'priceRange',
      'openingHoursSpecification',
    ]) {
      expect(brutoJsonLd, `termo proibido ${proibido} ausente no JSON-LD`).not.toContain(`"${proibido}"`)
    }

    const documento: unknown = JSON.parse(brutoJsonLd)
    expect(ehRegistroJson(documento), 'JSON-LD raiz é objeto').toBe(true)
    if (!ehRegistroJson(documento)) return

    expect(lerStringJson(documento, '@context'), '@context Schema.org').toBe('https://schema.org')
    const grafo = lerListaRegistros(documento['@graph'])
    expect(grafo.length, 'nós em @graph').toBeGreaterThanOrEqual(6)

    const porTipo = (tipo: string) => grafo.filter((no) => lerStringJson(no, '@type') === tipo)

    const websites = porTipo('WebSite')
    expect(websites, '1 nó WebSite').toHaveLength(1)
    const website = websites[0]
    if (website) {
      expect(lerStringJson(website, 'name'), 'WebSite.name').toBe(NOME_COMPLETO)
      expect(lerStringJson(website, 'inLanguage'), 'WebSite.inLanguage').toBe('pt-BR')
    }

    const paginas = porTipo('ProfilePage')
    expect(paginas, '1 nó ProfilePage').toHaveLength(1)
    const profilePage = paginas[0]
    if (profilePage) {
      expect(lerStringJson(profilePage, 'name'), 'ProfilePage.name').toBe(TITULO)
      expect(ehRegistroJson(profilePage.mainEntity), 'ProfilePage.mainEntity').toBe(true)
      expect(lerStringJson(profilePage, 'dateModified'), 'ProfilePage.dateModified').toMatch(/^\d{4}-\d{2}-\d{2}$/)
    }

    const pessoas = porTipo('Person')
    expect(pessoas, '1 nó Person').toHaveLength(1)
    const pessoa = pessoas[0]
    if (pessoa) {
      expect(lerStringJson(pessoa, 'name'), 'Person.name').toBe(NOME_COMPLETO)
      expect(Object.hasOwn(pessoa, 'telephone'), 'Person sem telephone').toBe(false)
      expect(Object.hasOwn(pessoa, 'areaServed'), 'Person sem areaServed').toBe(false)
      expect(
        Array.isArray(pessoa.sameAs) && pessoa.sameAs.includes('https://github.com/ledickmann'),
        'sameAs GitHub',
      ).toBe(true)
      expect(Array.isArray(pessoa.sameAs) && pessoa.sameAs.includes(PERFIL_LINKEDIN), 'sameAs LinkedIn').toBe(true)
      expect(brutoJsonLd.toLowerCase(), 'Credly ausente no JSON-LD').not.toContain('credly')
    }

    const servicos = porTipo('Service')
    expect(servicos, '3 nós Service').toHaveLength(SERVICOS.length)
    expect(
      servicos.map((s) => lerStringJson(s, 'name')),
      'nomes dos Service alinhados a SERVICOS',
    ).toEqual(SERVICOS.map((s) => s.nome))
    for (const servico of servicos) {
      const areas = lerListaRegistros(servico.areaServed).map((a) => lerStringJson(a, 'name'))
      expect(areas, 'Service.areaServed inclui Blumenau').toContain(MUNICIPIO)
      for (const cidade of CIDADES_REGIAO) {
        expect(areas, `Service.areaServed inclui ${cidade}`).toContain(cidade)
      }
      expect(areas, 'Service.areaServed inclui Santa Catarina').toContain('Santa Catarina')
      expect(areas, 'Service.areaServed inclui Brasil').toContain('Brasil')
    }

    const trabalhosJson = porTipo('CreativeWork')
    expect(trabalhosJson, '3 nós CreativeWork').toHaveLength(TRABALHOS_REAIS.length)
    expect(
      trabalhosJson.map((t) => lerStringJson(t, 'name')),
      'nomes dos CreativeWork alinhados a TRABALHOS_REAIS',
    ).toEqual(TRABALHOS_REAIS.map((t) => t.nome))
    for (const item of trabalhosJson) {
      expect(lerStringJson(item, 'url'), 'CreativeWork.url https:').toMatch(/^https:\/\//)
    }
  })
})

// Checagens da página (docs/especificacao.md §5): X1 a X5 e X7 a X9 (X6 em tests/rede.spec.ts).

for (const [tela, opcoes, ehDesktop] of [
  ['375×667', CELULAR_375, false],
  ['390×844', CELULAR, false],
  ['1280×720', { viewport: { width: 1280, height: 720 } }, true],
  ['1440×900', DESKTOP, true],
] as const) {
  test.describe(`X1 primeira tela e largura (${tela})`, () => {
    test.use(opcoes)
    for (const modo of MODOS)
      test(`X1 ${tela}, ${modo}: monograma, h1, apoio e whatsapp-hero sem rolar, e nada passa da largura`, async ({
        page,
      }) => {
        await abrir(page, modo)
        for (const seletor of ['svg[data-monograma="DLK"]', 'h1', '.sinapse-apoio', '[data-testid="whatsapp-hero"]']) {
          expect(await algumDentroDaViewport(page, seletor), `${seletor} visível dentro da viewport`).toBe(true)
        }
        if (ehDesktop) {
          const atalhoCabecalho = page.locator('[data-testid="whatsapp-cabecalho"]')
          await expect(atalhoCabecalho).toBeVisible()
          await expect(atalhoCabecalho).toHaveAttribute('href', linkWhatsApp())
          const caixaAtalho = await atalhoCabecalho.boundingBox()
          expect(caixaAtalho, 'dimensões do atalho WhatsApp no cabeçalho').not.toBeNull()
          if (caixaAtalho) expect(caixaAtalho.height).toBeGreaterThanOrEqual(44)
          expect(
            await algumDentroDaViewport(page, '[data-testid="whatsapp-cabecalho"]'),
            'atalho WhatsApp do cabeçalho dentro da viewport',
          ).toBe(true)
        }
        // Para em cada seção até o IntersectionObserver revelar o que entra ao rolar; depois, no fim da página.
        const secoes = page.locator('section')
        for (let i = 0; i < (await secoes.count()); i++) {
          await secoes.nth(i).scrollIntoViewIfNeeded()
          await expect(secoes.nth(i), `section ${i} revelada`).not.toHaveAttribute('data-visto', 'false')
        }
        await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }))
        await esperarEntrada(page)
        const largura = await page.evaluate(() => ({
          rolagem: document.documentElement.scrollWidth,
          janela: innerWidth,
        }))
        expect(largura.rolagem, `scrollWidth com janela de ${largura.janela} px`).toBeLessThanOrEqual(largura.janela)
      })
  })
}

test.describe('X1 largura intermediária sem rolagem horizontal nem cabeçalho cortado (768 a 1024)', () => {
  for (const larguraAlvo of [768, 1024] as const) {
    for (const modo of MODOS)
      test(`X1 ${larguraAlvo}px, ${modo}: cabeçalho com atalho WhatsApp sem overflow horizontal`, async ({
        browser,
        baseURL,
      }) => {
        const contexto = await browser.newContext({ viewport: { width: larguraAlvo, height: 800 }, baseURL })
        try {
          const page = await contexto.newPage()
          await abrir(page, modo)
          const atalho = page.locator('[data-testid="whatsapp-cabecalho"]')
          await expect(atalho).toBeVisible()
          await expect(atalho).toHaveAttribute('href', linkWhatsApp())
          const largura = await page.evaluate(() => ({
            rolagem: document.documentElement.scrollWidth,
            janela: innerWidth,
          }))
          expect(largura.rolagem, `scrollWidth em ${larguraAlvo} px`).toBeLessThanOrEqual(largura.janela)
        } finally {
          await contexto.close()
        }
      })
  }

  // O scrollWidth não vê este vazamento: o que passa da largura num elemento fixo não aumenta a rolagem da página.
  for (const modo of MODOS)
    test(`X1 768 a 880 px, ${modo}: atalho WhatsApp inteiro dentro do respiro do cabeçalho, sem perder item nem altura`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 768, height: 800 })
      await abrir(page, modo)
      const vazamentos: string[] = []
      for (const largura of [768, 772, 776, 780, 784, 788, 792, 796, 800, 816, 832, 848, 863, 864, 880]) {
        await page.setViewportSize({ width: largura, height: 800 })
        const medida = await page.locator('.sinapse-cabecalho').evaluate((cabecalho) => {
          const atalho = cabecalho.querySelector('[data-testid="whatsapp-cabecalho"]')
          const itens = [...cabecalho.querySelectorAll('.sinapse-nav-link'), ...(atalho ? [atalho] : [])]
          const limite = cabecalho.getBoundingClientRect().right - parseFloat(getComputedStyle(cabecalho).paddingRight)
          return {
            janela: innerWidth,
            passou: atalho ? atalho.getBoundingClientRect().right - limite : Infinity,
            visiveis: itens.filter((item) => item.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
              .length,
            menorAltura: Math.min(...itens.map((item) => item.getBoundingClientRect().height)),
          }
        })
        expect(medida.janela, 'largura aplicada à janela').toBe(largura)
        expect(medida.visiveis, `itens visíveis do cabeçalho em ${largura} px`).toBe(NAV.length + 1)
        expect(medida.menorAltura, `altura dos itens do cabeçalho em ${largura} px`).toBeGreaterThanOrEqual(44)
        if (medida.passou > 0.5) vazamentos.push(`${largura} px: ${medida.passou.toFixed(1)} px além do respiro`)
      }
      expect(vazamentos, 'larguras em que o atalho invade o respiro direito do cabeçalho').toEqual([])
    })
})

test.describe('X1 refluxo 320 px (WCAG 1.4.10) e espaçamento de texto (WCAG 1.4.12)', () => {
  const coletarCortesTexto = (page: Page) =>
    page.evaluate(() => {
      const seletores = 'h1, h2, .sinapse-nome, .sinapse-titulo-gigante, .sinapse-frase, .sinapse-botao'
      const cortes: { seletor: string; texto: string; scrollWidth: number; clientWidth: number }[] = []
      for (const el of Array.from(document.querySelectorAll(seletores))) {
        if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue
        const sw = Math.round(el.scrollWidth)
        const cw = Math.round(el.clientWidth)
        if (cw > 0 && sw > cw + 2) {
          cortes.push({
            seletor: `${el.tagName.toLowerCase()}.${Array.from(el.classList).join('.')}`,
            texto: (el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40),
            scrollWidth: sw,
            clientWidth: cw,
          })
        }
      }
      return {
        rolagem: document.documentElement.scrollWidth,
        janela: window.innerWidth,
        cortes,
      }
    })

  for (const modo of MODOS)
    test(`X1 320×568, ${modo}: sem rolagem horizontal nem recorte em títulos e botões (WCAG 1.4.10)`, async ({
      browser,
      baseURL,
    }) => {
      const contexto = await browser.newContext({ ...CELULAR, viewport: { width: 320, height: 568 }, baseURL })
      try {
        const page = await contexto.newPage()
        await abrir(page, modo)
        await page.evaluate(() => document.fonts.ready)

        const secoes = page.locator('section')
        for (let i = 0; i < (await secoes.count()); i++) {
          await secoes.nth(i).scrollIntoViewIfNeeded()
          await expect(secoes.nth(i), `section ${i} revelada em 320 px`).not.toHaveAttribute('data-visto', 'false')
        }

        const resultado = await coletarCortesTexto(page)
        expect(resultado.rolagem, 'scrollWidth em 320 px').toBeLessThanOrEqual(resultado.janela)
        expect(resultado.cortes, 'títulos ou botões cortados em 320 px').toEqual([])
      } finally {
        await contexto.close()
      }
    })

  for (const modo of MODOS)
    test(`X1 390×844, ${modo}: sem rolagem horizontal nem recorte sob espaçamento de texto WCAG 1.4.12`, async ({
      browser,
      baseURL,
    }) => {
      const contexto = await browser.newContext({ ...CELULAR, baseURL })
      try {
        const page = await contexto.newPage()
        await abrir(page, modo)
        await page.evaluate(() => document.fonts.ready)
        await page.addStyleTag({
          content: `
          * {
            line-height: 1.5 !important;
            letter-spacing: 0.12em !important;
            word-spacing: 0.16em !important;
          }
          p {
            margin-bottom: 2em !important;
          }
        `,
        })

        const secoes = page.locator('section')
        for (let i = 0; i < (await secoes.count()); i++) {
          await secoes.nth(i).scrollIntoViewIfNeeded()
          await expect(secoes.nth(i), `section ${i} revelada sob WCAG 1.4.12`).not.toHaveAttribute(
            'data-visto',
            'false',
          )
        }

        const resultado = await coletarCortesTexto(page)
        expect(resultado.rolagem, 'scrollWidth em 390 px com WCAG 1.4.12').toBeLessThanOrEqual(resultado.janela)
        expect(resultado.cortes, 'títulos ou botões cortados em 390 px com WCAG 1.4.12').toEqual([])
      } finally {
        await contexto.close()
      }
    })
})

test.describe('X2 hover e foco levam ao mesmo estado (1440)', () => {
  test.use(DESKTOP)
  for (const modo of MODOS)
    test(`X2, ${modo}: todo [data-efeito] fica com data-ativo="true" por hover e por foco com Tab`, async ({
      page,
    }) => {
      await abrir(page, modo)
      const efeitos = page.locator('[data-efeito]')
      const alvos = Array.from({ length: await efeitos.count() }, (_, i) => i)
      expect(alvos.length, '[data-efeito] na página').toBeGreaterThan(0)

      for (const indice of alvos) {
        const el = efeitos.nth(indice)
        await el.scrollIntoViewIfNeeded()
        await el.hover()
        await expect(el, `hover no efeito ${indice}`).toHaveAttribute('data-ativo', 'true')
        await page.mouse.move(0, 0)
        await expect(el, `fim do hover no efeito ${indice}`).toHaveAttribute('data-ativo', 'false')
      }

      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
      await page.mouse.move(0, 0)
      for (const indice of alvos) {
        const el = efeitos.nth(indice)
        let focado = false
        for (let i = 0; i < 120 && !focado; i++) {
          await page.keyboard.press('Tab')
          focado = await el.evaluate((no) => no === document.activeElement)
        }
        expect(focado, `Tab chega ao efeito ${indice}`).toBe(true)
        await expect(el, `foco no efeito ${indice}`).toHaveAttribute('data-ativo', 'true')
      }
    })
})

test.describe('X3 paridade de texto (1440)', () => {
  test('X3: o texto de main sem aria-hidden é o mesmo no calmo, ligado, com menos movimento e sem JavaScript', async ({
    browser,
    baseURL,
  }) => {
    const ler = async (modo: (typeof MODOS)[number], opcoes: BrowserContextOptions = {}): Promise<TextoDoMain> => {
      const contexto = await browser.newContext({ ...DESKTOP, baseURL, ...opcoes })
      try {
        const page = await contexto.newPage()
        if (opcoes.javaScriptEnabled === false) await page.goto('/')
        else await abrir(page, modo)
        return await textoDoMain(page)
      } finally {
        await contexto.close()
      }
    }
    const modos: Record<string, TextoDoMain> = {
      calmo: await ler('calmo'),
      ligado: await ler('ligado'),
      'ligado com menos movimento': await ler('ligado', { reducedMotion: 'reduce' }),
      'sem JavaScript': await ler('calmo', { javaScriptEnabled: false }),
    }

    const base = modos.calmo.visivel
    expect(base.length, 'texto de main no calmo').toBeGreaterThan(100)
    for (const [modo, texto] of Object.entries(modos)) {
      expect(texto.h1, `h1 (${modo})`).toBe(1)
      expect(texto.visivel, `texto de main (${modo})`).toBe(base)
      const visiveis = palavras(texto.porNo)
      const soOcultas = [...palavras(texto.oculto)].filter((palavra) => !visiveis.has(palavra))
      expect(soOcultas, `palavras que só existem em nós aria-hidden (${modo})`).toEqual([])
    }
  })
})

test.describe('X4 movimento reduzido: página estática e completa (1440)', () => {
  test.use({ ...DESKTOP, reducedMotion: 'reduce' })
  test('X4: com a arte ligada, data-motion="reduzido", Dendê parado e todas as section visíveis sem rolar', async ({
    page,
  }) => {
    await abrir(page, 'ligado')
    await expect(page.locator('.sinapse-invol')).toHaveAttribute('data-motion', 'reduzido')
    // D-05 Opção A: o Dendê do cabeçalho permanece em quadro estático, sem trocar pixels.
    const mascoteCabecalho = page.locator('.sinapse-cabecalho .sinapse-mascote')
    await expect(mascoteCabecalho).toHaveAttribute('data-mascote', '')
    const lerQuadroMascote = () =>
      mascoteCabecalho.evaluate((el) => {
        const caixa = document.querySelector('.sinapse-passeio-btn')?.getBoundingClientRect() ?? new DOMRect()
        let pixelsVisiveis = 0
        let assinatura = ''
        if (el instanceof HTMLCanvasElement) {
          const ctx = el.getContext('2d')
          if (ctx && el.width > 0 && el.height > 0) {
            const dados = ctx.getImageData(0, 0, el.width, el.height).data
            for (let i = 3; i < dados.length; i += 4) {
              if ((dados[i] ?? 0) > 0) pixelsVisiveis += 1
            }
            assinatura = Array.from(dados).join(',')
          }
        }
        return { largura: caixa.width, altura: caixa.height, pixelsVisiveis, assinatura }
      })
    const dadosMascoteAntes = await lerQuadroMascote()
    expect(dadosMascoteAntes.largura, 'largura do Dendê do cabeçalho (px)').toBeGreaterThanOrEqual(36)
    expect(
      Math.abs(dadosMascoteAntes.largura - dadosMascoteAntes.altura),
      'o lugar do Dendê do cabeçalho é quadrado',
    ).toBeLessThanOrEqual(0.5)
    expect(dadosMascoteAntes.pixelsVisiveis, 'pixels renderizados no canvas do Dendê do cabeçalho').toBeGreaterThan(20)
    await page.waitForTimeout(1500)
    const dadosMascoteDepois = await lerQuadroMascote()
    expect(dadosMascoteDepois.assinatura, 'Dendê do cabeçalho estático em movimento reduzido (D-05)').toBe(
      dadosMascoteAntes.assinatura,
    )
    // Visíveis antes de rolar: nada espera a rolagem para aparecer.
    const visiveis = await page.evaluate(() =>
      Array.from(document.querySelectorAll('section')).map((secao) => {
        const caixa = secao.getBoundingClientRect()
        return (
          secao.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
          caixa.width > 0 &&
          caixa.height > 0
        )
      }),
    )
    expect(visiveis.length, 'section na página').toBeGreaterThanOrEqual(3)
    expect(visiveis.every(Boolean), `section visíveis: ${JSON.stringify(visiveis)}`).toBe(true)
    // E continuam visíveis quando a rolagem chega a cada uma.
    const secoes = page.locator('section')
    for (let i = 0; i < visiveis.length; i++) {
      const secao = secoes.nth(i)
      await secao.scrollIntoViewIfNeeded()
      await expect(secao, `section ${i}`).toBeVisible()
      const visivel = await secao.evaluate((el) =>
        el.checkVisibility({ opacityProperty: true, visibilityProperty: true }),
      )
      expect(visivel, `section ${i} sem opacidade 0 nem visibility hidden`).toBe(true)
    }
  })
})

for (const [tela, opcoes] of [
  ['390×844', CELULAR],
  ['1440×900', DESKTOP],
] as const) {
  test.describe(`X4 controle da arte (WCAG 2.2.2, ${tela})`, () => {
    test.use(opcoes)
    test(`X4 ${tela}: a tecla liga e desliga 100% das animações, do fundo e dos mascotes, também pelo teclado`, async ({
      page,
    }) => {
      await abrir(page, 'calmo')
      const invol = page.locator('.sinapse-invol')
      const tecla = page.getByTestId('ligar-animacoes')
      const infinitas = () =>
        page.evaluate(
          () =>
            document
              .getAnimations()
              .filter((a) => a.playState === 'running' && a.effect?.getComputedTiming().iterations === Infinity).length,
        )
      await expect(tecla).toBeVisible()
      await expect(tecla).toHaveAccessibleName('Ligar animações')
      const caixa = await tecla.boundingBox()
      expect(caixa?.height ?? 0, 'altura mínima da tecla').toBeGreaterThanOrEqual(44)

      // No calmo, a tecla vem logo depois do cabeçalho na ordem do Tab.
      await page.locator('header a:visible, header button:visible').last().focus()
      await page.keyboard.press('Tab')
      await expect(tecla).toBeFocused()
      const contorno = await tecla.evaluate((el) => {
        const estilo = getComputedStyle(el)
        return { largura: Number.parseFloat(estilo.outlineWidth) || 0, estilo: estilo.outlineStyle }
      })
      expect(contorno.largura, 'outline-width da tecla').toBeGreaterThanOrEqual(3)
      expect(contorno.estilo, 'outline-style da tecla').not.toBe('none')

      for (const volta of ['primeira', 'segunda'] as const) {
        await expect(tecla, `calma, ${volta} vez`).toHaveAttribute('aria-pressed', 'false')
        await expect(invol).toHaveAttribute('data-motion', 'reduzido')
        await expect(page.locator('canvas')).toHaveCount(0)
        expect(await infinitas(), `animações infinitas no calmo, ${volta} vez`).toBe(0)

        await page.keyboard.press('Enter')
        await expect(tecla, `ligada, ${volta} vez`).toHaveAttribute('aria-pressed', 'true')
        await expect(invol).toHaveAttribute('data-motion', 'normal')
        await expect(invol).toHaveAttribute('data-camadas', 'todas')
        await expect(page.locator('canvas.sinapse-fundo')).toHaveCount(1)
        await expect(page.locator('canvas[data-mascote]').first()).toBeAttached()
        expect(await infinitas(), `animações infinitas com a arte ligada, ${volta} vez`).toBeGreaterThan(0)
        await page.keyboard.press('Enter')
      }
    })
  })
}

test.describe('X4 tecla de ligar: lugar, congelamento e "menos movimento"', () => {
  const EXPLICACAO = 'Seu aparelho pede menos movimento'

  for (const [largura, altura] of [
    [320, 568],
    [375, 667],
    [390, 844],
    [412, 844],
    [455, 844],
    [640, 900],
    [768, 1024],
    [1024, 768],
    [1280, 720],
    [1440, 900],
  ] as const) {
    test.describe(`${largura} px`, () => {
      const viewport = { width: largura, height: altura }
      test.use(largura < 768 ? { ...CELULAR, viewport } : { viewport })
      test(`X4 ${largura} px: a tecla fecha o nome na primeira tela, com 44×44 px e sem encostar na faixa`, async ({
        page,
      }) => {
        await abrir(page, 'calmo')
        const medir = () =>
          page.evaluate(() => {
            const caixa = (seletor: string) => {
              const el = document.querySelector(seletor)
              if (!el) throw new Error(`sem ${seletor}`)
              return el.getBoundingClientRect()
            }
            const palavra = Array.from(
              document.querySelectorAll('.sinapse-palavra, .sinapse-palavra-btn .sinapse-decod-real'),
            ).at(-1)
            if (!palavra) throw new Error('sem a última palavra do nome')
            // Um inline-block vazio assenta na linha de base: é a base das letras, sem depender da métrica da fonte.
            const prumo = document.createElement('span')
            prumo.style.display = 'inline-block'
            palavra.append(prumo)
            const base = prumo.getBoundingClientRect().bottom
            prumo.remove()
            const tecla = caixa('[data-testid="ligar-animacoes"]')
            const faixa = caixa('.sinapse-marquee')
            return {
              largura: tecla.width,
              altura: tecla.height,
              esquerda: tecla.left,
              direita: tecla.right,
              topo: tecla.top,
              pe: tecla.bottom,
              vaoDoNome: tecla.left - palavra.getBoundingClientRect().right,
              desnivelDaBase: caixa('.sinapse-tecla-placa').bottom - base,
              vaoDaFaixa: faixa.top - tecla.bottom,
              erroDaFaisca: caixa('.sinapse-tecla-faisca').bottom - faixa.top,
            }
          })

        const convite = await page.evaluate(() => {
          const el = document.querySelector('.sinapse-tecla-convite')
          const faixa = document.querySelector('.sinapse-marquee')
          if (!el || !faixa) throw new Error('sem o convite ou a faixa')
          const caixa = el.getBoundingClientRect()
          const linha = document.createRange()
          const cobre = Array.from(document.querySelectorAll('.sinapse-palavra, header')).some((outro) => {
            linha.selectNodeContents(outro)
            const c = (outro.tagName === 'HEADER' ? outro : linha).getBoundingClientRect()
            return c.left < caixa.right && caixa.left < c.right && c.top < caixa.bottom && caixa.top < c.bottom
          })
          return {
            texto: getComputedStyle(el, '::before').content,
            direita: caixa.right,
            vaoDaFaixa: faixa.getBoundingClientRect().top - caixa.bottom,
            cobre,
          }
        })
        expect(convite.texto, 'convite ao lado da tecla').toContain('dê play')
        expect(convite.direita, 'convite inteiro na tela').toBeLessThanOrEqual(largura)
        expect(convite.vaoDaFaixa, 'convite acima da faixa').toBeGreaterThan(0)
        expect(convite.cobre, 'convite sobre o nome ou o cabeçalho').toBe(false)

        for (const modo of MODOS) {
          if (modo === 'ligado') await ligar(page)
          const m = await medir()
          expect(m.largura, `${modo}: largura de toque`).toBeGreaterThanOrEqual(44)
          expect(m.altura, `${modo}: altura de toque`).toBeGreaterThanOrEqual(44)
          expect(m.topo, `${modo}: tecla dentro da primeira tela, em cima`).toBeGreaterThanOrEqual(0)
          expect(m.pe, `${modo}: tecla dentro da primeira tela, embaixo`).toBeLessThanOrEqual(altura)
          expect(m.direita, `${modo}: tecla dentro da tela, à direita`).toBeLessThanOrEqual(largura)
          expect(m.vaoDaFaixa, `${modo}: distância entre a tecla e a faixa`).toBeGreaterThan(0)
          expect(Math.abs(m.vaoDoNome - 24), `${modo}: desvio dos 24 px à direita do nome`).toBeLessThanOrEqual(1)
          expect(Math.abs(m.desnivelDaBase), `${modo}: desnível entre a placa e a base das letras`).toBeLessThanOrEqual(
            0.5,
          )
          expect(
            Math.abs(m.erroDaFaisca),
            `${modo}: desvio entre o pouso da faísca e a borda da faixa`,
          ).toBeLessThanOrEqual(0.5)
        }

        // A mesma fonte tem métricas diferentes no Windows e nos outros sistemas: outra fonte faz o papel deles.
        const outraFonte = await page.addStyleTag({ content: '.sinapse-nome { font-family: serif !important; }' })
        const comOutra = await medir()
        expect(Math.abs(comOutra.desnivelDaBase), 'desnível com outra métrica de fonte').toBeLessThanOrEqual(0.5)
        expect(comOutra.vaoDaFaixa, 'distância até a faixa com outra métrica de fonte').toBeGreaterThan(0)
        await outraFonte.evaluate((el) => {
          if (el instanceof Element) el.remove()
        })

        await page.addStyleTag({ content: '* { letter-spacing: 0.12em !important; }' })
        expect((await medir()).direita, 'tecla inteira com espaçamento de texto (WCAG 1.4.12)').toBeLessThanOrEqual(
          largura,
        )
      })
    })
  }

  test('X4: a faixa corre de ponta a ponta, sem buraco no fim da volta, até em monitor largo', async ({ page }) => {
    await abrir(page, 'ligado')
    for (const largura of [320, 1023, 1024, 1440, 2560, 3440]) {
      await page.setViewportSize({ width: largura, height: 900 })
      const faixa = await page.evaluate(() => {
        const largo = (seletor: string) => document.querySelector(seletor)?.getBoundingClientRect().width ?? 0
        return {
          janela: largo('.sinapse-marquee-janela'),
          pagina: document.documentElement.clientWidth,
          sobraNoFim:
            largo('.sinapse-marquee-trilho') -
            largo('.sinapse-marquee-copia:not(.sinapse-marquee-copia-antes)') -
            largo('.sinapse-marquee-janela'),
        }
      })
      expect(faixa.janela, `faixa de borda a borda em ${largura} px`).toBeGreaterThanOrEqual(faixa.pagina)
      expect(faixa.sobraNoFim, `texto além da borda no fim da volta em ${largura} px`).toBeGreaterThanOrEqual(0)
    }
  })

  test.describe('no toque', () => {
    test.use(CELULAR)

    test('X4: a tecla afunda quando o dedo encosta, antes de soltar, e volta se ele rola a página', async ({
      page,
    }) => {
      await abrir(page, 'calmo')
      const tecla = page.getByTestId('ligar-animacoes')
      const capa = page.locator('.sinapse-tecla-capa')
      const altura = async () => (await capa.boundingBox())?.y ?? Number.NaN
      const caixa = await tecla.boundingBox()
      if (!caixa) throw new Error('tecla sem caixa')
      const ponto = { x: caixa.x + 22, y: caixa.y + 22 }
      const cdp = await page.context().newCDPSession(page)
      const dedo = (type: 'touchStart' | 'touchEnd' | 'touchCancel') =>
        cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchStart' ? [ponto] : [] })

      const emRepouso = await altura()
      await dedo('touchStart')
      await expect.poll(altura, 'afundada com o dedo em cima').toBe(emRepouso + 8)
      await expect(tecla, 'encostar ainda não liga').toHaveAttribute('aria-pressed', 'false')
      await dedo('touchCancel')
      await expect.poll(altura, 'de volta quando o gesto vira rolagem').toBe(emRepouso)

      await tecla.tap()
      await expect(tecla).toHaveAttribute('aria-pressed', 'true')
      await expect(page.locator('[data-retomando="true"]')).toHaveCount(0)
      await expect.poll(altura, 'ligada, ela fica apertada').toBe(emRepouso + 8)
      await dedo('touchStart')
      await expect.poll(altura, 'ligada, ela ainda responde ao dedo').toBe(emRepouso + 10)
      await dedo('touchCancel')
      await expect.poll(altura).toBe(emRepouso + 8)
    })
  })

  test.describe('no computador', () => {
    test.use(DESKTOP)

    test('X4: ao desligar, tudo para já no quadro seguinte, inclusive a tecla e o ponto de luz', async ({ page }) => {
      await abrir(page, 'ligado')
      const tecla = page.getByTestId('ligar-animacoes')
      const luzAndando = () =>
        page
          .locator('.sinapse-tecla-luz i')
          .evaluateAll((els) => els.filter((el) => el.getAnimations().some((a) => a.playState === 'running')).length)
      expect(await luzAndando(), 'ponto de luz dando a volta com a arte ligada').toBeGreaterThan(0)

      const quadros = await tecla.evaluate(async (el) => {
        const ler = () => ({
          movimento: document.querySelector('.sinapse-invol')?.getAttribute('data-motion'),
          rodando: document.getAnimations().filter((a) => a.playState === 'running').length,
          capa: document.querySelector('.sinapse-tecla-capa')?.getBoundingClientRect().top,
        })
        const proximo = () => new Promise<void>((ok) => requestAnimationFrame(() => ok()))
        if (el instanceof HTMLElement) el.click()
        await proximo()
        const primeiro = ler()
        for (let i = 0; i < 20; i++) await proximo()
        return { primeiro, depois: ler() }
      })
      expect(quadros.primeiro.movimento).toBe('reduzido')
      expect(quadros.primeiro.rodando, 'animações e transições no quadro seguinte ao clique').toBe(0)
      expect(quadros.primeiro.capa, 'tecla afundada no ato, sem trajeto').toBe(quadros.depois.capa)
      expect(await luzAndando(), 'ponto de luz parado').toBe(0)
    })

    test('X4: ao ligar, a tecla salta uma vez e solta a faísca, e desligar no meio disso para tudo', async ({
      page,
    }) => {
      await abrir(page, 'calmo')
      const tecla = page.getByTestId('ligar-animacoes')
      const lugar = page.locator('.sinapse-tecla-lugar')
      const encenando = () =>
        lugar.evaluate((el) =>
          el
            .getAnimations({ subtree: true })
            .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity)
            .map((a) => (a instanceof CSSAnimation ? a.animationName : 'transição'))
            .sort(),
        )
      expect(await encenando(), 'nada encena antes do primeiro clique').toEqual([])

      const ligando = await tecla.evaluate(async (el) => {
        if (el instanceof HTMLElement) el.click()
        await new Promise<void>((ok) => requestAnimationFrame(() => ok()))
        const linhas = Array.from(document.querySelectorAll('.sinapse-nome-linha'))
        return {
          entrando: linhas.filter((l) => l.getAnimations().some((a) => a.playState === 'running')).length,
          opacidades: linhas.map((l) => Number(getComputedStyle(l).opacity)),
          naTecla: document
            .getAnimations()
            .filter((a) => a.effect instanceof KeyframeEffect && a.effect.target?.closest('.sinapse-tecla-lugar'))
            .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).length,
        }
      })
      expect(ligando.entrando, 'o nome não refaz a entrada, que apagaria a tecla').toBe(0)
      expect(ligando.opacidades).toEqual([1, 1, 1])
      expect(ligando.naTecla, 'salto, ícone e faísca ao ligar').toBeGreaterThanOrEqual(3)
      await expect(lugar).not.toHaveAttribute('data-retomando', 'true')
      expect(await encenando(), 'o salto acaba sozinho').toEqual([])

      await tecla.click()
      expect(await encenando(), 'desligar não tem animação').toEqual([])
      const interrompida = await tecla.evaluate(async (el) => {
        if (!(el instanceof HTMLElement)) return null
        el.click()
        await new Promise<void>((ok) => requestAnimationFrame(() => ok()))
        el.click()
        await new Promise<void>((ok) => requestAnimationFrame(() => ok()))
        return el.closest('.sinapse-tecla-lugar')?.getAnimations({ subtree: true }).length
      })
      expect(interrompida, 'desligar no meio do salto').toBe(0)
      await expect(tecla).toHaveAttribute('aria-pressed', 'false')
    })

    test('X4: se o aparelho passa a pedir menos movimento, a arte ligada para onde está e volta depois', async ({
      page,
    }) => {
      await abrir(page, 'calmo')
      const tecla = page.getByTestId('ligar-animacoes')
      const invol = page.locator('.sinapse-invol')
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await expect(tecla, 'no calmo não há o que explicar').toHaveAccessibleDescription('')
      await page.emulateMedia({ reducedMotion: 'no-preference' })

      await ligar(page)
      await expect(tecla).toHaveAccessibleDescription('')
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await expect(invol).toHaveAttribute('data-motion', 'reduzido')
      await expect(invol, 'a escolha da pessoa continua').toHaveAttribute('data-modo', 'ligado')
      await expect(tecla).toHaveAccessibleDescription(EXPLICACAO)

      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await expect(invol).toHaveAttribute('data-motion', 'normal')
      await expect(tecla).toHaveAccessibleDescription('')
    })
  })

  for (const [tela, opcoes] of [
    ['320×568', { ...CELULAR, viewport: { width: 320, height: 568 } }],
    ['390×844', CELULAR],
    ['768×1024', { viewport: { width: 768, height: 1024 } }],
    ['1440×900', DESKTOP],
  ] as const) {
    test.describe(`"menos movimento" (${tela})`, () => {
      test.use({ ...opcoes, reducedMotion: 'reduce' })
      test(`X4 ${tela}: com "menos movimento", a tecla liga a arte parada e explica por que ela não se mexe`, async ({
        page,
      }) => {
        await abrir(page, 'calmo')
        const tecla = page.getByTestId('ligar-animacoes')
        await expect(tecla).toHaveAccessibleName('Ligar animações')
        await expect(tecla).toHaveAccessibleDescription('')

        const balao = page.locator('.sinapse-tecla-balao')
        await expect(balao).toHaveCount(0)
        const textoAntes = (await textoDoMain(page)).visivel

        const caixa = await tecla.boundingBox()
        if (!caixa) throw new Error('tecla sem caixa')
        const [x, y] = [caixa.x + caixa.width / 2, caixa.y + caixa.height / 2]
        if ('hasTouch' in opcoes) await page.touchscreen.tap(x, y)
        else await page.mouse.click(x, y)
        await expect(balao, 'balão ao tocar').toBeVisible()
        await expect(tecla).toHaveAccessibleDescription(EXPLICACAO)
        expect(await balao.evaluate((el) => getComputedStyle(el, '::before').content)).toContain(EXPLICACAO)
        const lugar = await balao.boundingBox()
        if (!lugar) throw new Error('balão sem caixa')
        expect(lugar.x, 'balão inteiro na tela, à esquerda').toBeGreaterThanOrEqual(0)
        expect(lugar.x + lugar.width, 'balão inteiro na tela, à direita').toBeLessThanOrEqual(
          await page.evaluate(() => innerWidth),
        )
        expect(lugar.y + lugar.height, 'balão acima da tecla').toBeLessThanOrEqual(caixa.y)
        const palavra = await page.locator('.sinapse-palavra-btn').last().boundingBox()
        if (!palavra) throw new Error('nome sem caixa')
        expect(
          lugar.x >= palavra.x + palavra.width || lugar.y + lugar.height <= palavra.y,
          'balão fora do nome, que é da mesma cor',
        ).toBe(true)
        await expect(page.locator('.sinapse-invol')).toHaveAttribute('data-motion', 'reduzido')
        await expect(tecla).toHaveAttribute('aria-pressed', 'true')
        expect((await textoDoMain(page)).visivel, 'o balão não muda o texto da página (X3)').toBe(textoAntes)

        await page.mouse.move(0, 0)
        await expect(balao, 'o balão do toque some sozinho').toBeHidden({ timeout: 8000 })
        await page.locator('.sinapse-palavra-btn').last().focus()
        await page.keyboard.press('Tab')
        await expect(tecla).toBeFocused()
        await expect(balao, 'balão com o foco do teclado').toBeVisible()
        await page.keyboard.press('Tab')
        await expect(balao).toBeHidden()
      })
    })
  }
})

test.describe('X5 rede vertical responde a hover, foco e chaves (1440)', () => {
  test.use(DESKTOP)
  test('X5: hover, foco por Tab e clique atualizam data-lendo em ≤ 500 ms e data-vencedora em ≤ 5 s (≤ 500 ms em movimento reduzido)', async ({
    page,
    browser,
    baseURL,
  }) => {
    // Termina o hover em manutencao para que o foco por Tab começando em site teste uma troca real.
    const servicosHover = ['sistema', 'site', 'manutencao'] as const
    const servicosTab = ['site', 'sistema', 'manutencao'] as const

    await abrir(page, 'ligado')
    const grade = page.locator('.sinapse-servicos-grade')
    await grade.scrollIntoViewIfNeeded()

    // Hover em cada cartão de serviço.
    for (const id of servicosHover) {
      const cartao = page.locator(`.sinapse-servico[data-servico="${id}"]`)
      await cartao.scrollIntoViewIfNeeded()
      await cartao.hover()
      await expect(grade, `hover em ${id} marca data-lendo`).toHaveAttribute('data-lendo', id, { timeout: 500 })
      await expect(grade, `hover em ${id} elege data-vencedora`).toHaveAttribute('data-vencedora', id, {
        timeout: 5000,
      })
      await expect(cartao, `cartão ${id} marcado como vencedor`).toHaveAttribute('data-vencedora', 'true')
      await page.mouse.move(0, 0)
    }

    // Foco por teclado (Tab) chegando nos 3 cartões em sequência.
    const acaoRuido = page.locator('.sinapse-rede-acao')
    await acaoRuido.focus()
    for (const id of servicosTab) {
      const cartao = page.locator(`.sinapse-servico[data-servico="${id}"]`)
      let focado = false
      for (let t = 0; t < 12 && !focado; t++) {
        await page.keyboard.press('Tab')
        focado = await cartao.evaluate((el) => el === document.activeElement)
      }
      expect(focado, `Tab alcança o cartão ${id}`).toBe(true)
      await expect(grade, `foco em ${id} marca data-lendo`).toHaveAttribute('data-lendo', id, { timeout: 500 })
      await expect(grade, `foco em ${id} elege data-vencedora`).toHaveAttribute('data-vencedora', id, {
        timeout: 5000,
      })
    }

    // Clique numa chave tátil da barra da rede, conferindo aria-pressed exclusivo.
    const chaveSite = page.locator('.sinapse-rede-chave[data-servico="site"]')
    const chaveSistema = page.locator('.sinapse-rede-chave[data-servico="sistema"]')
    await chaveSite.click()
    await expect(grade, 'chave site elege data-vencedora').toHaveAttribute('data-vencedora', 'site', {
      timeout: 5000,
    })
    await expect(chaveSite, 'chave site com aria-pressed="true"').toHaveAttribute('aria-pressed', 'true')
    await expect(chaveSistema, 'chave sistema com aria-pressed="false"').toHaveAttribute('aria-pressed', 'false')

    // Bagunçar o desenho e clicar num pixel do sensor mantêm a rede funcional e com vencedora válida.
    await acaoRuido.click()
    await expect(grade, 'bagunçar mantém data-vencedora válida').toHaveAttribute(
      'data-vencedora',
      /^(site|sistema|manutencao)$/,
      { timeout: 5000 },
    )
    const canvas = page.locator('.sinapse-rede')
    const caixa = await canvas.boundingBox()
    expect(caixa, 'dimensões do canvas da rede').not.toBeNull()
    if (caixa) {
      await page.mouse.click(caixa.x + caixa.width / 2, caixa.y + 82)
      await expect(grade, 'clique no sensor mantém data-vencedora válida').toHaveAttribute(
        'data-vencedora',
        /^(site|sistema|manutencao)$/,
        { timeout: 5000 },
      )
    }

    // Movimento reduzido: vencedora assenta em até 500 ms sem esperar onda nem caminhada, e data-lendo volta a nenhum.
    const contextoReduzido = await browser.newContext({ ...DESKTOP, baseURL, reducedMotion: 'reduce' })
    try {
      const pageRed = await contextoReduzido.newPage()
      await abrir(pageRed, 'ligado')
      const gradeRed = pageRed.locator('.sinapse-servicos-grade')
      for (const id of servicosHover) {
        const cartao = pageRed.locator(`.sinapse-servico[data-servico="${id}"]`)
        await cartao.scrollIntoViewIfNeeded()
        await cartao.hover()
        await expect(gradeRed, `movimento reduzido: ${id} vence em ≤ 500 ms`).toHaveAttribute('data-vencedora', id, {
          timeout: 500,
        })
        await pageRed.mouse.move(0, 0)
        await expect(gradeRed, `movimento reduzido: data-lendo volta a nenhum após ${id}`).toHaveAttribute(
          'data-lendo',
          'nenhum',
          { timeout: 500 },
        )
      }
    } finally {
      await contextoReduzido.close()
    }
  })
})

test.describe('X7 placa interativa de Quem faz, sem telefone à mostra', () => {
  for (const [nome, rota] of [
    ['página calma', '/'],
    ['página ligada', '/'],
    ['404', '/nao-existe'],
  ] as const) {
    test(`X7: o telefone só existe no link do WhatsApp (${nome})`, async ({ page }) => {
      await page.goto(rota, { waitUntil: 'networkidle' })
      if (nome === 'página ligada') await ligar(page)
      await conferirLinksWhatsApp(page, 1)
      expect(await lugaresComTelefone(page), 'lugares com o telefone fora do link').toEqual([])
    })
  }

  test('X7: um toque na linha direta leva ao WhatsApp', async ({ browser, baseURL }) => {
    const contexto = await browser.newContext({ ...CELULAR_455, baseURL })
    try {
      const page = await contexto.newPage()
      await page.route('https://wa.me/**', (rota) => rota.fulfill({ status: 200, body: 'ok' }))
      await page.goto('/')
      await esperarEntrada(page)
      await page.locator('.sinapse-direta').tap()
      await page.waitForURL((url) => url.href === linkWhatsApp())
    } finally {
      await contexto.close()
    }
  })

  test('X7: hover e foco encaixam o plugue no conector e leem a assinatura na memória', async ({
    page,
    browser,
    baseURL,
  }) => {
    const distancia = (alvo: Page) =>
      alvo.evaluate(() => {
        const plugue = document.querySelector('.sinapse-direta-plugue')?.getBoundingClientRect()
        const conector = document.querySelector('.sinapse-direta-conector')?.getBoundingClientRect()
        return plugue && conector ? plugue.left - conector.right : null
      })
    await abrir(page, 'ligado')
    const link = page.locator('.sinapse-direta')
    const endereco = page.locator('.sinapse-ram-endereco')
    await link.scrollIntoViewIfNeeded()
    expect(await distancia(page), 'plugue solto em repouso').toBeGreaterThan(0)

    await link.hover()
    await expect.poll(() => distancia(page), 'plugue encaixado com o mouse').toBeLessThan(0)
    await expect(endereco).toHaveAttribute('data-endereco', '0x4000')
    await expect(page.locator('.sinapse-ram-legenda')).toHaveAttribute('data-legenda', 'chip 0 guarda 44')

    await page.mouse.move(0, 0)
    await expect.poll(() => distancia(page), 'plugue solto ao sair').toBeGreaterThan(0)
    await expect(endereco).toHaveAttribute('data-endereco', '0x4010')

    await page.locator('.sinapse-ram-chip[data-chip="7"]').focus()
    await page.keyboard.press('Tab')
    await expect(link).toBeFocused()
    await expect.poll(() => distancia(page), 'plugue encaixado com o teclado').toBeLessThan(0)
    await expect(endereco).toHaveAttribute('data-endereco', '0x4000')

    for (const modo of ['ligada com menos movimento', 'desligada'] as const) {
      const contexto = await browser.newContext({
        ...DESKTOP,
        baseURL,
        reducedMotion: modo === 'desligada' ? 'no-preference' : 'reduce',
      })
      try {
        const parada = await contexto.newPage()
        await abrir(parada, 'ligado')
        if (modo === 'desligada') await parada.getByTestId('ligar-animacoes').click()
        await expect(parada.locator('.sinapse-invol')).toHaveAttribute('data-motion', 'reduzido')
        const linkParado = parada.locator('.sinapse-direta')
        await linkParado.hover()
        await expect(linkParado).toHaveAttribute('data-ativo', 'true')
        if (modo === 'desligada') await expect(parada.locator('canvas, .sinapse-ram')).toHaveCount(0)
        else expect(await distancia(parada), `plugue já encaixado, sem trajeto (${modo})`).toBeLessThan(0)
        await expect
          .poll(() => linkParado.evaluate((el) => el.getAnimations({ subtree: true }).length), `animações (${modo})`)
          .toBe(0)
      } finally {
        await contexto.close()
      }
    }
  })

  const perfis: { largura: number; opcoes: BrowserContextOptions }[] = [
    { largura: 320, opcoes: { ...CELULAR, viewport: { width: 320, height: 568 } } },
    { largura: 375, opcoes: CELULAR_375 },
    { largura: 390, opcoes: CELULAR },
    { largura: 412, opcoes: { ...CELULAR, viewport: { width: 412, height: 844 } } },
    { largura: 455, opcoes: CELULAR_455 },
    { largura: 768, opcoes: { viewport: { width: 768, height: 900 } } },
    { largura: 1024, opcoes: { viewport: { width: 1024, height: 900 } } },
    { largura: 1280, opcoes: { viewport: { width: 1280, height: 900 } } },
    { largura: 1440, opcoes: DESKTOP },
  ]
  for (const { largura, opcoes } of perfis) {
    for (const modo of MODOS)
      test(`X7: a frase da linha direta fica em 1 linha dentro da placa em ${largura} px, ${modo}`, async ({
        browser,
        baseURL,
      }) => {
        const contexto = await browser.newContext({ ...opcoes, baseURL })
        try {
          const page = await contexto.newPage()
          await abrir(page, modo)
          await page.evaluate(() => document.fonts.ready)
          await page.locator('#quem').scrollIntoViewIfNeeded()

          const medicao = await page.evaluate(() => {
            const frase = document.querySelector('.sinapse-direta-frase')
            const cabo = document.querySelector('.sinapse-direta-cabo-lado')
            const horas = document.querySelector('.sinapse-direta-horas')
            const placa = document.querySelector('.sinapse-sobre-dados')
            if (!frase || !cabo || !horas || !placa) return null
            const range = document.createRange()
            const contarLinhas = (el: Element) => {
              range.selectNodeContents(el)
              const retangulos = Array.from(range.getClientRects()).filter((r) => r.width > 0 && r.height > 0)
              return new Set(retangulos.map((r) => Math.round(r.top))).size
            }
            const linhasHoras = contarLinhas(horas)
            const linhas = contarLinhas(frase)
            const caixaTexto = range.getBoundingClientRect()
            const caixaPlaca = placa.getBoundingClientRect()
            const caixaCabo = cabo.getBoundingClientRect()
            const estiloPlaca = getComputedStyle(placa)
            return {
              linhas,
              linhasHoras,
              textoEsq: caixaTexto.left,
              textoDir: caixaTexto.right,
              caboEsq: caixaCabo.left,
              caboDir: caixaCabo.right,
              placaInternaEsq: caixaPlaca.left + Number.parseFloat(estiloPlaca.borderLeftWidth),
              placaInternaDir: caixaPlaca.right - Number.parseFloat(estiloPlaca.borderRightWidth),
            }
          })

          expect(medicao, `medição da linha direta em ${largura} px`).not.toBeNull()
          if (!medicao) return
          expect(medicao.linhas, `número de linhas da frase em ${largura} px`).toBe(1)
          expect(medicao.linhasHoras, `intervalo das horas inteiro na mesma linha em ${largura} px`).toBe(1)
          expect(medicao.textoEsq, `borda esquerda da frase em ${largura} px`).toBeGreaterThanOrEqual(
            medicao.placaInternaEsq - 0.5,
          )
          expect(medicao.textoDir, `frase sem encostar no cabo em ${largura} px`).toBeLessThan(medicao.caboEsq)
          expect(medicao.caboDir, `cabo dentro da placa em ${largura} px`).toBeLessThanOrEqual(
            medicao.placaInternaDir + 0.5,
          )
        } finally {
          await contexto.close()
        }
      })
  }

  test('X7: o LCD alterna o formato das coordenadas e a linha direta tem nome e destino', async ({ page }) => {
    await page.goto('/')
    await esperarEntrada(page)
    const linhaDireta = page.locator('.sinapse-direta')
    await expect(linhaDireta).toHaveAttribute('href', linkWhatsApp())
    await expect(linhaDireta).toHaveAccessibleName(/^WhatsApp Fale direto comigo Segunda a sexta, das 9h/)

    const lcd = page.locator('.sinapse-coordenadas')
    await expect(lcd).toHaveAccessibleName(/26,9189° S.*49,0658° O/)
    await expect(lcd).toHaveAttribute('aria-pressed', 'false')
    await expect(lcd).toContainText('26,9189° S')
    await expect(lcd).toContainText('49,0658° O')
    await lcd.click()
    await expect(lcd).toHaveAttribute('aria-pressed', 'true')
    await expect(lcd).toContainText('-26.9189')
    await expect(lcd).toContainText('-49.0658')
    await lcd.click()
    await expect(lcd).toHaveAttribute('aria-pressed', 'false')
    await expect(lcd).toContainText('26,9189° S')
    await expect(lcd).toContainText('49,0658° O')
  })

  test('X7: tocar num chip lê a primeira batida, depois a segunda e passa à janela seguinte, com ou sem movimento', async ({
    browser,
    baseURL,
  }) => {
    for (const reducedMotion of ['no-preference', 'reduce'] as const) {
      const contexto = await browser.newContext({ ...DESKTOP, baseURL, reducedMotion })
      try {
        const pagina = await contexto.newPage()
        await abrir(pagina, 'ligado')
        const chips = pagina.locator('.sinapse-ram-chip')
        for (let chip = 0; chip < 8; chip++) {
          await expect(chips.nth(chip)).toHaveAccessibleName(new RegExp(`^Chip ${chip} da memória RAM`))
        }
        const chip5 = chips.nth(5)
        const endereco = pagina.locator('.sinapse-ram-endereco')
        const legenda = pagina.locator('.sinapse-ram-legenda')
        await expect(chip5).toHaveAttribute('aria-pressed', 'false')
        // A janela nasce no desenho de Site: 0x4010.
        for (const [hex, byte] of [
          ['0x4015', '01'],
          ['0x401D', 'DB'],
          ['0x4025', '34'],
          ['0x402D', 'D0'],
          ['0x4035', '00'],
          ['0x403D', '83'],
          ['0x4005', null],
        ]) {
          await chip5.click()
          await expect(endereco).toHaveAttribute('data-endereco', hex ?? '')
          await expect(endereco).toHaveAttribute('data-modo', 'leitura')
          // O último endereço é a seção em que a página está.
          const secao = await pagina.locator('.sinapse-nav-link[aria-current="location"]').getAttribute('href')
          const esperado = byte ?? `0${['#servicos', '#trabalhos', '#quem'].indexOf(secao ?? '') + 1}`
          await expect(legenda).toHaveAttribute('data-legenda', `chip 5 guarda ${esperado}`)
          await expect(chip5).toHaveAttribute('aria-pressed', 'true')
          await expect(chip5).toHaveAccessibleName(`Chip 5 da memória RAM, endereço ${hex}`)
        }
        await pagina.locator('.sinapse-coordenadas').click()
        await expect(endereco).toHaveAttribute('data-endereco', '0x4038')
        await expect(legenda).toHaveAttribute('data-legenda', 'os 8 chips de uma vez')
        await expect(pagina.locator('.sinapse-ram-chip[data-selecionado="true"]')).toHaveCount(8)
      } finally {
        await contexto.close()
      }
    }
  })
})

type FaixaLargura = 'celular' | 'tablet' | 'computador'

type VaoMinimo = {
  readonly nome: string
  readonly acima: string
  readonly abaixo: string
  readonly minimo: Readonly<Record<FaixaLargura, number>>
  /** Peça que só existe com a arte ligada. */
  readonly soLigado?: boolean
}

const igualEmTodas = (px: number) => ({ celular: px, tablet: px, computador: px })

const VAOS_PAGINA: readonly VaoMinimo[] = [
  {
    nome: 'título e apoio do topo',
    acima: '#sinapse-h1',
    abaixo: '.sinapse-apoio',
    minimo: { celular: 10, tablet: 14, computador: 10 },
  },
  {
    nome: 'SERVIÇOS e apoio',
    acima: '#sinapse-servicos-titulo',
    abaixo: '#servicos .sinapse-servicos-apoio',
    minimo: { celular: 24, tablet: 28, computador: 36 },
  },
  {
    nome: 'legenda e barra da rede',
    acima: '.sinapse-rede-legenda',
    abaixo: '.sinapse-rede-barra',
    minimo: igualEmTodas(6),
  },
  {
    nome: 'rede e frase de estado',
    acima: '.sinapse-rede-palco',
    abaixo: '.sinapse-rede-telemetria',
    minimo: igualEmTodas(8),
    soLigado: true,
  },
  {
    nome: 'painel das etapas e frase gigante',
    acima: '.sinapse-processo',
    abaixo: '.sinapse-frase',
    minimo: { celular: 64, tablet: 64, computador: 90 },
  },
  {
    nome: 'TRABALHOS e apoio',
    acima: '#sinapse-trabalhos-titulo',
    abaixo: '#trabalhos .sinapse-servicos-apoio',
    minimo: { celular: 24, tablet: 28, computador: 36 },
  },
  {
    nome: 'chave Bastidores técnicos e descrição',
    acima: '.sinapse-dip-btn',
    abaixo: '.sinapse-dip-desc',
    minimo: igualEmTodas(12),
  },
  {
    nome: 'CONTATO e texto',
    acima: '#sinapse-contato-titulo',
    abaixo: '.sinapse-contato-texto',
    minimo: igualEmTodas(24),
  },
]

const VAOS_404: readonly VaoMinimo[] = [
  {
    nome: 'Erro 404 e título',
    acima: '.sinapse-nao-encontrada-codigo',
    abaixo: '.sinapse-nao-encontrada-cartao h1',
    minimo: igualEmTodas(12),
  },
  {
    nome: 'texto e botões',
    acima: '.sinapse-nao-encontrada-texto',
    abaixo: '.sinapse-nao-encontrada-acoes',
    minimo: igualEmTodas(32),
  },
]

const LIVRE_ABAIXO_DA_CEDILHA_PX = 16

/** Vãos de caixa a caixa abaixo do mínimo, já com o valor medido, para a falha mostrar todos de uma vez. */
async function vaosApertados(page: Page, vaos: readonly VaoMinimo[], faixa: FaixaLargura): Promise<string[]> {
  const apertados: string[] = []
  for (const { nome, acima, abaixo, minimo } of vaos) {
    const base = await page.locator(acima).evaluate((el) => el.getBoundingClientRect().bottom + scrollY)
    const topo = await page.locator(abaixo).evaluate((el) => el.getBoundingClientRect().top + scrollY)
    const vao = topo - base
    // A folga cobre só o arredondamento de subpixel da soma com scrollY.
    if (vao < minimo[faixa] - 0.1) apertados.push(`${nome}: ${vao.toFixed(1)} px, mínimo ${minimo[faixa]}`)
  }
  return apertados
}

/**
 * Distância entre a tinta do "Ç" de SERVIÇOS e o apoio. A cedilha desce além da caixa do título, então o vão de
 * caixa a caixa não a enxerga. As letras entram deslocadas para baixo e sobem com a rolagem: a medida espera `--p`
 * chegar a 1.
 */
async function livreAbaixoDaCedilha(page: Page): Promise<number> {
  const titulo = page.locator('#sinapse-servicos-titulo')
  await titulo.evaluate((el) => {
    window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - innerHeight * 0.2, behavior: 'instant' })
  })
  await expect
    .poll(() => titulo.evaluate((el) => Number(getComputedStyle(el).getPropertyValue('--p'))), {
      message: 'letras do título assentadas',
    })
    .toBe(1)
  return titulo.evaluate((el) => {
    const letra = Array.from(el.querySelectorAll('.sinapse-letra')).find((l) => /ç/i.test(l.textContent ?? ''))
    const apoio = document.querySelector('#servicos .sinapse-servicos-apoio')
    const ctx = document.createElement('canvas').getContext('2d')
    if (!letra || !apoio || !ctx) throw new Error('sem o "Ç" do título, o apoio de Serviços ou o canvas de medida')
    const estilo = getComputedStyle(letra)
    ctx.font = `${estilo.fontWeight} ${estilo.fontSize} ${estilo.fontFamily}`
    const metrica = ctx.measureText('Ç')
    const linha = document.createRange()
    linha.selectNodeContents(letra)
    const tinta = linha.getBoundingClientRect().top + metrica.fontBoundingBoxAscent + metrica.actualBoundingBoxDescent
    return apoio.getBoundingClientRect().top - tinta
  })
}

for (const [tela, opcoes, faixa] of [
  ['390×844', CELULAR, 'celular'],
  ['455×844', CELULAR_455, 'celular'],
  ['768×1024', { viewport: { width: 768, height: 1024 } }, 'tablet'],
  ['1440×900', DESKTOP, 'computador'],
] as const) {
  test.describe(`X8 respiro entre títulos e textos (${tela})`, () => {
    test.use(opcoes)

    for (const modo of MODOS)
      test(`X8 ${tela}, ${modo}: vãos mínimos entre títulos, textos e controles da página`, async ({ page }) => {
        await abrir(page, modo)
        const secoes = page.locator('section')
        for (let i = 0; i < (await secoes.count()); i++) {
          await secoes.nth(i).scrollIntoViewIfNeeded()
          await expect(secoes.nth(i), `section ${i} revelada`).not.toHaveAttribute('data-visto', 'false')
        }
        await esperarEntrada(page)
        expect(
          await vaosApertados(page, modo === 'ligado' ? VAOS_PAGINA : VAOS_PAGINA.filter((v) => !v.soLigado), faixa),
          'vãos abaixo do mínimo',
        ).toEqual([])
      })

    test(`X8 ${tela}: vãos mínimos da página 404`, async ({ page }) => {
      await page.goto('/nao-existe')
      await page.evaluate(() => document.fonts.ready)
      expect(await vaosApertados(page, VAOS_404, faixa), 'vãos abaixo do mínimo na 404').toEqual([])
    })
  })
}

for (const modo of MODOS)
  test(`X8, ${modo}: pelo menos 16 px livres abaixo da cedilha de SERVIÇOS, de 320 a 1440`, async ({ page }) => {
    await abrir(page, modo)
    await page.locator('#sinapse-servicos-titulo').scrollIntoViewIfNeeded()
    await expect(page.locator('#servicos')).toHaveAttribute('data-visto', 'true')
    await esperarEntrada(page)
    const apertadas: string[] = []
    // O pior caso fica perto de 580, onde o vão ainda está no mínimo e o título já cresceu com a janela.
    // 740 e 767 pegam a volta de um vão fixo até a faixa do tablet.
    for (const largura of [320, 390, 455, 540, 580, 620, 740, 767, 768, 1024, 1440]) {
      await page.setViewportSize({ width: largura, height: 900 })
      const livre = await livreAbaixoDaCedilha(page)
      if (livre < LIVRE_ABAIXO_DA_CEDILHA_PX) apertadas.push(`${largura} px: ${livre.toFixed(2)} px livres`)
    }
    expect(apertadas, 'larguras com a cedilha perto demais do apoio').toEqual([])
  })

for (const modo of MODOS)
  test(`X8, ${modo}: as barras "Como funciona na prática" dos 3 cartões ficam na mesma linha, de 900 a 1440`, async ({
    page,
  }) => {
    await abrir(page, modo)
    const barras = page.locator('.sinapse-servico-pratica-resumo')
    await expect(barras).toHaveCount(3)
    const tortas: string[] = []
    const conferir = async (estado: string) => {
      const topos = await barras.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().top))
      const diferenca = Math.max(...topos) - Math.min(...topos)
      if (diferenca > 1) tortas.push(`${estado}: ${diferenca.toFixed(1)} px`)
    }
    for (const largura of [900, 1024, 1280, 1440]) {
      await page.setViewportSize({ width: largura, height: 900 })
      await conferir(`${largura} px, fechados`)
      // Abrir um cartão não pode empurrar as barras dos outros dois.
      await barras.first().click()
      await expect(page.locator('.sinapse-servico-pratica').first()).toHaveAttribute('open', '')
      await conferir(`${largura} px, com o primeiro aberto`)
      await barras.first().click()
    }
    expect(tortas, 'barras fora da mesma linha').toEqual([])
  })

test('X8: em tela estreita, o balão do Dendê do topo cabe entre o cabeçalho e o nome', async ({ page }) => {
  const fora: string[] = []
  for (const [width, height] of [
    [320, 568],
    [360, 640],
    [390, 844],
    [430, 932],
    [667, 375],
  ] as const) {
    await page.setViewportSize({ width, height })
    await abrir(page, 'ligado')
    const cabecalho = await page.locator('.sinapse-cabecalho').boundingBox()
    const balao = await page.locator('.sinapse-balao').boundingBox()
    const nome = await page.locator('.sinapse-palavra-btn').first().boundingBox()
    if (!cabecalho || !balao || !nome) throw new Error('sem o cabeçalho, o balão ou o nome')
    const acima = balao.y - (cabecalho.y + cabecalho.height)
    const abaixo = nome.y - (balao.y + balao.height)
    if (acima < 0 || abaixo < 0) fora.push(`${width}×${height}: ${acima.toFixed(1)} acima, ${abaixo.toFixed(1)} abaixo`)
    if (balao.x + balao.width > width) fora.push(`${width}×${height}: sai pela direita`)
  }
  expect(fora, 'telas em que o balão encosta no cabeçalho ou no nome').toEqual([])
})

// Camadas com reserva no próprio lugar. As que faltam ficam por cima ou por baixo da página, sem ocupar espaço: o fundo, os
// efeitos, a Fenda e os Dendês de Trabalhos, da memória, de Perguntas e do Contato.
const LUGARES_DAS_CAMADAS = [
  '.sinapse-pouso',
  '.sinapse-rede',
  '.sinapse-operador',
  '.sinapse-trilhos-jaco-caixa',
  '.sinapse-ram',
  '.sinapse-ram-visor',
  '.sinapse-passeio',
] as const

type LeituraDaPagina = {
  viva: boolean
  texto: string
  h1: number
  whatsapp: number
  menu: number
  alturas: number[]
  lugares: string[]
}

/** O que a falha de um script não pode mudar: texto, links, a altura de cada seção e o lugar de cada camada. */
async function lerPagina(page: Page): Promise<LeituraDaPagina> {
  const { visivel, h1 } = await textoDoMain(page)
  const resto = await page.evaluate(
    ({ href, seletores }) => {
      const contar = (seletor: string) => document.querySelectorAll(seletor).length
      return {
        lugares: seletores.map((seletor) => {
          const camada = document.querySelector<HTMLElement>(seletor)
          return camada ? `${seletor} ${camada.offsetWidth}×${camada.offsetHeight}` : `${seletor} ausente`
        }),
        viva: contar('[data-pronto="true"]') === 1,
        whatsapp: Array.from(document.querySelectorAll('a')).filter((a) => a.getAttribute('href') === href).length,
        menu: contar('header a, header [aria-expanded]'),
        alturas: Array.from(document.querySelectorAll('section'), (secao) => Math.round(secao.offsetHeight)),
      }
    },
    { href: linkWhatsApp(), seletores: LUGARES_DAS_CAMADAS },
  )
  return { ...resto, texto: visivel, h1 }
}

/** Desce a página inteira, para o script que só é pedido quando a camada dele chega perto da tela. */
async function descerPagina(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const passo = innerHeight * 0.8
    for (let y = 0; y < document.documentElement.scrollHeight; y += passo) {
      window.scrollTo({ top: y, behavior: 'instant' })
      await new Promise((seguir) => requestAnimationFrame(() => requestAnimationFrame(seguir)))
    }
  })
}

/**
 * Leva o Tab ao primeiro trabalho, que é o que pede o desenho da Fenda de Prisma. Um `focus()` por script, depois do
 * clique na tecla, não conta como foco visível.
 */
async function focarTrabalho(page: Page): Promise<void> {
  await page.locator('.sinapse-trabalhos-filtro').last().focus()
  await page.keyboard.press('Tab')
  // Com o script dele, o dourado vem antes do primeiro trabalho.
  if ((await page.locator('.sinapse-dende-btn:focus').count()) > 0) await page.keyboard.press('Tab')
}

/** Abre a página inteira e devolve os scripts que ela pede sem estarem no HTML. O nome deles muda a cada build. */
async function descobrirTardios(page: Page): Promise<string[]> {
  const pedidos = new Set<string>()
  page.on('request', (pedido) => {
    if (new URL(pedido.url()).pathname.endsWith('.js')) pedidos.add(pedido.url())
  })
  const resposta = await page.goto('/')
  const html = (await resposta?.text()) ?? ''
  const noHtml = new Set(
    Array.from(html.matchAll(/<(?:script|link)\b[^>]*?\s(?:src|href)="([^"]+)"/gi), ([, endereco]) =>
      endereco ? new URL(endereco, page.url()).href : '',
    ),
  )
  const tardios = () => [...pedidos].filter((url) => !noHtml.has(url))
  await esperarEntrada(page)
  await ligar(page)
  let contados = 0
  const pararamDeCrescer = () => {
    const iguais = contados > 0 && tardios().length === contados
    contados = tardios().length
    return iguais
  }
  await expect.poll(pararamDeCrescer, { message: 'scripts tardios da carga', intervals: [1_000] }).toBe(true)
  // Os dois da arte, o do mundo em segundo plano e os pedaços que eles dividem.
  expect(contados, 'scripts da arte pedidos depois do play').toBeGreaterThanOrEqual(3)
  await descerPagina(page)
  const aoRolar = tardios().length
  await expect
    .poll(() => focarTrabalho(page).then(() => tardios().length), 'script tardio pedido ao focar um trabalho')
    .toBeGreaterThan(aoRolar)
  return tardios()
}

/** Abre a página com um script recusado e devolve o que mudou em relação à página inteira. */
async function quedasSemScript(context: BrowserContext, url: string, inteira: LeituraDaPagina): Promise<string[]> {
  const nome = new URL(url).pathname.split('/').pop()
  const page = await context.newPage()
  const quedas: string[] = []
  let falhou = false
  page.on('pageerror', (erro) => {
    falhou = true
    quedas.push(`${nome}: erro sem tratamento (${erro.message.slice(0, 120)})`)
  })
  page.on('console', (mensagem) => {
    if (mensagem.type() === 'error' && mensagem.text().includes('Failed to load chunk')) falhou = true
  })
  await page.route(url, (rota) => rota.abort())
  await abrir(page, 'ligado')
  // Repete a visita até a falha chegar: numa máquina lenta, a página ainda não acordou quando a rede fica parada, e o
  // Turbopack pede o script de novo antes de desistir.
  await expect
    .poll(
      async () => {
        await descerPagina(page)
        await focarTrabalho(page)
        // Um worker que não carrega não aparece no console: quem conta é o canvas do mundo.
        return falhou || (await page.locator('canvas.sinapse-fundo[data-mundo="falhou"]').count()) > 0
      },
      { message: `falha de ${nome} chegou à página`, timeout: 20_000 },
    )
    .toBe(true)
  await page.evaluate(() => new Promise((seguir) => requestAnimationFrame(() => requestAnimationFrame(seguir))))
  const leitura = await lerPagina(page)
  const mudou = (Object.keys(inteira) as (keyof LeituraDaPagina)[]).filter(
    (chave) => JSON.stringify(leitura[chave]) !== JSON.stringify(inteira[chave]),
  )
  if (mudou.length > 0) quedas.push(`${nome}: mudou ${mudou.join(', ')}`)
  await page.close()
  return quedas
}

for (const [tela, opcoes] of [
  ['390×844', CELULAR],
  ['1440×900', DESKTOP],
] as const) {
  test.describe(`X9 falha de script tardio (${tela})`, () => {
    test.use(opcoes)

    test(`X9 ${tela}: sem um dos scripts tardios, textos, links e WhatsApp continuam de pé`, async ({
      page,
      context,
    }) => {
      const tardios = await descobrirTardios(page)
      const inteira = await lerPagina(page)
      expect(inteira.viva && inteira.whatsapp > 0 && inteira.menu > 0, 'página de referência inteira').toBe(true)
      expect(
        inteira.lugares.filter((lugar) => lugar.endsWith('ausente')),
        'camadas ausentes na página de referência',
      ).toEqual([])

      const fila = [...tardios]
      const quedas: string[] = []
      const esvaziarFila = async () => {
        for (let url = fila.shift(); url !== undefined; url = fila.shift()) {
          quedas.push(...(await quedasSemScript(context, url, inteira)))
        }
      }
      await Promise.all([esvaziarFila(), esvaziarFila(), esvaziarFila()])
      expect(quedas, `falhas ao recusar um a um os ${tardios.length} scripts tardios`).toEqual([])
    })
  })
}

test('X9: sem o script da rede, a chave ainda leva ao serviço escolhido', async ({ page }) => {
  let recusados = 0
  await page.route('**/_next/static/**/*.js', async (rota) => {
    const resposta = await rota.fetch()
    // Propriedade que só a rede escreve: o nome do arquivo muda a cada build.
    if (!(await resposta.text()).includes('--sensor-w')) return rota.fulfill({ response: resposta })
    recusados++
    return rota.abort()
  })
  await abrir(page, 'ligado')
  await expect.poll(() => recusados, { message: 'script da rede recusado', timeout: 20_000 }).toBeGreaterThan(0)
  const chave = page.locator('.sinapse-rede-chave[data-servico="manutencao"]')
  await chave.scrollIntoViewIfNeeded()
  await chave.click()
  await expect(page.locator('#servicos [data-lendo]'), 'serviço eleito pela rede').toHaveAttribute(
    'data-vencedora',
    'manutencao',
    { timeout: 5_000 },
  )
})

/** Quebra só a primeira visita da aba: depois de recarregar, o site abre inteiro. */
function quebrarPrimeiraVisita(onde: 'na página' | 'fora da página'): void {
  if (sessionStorage.getItem('x9') !== null) return
  sessionStorage.setItem('x9', 'quebrou')
  const quebrar = () => {
    throw new Error('X9: falha provocada')
  }
  if (onde === 'na página') window.matchMedia = quebrar
  // O anunciador de rotas do Next cria um shadow root ao montar, acima do error.tsx: quem segura é o global-error.tsx.
  else Element.prototype.attachShadow = quebrar
}

for (const [tela, opcoes] of [
  ['375×667', CELULAR_375],
  ['1440×900', DESKTOP],
] as const) {
  test.describe(`X9 tela de erro (${tela})`, () => {
    test.use(opcoes)

    for (const onde of ['na página', 'fora da página'] as const) {
      test(`X9 ${tela}: falha ${onde} mostra a tela em português, com WhatsApp, e recarregar traz o site`, async ({
        page,
      }) => {
        await page.addInitScript(quebrarPrimeiraVisita, onde)
        await page.goto('/')
        await expect(page.getByRole('alert').getByRole('heading', { level: 1 })).toHaveText(ERRO_TITULO)
        await expect(page.getByText(ERRO_TEXTO)).toBeVisible()
        await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR')
        expect(await page.title(), 'título da aba').not.toBe('')
        await conferirLinksWhatsApp(page, 1)
        const fonte = await page.locator('h1').evaluate((el) => getComputedStyle(el).fontFamily)
        expect(fonte, 'fonte do título da tela de erro').toMatch(/Archivo Black/i)

        const recarregar = page.getByRole('button', { name: ERRO_RECARREGAR })
        const whatsapp = page.locator('[data-testid="whatsapp-erro"]')
        for (const botao of [recarregar, whatsapp]) {
          const caixa = await botao.boundingBox()
          expect(caixa?.height ?? 0, 'altura de cada botão').toBeGreaterThanOrEqual(44)
          expect((caixa?.y ?? Infinity) + (caixa?.height ?? 0), 'botão na primeira tela').toBeLessThanOrEqual(
            opcoes.viewport.height,
          )
        }
        for (const botao of [recarregar, whatsapp]) {
          await botao.hover()
          await expect(botao, 'efeito com o mouse').toHaveAttribute('data-ativo', 'true')
          await page.mouse.move(0, 0)
          await expect(botao, 'efeito sem o mouse').toHaveAttribute('data-ativo', 'false')
        }
        await page.keyboard.press('Tab')
        await page.keyboard.press('Tab')
        await expect(recarregar, 'segundo Tab, depois da marca').toBeFocused()
        await expect(recarregar, 'efeito com o foco').toHaveAttribute('data-ativo', 'true')
        const contorno = await recarregar.evaluate((el) => Number.parseFloat(getComputedStyle(el).outlineWidth))
        expect(contorno, 'contorno de foco de recarregar').toBeGreaterThanOrEqual(3)

        await page.setViewportSize({ width: 320, height: 568 })
        // Pela borda de cada um, porque o overflow-x: clip do invólucro esconde do scrollWidth o que passa da tela.
        for (const alvo of [page.locator('h1'), page.getByText(ERRO_TEXTO), recarregar, whatsapp]) {
          const caixa = await alvo.boundingBox()
          expect(caixa?.x ?? -1, 'borda esquerda em 320 px').toBeGreaterThanOrEqual(0)
          expect((caixa?.x ?? 0) + (caixa?.width ?? Infinity), 'borda direita em 320 px').toBeLessThanOrEqual(320)
        }

        await recarregar.click()
        await expect(page.locator('[data-pronto="true"] h1')).toBeVisible()
      })
    }
  })
}

test.describe('Fase 2: gaveta mobile em 375×667', () => {
  test.use(CELULAR_375)
  test('gaveta mobile: botão 3×3 ≥ 44×44 px abre, fecha com Escape devolvendo foco e fecha ao escolher seção', async ({
    page,
  }) => {
    await abrir(page, 'ligado')

    const botao = page.locator('.sinapse-burger')
    await expect(botao).toBeVisible()
    await expect(botao).toHaveAttribute('aria-expanded', 'false')
    const caixa = await botao.boundingBox()
    expect(caixa, 'dimensões do botão 3×3').not.toBeNull()
    if (caixa) {
      expect(caixa.width, 'largura mínima de toque do botão 3×3').toBeGreaterThanOrEqual(44)
      expect(caixa.height, 'altura mínima de toque do botão 3×3').toBeGreaterThanOrEqual(44)
    }

    const gaveta = page.locator('#sinapse-gaveta-mobile')
    await expect(gaveta).toHaveCount(0)

    await botao.click()
    await expect(botao).toHaveAttribute('aria-expanded', 'true')
    await expect(gaveta).toBeVisible()
    await expect(gaveta.locator('a.sinapse-gaveta-link')).toHaveCount(5)
    const whatsappGaveta = gaveta.locator('a[data-testid="whatsapp-gaveta"]')
    await expect(whatsappGaveta).toBeVisible()
    await expect(whatsappGaveta).toHaveAttribute('href', linkWhatsApp())

    await page.keyboard.press('Escape')
    await expect(gaveta).toHaveCount(0)
    await expect(botao).toHaveAttribute('aria-expanded', 'false')
    await expect(botao).toBeFocused()

    await botao.click()
    await expect(gaveta).toBeVisible()
    await gaveta.locator('a[href="#quem"]').click()
    await expect(gaveta).toHaveCount(0)
    await expect(botao).toHaveAttribute('aria-expanded', 'false')
  })
})

test.describe('Fase 2: scroll-spy, Dendê 1:1 e Rever abertura (1440)', () => {
  test.use(DESKTOP)
  test('cabeçalho e rodapé: scroll-spy marca aria-current="location", Dendê exibe dica e Rever abertura faz o mundo nascer de novo', async ({
    page,
  }) => {
    await abrir(page, 'ligado')

    await expect(page.locator('.sinapse-burger')).toHaveCount(0)
    const dendeBtn = page.locator('.sinapse-passeio-btn')
    await expect(dendeBtn).toBeVisible()
    await dendeBtn.click()
    const dica = page.locator('.sinapse-dende-dica')
    await expect(dica).toHaveAttribute('data-visivel', 'true')
    expect((await dica.textContent())?.trim().length ?? 0, 'texto da dica contextual do Dendê').toBeGreaterThan(3)

    await page.locator('#quem').scrollIntoViewIfNeeded()
    await expect(page.locator('.sinapse-nav-link[href="#quem"]')).toHaveAttribute('aria-current', 'location')

    const botaoRever = page.getByRole('button', { name: 'Rever abertura' })
    await botaoRever.scrollIntoViewIfNeeded()
    await expect(botaoRever).toBeVisible()
    await botaoRever.click()
    await expect(page.locator('.sinapse-invol')).toHaveAttribute('data-abertura-seq', '1')
    await expect(page.locator('.sinapse-invol')).toHaveAttribute('data-entrada', 'tocando')
    await expect(page.locator('.sinapse-invol')).toHaveAttribute('data-entrada', 'fim')
  })
})

test.describe('Fase 3: Hero re-decodificável, Dendê 32-bit pousado e Marquee clicável (1440)', () => {
  test.use(DESKTOP)
  test('Hero: clique em palavra preserva texto (X3) e clique em "Sistemas" no marquee seleciona sistema em #servicos', async ({
    page,
  }) => {
    await abrir(page, 'ligado')

    const antes = await textoDoMain(page)
    const palavrasHero = page.locator('.sinapse-palavra-btn')
    await expect(palavrasHero).toHaveCount(3)
    for (const [idx, esperada] of ['Lucas', 'Elias', 'Dickmann'].entries()) {
      await expect(palavrasHero.nth(idx)).toHaveAccessibleName(new RegExp(`^${esperada}.*efeito das letras`, 'i'))
    }
    const primeiraPalavra = palavrasHero.first()
    await primeiraPalavra.click()
    await expect(primeiraPalavra.locator('.sinapse-decod-real')).toHaveText('Lucas')
    await expect(page.locator('[data-decodificando="true"]')).toHaveCount(0, { timeout: 3000 })
    const depois = await textoDoMain(page)
    expect(depois.visivel, 'a marretada preserva o texto visível de main (X3)').toBe(antes.visivel)

    // Dendê 32-bit pousado no Hero responde ao clique sem adicionar texto órfão no DOM.
    const pousoBtn = page.locator('.sinapse-pouso-btn')
    await expect(pousoBtn).toBeVisible()
    await pousoBtn.click()
    await expect(page.locator('.sinapse-balao')).toHaveAttribute('data-aberto', 'true')

    // Clique em "Sistemas" no marquee navega para #servicos e pré-seleciona `sistema` na rede.
    const linkSistemas = page.locator('.sinapse-papel-link', { hasText: 'Sistemas' })
    await linkSistemas.click()
    await expect(page.locator('.sinapse-invol')).toHaveAttribute('data-servico-externo', 'sistema')
    await expect(page.locator('.sinapse-servicos-grade')).toHaveAttribute('data-vencedora', 'sistema', {
      timeout: 5000,
    })
  })
})

test.describe('Fase 4: pintura contínua 12×12, Restaurar, telemetria viva, Operador 32-bit e bandeja prática (1440)', () => {
  test.use(DESKTOP)
  test('Serviços: arrasto no sensor 12×12 altera telemetria e exibe Restaurar, Restaurar limpa ruído e bandeja prática abre 3 etapas', async ({
    page,
  }) => {
    await abrir(page, 'ligado')

    const grade = page.locator('.sinapse-servicos-grade')
    await grade.scrollIntoViewIfNeeded()

    // Rede neural permanece acima dos 3 cartões, com texto de apoio direto, legenda e botão de bagunçar (D-04 Opção B).
    const apoioServicos = page.locator('#servicos .sinapse-servicos-apoio')
    await expect(apoioServicos).toContainText('Um site novo, um sistema para a rotina ou a melhora do que você já tem')
    await expect(apoioServicos).not.toContainText(/rede decide|Dendê liga/i)
    await expect(page.locator('#servicos .sinapse-rede-legenda')).toContainText('Demonstração interativa')
    await expect(page.locator('#servicos .sinapse-rede-acao')).toHaveText('Bagunçar')
    const boxRede = await page.locator('#servicos .sinapse-rede-moldura').boundingBox()
    const boxLista = await page.locator('#servicos .sinapse-servicos-lista').boundingBox()
    expect(boxRede && boxLista && boxRede.y < boxLista.y, 'rede neural acima dos 3 cartões de serviço').toBe(true)

    // O azul da rede e os trilhos da Escada de Jacó montados.
    const operadorCanvas = page.locator('.sinapse-operador-canvas')
    await expect(operadorCanvas).toHaveAttribute('data-mascote', '')
    await expect(page.locator('.sinapse-trilhos-jaco')).toBeVisible()

    // Telemetria começa no texto padrão, e Restaurar, apagado: não há o que restaurar.
    const telemetria = page.locator('.sinapse-rede-telemetria')
    const restaurar = page.locator('.sinapse-rede-restaurar')
    await expect(telemetria).toHaveText(REDE_TELEMETRIA_PADRAO)
    await expect(restaurar).toHaveAttribute('aria-disabled', 'true')

    // Arrasto contínuo sobre a sobreposição .sinapse-sensor-toque pinta múltiplas células 12×12.
    const sensor = page.locator('.sinapse-sensor-toque')
    await expect(sensor).toBeVisible()
    const caixa = await sensor.boundingBox()
    expect(caixa, 'dimensões da sobreposição .sinapse-sensor-toque').not.toBeNull()
    if (caixa) {
      await page.mouse.move(caixa.x + 6, caixa.y + 6)
      await page.mouse.down()
      await page.mouse.move(caixa.x + caixa.width * 0.45, caixa.y + 6, { steps: 6 })
      await page.mouse.move(caixa.x + caixa.width * 0.45, caixa.y + caixa.height * 0.45, { steps: 6 })
      await page.mouse.up()
    }

    await expect(telemetria).toHaveAttribute('data-editado', 'true')
    await expect(telemetria).toContainText(/pixel(s)? alterado(s)?/i)
    await expect(restaurar).toHaveAttribute('aria-disabled', 'false')

    // Clique em Restaurar limpa o ruído, atualiza a telemetria e apaga o botão.
    await restaurar.click()
    await expect(restaurar).toHaveAttribute('aria-disabled', 'true')
    await expect(telemetria).toHaveAttribute('data-editado', 'false')
    await expect(telemetria).toContainText('Desenho restaurado')

    // Hierarquia semântica: cada serviço usa <h3> e <p> dentro do <article>.
    await expect(page.locator('article.sinapse-servico-item h3.sinapse-servico-nome')).toHaveCount(3)
    await expect(page.locator('article.sinapse-servico-item p.sinapse-servico-linha')).toHaveCount(3)

    // Bandeja <details> "Como funciona na prática" dentro do cartão abre 3 etapas factuais.
    const primeiroDetalhes = page.locator('.sinapse-servico-item[data-servico="site"] .sinapse-servico-pratica')
    await expect(primeiroDetalhes).not.toHaveAttribute('open', '')
    await primeiroDetalhes.locator('summary').click()
    await expect(primeiroDetalhes).toHaveAttribute('open', '')
    await expect(primeiroDetalhes.locator('.sinapse-servico-pratica-etapa')).toHaveCount(3)
    await expect(primeiroDetalhes).toContainText('Conversa e proposta')

    // Faixa sempre visível do processo de atendimento em 4 etapas (T-13, sem preços/prazos/garantias fixas).
    const processo = page.locator('#servicos .sinapse-processo')
    await expect(processo).toBeVisible()
    await expect(processo.locator('#sinapse-processo-titulo')).toHaveText(
      'Como funciona do primeiro contato até ir ao ar',
    )
    const etapasProcesso = processo.locator('.sinapse-processo-etapa')
    await expect(etapasProcesso).toHaveCount(4)
    await expect(etapasProcesso.nth(0)).toContainText('Conversa inicial')
    await expect(etapasProcesso.nth(1)).toContainText('Proposta sob medida')
    await expect(etapasProcesso.nth(2)).toContainText('Construção acompanhada')
    await expect(etapasProcesso.nth(3)).toContainText('Publicação e entrega')
  })
})

test.describe('Fase 5: Trabalhos com 3 projetos WebP, filtros, Fenda de Prisma 32-bit e Detalhes (1440)', () => {
  test.use(DESKTOP)
  test('Trabalhos: exibe 3 projetos https válidos (4:3 via srcSet), filtra por categoria, abre Detalhes e não aninha <a>', async ({
    page,
  }) => {
    await abrir(page, 'ligado')

    const secao = page.locator('#trabalhos')
    await secao.scrollIntoViewIfNeeded()
    await expect(secao).toHaveAttribute('data-visto', 'true')

    // Título contínuo "Trabalhos" (sem fatiamento de sílabas — D-09 Opção A) e Dendê dourado 32-bit.
    await expect(secao.locator('h2#sinapse-trabalhos-titulo')).toHaveText('Trabalhos')
    await expect(secao.locator('.sinapse-pedaco')).toHaveCount(0)
    await expect(secao.locator('.sinapse-trabalhos-mascote .sinapse-mascote')).toHaveAttribute('data-mascote', '')

    // 3 cartões de TRABALHOS_REAIS com links https:, target="_blank", rel="noopener noreferrer" e zero <a> aninhado.
    const cartoes = secao.locator('article.sinapse-trabalho')
    await expect(cartoes).toHaveCount(TRABALHOS_REAIS.length)
    await expect(secao.locator('article.sinapse-trabalho a a')).toHaveCount(0)

    // Todas as 3 imagens WebP carregam em 4:3 selecionando a variante 640w via srcSet/sizes em 1440 (DPR 1).
    await expect
      .poll(async () =>
        secao.locator('img').evaluateAll((imgs) =>
          imgs.map((img) => ({
            completo: img instanceof HTMLImageElement && img.complete,
            proporcao4por3:
              img instanceof HTMLImageElement && img.naturalWidth > 0 && img.naturalWidth * 3 === img.naturalHeight * 4,
            carregouVariante640: img instanceof HTMLImageElement && img.currentSrc.endsWith('-640.webp'),
          })),
        ),
      )
      .toEqual(TRABALHOS_REAIS.map(() => ({ completo: true, proporcao4por3: true, carregouVariante640: true })))

    await expect(secao.locator('canvas.sinapse-trabalho-fenda')).toHaveCount(TRABALHOS_REAIS.length)

    for (const trabalho of TRABALHOS_REAIS) {
      const cartao = secao.locator(`article.sinapse-trabalho[data-categoria="${trabalho.categoria}"]`, {
        hasText: trabalho.nome,
      })
      const linkPrincipal = cartao.locator('h3.sinapse-trabalho-nome a.sinapse-trabalho-principal')
      await expect(linkPrincipal).toHaveAttribute('href', /^https:\/\//)
      await expect(linkPrincipal).toHaveAttribute('target', '_blank')
      await expect(linkPrincipal).toHaveAttribute('rel', 'noopener noreferrer')
      const imagem = cartao.locator('img')
      await expect(imagem).toHaveAttribute('alt', `Prévia de ${trabalho.nome}: ${trabalho.tipo}`)
      await expect(imagem).toHaveAttribute('decoding', 'async')
      if (trabalho.imagem && trabalho.imagemPequena) {
        await expect(imagem).toHaveAttribute('srcset', `${trabalho.imagemPequena} 640w, ${trabalho.imagem} 1200w`)
        await expect(imagem).toHaveAttribute('sizes', /\(max-width: 767px\) calc\(100vw - 68px\)/)
      }
    }

    // Belezuura aparece primeiro com selo "Loja real em Blumenau" e contexto visível fora de Detalhes.
    await expect(cartoes.first()).toContainText('Belezuura')
    await expect(cartoes.first()).toContainText('Loja real em Blumenau')
    await expect(cartoes.first().locator('.sinapse-trabalho-destaque')).toContainText('sem tirar a loja do ar')
    await expect(cartoes.first().locator('a.sinapse-trabalho-codigo')).toHaveCount(0)

    // Sem jargão técnico voltado a leigos nos cartões comerciais (Modo Raio-X desligado).
    await expect(secao).not.toContainText(/Vue 3|Headless|Docker/i)

    // Painel Detalhes usa <details> nativo (presente no HTML inicial para SEO e paridade X3) e alterna ao clicar.
    const cartaoSmash = secao.locator('article.sinapse-trabalho', { hasText: 'Smash Burger' })
    await expect(cartaoSmash).toContainText('Projeto demonstrativo')
    const blocoDetalhes = cartaoSmash.locator('details.sinapse-trabalho-detalhes-bloco')
    const resumoDetalhes = blocoDetalhes.locator('summary.sinapse-trabalho-detalhes')
    await expect(blocoDetalhes).not.toHaveAttribute('open', '')
    await expect(blocoDetalhes.locator('.sinapse-trabalho-extra')).toContainText('Cardápio personalizável')
    await expect(blocoDetalhes.locator('.sinapse-trabalho-extra')).not.toContainText('Vue 3')
    await resumoDetalhes.click()
    await expect(blocoDetalhes).toHaveAttribute('open', '')
    await expect(blocoDetalhes.locator('.sinapse-trabalho-extra')).toBeVisible()
    await resumoDetalhes.click()
    await expect(blocoDetalhes).not.toHaveAttribute('open', '')

    // Mãos de Tesoura exibe selo "Projeto demonstrativo" e link Ver código para o GitHub.
    const cartaoBarbearia = secao.locator('article.sinapse-trabalho', { hasText: 'Mãos de Tesoura' })
    await expect(cartaoBarbearia).toContainText('Projeto demonstrativo')
    const codigoBarbearia = cartaoBarbearia.locator('a.sinapse-trabalho-codigo')
    await expect(codigoBarbearia).toHaveAttribute('href', 'https://github.com/ledickmann/maos-de-tesoura')
    await expect(codigoBarbearia).toHaveAttribute('target', '_blank')
    await expect(codigoBarbearia).toHaveAttribute('rel', 'noopener noreferrer')

    // Filtros progressivos (Todos, Site, Sistema, Loja) e link secundário Ver código só onde há repositório.
    const filtroSistema = secao.locator('.sinapse-trabalhos-filtro[data-categoria="sistema"]')
    await filtroSistema.click()
    await expect(filtroSistema).toHaveAttribute('aria-pressed', 'true')
    await expect(cartoes).toHaveCount(1)
    await expect(cartoes.first()).toContainText('Smash Burger')
    const linkCodigo = cartoes.first().locator('a.sinapse-trabalho-codigo')
    await expect(linkCodigo).toHaveAttribute('href', 'https://github.com/ledickmann/smash-burguer')
    await expect(linkCodigo).toHaveAttribute('target', '_blank')
    await expect(linkCodigo).toHaveAttribute('rel', 'noopener noreferrer')

    const filtroLoja = secao.locator('.sinapse-trabalhos-filtro[data-categoria="loja"]')
    await filtroLoja.click()
    await expect(cartoes).toHaveCount(1)
    await expect(cartoes.first()).toContainText('Belezuura')
    await expect(cartoes.first().locator('a.sinapse-trabalho-codigo')).toHaveCount(0)

    const filtroTodos = secao.locator('.sinapse-trabalhos-filtro[data-categoria="todos"]')
    await filtroTodos.click()
    await expect(cartoes).toHaveCount(TRABALHOS_REAIS.length)
  })

  test('Imagens: nas três prévias, a borda da janela e a do celular têm a cor do cartão', async ({ page }) => {
    await page.goto('/')
    await esperarEntrada(page)
    const imagens = await page.locator('article.sinapse-trabalho').evaluateAll((cartoes) =>
      Promise.all(
        cartoes.flatMap((cartao) => {
          const cor = (getComputedStyle(cartao).borderTopColor.match(/\d+/g) ?? []).map(Number)
          if (cor.length !== 3) throw new Error('cor da borda do cartão ilegível')
          const arquivos = cartao.querySelector('img')?.srcset.match(/\S+\.webp/g) ?? []
          return arquivos.map(async (arquivo) => {
            const imagem = new Image()
            imagem.src = arquivo
            await imagem.decode()
            const { naturalWidth: largura, naturalHeight: altura } = imagem
            const tela = document.createElement('canvas')
            tela.width = largura
            tela.height = altura
            const ctx = tela.getContext('2d', { willReadFrequently: true })
            if (!ctx) throw new Error('canvas 2D indisponível')
            ctx.drawImage(imagem, 0, 0)
            // Meio da borda esquerda da janela e do celular, na composição de 1200 px.
            const desvios = [51, 819].flatMap((x) =>
              [300, 500, 700].flatMap((y) => {
                const pixel = ctx.getImageData(Math.floor((x * largura) / 1200), Math.floor((y * largura) / 1200), 1, 1)
                return cor.map((canal, i) => Math.abs(canal - (pixel.data[i] ?? 0)))
              }),
            )
            return { arquivo, tamanho: `${largura}×${altura}`, desvio: Math.max(...desvios) }
          })
        }),
      ),
    )
    expect(imagens.map(({ tamanho }) => tamanho)).toEqual(TRABALHOS_REAIS.flatMap(() => ['640×480', '1200×900']))
    for (const { arquivo, desvio } of imagens) {
      expect(desvio, `desvio por canal entre a borda de ${arquivo} e a do cartão`).toBeLessThanOrEqual(24)
    }
  })
})

test.describe('Fase 6: Quem faz PCB, visor da memória, Dendê Leitor e DIP Raio-X (1440)', () => {
  test.use(DESKTOP)
  test('Quem faz: visor com os bytes da visita, Dendê Leitor lê chip por chip e DIP alterna Raio-X', async ({
    page,
    browser,
    baseURL,
  }) => {
    await abrir(page, 'ligado')

    const secao = page.locator('#quem')
    await secao.scrollIntoViewIfNeeded()
    await expect(secao).toHaveAttribute('data-visto', 'true')

    // Trajetória confirmada, formação UNIVALI e link verificado do LinkedIn (sem Credly, "formado" ou NFS-e).
    await expect(secao).toContainText('Belezuura')
    await expect(secao).toContainText('Lesco Revestimentos')
    await expect(secao).toContainText('Roos Corporation')
    await expect(secao).toContainText('Centro Esperança')
    await expect(secao).toContainText('UNIVALI')
    await expect(secao, 'a formação não passa por concluída').toContainText('conclusão prevista para fev/2027')
    await expect(secao).toContainText('2015 a 2022')
    const linkLinkedin = secao.locator('a.sinapse-sobre-linkedin')
    await expect(linkLinkedin).toHaveAttribute('href', PERFIL_LINKEDIN)
    await expect(linkLinkedin).toHaveAttribute('target', '_blank')
    await expect(linkLinkedin).toHaveAttribute('rel', 'noopener noreferrer')
    await expect(linkLinkedin).toHaveAccessibleName(/LinkedIn.*nova aba/i)
    const textoMain = (await textoDoMain(page)).visivel
    expect(
      textoMain,
      'ausência de termos vedados (formado, NFS-e, nota fiscal, Credly, vou até você, preços, prazos ou garantias fixas)',
    ).not.toMatch(/\bformado\b|NFS-e|nota fiscal|credly|vou até você|R\$|dias úteis|garantia de/i)
    await expect(secao).toContainText('Blumenau, Indaial e Timbó, reunião presencial a combinar.')

    const visor = secao.locator('.sinapse-ram-visor canvas')
    await expect(visor).toBeVisible()
    await expect(visor).toHaveAttribute('aria-hidden', 'true')

    // Dendê Leitor Rosa 32-bit ampliado com canvas data-mascote e mini-balão via attr().
    const leitorBtn = secao.locator('.sinapse-ram-mascote-btn')
    await expect(leitorBtn).toBeVisible()
    await expect(secao.locator('.sinapse-ram-mascote canvas.sinapse-mascote')).toHaveAttribute('data-mascote', '')
    const dimensoesLeitor = await leitorBtn.evaluate((el) => ({
      largura: el instanceof HTMLElement ? el.offsetWidth : 0,
      altura: el instanceof HTMLElement ? el.offsetHeight : 0,
    }))
    expect(dimensoesLeitor.largura, 'offsetWidth do botão do Dendê Leitor').toBeGreaterThanOrEqual(72)
    expect(dimensoesLeitor.altura, 'offsetHeight do botão do Dendê Leitor').toBeGreaterThanOrEqual(72)
    const caixaLeitor = await leitorBtn.boundingBox()
    expect(caixaLeitor, 'dimensões do botão do Dendê Leitor').not.toBeNull()
    if (caixaLeitor) {
      expect(Math.round(caixaLeitor.width)).toBeGreaterThanOrEqual(72)
      expect(Math.round(caixaLeitor.height)).toBeGreaterThanOrEqual(72)
    }

    const balao = secao.locator('.sinapse-ram-balao')
    await expect(balao).toHaveText('')
    await leitorBtn.click()
    await expect(secao.locator('.sinapse-ram-chip[data-chip="0"]')).toHaveAttribute('aria-pressed', 'true')
    await expect(secao.locator('.sinapse-ram-endereco')).toHaveAttribute('data-endereco', /0$/)
    await expect(balao).toHaveAttribute('data-visivel', 'true')
    await expect(balao).toHaveAttribute('data-fala', 'lendo a memória')

    await leitorBtn.click()
    await expect(secao.locator('.sinapse-ram-chip[data-chip="1"]')).toHaveAttribute('aria-pressed', 'true')
    await expect(secao.locator('.sinapse-ram-endereco')).toHaveAttribute('data-endereco', /1$/)
    await expect(secao.locator('.sinapse-ram-endereco')).toHaveAttribute('data-modo', 'leitura')

    // Chave DIP "Bastidores técnicos" (>= 44px) com descrição ligada por aria-describedby alterna data-xray="true".
    const invol = page.locator('.sinapse-invol')
    const dipBtn = secao.locator('.sinapse-dip-btn')
    await expect(dipBtn).toContainText('Bastidores técnicos')
    await expect(dipBtn).toHaveAttribute('aria-describedby', 'sinapse-dip-desc')
    await expect(secao.locator('#sinapse-dip-desc')).toBeVisible()
    await expect(invol).toHaveAttribute('data-xray', 'false')
    await expect(dipBtn).toHaveAttribute('aria-pressed', 'false')
    await expect(page.locator('.sinapse-xray-chip')).toHaveCount(0)

    const caixaDip = await dipBtn.boundingBox()
    expect(caixaDip, 'dimensões da chave DIP Modo Raio-X').not.toBeNull()
    if (caixaDip) expect(caixaDip.height).toBeGreaterThanOrEqual(44)

    await dipBtn.click()
    await expect(invol).toHaveAttribute('data-xray', 'true')
    await expect(dipBtn).toHaveAttribute('aria-pressed', 'true')
    expect(await page.locator('.sinapse-xray-chip').count()).toBeGreaterThanOrEqual(4)
    await expect(secao.locator('.sinapse-xray-chip')).toBeVisible()

    await dipBtn.click()
    await expect(invol).toHaveAttribute('data-xray', 'false')
    await expect(dipBtn).toHaveAttribute('aria-pressed', 'false')
    await expect(page.locator('.sinapse-xray-chip')).toHaveCount(0)

    // Com movimento reduzido, o Dendê Leitor responde igual, sem trajeto (X4).
    const contextoReduzido = await browser.newContext({ ...DESKTOP, baseURL, reducedMotion: 'reduce' })
    try {
      const pageRed = await contextoReduzido.newPage()
      await abrir(pageRed, 'ligado')
      await pageRed.locator('#quem').scrollIntoViewIfNeeded()

      await pageRed.locator('.sinapse-ram-mascote-btn').click()
      await expect(pageRed.locator('.sinapse-ram-chip[data-chip="0"]')).toHaveAttribute('aria-pressed', 'true')
      await expect(pageRed.locator('.sinapse-ram-endereco')).toHaveAttribute('data-endereco', '0x4010')
    } finally {
      await contextoReduzido.close()
    }
  })
})

test.describe('Fase 7: Perguntas (filtros + ponte), Montador em 2 toques, Farol WhatsApp e AssinaturaStory (1440)', () => {
  test.use(DESKTOP)
  test('Perguntas filtra e expõe ponte #contato; Contato atualiza prévia/href, acende Farol WhatsApp e preserva AssinaturaStory', async ({
    page,
  }) => {
    await abrir(page, 'ligado')

    // G4 no carregamento inicial: CTA final igual a linkWhatsApp().
    const ctaFinal = page.locator('[data-testid="whatsapp-final"]')
    await expect(ctaFinal).toHaveAttribute('href', linkWhatsApp())

    // 1. Perguntas: filtros progressivos + ponte #contato ao abrir perguntas de "Começar" e "Atendimento".
    const perguntas = page.locator('#perguntas')
    await perguntas.scrollIntoViewIfNeeded()
    await expect(perguntas.locator('.sinapse-pergunta')).toHaveCount(9)

    const filtroComecar = perguntas.locator('.sinapse-perguntas-filtro[data-categoria="comecar"]')
    await filtroComecar.click()
    await expect(filtroComecar).toHaveAttribute('aria-pressed', 'true')
    await expect(perguntas.locator('.sinapse-pergunta')).toHaveCount(2)

    const primeiraPergunta = perguntas.locator('.sinapse-pergunta').first()
    const ponte = primeiraPergunta.locator('a.sinapse-pergunta-ponte')
    await expect(ponte).not.toHaveAttribute('data-efeito', '')
    await primeiraPergunta.locator('summary').click()
    await expect(primeiraPergunta).toHaveAttribute('open', '')
    await expect(ponte).toHaveAttribute('href', '#contato')
    await expect(ponte).toHaveAttribute('data-efeito', '')

    // "Quanto custa?" detalha orçamento sob consulta e proposta individual sem preços, prazos nem NFS-e (D-02/D-03).
    const perguntaPreco = perguntas.locator('.sinapse-pergunta', { hasText: 'Quanto custa?' })
    // A de cima abre em degraus: entre um e outro a lista parece parada, e o clique cairia fora desta.
    await esperarRevelar(page)
    await perguntaPreco.locator('summary').click()
    await expect(perguntaPreco).toHaveAttribute('open', '')
    await expect(perguntaPreco).toContainText('proposta individual, com o que vai ser feito e em que condições')
    await expect(perguntaPreco).not.toContainText(/R\$|NFS-e|nota fiscal|dias úteis/i)

    // Filtro "Atendimento" traz localidade e expectativa pós-clique com horário confirmado (Pendência 7).
    await perguntas.locator('.sinapse-perguntas-filtro[data-categoria="atendimento"]').click()
    await expect(perguntas.locator('.sinapse-pergunta')).toHaveCount(3)
    const perguntaPosClique = perguntas.locator('.sinapse-pergunta', {
      hasText: 'Como funciona depois que eu chamo no WhatsApp?',
    })
    await perguntaPosClique.locator('summary').click()
    await expect(perguntaPosClique).toHaveAttribute('open', '')
    await expect(perguntaPosClique).toContainText(HORARIO_ATENDIMENTO)
    await expect(perguntaPosClique.locator('a.sinapse-pergunta-ponte')).toHaveAttribute('href', '#contato')

    await perguntas.locator('.sinapse-perguntas-filtro[data-categoria="tecnico"]').click()
    await expect(perguntas.locator('.sinapse-pergunta')).toHaveCount(4)

    await perguntas.locator('.sinapse-perguntas-filtro[data-categoria="todas"]').click()
    await expect(perguntas.locator('.sinapse-pergunta')).toHaveCount(9)

    // 2. Contato: título contínuo (D-09 Opção A) e Montador em 2 toques.
    const contato = page.locator('#contato')
    await contato.scrollIntoViewIfNeeded()
    await expect(contato.locator('h2#sinapse-contato-titulo')).toHaveText('Contato')
    await expect(contato.locator('.sinapse-pedaco')).toHaveCount(0)
    await expect(contato.locator('.sinapse-aceno canvas.sinapse-mascote')).toHaveAttribute('data-mascote', '')
    const balaoAceno = contato.locator('.sinapse-aceno-balao')
    await expect(balaoAceno).toHaveText('')

    const previa = contato.locator('.sinapse-montador-mensagem')
    await expect(previa).toHaveAttribute('role', 'status')
    await expect(previa).toHaveAttribute('aria-live', 'polite')
    await expect(previa).toHaveText(montarMensagemWhatsApp('site', 'qualquer'))

    await contato.locator('.sinapse-montador-chip[data-grupo="assunto"][data-valor="sistema"]').click()
    await contato.locator('.sinapse-montador-chip[data-grupo="formato"][data-valor="presencial"]').click()

    const esperada = montarMensagemWhatsApp('sistema', 'presencial')
    await expect(previa).toHaveText(esperada)
    await expect(ctaFinal).toHaveAttribute('href', linkWhatsApp(esperada))
    await expect(balaoAceno).toHaveAttribute('data-visivel', 'true')

    // 3. Farol WhatsApp: hover e foco por Tab aplicam exatamente --color-sinapse-whatsapp no background.
    const corEsperadaWa = await page.evaluate(() => {
      const probe = document.createElement('span')
      probe.style.backgroundColor = 'var(--color-sinapse-whatsapp)'
      document.body.appendChild(probe)
      const cor = getComputedStyle(probe).backgroundColor
      probe.remove()
      return cor
    })

    await ctaFinal.hover()
    await expect(ctaFinal).toHaveAttribute('data-ativo', 'true')
    await expect.poll(() => ctaFinal.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(corEsperadaWa)

    await page.mouse.move(0, 0)
    await expect(ctaFinal).toHaveAttribute('data-ativo', 'false')

    const ultimoChipFormato = contato.locator('.sinapse-montador-chip[data-grupo="formato"]').last()
    await ultimoChipFormato.focus()
    let focadoPorTab = false
    for (let i = 0; i < 6 && !focadoPorTab; i++) {
      await page.keyboard.press('Tab')
      focadoPorTab = await ctaFinal.evaluate((el) => el === document.activeElement)
    }
    expect(focadoPorTab, 'Tab chega em whatsapp-final').toBe(true)
    await expect(ctaFinal).toHaveAttribute('data-ativo', 'true')
    await expect.poll(() => ctaFinal.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(corEsperadaWa)

    // 4. Modo Raio-X exibe chips em todas as 6 seções (incluindo Perguntas e Contato).
    const dip = page.locator('.sinapse-dip-btn')
    await dip.scrollIntoViewIfNeeded()
    await dip.click()
    await expect(page.locator('.sinapse-xray-chip')).toHaveCount(6)
    await expect(perguntas.locator('.sinapse-xray-chip')).toBeVisible()
    await expect(contato.locator('.sinapse-xray-chip')).toBeVisible()
    await dip.click()
    await expect(page.locator('.sinapse-xray-chip')).toHaveCount(0)

    // 5. Assinatura Story intacta ao final da página, com rel="noopener noreferrer me" (sem nofollow).
    const assinatura = page.locator('.sinapse-assinatura .ldk-story')
    await assinatura.scrollIntoViewIfNeeded()
    await expect(assinatura).toBeVisible()
    await expect(assinatura.locator('a')).toHaveAttribute('rel', 'noopener noreferrer me')
  })

  test('Fluxo Serviços -> Contato pré-seleciona assunto no Montador, atualiza presencial e expõe CTAs contextuais', async ({
    page,
  }) => {
    await abrir(page, 'ligado')

    // Carga inicial preserva G4 em todos os links de WhatsApp, inclusive nos CTAs contextuais de Trabalhos e Quem faz.
    await conferirLinksWhatsApp(page, 4)
    await expect(page.locator('[data-testid="whatsapp-trabalhos"]')).toHaveAttribute('href', linkWhatsApp())
    await expect(page.locator('[data-testid="whatsapp-sobre"]')).toHaveAttribute('href', linkWhatsApp())

    const contato = page.locator('#contato')
    const chipPresencial = contato.locator('.sinapse-montador-chip[data-grupo="formato"][data-valor="presencial"]')
    await expect(chipPresencial).toContainText('Blumenau, Indaial e Timbó')
    const horarioContato = contato.locator('[data-testid="contato-horario"]')
    await expect(horarioContato).toHaveText(`Respondo de ${HORARIO_ATENDIMENTO}.`)
    await expect(horarioContato).not.toContainText('segure o botão')

    // Clicar no cartão `sistema` pré-seleciona o assunto no Montador e atualiza `whatsapp-final`.
    const cartaoSistema = page.locator('.sinapse-servico[data-servico="sistema"]')
    await cartaoSistema.scrollIntoViewIfNeeded()
    await cartaoSistema.click()

    const chipSistema = contato.locator('.sinapse-montador-chip[data-grupo="assunto"][data-valor="sistema"]')
    const previa = contato.locator('.sinapse-montador-mensagem')
    const ctaFinal = page.locator('[data-testid="whatsapp-final"]')
    const msgSistema = montarMensagemWhatsApp('sistema', 'qualquer')

    await expect(chipSistema).toHaveAttribute('aria-pressed', 'true')
    await expect(previa).toHaveText(msgSistema)
    await expect(ctaFinal).toHaveAttribute('href', linkWhatsApp(msgSistema))

    // Clicar no cartão `manutencao` troca o assunto.
    const cartaoManutencao = page.locator('.sinapse-servico[data-servico="manutencao"]')
    await cartaoManutencao.scrollIntoViewIfNeeded()
    await cartaoManutencao.click()

    const chipManutencao = contato.locator('.sinapse-montador-chip[data-grupo="assunto"][data-valor="manutencao"]')
    const msgManutencao = montarMensagemWhatsApp('manutencao', 'qualquer')

    await expect(chipManutencao).toHaveAttribute('aria-pressed', 'true')
    await expect(previa).toHaveText(msgManutencao)
    await expect(ctaFinal).toHaveAttribute('href', linkWhatsApp(msgManutencao))
  })
})

test.describe('Zero Mixels e Orçamento de rAF (rigor gráfico e desempenho)', () => {
  test('Zero Mixels: todo <canvas> e <svg> pixel art renderiza em escala inteira exata em 375, 390 e 1440', async ({
    browser,
  }) => {
    for (const [rotulo, opcoes] of [
      ['375x667', CELULAR_375],
      ['390x844', CELULAR],
      ['1440x900', DESKTOP],
    ] as const) {
      const contexto = await browser.newContext(opcoes)
      const page = await contexto.newPage()
      try {
        await abrir(page, 'ligado')
        await page.waitForFunction(
          () => {
            const f = document.querySelector<HTMLCanvasElement>('canvas.sinapse-fundo')
            return f !== null && f.width > 1
          },
          undefined,
          { timeout: 3000 },
        )

        // Percorre a página para montar os canvases lazy e verificar todos os elementos visíveis.
        for (const seletor of ['#servicos', '#trabalhos', '#quem', '#perguntas', '#contato']) {
          const el = page.locator(seletor)
          await el.scrollIntoViewIfNeeded()
          if (seletor === '#servicos') {
            const rede = page.locator('canvas.sinapse-rede')
            await rede.waitFor({ state: 'attached', timeout: 5000 })
            await rede.scrollIntoViewIfNeeded()
            await page.waitForFunction(
              () => {
                const c = document.querySelector<HTMLCanvasElement>('canvas.sinapse-rede')
                return c !== null && (c.width !== 300 || c.height !== 150)
              },
              undefined,
              { timeout: 5000 },
            )
            const trilhos = page.locator('canvas.sinapse-trilhos-jaco')
            if ((await trilhos.count()) > 0) await trilhos.scrollIntoViewIfNeeded()
          }
          await page.waitForTimeout(250)
        }
        await page.evaluate(() => window.scrollTo(0, 0))
        await page.waitForTimeout(200)

        const violacoes = await page.evaluate(() => {
          const erros: string[] = []
          const dprEfetivo = Math.min(window.devicePixelRatio || 1, 2)

          for (const canvas of document.querySelectorAll('canvas')) {
            const r = canvas.getBoundingClientRect()
            const cs = getComputedStyle(canvas)
            if (r.width <= 0 || r.height <= 0 || cs.display === 'none' || cs.visibility === 'hidden') continue

            if (canvas.classList.contains('sinapse-rede')) {
              const rx = canvas.width / r.width
              const ry = canvas.height / r.height
              if (Math.abs(rx - dprEfetivo) > 0.03 || Math.abs(ry - dprEfetivo) > 0.03) {
                erros.push(`canvas.sinapse-rede DPR fora de 1:1 (${rx.toFixed(3)}x${ry.toFixed(3)})`)
              }
              continue
            }

            const lw = canvas.width
            const lh = canvas.height
            if (lw < 1 || lh < 1) {
              erros.push(`canvas.${canvas.className} dimensão lógica inválida ${lw}x${lh}`)
              continue
            }
            if (cs.imageRendering !== 'pixelated' && cs.imageRendering !== 'crisp-edges') {
              erros.push(`canvas.${canvas.className} sem image-rendering pixelated (${cs.imageRendering})`)
            }
            const rx = r.width / lw
            const ry = r.height / lh
            const kx = Math.round(rx)
            const ky = Math.round(ry)
            const erroPxW = Math.abs(r.width - lw * kx)
            const erroPxH = Math.abs(r.height - lh * ky)
            if (
              kx < 1 ||
              ky < 1 ||
              kx !== ky ||
              erroPxW > 0.5 ||
              erroPxH > 0.5 ||
              Math.abs(rx - kx) > 0.01 ||
              Math.abs(ry - ky) > 0.01
            ) {
              erros.push(
                `canvas.${canvas.className} mixel: logical=${lw}x${lh} css=${r.width.toFixed(2)}x${r.height.toFixed(2)} ratio=${rx.toFixed(3)}x${ry.toFixed(3)}`,
              )
            }
          }

          for (const svg of document.querySelectorAll('svg')) {
            const r = svg.getBoundingClientRect()
            const cs = getComputedStyle(svg)
            if (r.width <= 0 || r.height <= 0 || cs.display === 'none' || cs.visibility === 'hidden') continue

            if (svg.hasAttribute('data-monograma') || svg.closest('.ldk-story') !== null) {
              continue
            }
            if (svg.hasAttribute('data-dither-pattern')) {
              if (Math.abs(r.height - 12) > 0.5) {
                erros.push(`svg[data-dither-pattern] altura != 12 (${r.height.toFixed(2)})`)
              }
              continue
            }

            const vb = svg.getAttribute('viewBox')
            if (!vb) {
              erros.push(`svg.${svg.className.baseVal} sem viewBox`)
              continue
            }
            const partes = vb
              .trim()
              .split(/[\s,]+/)
              .map(Number)
            const lw = partes[2] ?? 0
            const lh = partes[3] ?? 0
            const rx = lw > 0 ? r.width / lw : 0
            const ry = lh > 0 ? r.height / lh : 0
            const kx = Math.round(rx)
            const ky = Math.round(ry)
            const erroPxW = Math.abs(r.width - lw * kx)
            const erroPxH = Math.abs(r.height - lh * ky)
            if (
              kx < 1 ||
              ky < 1 ||
              kx !== ky ||
              erroPxW > 0.5 ||
              erroPxH > 0.5 ||
              Math.abs(rx - kx) > 0.01 ||
              Math.abs(ry - ky) > 0.01
            ) {
              erros.push(
                `svg.${svg.className.baseVal || svg.getAttribute('data-sprite') || 'sem-classe'} mixel: viewBox=${lw}x${lh} css=${r.width.toFixed(2)}x${r.height.toFixed(2)} ratio=${rx.toFixed(3)}x${ry.toFixed(3)}`,
              )
            }
          }

          return erros
        })

        expect(violacoes, `Zero Mixels em ${rotulo}`).toEqual([])
      } finally {
        await contexto.close()
      }
    }
  })

  test('Orçamento rAF: relógio compartilhado reduz rAF ocioso (<= 40 / 2s) e zera desligado e com menos movimento', async ({
    browser,
  }) => {
    const contexto = await browser.newContext(CELULAR)
    const page = await contexto.newPage()
    try {
      await page.addInitScript(() => {
        const w = window as unknown as { __rafCount: number; __longTasks: number[] }
        w.__rafCount = 0
        w.__longTasks = []
        const orig = window.requestAnimationFrame.bind(window)
        window.requestAnimationFrame = (cb) => {
          w.__rafCount += 1
          return orig(cb)
        }
        try {
          const po = new PerformanceObserver((list) => {
            for (const e of list.getEntries()) {
              w.__longTasks.push(e.duration)
            }
          })
          po.observe({ type: 'longtask', buffered: true })
        } catch {
          // PerformanceObserver indisponível
        }
      })

      await abrir(page, 'ligado')
      await page.waitForTimeout(750)

      await page.evaluate(() => {
        const w = window as unknown as { __rafCount: number; __longTasks: number[] }
        w.__rafCount = 0
        w.__longTasks = []
      })
      await page.waitForTimeout(2000)

      const medicaoNormal = await page.evaluate(() => {
        const w = window as unknown as { __rafCount: number; __longTasks: number[] }
        return {
          raf: w.__rafCount,
          longTasks100: w.__longTasks.filter((d) => d > 100).length,
        }
      })
      expect(medicaoNormal.raf, 'rAF em 2s no topo com relógio compartilhado').toBeLessThanOrEqual(40)
      expect(medicaoNormal.longTasks100, 'zero long tasks > 100ms em repouso').toBe(0)

      await page.getByTestId('ligar-animacoes').click()
      await page.waitForTimeout(250)
      await page.evaluate(() => {
        ;(window as unknown as { __rafCount: number }).__rafCount = 0
      })
      await page.waitForTimeout(2000)
      const rafDesligado = await page.evaluate(() => (window as unknown as { __rafCount: number }).__rafCount)
      expect(rafDesligado, 'zero rAF depois de desligar').toBe(0)
    } finally {
      await contexto.close()
    }

    // Sob prefers-reduced-motion: reduce também deve registrar 0 chamadas de rAF em repouso.
    const ctxRed = await browser.newContext({ ...CELULAR, reducedMotion: 'reduce' })
    const pageRed = await ctxRed.newPage()
    try {
      await pageRed.addInitScript(() => {
        const w = window as unknown as { __rafCount: number }
        w.__rafCount = 0
        const orig = window.requestAnimationFrame.bind(window)
        window.requestAnimationFrame = (cb) => {
          w.__rafCount += 1
          return orig(cb)
        }
      })
      await abrir(pageRed, 'ligado')
      await pageRed.evaluate(() => {
        ;(window as unknown as { __rafCount: number }).__rafCount = 0
      })
      await pageRed.waitForTimeout(2000)
      const rafRed = await pageRed.evaluate(() => (window as unknown as { __rafCount: number }).__rafCount)
      expect(rafRed, 'zero rAF sob prefers-reduced-motion: reduce').toBe(0)
    } finally {
      await ctxRed.close()
    }
  })
})
