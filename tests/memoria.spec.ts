// X13: a conta da memória é de verdade. Valores calculados à parte, com o modelo da rede e o limiar que o painel usa.
import { expect, test, type Page } from '@playwright/test'
import { celulasDoByte, FONTE_GRANDE, FONTE_PEQUENA } from '../componentes/memoria/digitos.ts'
import { codificarI32, codificarRede } from '../componentes/memoria/codificar.ts'
import { focoDaEscrita } from '../componentes/memoria/foco.ts'
import {
  BASE,
  BYTES_DA_JANELA,
  campoDe,
  decodificar,
  emHex,
  enderecoDoPixel,
  MAPA,
  TAMANHO,
} from '../componentes/memoria/mapa.ts'
import { criarMemoria, type Memoria } from '../componentes/memoria/memoria.ts'
import { criarPlaca, legendaDo } from '../componentes/memoria/placa.ts'
import { GRADE, passada, passadaGrade } from '../componentes/rede/modelo.ts'
import { prepararCachePassada } from '../componentes/rede/sinapses.ts'
import { CELULAR, esperarEntrada, ligar } from './comum.ts'

const NASCIMENTO = `
44 4C 4B 00 00 00 00 00 00 00 00 00 00 00 00 00
FF FA 81 FF F8 01 BF D8 01 BD D8 01 B9 DB 9D 80
1F FF 87 67 43 34 55 45 65 56 25 A8 2C D0 D9 CE
A6 50 62 01 01 00 00 00 7B E4 FB FF 5E 83 F8 FF`

const SISTEMA =
  '00 30 03 01 B0 1B 0D B0 DB 6D B6 DB 6D B0 00 FF F0 00 00 26 04 66 66 66 33 33 25 0C 2E D0 C8 C2 82 50 01 61 01 01 00'
const MANUTENCAO =
  '00 90 09 00 F0 1C 03 80 70 0E 01 C0 38 07 00 E0 0C 00 00 35 01 71 17 10 71 00 2D 80 26 D0 C0 C2 82 50 01 01 61 02 00'

const hex = (bytes: Iterable<number>) => Array.from(bytes, (byte) => emHex(byte)).join(' ')
const tudo = (memoria: Memoria) => Array.from({ length: TAMANHO }, (_, i) => memoria.ler(BASE + i))
const bits = (bytes: Uint8Array) =>
  Array.from(bytes, (byte) => byte.toString(2))
    .join('')
    .replaceAll('0', '').length

