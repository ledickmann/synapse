// Liga a obra de uma seção à página: o botão que anda com o Dendê, o olhar, o aceno ao vizinho e a vez de cada coisa.
import type { CorTokenFx } from '../../pixel/fx'
import { desenharParado, dormir } from '../acoes-vida'
import { marcarGolpe, type Reacao } from '../agir'
import type { Ponto } from '../bracos'
import type { CorDende } from '../cores'
import { MANIAS } from '../manias'
import type { Obra } from '../ObraDende'
import type { OpcoesCorpo, Pincel } from '../pincel'
import { assinarPonteiro, calcularOlhar, esquecerCentro } from '../ponteiro'
import { IDS_DENDE, notificarReacaoDende, type EcoRedeDende, type IdDende } from '../rede'
import { dormindoHa } from '../sono'
import type { LugarDaTela } from '../tela-da-obra'
import { ADIANTADO_MS } from '../trajetos'
import { acenarAoVizinho, desenharGesto, type GestoComum } from './gestos'
import { criarTurnos, type Momento, type Tarefa } from './turnos'

/** Tamanho do botão e o canto dele, em pixels CSS, a partir do canto do corpo. */
export type LugarDoBotao = { readonly dx: number; readonly dy: number; readonly w: number; readonly h: number }

/** O que uma seção tem de diferente das outras. */
export type Oficio<T extends string> = {
  readonly id: Exclude<IdDende, 'voador'>
  readonly cor: CorDende
  readonly corDoAviso: CorTokenFx
  readonly botao: HTMLElement
  readonly tarefas: Readonly<Record<T, Tarefa>>
  readonly voltaMs: number
  /** Mede a página. `null` esconde a obra e o botão. */
  readonly medir: () => { readonly tela: LugarDaTela; readonly botao: LugarDoBotao } | null
  /** Canto do corpo, em células do canvas. */
  readonly corpo: (momento: Momento<T>, agoraMs: number) => Ponto
  /** A tarefa que uma reação pede. Sem ela, ele só lança, envia ou leva susto. */
  readonly tarefaDe?: (reacao: Reacao, agoraMs: number) => T | null
  /** Desenha tudo. `dele` tem a origem no corpo; `livre` desenha o descanso e os gestos de todo Dendê. */
  readonly desenhar: (cena: {
    readonly p: Pincel
    readonly dele: Pincel
    readonly momento: Momento<T>
    readonly agoraMs: number
    readonly livre: () => void
  }) => void
  readonly descansar?: (dele: Pincel, tMs: number, corpo: OpcoesCorpo, semente: number) => void
  readonly vemDeLonge?: boolean
  /** `true` recomeça a obra do zero, mesmo que a última ainda esteja no meio. */
  readonly aoMudarDeTela?: (visivel: boolean) => boolean
  readonly encerrar?: () => void
}

export type ObraDaSecao = Obra & {
  /** Ponteiro ou foco nele, ou no botão do WhatsApp da seção. */
  readonly alegrar: (alegre: boolean) => void
}

const GESTOS: ReadonlySet<string> = new Set<GestoComum>(['agrado', 'longe', 'envio', 'carga'])
const PARADO = { tipo: 'descanso', ms: 0, volta: 0 } as const
const ehGesto = (tipo: string): tipo is GestoComum => GESTOS.has(tipo)
const px = (valor: number) => `${Math.round(valor)}px`

