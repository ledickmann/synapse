// Lê a placa de Quem faz como quem a olha: os bits dos chips e os números desenhados no visor.
import { expect, type Page } from '@playwright/test'
import { celulasDoByte, FONTE_GRANDE, FONTE_PEQUENA } from '../componentes/memoria/digitos.ts'
import { BASE, BYTES_DA_JANELA, emHex, TAMANHO } from '../componentes/memoria/mapa.ts'

/** Um byte como os números do visor, em células a partir do canto do que está aceso. */
function encostar(celulas: readonly (readonly [number, number])[]): string {
  const [x0, y0] = [Math.min(...celulas.map(([x]) => x)), Math.min(...celulas.map(([, y]) => y))]
  return celulas
    .map(([x, y]) => `${x - x0},${y - y0}`)
    .sort()
    .join(' ')
}

/** O endereço, os bits de cada chip e o que o visor desenha em cima deles: a primeira linha e depois a segunda. */
async function lerJanela(page: Page) {
  // Tudo de uma vez: entre duas leituras, a página ainda pode gravar na memória.
  const { pares, ...resto } = await page.evaluate(() => {
    const endereco = Number(document.querySelector('.sinapse-ram-endereco')?.getAttribute('data-endereco'))
    const chips = Array.from(document.querySelectorAll('.sinapse-ram-chip'), (el) =>
      Array.from(el.querySelectorAll('i'), (i) => i.getAttribute('data-bit')).join(''),
    )
    const canvas = document.querySelector<HTMLCanvasElement>('.sinapse-ram-visor canvas')
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return { endereco, chips, pares: [] }
    const { left, width } = canvas.getBoundingClientRect()
    const lado = width / canvas.width
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const centros = Array.from(document.querySelectorAll('.sinapse-ram-chip'), (el) => {
      const caixa = el.getBoundingClientRect()
      return ((caixa.left + caixa.right) / 2 - left) / lado
    })
    const meioVao = ((centros[1] ?? 0) - (centros[0] ?? 0)) / 2
    const meiaAltura = Math.floor(canvas.height / 2)
    const pares = [0, 1].flatMap((linha) =>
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
    return { endereco, chips, pares }
  })
  return { ...resto, visor: pares.map(encostar) }
}

/** Os 64 bytes que a placa mostra, janela por janela. Em cada uma, o visor tem de dizer o mesmo que os chips. */
export async function lerPlaca(page: Page): Promise<readonly number[]> {
  const fonte = (page.viewportSize()?.width ?? 0) < 768 ? FONTE_PEQUENA : FONTE_GRANDE
  const chip = page.locator('.sinapse-ram-chip').first()
  const bytes = new Array<number>(TAMANHO).fill(-1)
  while (bytes.includes(-1)) {
    await chip.click()
    const { endereco, chips, visor } = await lerJanela(page)
    const inicio = endereco - BASE
    if (inicio % BYTES_DA_JANELA !== 0) continue
    chips.forEach((celulas, i) => {
      bytes[inicio + i] = Number.parseInt(celulas.slice(0, 8), 2)
      bytes[inicio + i + 8] = Number.parseInt(celulas.slice(8), 2)
    })
    const janela = bytes.slice(inicio, inicio + BYTES_DA_JANELA)
    expect(visor, `números do visor a partir de 0x${emHex(BASE + inicio, 4)}`).toEqual(
      janela.map((byte) => encostar(celulasDoByte(fonte, byte))),
    )
  }
  return bytes
}
