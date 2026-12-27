// O mundo vermelho atrás da página ligada: as contas puras de componentes/mundo/ e o X14 (docs/especificacao.md §5).
import { expect, test, type Page } from '@playwright/test'
import { razaoContraste, type Rgb } from '../componentes/pixel/paleta.ts'
import { CEU_FOLGA, desvioDoCeu, pintarCeu, tomDoCeu } from '../componentes/mundo/ceu.ts'
import { LUGARES, pintarNeuronio, tomDoNeuronio, topoNaTela } from '../componentes/mundo/camadas.ts'
import { BORDA_LEITURA, mascaraDeLeitura } from '../componentes/mundo/leitura.ts'
import { CAMPOS, gerarNeuronio, TIPO } from '../componentes/mundo/neuronio.ts'
import { CELULAR, DESKTOP, esperarMundo, ligar, esperarRevelar } from './comum.ts'

const TELAS = [
  ['390×844', CELULAR],
  ['1440×900', DESKTOP],
] as const

const rolar = (page: Page, topo: number) =>
  page.evaluate(async (y) => {
    window.scrollTo({ top: y, behavior: 'instant' })
    await new Promise((seguir) => requestAnimationFrame(() => requestAnimationFrame(seguir)))
  }, topo)

/** Percorre os pontos de um neurônio, um objeto por ponto. */
function pontosDe(semente: number) {
  const { pontos } = gerarNeuronio(semente)
  return Array.from({ length: pontos.length / CAMPOS }, (_, i) => {
    const [x = NaN, y = NaN, z = NaN, raio = NaN, distancia = NaN, ramo = NaN, tipo = NaN] = pontos.subarray(
      i * CAMPOS,
      (i + 1) * CAMPOS,
    )
    return { x, y, z, raio, distancia, ramo, tipo }
  })
}

test.describe('Mundo: neurônios (componentes/mundo/neuronio.ts)', () => {
  test('a mesma semente dá o mesmo neurônio, e cada um dos sete é diferente', () => {
    expect(LUGARES).toHaveLength(7)
    const formas = LUGARES.map(({ semente }) => gerarNeuronio(semente).pontos)
    LUGARES.forEach(({ semente }, i) => expect(gerarNeuronio(semente).pontos).toEqual(formas[i]))
    expect(new Set(formas.map((pontos) => pontos.join())).size).toBe(7)
  })

  test('todo ponto é finito, com raio de 0,3 a 6,5, e cada ramo se afasta do corpo e afina até a ponta', () => {
    for (const { semente } of LUGARES) {
      const pontos = pontosDe(semente)
      expect(pontos.length, `pontos da semente ${semente}`).toBeGreaterThan(800)
      const ultimo = new Map<number, { distancia: number; raio: number }>()
      const errados: string[] = []
      for (const ponto of pontos) {
        if (!Object.values(ponto).every(Number.isFinite)) errados.push(`não é finito: ${JSON.stringify(ponto)}`)
        if (ponto.raio < 0.299 || ponto.raio > 6.5) errados.push(`raio ${ponto.raio}`)
        if (ponto.tipo !== TIPO.ramo) continue
        const antes = ultimo.get(ponto.ramo)
        if (antes && ponto.distancia <= antes.distancia) errados.push(`ramo ${ponto.ramo} volta para o corpo`)
        if (antes && ponto.raio > antes.raio) errados.push(`ramo ${ponto.ramo} engrossa`)
        ultimo.set(ponto.ramo, ponto)
      }
      expect(errados, `semente ${semente}`).toEqual([])
      expect(ultimo.size, `ramos da semente ${semente}`).toBeGreaterThan(20)
      expect(pontos.filter((p) => p.tipo === TIPO.corpo)).toHaveLength(8)
    }
  })
})

