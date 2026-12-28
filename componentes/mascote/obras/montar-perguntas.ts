// Liga a obra de Perguntas à página: as perguntas à mostra e o "+" de cada uma.
import { lugarNoLayout } from '../../mundo/medidas'
import { apertar } from '../acoes-montar'
import type { MontarObra } from '../DendeDaSecao'
import { lerAcao } from '../lei'
import { balancoDoBalancim } from '../manias'
import {
  desenharAzulDoBalancim,
  desenharBalancim,
  desenharPiso,
  medirBalancim,
  TAREFAS_DO_BALANCIM,
  VIAGEM_MS,
  VOLTA_DO_BALANCIM_MS,
  type MedidaDoBalancim,
} from './perguntas'
import { criarObraDaSecao } from './secao'
import { VOLTAS } from './turnos'
import { naViagem, type Viagem } from './viagem'

const TOQUE_MINIMO = 44
const DESCIDA_MS = 600

export const montarPerguntas: MontarObra = (raiz, botao, movimento) => {
  let medida: MedidaDoBalancim | null = null
  /** Pergunta em que ele está ou para onde vai. Se não estiver à mostra, vale a primeira que estiver. */
  let pergunta = -1
  let viagem: Viagem = { de: 0, desdeMs: 0, duraMs: 1 }
  let y = 0
  /** Linha em que ele aparece: a dele, mais o balanço. */
  let noAr = 0

  const paradaDe = (qual: number) => medida?.paradas.find((parada) => parada.pergunta === qual) ?? medida?.paradas[0]

  const irPara = (qual: number, agoraMs: number, duraMs: number) => {
    pergunta = qual
    viagem = { de: y, desdeMs: agoraMs, duraMs }
  }

  return criarObraDaSecao(
    {
      id: 'perguntas',
      cor: 'duvidas',
      corDoAviso: 'azul',
      botao,
      tarefas: TAREFAS_DO_BALANCIM,
      voltaMs: VOLTA_DO_BALANCIM_MS,
      vemDeLonge: true,
      medir() {
        const canto = lugarNoLayout(raiz)
        const lista = raiz.parentElement?.querySelector<HTMLElement>('.sinapse-perguntas-lista')
        if (!lista) return null
        const perguntas = Array.from(lista.querySelectorAll<HTMLElement>('summary'), (titulo) => {
          const mais = titulo.querySelector<HTMLElement>('.sinapse-pergunta-mais') ?? titulo
          const lugar = lugarNoLayout(mais)
          return {
            pergunta: lerAcao(titulo.dataset.acao ?? '')?.indice ?? 0,
            x: lugar.x - canto.x + mais.offsetWidth / 2,
            y: lugar.y - canto.y + mais.offsetHeight / 2,
          }
        })
        const nasceu = medida === null
        medida = medirBalancim(
          { y: lugarNoLayout(lista).y - canto.y, h: lista.offsetHeight },
          perguntas,
          window.innerWidth,
          -canto.x,
        )
        if (!medida) return null
        // Espera no alto até a primeira descida.
        if (nasceu) viagem = { de: medida.teto + 6, desdeMs: Number.POSITIVE_INFINITY, duraMs: DESCIDA_MS }
        const { k } = medida.tela
        const [w, h] = [Math.max(TOQUE_MINIMO, 26 * k), Math.max(TOQUE_MINIMO, 28 * k)]
        // O que passa do corpo vai para a margem: à direita está o "+" da pergunta.
        return { tela: medida.tela, botao: { dx: 26 * k - w, dy: (28 * k - h) / 2, w, h } }
      },
      corpo({ tipo, volta, ms }, agoraMs) {
        if (!medida) return [0, 0]
        if (tipo === 'obra') {
          const proxima = medida.paradas[Math.min(volta, VOLTAS - 1, medida.paradas.length - 1)]
          if (proxima && proxima.pergunta !== pergunta) irPara(proxima.pergunta, agoraMs - ms, DESCIDA_MS)
        }
        const parada = paradaDe(pergunta)
        if (parada) y = movimento ? naViagem(viagem, parada.y, agoraMs) : parada.y
        noAr = tipo === 'mania' ? y + balancoDoBalancim(ms) : y
        return [medida.x, noAr]
      },
      tarefaDe({ acao: { tipo, indice } }, agoraMs) {
        if (tipo !== 'pergunta' && tipo !== 'filtro-perguntas' && tipo !== 'repetir') return null
        irPara(tipo === 'pergunta' ? indice : tipo === 'repetir' ? pergunta : -1, agoraMs, VIAGEM_MS)
        return 'girar'
      },
      descansar: movimento ? undefined : (dele) => apertar(dele, 0, { semPeca: true, semSombra: true }),
      desenhar({ p, dele, momento, livre }) {
        if (!medida) return
        desenharBalancim(p, medida, noAr)
        if (momento.tipo === 'obra' || momento.tipo === 'girar') desenharAzulDoBalancim(dele, momento)
        else livre()
        desenharPiso(dele)
      },
    },
    movimento,
  )
}