test.describe('X13: a memória da visita', () => {
  test('X13: a memória nasce com estes 64 bytes', () => {
    expect(hex(tudo(criarMemoria()))).toBe(NASCIMENTO.trim().replace(/\s+/g, ' '))
  })

  test('X13: pintar linha 4, coluna 6 em Site muda um bit, e a conta da rede acompanha', () => {
    const memoria = criarMemoria()
    expect(enderecoDoPixel(3, 5)).toEqual({ endereco: 0x4015, mascara: 0x40 })
    const avisos: number[] = []
    const parar = memoria.assinar((escritas) => avisos.push(escritas.length))
    expect(memoria.trocarBit(0x4015, 0x40)).toEqual({ endereco: 0x4015, antes: 0x01, mascara: 0x40, depois: 0x41 })
    expect(memoria.trocarBit(0x4015, 0x40).depois, 'de novo, volta').toBe(0x01)
    expect(avisos).toEqual([1, 1])
    parar()
    memoria.trocarBit(0x4015, 0x40)
    expect(avisos, 'quem parou de ouvir não recebe').toHaveLength(2)

    const limpo = passada('site', 0, 0)
    const pintada = limpo.grade.map((linha, lin) => (lin === 3 ? `${linha.slice(0, 5)}#${linha.slice(6)}` : linha))
    const antes = codificarRede(limpo)
    const depois = codificarRede(passadaGrade(pintada, [[3, 5]]))
    const mudou = Array.from(depois).flatMap((byte, i) =>
      byte === antes[i] ? [] : [`${emHex(0x4010 + i, 4)}: ${emHex(antes[i] ?? 0)} ${emHex(byte)}`],
    )
    expect(mudou).toEqual(['4015: 01 41', '4024: 43 44', '4036: 00 01'])
  })

  test('X13: os outros serviços, do desenho à conta de trocados', () => {
    expect(hex(codificarRede(passada('sistema', 0, 0)))).toBe(SISTEMA)
    expect(hex(codificarRede(passada('manutencao', 0, 0)))).toBe(MANUTENCAO)
  })

  test('X13: decodificar abre o endereço em linha, batida e chip, e recusa o que não existe', () => {
    expect(decodificar(0x4015)).toEqual({
      hex: '0x4015',
      binario: '0100000000010101',
      linha: 0x100,
      batida: 2,
      chip: 5,
    })
    expect(decodificar(0x403f)).toMatchObject({ batida: 7, chip: 7 })
    for (const fora of [0x3fff, 0x4040, Number.NaN, 0x4000 + 1.5]) {
      expect(() => decodificar(fora), String(fora)).toThrow(RangeError)
      expect(() => criarMemoria().ler(fora), String(fora)).toThrow(RangeError)
    }
    for (const [lin, col] of [
      [-1, 0],
      [0, 12],
      [Number.NaN, 0],
    ] as const)
      expect(() => enderecoDoPixel(lin, col)).toThrow(RangeError)
  })

  test('X13: a contagem de neurônios acesos é a do painel', () => {
    const memoria = criarMemoria()
    const { ativosPorCamada } = prepararCachePassada(passada('site', 0, 0))
    expect(bits(memoria.lerCampo('camada1'))).toBe(12)
    expect(bits(memoria.lerCampo('camada2'))).toBe(16)
    expect(ativosPorCamada.slice(1)).toEqual([12, 16])
  })

  test('X13: o mapa cobre os 64 bytes, sem buraco nem campo em cima de outro', () => {
    const campos = Array.from({ length: TAMANHO }, (_, i) => campoDe(BASE + i))
    for (const [campo, [, tamanho]] of Object.entries(MAPA)) {
      expect(
        campos.filter((outro) => outro === campo),
        campo,
      ).toHaveLength(tamanho)
    }
    const total = Object.values(MAPA).reduce((soma, [, tamanho]) => soma + tamanho, 0)
    expect(total).toBe(TAMANHO)
  })

  test('X13: só os bytes que mudam são avisados, e tamanho errado é recusado', () => {
    const memoria = criarMemoria()
    const avisos: string[] = []
    memoria.assinar((escritas) => avisos.push(escritas.map(({ endereco }) => emHex(endereco, 4)).join()))
    expect(memoria.escrever({ secao: Uint8Array.of(0) }), 'gravar o mesmo valor não é mudança').toEqual([])
    memoria.escrever({ secao: Uint8Array.of(3), cliques: Uint8Array.of(0, 1) })
    expect(avisos).toEqual(['4005,4007'])
    expect(() => memoria.escrever({ secao: Uint8Array.of(1, 2) })).toThrow(RangeError)
    expect(() => memoria.trocarBit(0x4015, 0)).toThrow(RangeError)
    expect(() => codificarI32(2 ** 31)).toThrow(RangeError)
    expect(hex(codificarI32(-269189))).toBe('7B E4 FB FF')
  })

  test('X13: a placa destaca o byte que a pessoa mudou, não as contas feitas com ele', () => {
    const memoria = criarMemoria()
    const placa = criarPlaca(memoria)
    const largar = placa.assinar(() => {})
    memoria.trocarBit(0x4015, 0x40)
    memoria.escrever({ resumo: Uint8Array.from([0x87, 0x67, 0x44, 0x34, 0x55, 0x45, 0x65, 0x56]) })
    expect(placa.estado()).toMatchObject({
      janela: 0x4010,
      foco: { endereco: 0x4015, modo: 'escrita' },
      escolhido: null,
    })
    expect(placa.estado().bytes[5]).toBe(0x41)
    expect(legendaDo(placa.estado())).toBe('chip 5 recebeu 41')

    placa.lerAssinatura(true)
    expect(placa.estado()).toMatchObject({ janela: 0x4000, foco: { endereco: 0x4000, modo: 'leitura' } })
    placa.lerAssinatura(false)
    expect(placa.estado().foco.endereco, 'volta ao que mostrava').toBe(0x4015)
    placa.lerAssinatura(true)
    memoria.trocarBit(0x4010, 0x80)
    placa.lerAssinatura(false)
    expect(placa.estado().foco.endereco, 'uma escrita no meio vale mais').toBe(0x4010)

    placa.tocarChip(7)
    placa.lerAssinatura(true)
    placa.lerAssinatura(false)
    expect(placa.estado(), 'o chip escolhido volta junto').toMatchObject({ foco: { endereco: 0x4017 }, escolhido: 7 })

    placa.lerCoordenadas()
    expect(placa.estado()).toMatchObject({ janela: 0x4030, foco: { endereco: 0x4038, bytes: 8 } })
    placa.lerProximo()
    placa.lerProximo()
    expect(placa.estado()).toMatchObject({ foco: { endereco: 0x4031 }, escolhido: 1 })
    largar()
    memoria.trocarBit(0x4015, 0x40)
    expect(placa.estado().foco.endereco, 'sem ninguém ouvindo, ela não acompanha').toBe(0x4031)
  })

  test('X13: a placa que chega depois já mostra a última escrita, e o primeiro toque no chip 0 lê a primeira batida', () => {
    const memoria = criarMemoria()
    const nova = criarPlaca(memoria)
    nova.tocarChip(0)
    expect(nova.estado()).toMatchObject({ foco: { endereco: 0x4010, modo: 'leitura' }, escolhido: 0 })
    nova.tocarChip(0)
    expect(nova.estado().foco.endereco).toBe(0x4018)
    nova.tocarChip(0)
    expect(nova.estado().foco.endereco).toBe(0x4020)

    memoria.trocarBit(0x4015, 0x40)
    const atrasada = criarPlaca(memoria, focoDaEscrita([{ endereco: 0x4015, antes: 1, mascara: 0x40, depois: 0x41 }]))
    expect(legendaDo(atrasada.estado())).toBe('chip 5 recebeu 41')
  })

  test('X13: cada algarismo do visor é diferente dos outros e cabe na fonte', () => {
    for (const fonte of [FONTE_GRANDE, FONTE_PEQUENA]) {
      expect(new Set(fonte.desenhos).size).toBe(16)
      for (let byte = 0; byte < 256; byte++) {
        for (const [x, y] of celulasDoByte(fonte, byte)) {
          expect(x >= 0 && x < fonte.largura * 2 + 1 && y >= 0 && y < fonte.altura, `byte ${byte}`).toBe(true)
        }
      }
    }
  })
})

