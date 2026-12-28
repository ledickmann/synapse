// Onde ficam as peças da página, pelo layout: a revelação das seções as desloca com `transform`, e a medida ficaria no
// meio do caminho.
import { medirTexto } from './leitura'
import type { Retangulo } from './voador'

type Lugar = { readonly x: number; readonly y: number }

/** Canto de cima à esquerda de um elemento na página, sem contar nenhum `transform`. */
export function lugarNoLayout(elemento: HTMLElement): Lugar {
  let [x, y] = [0, 0]
  let no: Element | null = elemento
  while (no instanceof HTMLElement) {
    x += no.offsetLeft + (no === elemento ? 0 : no.clientLeft)
    y += no.offsetTop + (no === elemento ? 0 : no.clientTop)
    no = no.offsetParent
  }
  return { x, y }
}

/** Retângulo de um elemento na página, ou `null` se ele não existir. */
export function medirElemento(seletor: string, dentro: ParentNode = document): Retangulo | null {
  const elemento = dentro.querySelector<HTMLElement>(seletor)
  if (!elemento) return null
  const { x, y } = lugarNoLayout(elemento)
  return { x0: x, y0: y, x1: x + elemento.offsetWidth, y1: y + elemento.offsetHeight }
}

const TEM_COR = /^rgba?\((?!.*, 0\)$)|^(?!rgba?\()(?!transparent)/

/** Se um elemento tem fundo ou borda própria, e esconde o mundo atrás dele. */
export function temMoldura({
  backgroundColor,
  backgroundImage,
  borderTopWidth,
  borderLeftWidth,
}: CSSStyleDeclaration): boolean {
  const borda = Number.parseFloat(borderTopWidth) + Number.parseFloat(borderLeftWidth)
  return borda > 0 || backgroundImage !== 'none' || (backgroundColor !== 'transparent' && TEM_COR.test(backgroundColor))
}

/** Altura que as letras ocupam de fato: a caixa da linha sobra em cima e embaixo delas. */
function apararLinha(texto: string, estilo: CSSStyleDeclaration, pincel: CanvasRenderingContext2D, caixa: Retangulo) {
  if (caixa.y1 - caixa.y0 > Number.parseFloat(estilo.fontSize) * 1.8) return caixa
  pincel.font = `${estilo.fontWeight} ${estilo.fontSize} ${estilo.fontFamily}`
  const medida = pincel.measureText(estilo.textTransform === 'uppercase' ? texto.toLocaleUpperCase('pt-BR') : texto)
  const base = caixa.y0 + medida.fontBoundingBoxAscent
  return { ...caixa, y0: base - medida.actualBoundingBoxAscent, y1: base + medida.actualBoundingBoxDescent }
}

/** Textos, molduras, desenhos e Dendês de uma parte da página, menos os que casam com `ignorar`. */
export function medirPecas(raiz: HTMLElement, ignorar: string): readonly Retangulo[] {
  const pincel = document.createElement('canvas').getContext('2d')
  const pecas: Retangulo[] = []
  const andar = (elemento: HTMLElement) => {
    if (elemento.matches(ignorar)) return
    // As letras deste título se afastam com a rolagem: conta o caminho inteiro delas.
    const titulo = elemento.style.getPropertyValue('--p') === '' ? null : medirTexto(elemento)
    if (titulo) {
      const { x, y, w, h } = titulo
      pecas.push({ x0: x, y0: y, x1: x + w, y1: y + h })
      return
    }
    const estilo = getComputedStyle(elemento)
    if (estilo.display === 'none' || estilo.visibility === 'hidden') return
    const lugar = lugarNoLayout(elemento)
    const ehPeca = elemento instanceof HTMLCanvasElement || elemento.matches('.sinapse-dende-btn') || temMoldura(estilo)
    if (elemento !== raiz && ehPeca) {
      const { offsetWidth: w, offsetHeight: h } = elemento
      pecas.push({ x0: lugar.x, y0: lugar.y, x1: lugar.x + w, y1: lugar.y + h })
      return
    }
    const caixa = elemento.getBoundingClientRect()
    for (const no of elemento.childNodes) {
      if (no instanceof HTMLElement) andar(no)
      const texto = no.nodeType === Node.TEXT_NODE ? (no.textContent ?? '').trim() : ''
      if (texto === '' || !pincel) continue
      const faixa = document.createRange()
      faixa.selectNodeContents(no)
      const { left, top, width, height } = faixa.getBoundingClientRect()
      const x0 = left - caixa.left + lugar.x
      const y0 = top - caixa.top + lugar.y
      pecas.push(apararLinha(texto, estilo, pincel, { x0, y0, x1: x0 + width, y1: y0 + height }))
    }
  }
  andar(raiz)
  return pecas
}