test.describe('Mundo: camadas (componentes/mundo/ceu.ts e camadas.ts)', () => {
  test('o céu é igual em toda visita, e a versão escura não tem estrela nem tom acima do quarto', () => {
    const a = pintarCeu(160, 90)
    expect(pintarCeu(160, 90)).toEqual(a)
    const claros = Array.from(a.celulas, (celula) => tomDoCeu(celula, false))
    const escuros = Array.from(a.celulas, (celula) => tomDoCeu(celula, true))
    expect(claros.some(({ estrela }) => estrela !== null)).toBe(true)
    expect(Math.max(...claros.map(({ tom }) => tom))).toBeGreaterThan(3)
    expect(Math.max(...claros.map(({ tom }) => tom))).toBeLessThanOrEqual(7)
    expect(escuros.every(({ estrela }) => estrela === null)).toBe(true)
    expect(Math.max(...escuros.map(({ tom }) => tom))).toBeLessThanOrEqual(3)
  })

  test('cada neurônio vira uma camada com pixels, e a versão escura não passa do quarto tom', () => {
    for (const lugar of LUGARES) {
      const camada = pintarNeuronio(lugar)
      expect(camada.celulas).toHaveLength(camada.w * camada.h)
      const cheias = Array.from(camada.celulas).filter((celula) => celula > 0)
      expect(cheias.length, `pixels da semente ${lugar.semente}`).toBeGreaterThan(1500)
      const claros = cheias.map((celula) => tomDoNeuronio(celula, false)).filter((tom) => tom !== 'contorno')
      const escuros = cheias.map((celula) => tomDoNeuronio(celula, true)).filter((tom) => tom !== 'contorno')
      expect(Math.max(...claros)).toBeGreaterThan(3)
      expect(Math.max(...claros)).toBeLessThanOrEqual(9)
      expect(Math.max(...escuros)).toBeLessThanOrEqual(3)
      // Uma linha vazia em toda a volta: nada do desenho foi cortado.
      for (let x = 0; x < camada.w; x++) {
        expect(camada.celulas[x]).toBe(0)
        expect(camada.celulas[(camada.h - 1) * camada.w + x]).toBe(0)
      }
    }
  })

  test('ao rolar, a camada anda menos que a página e só dá a volta quando está fora da tela', () => {
    const alturaTela = 267
    for (const lugar of LUGARES) {
      const camada = pintarNeuronio(lugar)
      let antes = topoNaTela(camada, alturaTela, 0)
      let voltas = 0
      const saltos: string[] = []
      for (let camera = 1; camera < 4000; camera++) {
        const agora = topoNaTela(camada, alturaTela, camera)
        const sumiu = antes <= -camada.h + 1 && agora >= alturaTela - 1
        if (sumiu) voltas += 1
        else if (!Number.isInteger(agora) || agora > antes || antes - agora > 1) saltos.push(`${antes} para ${agora}`)
        antes = agora
      }
      expect(saltos, `semente ${lugar.semente}`).toEqual([])
      expect(voltas, `voltas da semente ${lugar.semente}`).toBeGreaterThan(0)
    }
    const desvios = Array.from({ length: 12_000 }, (_, camera) => desvioDoCeu(camera))
    expect(Math.min(...desvios)).toBe(0)
    expect(Math.max(...desvios)).toBe(CEU_FOLGA)
    expect(Math.max(...desvios.map((desvio, i) => Math.abs(desvio - (desvios[i - 1] ?? 0)))), 'sem salto').toBe(1)
  })

  test('o recorte de leitura é cheio atrás do texto e se desfaz em seis células de borda', () => {
    const [w, h] = [80, 40]
    const mascara = mascaraDeLeitura(w, h)
    const cheio = (d: number) => {
      let [total, acesas] = [0, 0]
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (Math.min(x, w - 1 - x, y, h - 1 - y) !== d) continue
          total += 1
          acesas += mascara[y * w + x] ? 1 : 0
        }
      }
      return acesas / total
    }
    expect(BORDA_LEITURA).toBe(6)
    expect(cheio(0)).toBeLessThan(0.1)
    for (let d = 1; d <= BORDA_LEITURA; d++) expect(cheio(d)).toBeGreaterThan(cheio(d - 1))
    expect(cheio(BORDA_LEITURA)).toBe(1)
    expect(cheio(12)).toBe(1)
  })
})

type TextoSolto = {
  readonly texto: string
  readonly onde: string
  readonly grande: boolean
  /** Cor à vista, já com a opacidade do texto. */
  readonly cor: Rgb
  /** Pixel do mundo no percentil 98 de brilho atrás do texto, já sob os fundos translúcidos do caminho. */
  readonly atras: Rgb
  readonly estrelas: number
  /** Sem fundo nenhum, nem translúcido, e sem a marca que escurece o mundo atrás dele. */
  readonly esquecido: boolean
}