/** Alto, altura e centro de cada par do visor, em pixels CSS, e a sobra das peças fora da placa. */
const medirVisor = (page: Page) =>
  page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('.sinapse-ram-visor canvas')
    const placa = document.querySelector('.sinapse-sobre-dados')
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx || !placa) return null
    const caixa = canvas.getBoundingClientRect()
    const lado = caixa.width / canvas.width
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)
    // O fundo do destaque é escuro: só o algarismo conta.
    const acesa = (x: number, y: number) => (data[(y * canvas.width + x) * 4 + 2] ?? 0) > 170
    const linhas = Array.from({ length: canvas.height }, (_, y) => y).filter((y) =>
      Array.from({ length: canvas.width }, (_, x) => x).some((x) => acesa(x, y)),
    )
    const alturas: number[] = []
    linhas.forEach((y, i) => {
      if (linhas[i - 1] === y - 1) alturas[alturas.length - 1] = (alturas.at(-1) ?? 0) + lado
      else alturas.push(lado)
    })
    const chips = Array.from(document.querySelectorAll('.sinapse-ram-chip'), (el) => el.getBoundingClientRect())
    const vao = (chips[1]?.left ?? 0) - (chips[0]?.left ?? 0)
    const desvios = chips.map((chip) => {
      const meio = (chip.left + chip.right) / 2 - caixa.left
      const [de, ate] = [Math.max(0, meio - vao / 2) / lado, Math.min(caixa.width, meio + vao / 2) / lado]
      const colunas = Array.from({ length: Math.floor(ate) - Math.ceil(de) }, (_, i) => Math.ceil(de) + i).filter((x) =>
        linhas.some((y) => acesa(x, y)),
      )
      return (((colunas[0] ?? 0) + (colunas.at(-1) ?? 0) + 1) / 2) * lado - meio
    })
    const limite = placa.getBoundingClientRect()
    const pecas = document.querySelectorAll('.sinapse-ram-visor, .sinapse-ram-aberto > *, .sinapse-ram-rodape > *')
    // O nome de cada parte do endereço é um `::after`: só o estilo diz a largura dele.
    const rotulos = Array.from(document.querySelectorAll('.sinapse-ram-parte'), (el) => {
      const { left, right } = el.getBoundingClientRect()
      const largura = Number.parseFloat(getComputedStyle(el, '::after').width)
      return el.matches('[data-parte="chip"]') ? [right - largura, right] : [left, left + largura]
    })
    return {
      respiro: Math.min(...rotulos.slice(1).map(([de], i) => (de ?? 0) - (rotulos[i]?.[1] ?? 0))),
      alturas,
      desvios,
      fora: Array.from(pecas).filter((el) => {
        const { left, right } = el.getBoundingClientRect()
        return left < limite.left || right > limite.right
      }).length,
      linhasDoRodape: Math.round(document.querySelector('.sinapse-ram-rodape')?.getBoundingClientRect().height ?? 0),
      sobra: document.documentElement.scrollWidth - innerWidth,
    }
  })

