// Onde o mundo escurece para o texto que não tem fundo próprio (X14).
import { limiarBayer } from './ruido'

/** Células em que o recorte escuro se desfaz em volta do texto. */
export const BORDA_LEITURA = 6

/** Recorte de leitura: 1 onde a versão escura aparece, com a borda desfeita em Bayer. */
export function mascaraDeLeitura(w: number, h: number): Uint8Array {
  const mascara = new Uint8Array(w * h)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dentro = Math.min(x, w - 1 - x, y, h - 1 - y)
      mascara[y * w + x] = dentro / BORDA_LEITURA >= limiarBayer(x, y) ? 1 : 0
    }
  }
  return mascara
}

/** Caixa de um texto na página, em pixels CSS, a partir do alto dela. */
export type CaixaDeTexto = { readonly x: number; readonly y: number; readonly w: number; readonly h: number }

/** Caixa do texto na janela. O título cujas letras andam com a rolagem (`--p`) ocupa as duas pontas do caminho. */
function caixaNaJanela(elemento: HTMLElement): DOMRect {
  const faixa = document.createRange()
  faixa.selectNodeContents(elemento)
  const progresso = elemento.style.getPropertyValue('--p')
  if (progresso === '') return faixa.getBoundingClientRect()
  const [antes, depois] = ['0', '1'].map((ponta) => {
    elemento.style.setProperty('--p', ponta)
    return faixa.getBoundingClientRect()
  })
  elemento.style.setProperty('--p', progresso)
  if (!antes || !depois) return faixa.getBoundingClientRect()
  const x = Math.min(antes.left, depois.left)
  const y = Math.min(antes.top, depois.top)
  return new DOMRect(x, y, Math.max(antes.right, depois.right) - x, Math.max(antes.bottom, depois.bottom) - y)
}

/**
 * Mede o texto de um elemento pelo lugar dele no layout: a revelação das seções desloca com `transform`, e o recorte
 * ficaria no meio do caminho.
 */
export function medirTexto(elemento: HTMLElement): CaixaDeTexto | null {
  const texto = caixaNaJanela(elemento)
  if (texto.width < 1 || texto.height < 1) return null
  const caixa = elemento.getBoundingClientRect()
  let x = texto.left - caixa.left
  let y = texto.top - caixa.top
  let no: Element | null = elemento
  while (no instanceof HTMLElement) {
    x += no.offsetLeft + (no === elemento ? 0 : no.clientLeft)
    y += no.offsetTop + (no === elemento ? 0 : no.clientTop)
    no = no.offsetParent
  }
  // Um pixel de folga em volta: `offsetTop` vem arredondado.
  return { x: x - 1, y: y - 1, w: texto.width + 2, h: texto.height + 2 }
}