/** Textos à vista sem fundo opaco próprio, achados pela árvore da página, para um esquecido não escapar. */
async function textosSoltos(page: Page): Promise<TextoSolto[]> {
  return page.evaluate(() => {
    type Cor = [r: number, g: number, b: number, a: number]
    const pincel = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    const mundo = document.querySelector<HTMLCanvasElement>('canvas.sinapse-fundo')
    const invol = document.querySelector('.sinapse-invol')
    const pixels = mundo?.getContext('2d')?.getImageData(0, 0, mundo.width, mundo.height).data
    if (!pincel || !mundo || !invol || !pixels) return []
    const lidas = new Map<string, Cor>()
    const ler = (css: string): Cor => {
      const pronta = lidas.get(css)
      if (pronta) return pronta
      pincel.clearRect(0, 0, 1, 1)
      pincel.fillStyle = css
      pincel.fillRect(0, 0, 1, 1)
      const [r = 0, g = 0, b = 0, a = 0] = pincel.getImageData(0, 0, 1, 1).data
      const cor: Cor = [r, g, b, a / 255]
      lidas.set(css, cor)
      return cor
    }
    const tokens = getComputedStyle(document.documentElement)
    const deEstrela = new Set(
      ['estrela', 'azul', 'ceu'].map((nome) =>
        ler(tokens.getPropertyValue(`--color-sinapse-${nome}`))
          .slice(0, 3)
          .join(),
      ),
    )
    const brilho = ([r, g, b]: readonly number[]) => (r ?? 0) * 0.2126 + (g ?? 0) * 0.7152 + (b ?? 0) * 0.0722
    const k = Math.round(mundo.getBoundingClientRect().width / mundo.width)
    // A sinapse e o voador ficam entre o mundo e o texto.
    const porCima = Array.from(document.querySelectorAll<HTMLCanvasElement>('.sinapse-cabos-tela, .sinapse-voador'))
      .filter((tela) => tela.checkVisibility({ visibilityProperty: true }) && tela.width > 0)
      .map((tela) => {
        const { left, top, width } = tela.getBoundingClientRect()
        const dados = tela.getContext('2d')?.getImageData(0, 0, tela.width, tela.height).data
        return { left, top, lado: width / tela.width, w: tela.width, h: tela.height, dados }
      })
    type Ponto = [number, number, number]
    const sobrepor = (pixel: Ponto, cx: number, cy: number): Ponto => {
      let [r, g, b] = pixel
      for (const { left, top, lado, w, h, dados } of porCima) {
        const [x, y] = [Math.floor((cx - left) / lado), Math.floor((cy - top) / lado)]
        if (!dados || x < 0 || y < 0 || x >= w || y >= h) continue
        const i = (y * w + x) * 4
        const a = (dados[i + 3] ?? 0) / 255
        r += ((dados[i] ?? 0) - r) * a
        g += ((dados[i + 1] ?? 0) - g) * a
        b += ((dados[i + 2] ?? 0) - b) * a
      }
      return [r, g, b]
    }
    const achados: TextoSolto[] = []
    const andar = document.createTreeWalker(invol, NodeFilter.SHOW_TEXT)
    while (andar.nextNode()) {
      const no = andar.currentNode
      const pai = no.parentElement
      const texto = no.textContent?.trim() ?? ''
      if (
        !pai ||
        !texto ||
        pai.closest('[aria-hidden="true"], .sinapse-so-leitor, .sinapse-pular-conteudo, script, style')
      )
        continue
      if (!pai.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue
      const faixa = document.createRange()
      faixa.selectNodeContents(no)
      const caixas = Array.from(faixa.getClientRects()).filter(({ top, bottom }) => bottom > 0 && top < innerHeight)
      if (caixas.length === 0) continue
      const vidros: Cor[] = []
      let opaco = false
      for (let el: Element | null = pai; el && el !== invol && !opaco; el = el.parentElement) {
        const fundo = ler(getComputedStyle(el).backgroundColor)
        if (fundo[3] > 0.99) opaco = true
        else if (fundo[3] > 0) vidros.unshift(fundo)
      }
      if (opaco) continue
      const atras: Ponto[] = []
      let estrelas = 0
      for (const { left, right, top, bottom } of caixas) {
        for (let y = Math.max(0, Math.floor(top / k)); y < Math.min(mundo.height, Math.ceil(bottom / k)); y++) {
          for (let x = Math.max(0, Math.floor(left / k)); x < Math.min(mundo.width, Math.ceil(right / k)); x++) {
            const i = (y * mundo.width + x) * 4
            const doMundo: Ponto = [pixels[i] ?? 0, pixels[i + 1] ?? 0, pixels[i + 2] ?? 0]
            let pixel = sobrepor(doMundo, (x + 0.5) * k, (y + 0.5) * k)
            if (vidros.length === 0 && deEstrela.has(pixel.join())) estrelas += 1
            for (const [r, g, b, a] of vidros) {
              pixel = [pixel[0] + (r - pixel[0]) * a, pixel[1] + (g - pixel[1]) * a, pixel[2] + (b - pixel[2]) * a]
            }
            atras.push(pixel)
          }
        }
      }
      if (atras.length === 0) continue
      atras.sort((a, b) => brilho(a) - brilho(b))
      const estilo = getComputedStyle(pai)
      const fundoDoTexto = atras[Math.floor(atras.length * 0.98)] ?? [0, 0, 0]
      let opacidade = 1
      for (let el: Element | null = pai; el && el !== invol; el = el.parentElement) {
        opacidade *= Number.parseFloat(getComputedStyle(el).opacity)
      }
      const misturar = (canal: number, fundo: number) => Math.round(fundo + (canal - fundo) * opacidade)
      const [r, g, b] = ler(estilo.color)
      achados.push({
        texto: texto.slice(0, 40),
        onde: `${pai.tagName.toLowerCase()}.${pai.className}`,
        grande: Number.parseFloat(estilo.fontSize) >= 24,
        cor: [misturar(r, fundoDoTexto[0]), misturar(g, fundoDoTexto[1]), misturar(b, fundoDoTexto[2])],
        atras: fundoDoTexto,
        estrelas,
        esquecido: vidros.length === 0 && !pai.closest('[data-solto]'),
      })
    }
    return achados
  })
}

for (const [tela, opcoes] of TELAS) {
  test.describe(`X14 (${tela})`, () => {
    test.use(opcoes)

    test(`X14 ${tela}: todo texto sem fundo próprio se lê sobre o mundo, sem estrela atrás`, async ({ page }) => {
      await page.goto('/')
      await ligar(page)
      await esperarMundo(page)
      const ruins = new Map<string, string>()
      const conferidos = new Set<string>()
      const fim = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)
      for (let y = 0; y < fim + 200; y += 200) {
        await rolar(page, y)
        await esperarRevelar(page)
        for (const { texto, onde, grande, cor, atras, estrelas, esquecido } of await textosSoltos(page)) {
          conferidos.add(texto)
          const razao = razaoContraste(cor, atras)
          if (razao < (grande ? 3 : 4.5)) ruins.set(`${texto} | ${onde} | contraste`, `${razao.toFixed(2)} em ${y} px`)
          if (esquecido) ruins.set(`${texto} | ${onde} | sem data-solto`, `${y} px`)
          if (estrelas > 0) ruins.set(`${texto} | ${onde} | estrelas`, `${estrelas} em ${y} px`)
        }
      }
      expect(conferidos.size, 'textos sem fundo próprio achados').toBeGreaterThan(6)
      expect(Object.fromEntries(ruins), 'textos mal apoiados no mundo').toEqual({})
    })
  })
}