test('X13: o visor tem números de 14 px no computador e de 10 px no celular, cada par no centro do seu chip', async ({
  page,
}) => {
  test.slow()
  for (const width of [320, 360, 390, 430, 767, 768, 1000, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    await ligar(page)
    await page.locator('.sinapse-ram').scrollIntoViewIfNeeded()
    await expect.poll(async () => (await medirVisor(page))?.alturas.length ?? 0).toBe(2)
    const medida = await medirVisor(page)
    const alto = width < 768 ? 10 : 14
    expect(medida?.alturas, `altura dos números em ${width} px`).toEqual([alto, alto])
    expect(medida?.desvios).toHaveLength(8)
    for (const desvio of medida?.desvios ?? []) {
      expect(Math.abs(desvio), `par fora do centro do chip em ${width} px`).toBeLessThanOrEqual(1.05)
    }
    expect(medida?.fora, `peças fora da placa em ${width} px`).toBe(0)
    await page.locator('.sinapse-coordenadas').click()
    await expect(page.locator('.sinapse-ram-endereco')).toHaveAttribute('data-endereco', '0x4038')
    const respiro = (await medirVisor(page))?.respiro
    expect(respiro, `espaço entre os nomes das partes em ${width} px`).toBeGreaterThanOrEqual(8)
    expect(medida?.linhasDoRodape, `endereço e legenda numa linha só em ${width} px`).toBe(24)
    expect(medida?.sobra, `rolagem horizontal em ${width} px`).toBeLessThanOrEqual(0)
  }
})

/** Um byte como os números do visor, em células a partir do canto do que está aceso. */
function encostar(celulas: readonly (readonly [number, number])[]): string {
  const [x0, y0] = [Math.min(...celulas.map(([x]) => x)), Math.min(...celulas.map(([, y]) => y))]
  return celulas
    .map(([x, y]) => `${x - x0},${y - y0}`)
    .sort()
    .join(' ')
}

/** O que o visor desenha em cima de cada chip: os 8 da primeira linha e os 8 da segunda. */
async function lerVisor(page: Page): Promise<readonly string[]> {
  const pares = await page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('.sinapse-ram-visor canvas')
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return []
    const { left, width } = canvas.getBoundingClientRect()
    const lado = width / canvas.width
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const centros = Array.from(document.querySelectorAll('.sinapse-ram-chip'), (el) => {
      const caixa = el.getBoundingClientRect()
      return ((caixa.left + caixa.right) / 2 - left) / lado
    })
    const meioVao = ((centros[1] ?? 0) - (centros[0] ?? 0)) / 2
    const meiaAltura = Math.floor(canvas.height / 2)
    return [0, 1].flatMap((linha) =>
      centros.map((centro) => {
        const celulas: [number, number][] = []
        for (let y = linha * meiaAltura; y < (linha + 1) * meiaAltura; y++) {
          for (let x = Math.max(0, Math.ceil(centro - meioVao)); x < Math.min(canvas.width, centro + meioVao); x++) {
            if ((data[(y * canvas.width + x) * 4 + 2] ?? 0) > 170) celulas.push([x, y])
          }
        }
        return celulas
      }),
    )
  })
  return pares.map(encostar)
}