/** Com menos movimento, ele fica parado no lugar, com a peça pronta (X4). */
export function criarObraDaSecao<T extends string>(oficio: Oficio<T>, movimento: boolean): ObraDaSecao {
  const { id, botao, corDoAviso } = oficio
  const semente = IDS_DENDE.indexOf(id)
  const mania = MANIAS[id]
  const turnos = criarTurnos(oficio.tarefas, oficio.voltaMs, { semente, duracaoMs: mania.duracaoMs })
  const largarPonteiro = assinarPonteiro()
  const descansar = oficio.descansar ?? desenharParado
  let medida: ReturnType<Oficio<T>['medir']> = null
  let naTela = false
  let alegre = false
  let lado: -1 | 1 = 1
  let eco: EcoRedeDende | null = null

  const momentoEm = (agoraMs: number): Momento<T> => {
    const momento = movimento ? turnos.em(agoraMs) : PARADO
    return momento.tipo === 'mania' && dormindoHa(agoraMs) !== null ? PARADO : momento
  }

  const levarBotao = ([x, y]: Ponto) => {
    if (!medida) return
    const { tela, botao: lugar } = medida
    const [left, top] = [px(tela.x + x * tela.k + lugar.dx), px(tela.y + y * tela.k + lugar.dy)]
    if (botao.style.left === left && botao.style.top === top) return
    Object.assign(botao.style, { left, top })
    esquecerCentro(botao)
  }

  return {
    id,
    cor: oficio.cor,
    vemDeLonge: oficio.vemDeLonge,
    corpo() {
      const agoraMs = performance.now()
      return medida && oficio.corpo(momentoEm(agoraMs), agoraMs)
    },
    medir() {
      medida = oficio.medir()
      botao.hidden = !medida
      if (!medida) return null
      Object.assign(botao.style, { width: px(medida.botao.w), height: px(medida.botao.h) })
      return medida.tela
    },
    desenhar(p, agoraMs) {
      if (!medida) return false
      const tMs = movimento ? agoraMs : 0
      const momento = momentoEm(agoraMs)
      const corpo = oficio.corpo(momento, tMs)
      const dele = p.mover(corpo[0], corpo[1])
      levarBotao(corpo)
      const livre = () => {
        const sono = dormindoHa(agoraMs)
        if (ehGesto(momento.tipo)) desenharGesto(dele, momento.tipo, momento.ms, lado)
        else if (sono !== null) dormir(dele, sono, {})
        else if (movimento && acenarAoVizinho(dele, eco, agoraMs)) return
        else if (momento.tipo === 'mania') mania.desenhar(dele, momento.ms)
        else
          descansar(
            dele,
            tMs,
            { ...(movimento ? calcularOlhar(botao) : { blink: false }), estado: alegre ? 'happy' : 'idle' },
            semente,
          )
      }
      oficio.desenhar({ p, dele, momento, agoraMs: tMs, livre })
      if (movimento) marcarGolpe(turnos.golpeDado())
      return momento.tipo !== 'descanso'
    },
    golpeEm: turnos.golpeEm,
    aoMudarDeTela(visivel, agoraMs) {
      naTela = visivel
      const doZero = oficio.aoMudarDeTela?.(visivel) ?? false
      if (visivel) turnos.entrar(agoraMs, doZero)
    },
    aoReagir(reacao) {
      const agoraMs = performance.now()
      const tarefa = oficio.tarefaDe?.(reacao, agoraMs) ?? null
      const { alvo, acao, ato, seq } = reacao
      if (!movimento || !naTela) return tarefa !== null
      if (seq > 0) notificarReacaoDende({ origemId: id, ...alvo, cor: corDoAviso })
      if (tarefa !== null) {
        turnos.pedir(tarefa, agoraMs, seq)
        return true
      }
      const { left, width } = botao.getBoundingClientRect()
      lado = alvo.x < left + width / 2 ? -1 : 1
      const envia = ato === 'arremessar'
      const agrado = acao.tipo === 'dende' || acao.tipo === 'cadeia'
      const adiantado = agrado ? 0 : envia ? ADIANTADO_MS.sinal : ADIANTADO_MS.marreta
      turnos.pedir(agrado ? 'agrado' : envia ? 'envio' : 'longe', agoraMs - adiantado)
      return false
    },
    aoCarregar(segurando) {
      if (segurando) turnos.pedir('carga', performance.now())
      else turnos.largar(performance.now())
    },
    aoEco(novo) {
      if (movimento) eco = novo
    },
    alegrar(novo) {
      alegre = novo
    },
    encerrar() {
      largarPonteiro()
      oficio.encerrar?.()
    },
  }
}
