// Liga a obra do topo à página: as letras do nome, o botão sobre o laranja e o balão dele.
import { HERO_DENDE_FALAS } from '@/lib/texto'
import { lugarNoLayout } from '../../mundo/medidas'
import { letraEm } from '../../Decodificar'
import { desenharParado } from '../acoes-vida'
import { marcarGolpe } from '../agir'
import { criarLetras } from '../letras'
import type { Obra } from '../ObraDende'
import type { Pincel } from '../pincel'
import { assinarPonteiro, calcularOlhar } from '../ponteiro'
import { DURACAO_ECO_REDE_MS } from '../pouso-micro'
import { notificarReacaoDende, type EcoRedeDende } from '../rede'
import { ADIANTADO_MS } from '../trajetos'
import { criarAgenda, desenharTopo, falaDaVolta, golpeDado, medirTopo, type MedidaDoTopo } from './topo'

const FALA_DO_TOQUE_MS = 2600
const FALA_DO_WHATSAPP = 2

export type PecasDoTopo = {
  readonly nome: HTMLElement
  /** Onde o canvas, o botão e o balão são posicionados. */
  readonly raiz: HTMLElement
  readonly botao: HTMLElement
  readonly balao: HTMLElement
}

export type ObraDoTopo = Obra & {
  /** Ponteiro ou foco nele, e no botão do WhatsApp. */
  readonly sinalizar: (sinais: { readonly sobre: boolean; readonly chamando: boolean }) => void
}

const px = (valor: number) => `${valor}px`

/** Com menos movimento, ele fica parado, com a marreta na mão, a letra no lugar e o balão aberto (X4). */
export function criarObraDoTopo({ nome, raiz, botao, balao }: PecasDoTopo, movimento: boolean): ObraDoTopo {
  const letras = criarLetras(nome)
  const largarPonteiro = assinarPonteiro()
  let medida: MedidaDoTopo | null = null
  let agenda: ReturnType<typeof criarAgenda> | null = null
  let sinais = { sobre: false, chamando: false }
  let naTela = false
  let fala = 0
  let falaAteMs = 0
  let eco: EcoRedeDende | null = null

  const falar = (qual: number | null) => {
    const aberto = String(qual !== null)
    if (balao.dataset.aberto !== aberto) balao.dataset.aberto = aberto
    const texto = qual === null ? undefined : HERO_DENDE_FALAS[qual % HERO_DENDE_FALAS.length]
    if (texto && balao.dataset.fala !== texto) balao.dataset.fala = texto
  }

  const descansar = (p: Pincel, agoraMs: number) => {
    desenharParado(p, movimento ? agoraMs : 0, {
      ...(movimento ? calcularOlhar(botao) : {}),
      estado: sinais.sobre || sinais.chamando ? 'happy' : 'idle',
      semBracoD: true,
      ...(movimento ? {} : { blink: false }),
    })
    p.ferramenta('marreta', [29, 17], 10)
    p.braco([29, 17])
  }

  /** Um vizinho reagiu: ele olha para lá e acena. */
  const responder = (p: Pincel, agoraMs: number): boolean => {
    const ms = eco ? agoraMs - eco.instanteMs : -1
    if (!eco || ms < 0 || ms >= DURACAO_ECO_REDE_MS) return false
    p.corpo({
      estado: ms < 360 ? 'attention' : 'happy',
      lookX: eco.direcaoX,
      lookY: eco.direcaoY,
      wave: ms < 260 || ms >= 760 ? 0 : ms < 500 ? 2 : 3,
      groundShadow: true,
    })
    return true
  }

  const tocarNele = () => {
    const agoraMs = performance.now()
    fala = (fala + 1) % HERO_DENDE_FALAS.length
    falaAteMs = agoraMs + FALA_DO_TOQUE_MS
    agenda?.tocarNele(agoraMs)
  }

  return {
    id: 'pouso',
    cor: 'laranja',
    corpo: () => medida?.corpo ?? null,
    medir() {
      const { x } = lugarNoLayout(raiz)
      medida = medirTopo(letras.medir(raiz), window.innerWidth, { x0: -x, x1: raiz.offsetWidth })
      botao.hidden = !medida
      if (!medida) return null
      if (agenda?.casa.palavra !== medida.casa.palavra) {
        agenda = criarAgenda(medida.casa)
        if (naTela) agenda.entrar(performance.now())
      }
      const { botao: lugar, balao: canto } = medida
      Object.assign(botao.style, { left: px(lugar.x), top: px(lugar.y), width: px(lugar.w), height: px(lugar.h) })
      Object.assign(balao.style, { left: px(canto.x), top: px(canto.y) })
      return medida.tela
    },
    desenhar(p, agoraMs) {
      if (!medida || !agenda) return false
      const pincel = p.mover(medida.corpo[0], medida.corpo[1])
      if (!movimento) {
        falar(sinais.chamando ? FALA_DO_WHATSAPP : fala)
        descansar(pincel, agoraMs)
        return false
      }
      const momento = agenda.em(agoraMs)
      letras.posar(momento.letras)
      marcarGolpe(golpeDado(momento))
      if (sinais.chamando) falar(FALA_DO_WHATSAPP)
      else falar(sinais.sobre || agoraMs < falaAteMs ? fala : falaDaVolta(momento))
      if (momento.vez.tipo !== 'descanso') {
        desenharTopo(pincel, momento, medida)
        return true
      }
      if (responder(pincel, agoraMs)) return true
      descansar(pincel, agoraMs)
      return momento.letras.length > 0
    },
    aoMudarDeTela(visivel, agoraMs) {
      naTela = visivel
      if (visivel) agenda?.entrar(agoraMs)
    },
    aoReagir({ acao: { tipo, indice }, ato, alvo, seq }) {
      // No mesmo compasso da marreta e do sinal que voam por fora.
      const envia = ato === 'arremessar'
      const agoraMs = performance.now() - (envia ? ADIANTADO_MS.sinal : ADIANTADO_MS.marreta)
      if (tipo === 'ligar') {
        agenda?.entrar(agoraMs, seq)
        return true
      }
      if (movimento) notificarReacaoDende({ origemId: 'pouso', ...alvo, cor: 'acento' })
      const palavra = nome.querySelectorAll<HTMLElement>('.sinapse-palavra-btn')[indice]
      if (tipo === 'letra' && palavra) {
        agenda?.tocarLetra({ palavra: indice, letra: letraEm(palavra, alvo.x) }, agoraMs, seq)
        return true
      }
      if (tipo === 'dende') tocarNele()
      else {
        const { left, width } = botao.getBoundingClientRect()
        agenda?.mandar(envia ? 'envio' : 'longe', alvo.x < left + width / 2 ? -1 : 1, agoraMs)
      }
      return false
    },
    aoEco(novo) {
      if (movimento) eco = novo
    },
    sinalizar(novos) {
      sinais = novos
    },
    encerrar() {
      letras.porTodasNoLugar()
      largarPonteiro()
    },
  }
}