test.describe('Mundo na página', () => {
  /** Pixels da faixa livre junto à borda direita, onde não há texto. */
  const faixaLivre = (page: Page) =>
    page.locator('canvas.sinapse-fundo').evaluate((tela) => {
      if (!(tela instanceof HTMLCanvasElement)) return ''
      return (
        tela
          .getContext('2d')
          ?.getImageData(tela.width - 6, 30, 6, tela.height - 30)
          .data.join() ?? ''
      )
    })

  test('virar o celular ou mudar a janela com o site ligado refaz o fundo, sem erro e sem canvas sobrando', async ({
    browser,
  }) => {
    const contexto = await browser.newContext(CELULAR)
    const page = await contexto.newPage()
    const erros: string[] = []
    page.on('pageerror', (erro) => erros.push(erro.message))
    await page.goto('/')
    await ligar(page)
    await esperarMundo(page)
    for (const [width, height] of [
      [844, 390],
      [390, 844],
      [1440, 900],
      [320, 568],
    ] as const) {
      await page.setViewportSize({ width, height })
      await expect
        .poll(() =>
          page.locator('canvas.sinapse-fundo').evaluateAll((telas) =>
            telas.map((tela) => {
              if (!(tela instanceof HTMLCanvasElement)) return 'não é canvas'
              const { left, top, right, bottom } = tela.getBoundingClientRect()
              const cobre = left <= 0 && top <= 0 && right >= innerWidth && bottom >= innerHeight
              const cores = new Set(
                new Uint32Array(
                  tela.getContext('2d')?.getImageData(0, 0, tela.width, tela.height).data.buffer ?? new ArrayBuffer(0),
                ),
              )
              return cobre && !cores.has(0) && cores.size > 8 ? 'cobre' : `${tela.width}×${tela.height} ${cores.size}`
            }),
          ),
        )
        .toEqual(['cobre'])
    }
    expect(erros).toEqual([])
    await contexto.close()
  })

  test('aumentar a janela arrastando não pede um céu novo a cada passo', async ({ page }) => {
    let pedidos = 0
    page.on('worker', () => (pedidos += 1))
    await page.setViewportSize({ width: 1200, height: 800 })
    await page.goto('/')
    await ligar(page)
    await esperarMundo(page)
    pedidos = 0
    for (let largura = 1212; largura <= 1440; largura += 12) {
      await page.setViewportSize({ width: largura, height: 800 })
      await page.evaluate(() => new Promise((seguir) => requestAnimationFrame(() => requestAnimationFrame(seguir))))
    }
    await expect
      .poll(() => page.locator('canvas.sinapse-fundo').evaluate((tela: HTMLCanvasElement) => tela.width))
      .toBe(480)
    expect(pedidos, 'céus pedidos em 20 passos').toBeLessThanOrEqual(2)
  })

  test('X9: sem o worker, o fundo fica no marrom liso, sem caixa preta', async ({ page }) => {
    await page.route('**/*worker*.js', (rota) => rota.abort())
    await page.goto('/')
    await ligar(page)
    await expect(page.locator('canvas.sinapse-fundo')).toHaveAttribute('data-mundo', 'falhou')
    // Pela foto, e não pelo canvas: um canvas opaco ainda sem desenho aparece preto e se lê vazio.
    const margem = await page.screenshot({ clip: { x: 0, y: 80, width: 40, height: 60 } })
    const cores = await page.evaluate(async (base64) => {
      const foto = new Image()
      foto.src = `data:image/png;base64,${base64}`
      await foto.decode()
      const pincel = document.createElement('canvas').getContext('2d')
      if (!pincel) return []
      pincel.drawImage(foto, 0, 0)
      const { data } = pincel.getImageData(0, 0, foto.naturalWidth, foto.naturalHeight)
      return [...new Set(Array.from({ length: data.length / 4 }, (_, i) => data.slice(i * 4, i * 4 + 3).join(', ')))]
    }, margem.toString('base64'))
    const marrom = await page.locator('.sinapse-invol').evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(cores.map((cor) => `rgb(${cor})`)).toEqual([marrom])
  })

  test('o mundo anda com a rolagem, e parado não redesenha', async ({ browser }) => {
    const contexto = await browser.newContext(DESKTOP)
    const page = await contexto.newPage()
    await page.addInitScript(() => {
      Object.assign(window, { __pinturas: 0 })
      const original = CanvasRenderingContext2D.prototype.drawImage
      CanvasRenderingContext2D.prototype.drawImage = function (this: CanvasRenderingContext2D, ...args: unknown[]) {
        if (this.canvas.classList.contains('sinapse-fundo')) {
          ;(window as unknown as { __pinturas: number }).__pinturas += 1
        }
        return Reflect.apply(original, this, args)
      } as typeof original
    })
    await page.goto('/')
    await ligar(page)
    await esperarMundo(page)
    const noTopo = await faixaLivre(page)
    await rolar(page, 900)
    expect(await faixaLivre(page), 'outra parte do mundo').not.toBe(noTopo)
    await rolar(page, 0)
    expect(await faixaLivre(page), 'o mesmo lugar, o mesmo desenho').toBe(noTopo)
    const pinturas = await page.evaluate(async () => {
      const janela = window as unknown as { __pinturas: number }
      await new Promise((seguir) => setTimeout(seguir, 300))
      janela.__pinturas = 0
      await new Promise((seguir) => setTimeout(seguir, 2000))
      return janela.__pinturas
    })
    expect(pinturas, 'desenhos em 2 s parado').toBe(0)
    await contexto.close()
  })

  test('com "menos movimento", o mundo aparece parado e não anda com a rolagem', async ({ browser }) => {
    const contexto = await browser.newContext({ ...DESKTOP, reducedMotion: 'reduce' })
    const page = await contexto.newPage()
    await page.goto('/')
    await ligar(page)
    await esperarMundo(page)
    const noTopo = await faixaLivre(page)
    await rolar(page, 900)
    expect(await faixaLivre(page)).toBe(noTopo)
    await contexto.close()
  })
})
