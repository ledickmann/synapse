// Liga a obra do topo à página: as letras do nome, o botão sobre o laranja e o balão dele.
import { HERO_DENDE_FALAS } from '@/lib/texto'
import { lugarNoLayout } from '../../mundo/medidas'
import { desenharParado } from '../acoes-vida'
import { criarLetras } from '../letras'
import type { Obra } from '../ObraDende'
import type { Pincel } from '../pincel'
import { assinarPonteiro, calcularOlhar } from '../ponteiro'
import { DURACAO_ECO_REDE_MS } from '../pouso-micro'
import type { EcoRedeDende } from '../rede'
import { criarAgenda, desenharTopo, falaDaVolta, medirTopo, type Letra, type MedidaDoTopo } from './topo'

const FALA_DO_TOQUE_MS = 2600
const FALA_DO_WHATSAPP = 2
/** O toque começa um passo do relógio adiantado: sem isso, o golpe poderia sair um passo atrasado. */
const ADIANTA_MS = 66

export type PecasDoTopo = {
  readonly nome: HTMLElement
  /** Onde o canvas, o botão e o balão são posicionados. */
  readonly raiz: HTMLElement
  readonly botao: HTMLElement
  readonly balao: HTMLElement
}

type Vizinhos = {
  readonly lerEco: () => EcoRedeDende | null
  readonly aoMudarDeTela: (visivel: boolean, dende: HTMLElement | null) => void
}

export type ObraDoTopo = Obra & {
  readonly tocarLetra: (letra: Letra) => void
  readonly tocarNele: () => void
  /** Ponteiro ou foco nele, e no botão do WhatsApp. */
  readonly sinalizar: (sinais: { readonly sobre?: boolean; readonly chamando?: boolean }) => void
}

const px = (valor: number) => `${valor}px`

/** Com menos movimento, ele fica parado, com a marreta na mão, a letra no lugar e o balão aberto (X4). */
export function criarObraDoTopo(
  { nome, raiz, botao, balao }: PecasDoTopo,
  movimento: boolean,
  { lerEco, aoMudarDeTela }: Vizinhos,
): ObraDoTopo {
  const letras = criarLetras(nome)
  const largarPonteiro = assinarPonteiro()
  let medida: MedidaDoTopo | null = null
  let agenda: ReturnType<typeof criarAgenda> | null = null
  let sinais = { sobre: false, chamando: false }
  let naTela = false
  let fala = 0
  let falaAteMs = 0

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
    const eco = lerEco()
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

  return {
    cor: 'laranja',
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
      aoMudarDeTela(visivel, visivel ? botao : null)
      if (visivel) agenda?.entrar(agoraMs)
    },
    tocarLetra: (letra) => agenda?.tocarLetra(letra, performance.now() - ADIANTA_MS),
    tocarNele() {
      const agoraMs = performance.now()
      fala = (fala + 1) % HERO_DENDE_FALAS.length
      falaAteMs = agoraMs + FALA_DO_TOQUE_MS
      agenda?.tocarNele(agoraMs)
    },
    sinalizar(novos) {
      sinais = { ...sinais, ...novos }
    },
    encerrar() {
      letras.porTodasNoLugar()
      largarPonteiro()
      aoMudarDeTela(false, null)
    },
  }
}
