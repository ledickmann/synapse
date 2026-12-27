// O que a rede lê da página antes de desenhar, numa leitura só: medir depois de escrever refaz o layout.
import { SERVICOS_ORDEM } from './modelo'

const LARGURA_COM_CARTOES = 900

export type MedidasDaRede = {
  readonly largura: number
  readonly altura: number
  readonly dpr: number
  readonly fonte: string
  /** Meio de cada cartão de serviço, quando eles ficam lado a lado embaixo da rede. */
  readonly saidasX: readonly [number, number, number] | null
}

function lerSaidas(caixa: DOMRect, largura: number, cartoes: HTMLElement): MedidasDaRede['saidasX'] {
  const [a, b, c] = SERVICOS_ORDEM.map((id) => {
    const cartao = cartoes.querySelector(`.sinapse-servico[data-servico="${id}"]`)?.getBoundingClientRect()
    return cartao && Math.max(48, Math.min(largura - 48, cartao.left + cartao.width / 2 - caixa.left))
  })
  return a === undefined || b === undefined || c === undefined ? null : [a, b, c]
}

export function lerMedidas(canvas: HTMLCanvasElement, cartoes: HTMLElement | null): MedidasDaRede {
  const caixa = canvas.getBoundingClientRect()
  const largura = Math.max(240, Math.round(caixa.width))
  const ladoALado = window.innerWidth >= LARGURA_COM_CARTOES && caixa.width > 0
  return {
    largura,
    altura: Math.max(420, Math.round(caixa.height)),
    dpr: Math.min(window.devicePixelRatio || 1, 2),
    fonte: getComputedStyle(canvas).fontFamily,
    saidasX: ladoALado && cartoes ? lerSaidas(caixa, largura, cartoes) : null,
  }
}

/** Igual quando nada que mude o desenho mudou. */
export const chaveDasMedidas = ({ saidasX, ...resto }: MedidasDaRede) =>
  JSON.stringify([resto, saidasX?.map((x) => Math.round(x))])
