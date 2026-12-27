// Onde o mundo e a sinapse escurecem: atrás de cada texto sem moldura (X14).
import { criarTela, revelar } from './tela'
import { BORDA_LEITURA, mascaraDeLeitura, medirTexto, type CaixaDeTexto } from './leitura'

/** Recorte de um texto num canvas, em células a partir do canto dele. */
export type Recorte = { readonly x: number; readonly y: number; readonly tela: HTMLCanvasElement }

/** Canvas em células: `x` e `y` dizem onde o canto dele está na página, em pixels CSS. */
export type Quadro = {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
  readonly k: number
}

type Solto = { readonly elemento: HTMLElement; readonly caixa: CaixaDeTexto }

/** Mede os textos soltos quando a página muda e devolve, para cada canvas, os recortes que caem nele. */
export function criarRecortes() {
  const mascaras = new WeakMap<HTMLElement, HTMLCanvasElement>()
  let soltos: readonly Solto[] = []

  const mascaraDe = ({ elemento, caixa }: Solto, k: number): HTMLCanvasElement => {
    // Uma célula a mais: o texto raramente começa no começo de uma.
    const w = Math.ceil(caixa.w / k) + 1 + BORDA_LEITURA * 2
    const h = Math.ceil(caixa.h / k) + 1 + BORDA_LEITURA * 2
    const pronta = mascaras.get(elemento)
    if (pronta?.width === w && pronta.height === h) return pronta
    const mascara = revelar(mascaraDeLeitura(w, h), w, h, Uint32Array.of(0, 0xffffffff))
    mascaras.set(elemento, mascara)
    return mascara
  }

  return {
    medir() {
      soltos = Array.from(document.querySelectorAll<HTMLElement>('[data-solto]')).flatMap((elemento) => {
        const caixa = medirTexto(elemento)
        return caixa ? [{ elemento, caixa }] : []
      })
    },
    em({ x: ox, y: oy, w, h, k }: Quadro): readonly Recorte[] {
      return soltos.flatMap((solto) => {
        const { caixa } = solto
        const x = Math.floor((caixa.x - ox) / k) - BORDA_LEITURA
        const y = Math.floor((caixa.y - oy) / k) - BORDA_LEITURA
        const [fimX, fimY] = [x + caixa.w / k + BORDA_LEITURA * 2, y + caixa.h / k + BORDA_LEITURA * 2]
        if (x >= w || y >= h || fimX < 0 || fimY < 0) return []
        return [{ x, y, tela: mascaraDe(solto, k) }]
      })
    },
  }
}

export type Recortes = ReturnType<typeof criarRecortes>

/** Tira do canvas o que está dentro dos recortes. */
export function apagarRecortes(destino: CanvasRenderingContext2D, recortes: readonly Recorte[]): void {
  destino.globalCompositeOperation = 'destination-out'
  for (const { tela, x, y } of recortes) destino.drawImage(tela, x, y)
  destino.globalCompositeOperation = 'source-over'
}

/** Troca a versão clara pela escura, só dentro dos recortes. */
export function criarEscurecedor() {
  const leitura = criarTela(1, 1)
  const ctx = leitura.getContext('2d')
  return (destino: CanvasRenderingContext2D, recortes: readonly Recorte[], escuro: HTMLCanvasElement) => {
    const { width, height } = destino.canvas
    if (!ctx || recortes.length === 0) return
    if (leitura.width !== width) leitura.width = width
    if (leitura.height !== height) leitura.height = height
    ctx.globalCompositeOperation = 'source-over'
    ctx.clearRect(0, 0, width, height)
    for (const { tela, x, y } of recortes) ctx.drawImage(tela, x, y)
    ctx.globalCompositeOperation = 'source-in'
    ctx.drawImage(escuro, 0, 0)
    apagarRecortes(destino, recortes)
    destino.drawImage(leitura, 0, 0)
  }
}
