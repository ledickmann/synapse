// Liga a obra do menu à página: o vão do cabeçalho e o quadradinho de cada item.
import { lugarNoLayout } from '../../mundo/medidas'
import { carregar } from '../acoes-enviar'
import type { Ponto } from '../bracos'
import type { MontarObra } from '../DendeDaSecao'
import { lerAcao } from '../lei'
import {
  colunaNaVolta,
  desenharDouradoDoMenu,
  desenharEntrega,
  medirMenu,
  TAREFAS_DO_MENU,
  VOLTA_DO_MENU_MS,
  type MedidaDoMenu,
} from './menu'
import { criarObraDaSecao } from './secao'

const TOQUE = 44

export const montarMenu: MontarObra = (raiz, botao, movimento) => {
  const cabecalho = raiz.closest('header')
  const menu = cabecalho?.querySelector<HTMLElement>('.sinapse-nav')
  if (!cabecalho || !menu) return null
  let medida: MedidaDoMenu | null = null
  /** Meio do quadradinho de cada item, pela seção dele. */
  let itens: ReadonlyMap<number, Ponto> = new Map()
  let x = 0
  let entrega: number | null = null

  const secaoAtual = () => {
    const atual = menu.querySelector<HTMLElement>('[aria-current]') ?? menu.querySelector<HTMLElement>('[data-acao]')
    return lerAcao(atual?.dataset.acao ?? '')?.indice ?? -1
  }

  return criarObraDaSecao(
    {
      id: 'passeio',
      cor: 'menu',
      corDoAviso: 'dourado',
      botao,
      tarefas: TAREFAS_DO_MENU,
      voltaMs: VOLTA_DO_MENU_MS,
      medir() {
        const canto = lugarNoLayout(raiz)
        const topo = lugarNoLayout(cabecalho)
        const lugar = lugarNoLayout(menu)
        medida = medirMenu(
          { x0: 0, x1: raiz.offsetWidth, base: canto.y - topo.y + raiz.offsetHeight },
          { x0: lugar.x - canto.x, x1: lugar.x - canto.x + menu.offsetWidth },
          cabecalho.offsetHeight,
        )
        if (!medida) return null
        const sobe = canto.y - topo.y
        itens = new Map(
          Array.from(menu.querySelectorAll<HTMLElement>('[data-acao]'), (item): [number, Ponto] => {
            const quadradinho = item.querySelector<HTMLElement>('.sinapse-nav-neuronio') ?? item
            const { x: esquerda, y: alto } = lugarNoLayout(quadradinho)
            return [
              lerAcao(item.dataset.acao ?? '')?.indice ?? -1,
              [
                Math.round(esquerda - canto.x + quadradinho.offsetWidth / 2),
                Math.round(alto - topo.y + quadradinho.offsetHeight / 2),
              ],
            ]
          }),
        )
        if (x === 0) x = medida.pista.x0
        return { tela: { ...medida.tela, y: -sobe }, botao: { dx: -9, dy: -8, w: TOQUE, h: TOQUE } }
      },
      corpo({ tipo, ms }) {
        if (!medida) return [0, 0]
        x = tipo === 'obra' ? colunaNaVolta(medida.pista, ms) : Math.min(x, medida.pista.x1)
        return [x, medida.y]
      },
      tarefaDe({ acao: { tipo, indice } }) {
        const item = tipo === 'repetir' ? (entrega ?? secaoAtual()) : indice
        if ((tipo !== 'secao' && tipo !== 'repetir') || !itens.has(item)) return null
        entrega = item
        return 'enviar'
      },
      descansar: movimento ? undefined : (dele) => carregar(dele, 0, {}),
      desenhar({ p, dele, momento, livre }) {
        if (!medida) return
        const item = itens.get(momento.tipo === 'enviar' && entrega !== null ? entrega : secaoAtual())
        desenharDouradoDoMenu(dele, momento, livre)
        if (item) desenharEntrega(p, momento, [x, medida.y], item)
      },
    },
    movimento,
  )
}