/** Os 64 bytes que a placa mostra, janela por janela. Em cada uma, o visor tem de dizer o mesmo que os chips. */
async function lerPlaca(page: Page): Promise<readonly number[]> {
  const fonte = (page.viewportSize()?.width ?? 0) < 768 ? FONTE_PEQUENA : FONTE_GRANDE
  const chip = page.locator('.sinapse-ram-chip').first()
  const bytes = new Array<number>(TAMANHO).fill(-1)
  while (bytes.includes(-1)) {
    await chip.click()
    const inicio = Number(await page.locator('.sinapse-ram-endereco').getAttribute('data-endereco')) - BASE
    if (inicio % BYTES_DA_JANELA !== 0) continue
    const chips = await page
      .locator('.sinapse-ram-chip')
      .evaluateAll((els) =>
        els.map((el) => Array.from(el.querySelectorAll('i'), (i) => i.getAttribute('data-bit')).join('')),
      )
    chips.forEach((celulas, i) => {
      bytes[inicio + i] = Number.parseInt(celulas.slice(0, 8), 2)
      bytes[inicio + i + 8] = Number.parseInt(celulas.slice(8), 2)
    })
    const janela = bytes.slice(inicio, inicio + BYTES_DA_JANELA)
    expect(await lerVisor(page), `números do visor a partir de 0x${emHex(BASE + inicio, 4)}`).toEqual(
      janela.map((byte) => encostar(celulasDoByte(fonte, byte))),
    )
  }
  return bytes
}

const daRede = (bytes: readonly number[]) =>
  bytes.slice(MAPA.desenho[0] - BASE, MAPA.trocados[0] + MAPA.trocados[1] - BASE)

/** Espera a rede terminar de ler o desenho de Sistema. */
async function esperarSistema(page: Page): Promise<void> {
  await expect(page.locator('.sinapse-rede-telemetria')).toHaveAttribute('data-editado', 'false')
  await expect(page.locator('.sinapse-servicos-grade[data-lendo="nenhum"][data-vencedora="sistema"]')).toBeAttached({
    timeout: 6000,
  })
}

