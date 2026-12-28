// Liga a obra de Trabalhos à página: os quadros da lista, e o giro de um só.
import { lugarNoLayout } from '../../mundo/medidas'
import { descansarArmado } from '../acoes-vida'
import type { MontarObra } from '../DendeDaSecao'
import { criarObraDaSecao } from './secao'
import {
  corpoNoQuadro,
  desenharDourado,
  desenharPregos,
  medirQuadro,
  PREGO_PX,
  quadroNaVolta,
  quadroPregado,
  TAREFAS_DO_QUADRO,
  VOLTA_DO_QUADRO_MS,
  type MedidaDoQuadro,
  type MomentoDoQuadro,
  type PoseDoQuadro,
} from './trabalhos'

const RETO: PoseDoQuadro = { graus: 0, prego: 1 }
const TOQUE_MINIMO = 44

/** O quadro gira com `rotate`, que não briga com o `transform` do hover nem muda o lugar dos outros (X11). */
export const montarTrabalhos: MontarObra = (raiz, botao, movimento) => {
  let medida: MedidaDoQuadro | null = null
  let quadro: HTMLElement | null = null
  let pose = RETO
  let antes = RETO
  let naTela = false

  const girar = (graus: number) => {
    if (!quadro) return
    quadro.style.rotate = graus === 0 ? '' : `${graus.toFixed(2)}deg`
    quadro.style.transformOrigin = graus === 0 ? '' : `${PREGO_PX}px 0`
  }

  const posar = ({ tipo, ms }: MomentoDoQuadro) => {
    pose =
      tipo === 'obra'
        ? quadroNaVolta(ms, medida?.torto)
        : tipo === 'pregar'
          ? quadroPregado(ms, antes, medida?.torto)
          : RETO
    return pose
  }

  return criarObraDaSecao(
    {
      id: 'trabalhos',
      cor: 'dourado',
      corDoAviso: 'dourado',
      botao,
      tarefas: TAREFAS_DO_QUADRO,
      voltaMs: VOLTA_DO_QUADRO_MS,
      descansar: descansarArmado,
      medir() {
        const canto = lugarNoLayout(raiz)
        const cartoes = Array.from(
          raiz.closest('section')?.querySelectorAll<HTMLElement>('.sinapse-trabalho') ?? [],
          (cartao) => ({ cartao, lugar: lugarNoLayout(cartao) }),
        )
        const achado = medirQuadro(
          cartoes.map(({ cartao, lugar: { x, y } }) => ({
            x: x - canto.x,
            y: y - canto.y,
            w: cartao.offsetWidth,
            h: cartao.offsetHeight,
            linha: y,
          })),
          window.innerWidth,
          document.documentElement.clientWidth - canto.x,
        )
        const novo = (achado && cartoes[achado.qual]?.cartao) ?? null
        if (novo !== quadro) girar(0)
        quadro = novo
        medida = achado
        if (!achado) return null
        const { k } = achado.tela
        const w = Math.max(TOQUE_MINIMO, 26 * k)
        // Desce sobre o quadro o que falta para os 44 px: para cima estão os filtros.
        return { tela: achado.tela, botao: { dx: (26 * k - w) / 2, dy: 0, w, h: Math.max(TOQUE_MINIMO, 28 * k) } }
      },
      corpo: (momento) => (medida ? corpoNoQuadro(medida, posar(momento)) : [0, 0]),
      tarefaDe({ acao: { tipo, indice }, alvo }) {
        const noQuadro = quadro?.querySelector(`[data-acao="trabalho:${indice}"]`)
        const dele =
          tipo === 'repetir' ||
          tipo === 'filtro-trabalhos' ||
          ((tipo === 'detalhes' || tipo === 'trabalho') && noQuadro)
        if (!dele || !Number.isFinite(alvo.x)) return null
        antes = pose
        return 'pregar'
      },
      desenhar({ p, dele, momento, livre }) {
        if (!medida) return
        const agora = posar(momento)
        // Quando a página muda de altura, ele é desenhado mesmo fora da tela, e o pé do quadro pode estar à vista.
        girar(naTela ? agora.graus : 0)
        desenharPregos(p, medida, agora)
        if (momento.tipo === 'obra' || momento.tipo === 'pregar') desenharDourado(dele, momento, medida, agora)
        else livre()
      },
      aoMudarDeTela(visivel) {
        naTela = visivel
        if (!visivel) girar(0)
        return false
      },
      encerrar: () => girar(0),
    },
    movimento,
  )
}