for (const [tela, opcoes] of [
  ['390×844', CELULAR],
  ['1440×900', { viewport: { width: 1440, height: 900 } }],
] as const) {
  test.describe(`Da rede à placa (${tela})`, () => {
    test.use(opcoes)
    test(`X13 ${tela}: pintar a linha 4, coluna 6 grava 41 em 0x4015, e a placa mostra`, async ({ page }) => {
      await page.goto('/')
      await esperarEntrada(page)
      await ligar(page)
      await page.locator('.sinapse-rede-chave[data-servico="site"]').click()
      await expect(page.locator('.sinapse-servicos-grade')).toHaveAttribute('data-vencedora', 'site', { timeout: 5000 })
      const sensor = page.locator('.sinapse-sensor-toque')
      await sensor.scrollIntoViewIfNeeded()
      const caixa = await sensor.boundingBox()
      if (!caixa) throw new Error('sem o quadriculado')
      const [x, y] = [caixa.x + (caixa.width / 12) * 5.5, caixa.y + (caixa.height / 12) * 3.5]
      if ('hasTouch' in opcoes) await page.touchscreen.tap(x, y)
      else await page.mouse.click(x, y)

      const chip5 = page.locator('.sinapse-ram-chip[data-chip="5"]')
      await expect(page.locator('.sinapse-ram-endereco')).toHaveAttribute('data-endereco', '0x4015')
      await expect(page.locator('.sinapse-ram-endereco')).toHaveAttribute('data-modo', 'escrita')
      await expect(page.locator('.sinapse-ram-legenda')).toHaveAttribute('data-legenda', 'chip 5 recebeu 41')
      const celulas = await chip5
        .locator('i')
        .evaluateAll((els) => els.map((el) => el.getAttribute('data-bit')).join(''))
      expect(celulas.slice(0, 8)).toBe('01000001')
      const partes = await page
        .locator('.sinapse-ram-parte')
        .evaluateAll((els) =>
          els.map((el) => [
            el.getAttribute('data-rotulo'),
            Array.from(el.querySelectorAll('i'), (i) => i.getAttribute('data-v')).join(''),
          ]),
        )
      expect(partes).toEqual([
        ['linha 100', '0100000000'],
        ['batida 2', '010'],
        ['chip 5', '101'],
      ])
      expect(await page.evaluate(() => document.querySelector('main')?.textContent?.includes('0x4015')), 'X3').toBe(
        false,
      )
    })

    test(`X13 ${tela}: depois de escolher, bagunçar e restaurar, a placa guarda o que a rede mostra`, async ({
      page,
    }) => {
      test.slow()
      await page.goto('/')
      await esperarEntrada(page)
      // No calmo, a chave liga a arte: a rede grava antes de a placa existir.
      await page.locator('.sinapse-rede-chave[data-servico="sistema"]').click()
      await expect(page.locator('.sinapse-ram-endereco')).toHaveAttribute('data-modo', 'escrita')
      await esperarSistema(page)
      expect(hex(daRede(await lerPlaca(page))), 'Sistema').toBe(SISTEMA)

      await page.locator('.sinapse-rede-acao').click()
      await expect(page.locator('.sinapse-rede-telemetria')).toHaveAttribute('data-editado', 'true')
      await expect(page.locator('.sinapse-servicos-grade')).toHaveAttribute('data-lendo', 'nenhum', { timeout: 6000 })
      const baguncados = daRede(await lerPlaca(page))
      const desenho = baguncados
        .slice(0, 18)
        .map((byte) => byte.toString(2).padStart(8, '0'))
        .join('')
      const grade = Array.from({ length: GRADE }, (_, lin) =>
        desenho.slice(lin * GRADE, (lin + 1) * GRADE).replace(/[01]/g, (bit) => (bit === '1' ? '#' : '.')),
      )
      const limpa = passada('sistema', 0, 0).grade
      const trocados = grade.flatMap((linha, lin) =>
        Array.from(linha).flatMap((celula, col) => (celula === limpa[lin]?.[col] ? [] : [[lin, col] as const])),
      )
      expect(trocados.length, 'quadradinhos sorteados').toBeGreaterThan(0)
      expect(hex(baguncados), 'Bagunçado').toBe(hex(codificarRede(passadaGrade(grade, trocados))))

      await page.locator('.sinapse-rede-restaurar').click()
      await esperarSistema(page)
      expect(hex(daRede(await lerPlaca(page))), 'Restaurado').toBe(SISTEMA)

      await page.emulateMedia({ reducedMotion: 'reduce' })
      await expect(page.locator('.sinapse-invol')).toHaveAttribute('data-motion', 'reduzido')
      await expect(page.locator('.sinapse-ram-endereco'), 'ninguém escreveu nada').toHaveAttribute(
        'data-modo',
        'leitura',
      )
      expect(hex(daRede(await lerPlaca(page))), 'com menos movimento, a rede continua onde estava').toBe(SISTEMA)
    })
  })
}
