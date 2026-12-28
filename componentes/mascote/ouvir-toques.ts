// Ouve o dedo, o mouse e o teclado na página inteira e diz que ação cada toque é (X10). Um lugar só: nenhum componente
// pode barrar o clique.
import { dendeEm, type PontoNaTela } from './agir'
import { lerAcao, type Acao } from './lei'
import { IDS_DENDE, type IdDende } from './rede'
import { criarContador, forcaDaCarga, SEGURAR_MS } from './toques'

const FOLGA_DO_TOQUE_PX = 8
/** Até quando ainda pode chegar o clique de um dedo que já saiu. */
const CLIQUE_ATRASADO_MS = 350

/** Onde o dedo ou o botão do mouse desceu. */
type Aperto = PontoNaTela & { readonly dono: Element | null }

/** Alguém segurando um Dendê. `juntou` fica verdadeiro quando o bloco começa a crescer. */
type Segurando = PontoNaTela & {
  readonly botao: Element
  readonly indice: number
  /** O dedo ou o mouse que segura, ou `null` quando é a barra de espaço. */
  readonly ponteiro: number | null
  readonly desdeMs: number
  espera: number
  juntou: boolean
}

export type OuvintesDosToques = {
  readonly aoAgir: (acao: Acao, ponto: PontoNaTela) => void
  /** O bloco começou a crescer sobre este Dendê. Devolve `false` se ele não está na tela. */
  readonly aoJuntar: (id: IdDende) => boolean
  /** O dedo saiu: com a força do bloco, ou `null` se a pessoa desistiu. */
  readonly aoLargar: (forca: number | null) => void
}

/** Meio de um elemento, na janela. */
export const meioDe = (elemento: Element): PontoNaTela => {
  const { left, top, width, height } = elemento.getBoundingClientRect()
  return { x: left + width / 2, y: top + height / 2 }
}

const donoDe = (alvo: EventTarget | null) => (alvo instanceof Element ? alvo.closest<HTMLElement>('[data-acao]') : null)

/** Número do Dendê cujo botão foi tocado. O que voa não tem botão: é fundo, e não se segura. */
function dendeDoBotao(alvo: EventTarget | null): number | null {
  const acao = lerAcao(donoDe(alvo)?.dataset.acao ?? '')
  return acao?.tipo === 'dende' ? acao.indice : null
}

const longeDe = ({ x, y }: PontoNaTela, { clientX, clientY }: MouseEvent) =>
  Math.hypot(clientX - x, clientY - y) > FOLGA_DO_TOQUE_PX

/** Quem arrasta para selecionar um texto, ou solta fora do botão para desistir, não está chamando ninguém. */
const arrastou = (aperto: Aperto, evento: MouseEvent) => aperto.dono !== null || longeDe(aperto, evento)

/** Lê um clique. Devolve `null` para o que não é ação: a rede avisa por conta própria, e desligar não reage. */
function lerClique(
  evento: MouseEvent,
  aperto: Aperto | null,
): { readonly acao: Acao; readonly ponto: PontoNaTela } | null {
  if (!(evento.target instanceof Element)) return null
  const dono = donoDe(evento.target)
  const pelaTecla = evento.detail === 0
  const ponto = pelaTecla && dono ? meioDe(dono) : { x: evento.clientX, y: evento.clientY }
  if (dono) {
    const acao = lerAcao(dono.dataset.acao ?? '')
    return acao && acao.tipo !== 'ligar' ? { acao, ponto } : null
  }
  if (aperto && arrastou(aperto, evento)) return null
  const tocado = dendeEm(ponto, evento.target)
  return { acao: tocado ? { tipo: 'dende', indice: IDS_DENDE.indexOf(tocado) } : { tipo: 'ponto', indice: 0 }, ponto }
}

/** Liga os ouvintes em `raiz`. Sem `movimento`, segurar vale como um toque comum: não há bloco para ver crescer (X4). */
export function ouvirToques(
  raiz: HTMLElement,
  movimento: boolean,
  { aoAgir, aoJuntar, aoLargar }: OuvintesDosToques,
): () => void {
  const contar = criarContador()
  const limpeza = new AbortController()
  let aperto: Aperto | null = null
  let segurando: Segurando | null = null
  /** Botão de um gesto que já acabou: o clique que o navegador manda quando o dedo sai dele não é um toque. */
  let usado: Element | null = null
  let esquecer = 0
  /** Uma tecla que fica apertada manda um clique atrás do outro. */
  let repetida = false

  /** A única saída de quem segura: quem viu o bloco crescer sempre é avisado de que ele acabou. */
  const encerrar = (soltou: boolean) => {
    const era = segurando
    segurando = null
    if (!era) return
    window.clearTimeout(era.espera)
    if (!era.juntou) return
    usado = era.botao
    aoLargar(soltou ? forcaDaCarga(performance.now() - era.desdeMs) : null)
  }
  const desistir = () => encerrar(false)

  // Depois de um toque longo, há navegador que não manda o clique: sem isto, o próximo, de verdade, se perderia.
  const esquecerUsado = () => {
    window.clearTimeout(esquecer)
    esquecer = window.setTimeout(() => {
      usado = null
    }, CLIQUE_ATRASADO_MS)
  }

  const segurar = (botao: Element, ponto: PontoNaTela, ponteiro: number | null) => {
    desistir()
    usado = null
    const indice = dendeDoBotao(botao)
    if (!movimento || indice === null) return
    const novo: Segurando = {
      ...ponto,
      botao,
      indice,
      ponteiro,
      desdeMs: performance.now(),
      espera: 0,
      juntou: false,
    }
    novo.espera = window.setTimeout(() => {
      const id = IDS_DENDE[indice]
      novo.juntou = id !== undefined && aoJuntar(id)
    }, SEGURAR_MS)
    segurando = novo
  }

  const aoApertar = (evento: PointerEvent) => {
    const { target, clientX: x, clientY: y, isPrimary, button, pointerId } = evento
    const dono = donoDe(target)
    aperto = { dono, x, y }
    desistir()
    usado = null
    if (dono && isPrimary && button === 0) segurar(dono, { x, y }, pointerId)
  }

  const aoMover = (evento: PointerEvent) => {
    if (segurando?.ponteiro === evento.pointerId && longeDe(segurando, evento)) desistir()
  }

  const aoSoltar = ({ pointerId }: PointerEvent) => {
    if (segurando?.ponteiro === pointerId) encerrar(true)
    esquecerUsado()
  }

  const aoInterromper = () => {
    desistir()
    repetida = false
    esquecerUsado()
  }

  const aoApertarTecla = ({ key, repeat, target }: KeyboardEvent) => {
    repetida = repeat
    if (repeat) return
    if (key === 'Enter' && !segurando) usado = null
    if (key === 'Escape' || key === 'Enter') desistir()
    const botao = key === ' ' ? donoDe(target) : null
    if (botao) segurar(botao, meioDe(botao), null)
  }

  const aoSoltarTecla = ({ key }: KeyboardEvent) => {
    repetida = false
    if (key !== ' ') return
    if (segurando?.ponteiro === null) encerrar(true)
    esquecerUsado()
  }

  // Encostar num botão tira o foco do que o tinha: só conta quando é o que está seguro que o perde.
  const aoPerderFoco = ({ target }: FocusEvent) => {
    if (segurando?.botao === target) desistir()
  }

  const aoClicar = (evento: MouseEvent) => {
    const lido = lerClique(evento, aperto)
    const dono = donoDe(evento.target)
    aperto = null
    desistir()
    const seguido = repetida && evento.detail === 0 && dendeDoBotao(dono) !== null
    if (dono && (dono === usado || seguido)) {
      // Avisa quem também ouve este botão, como a leitura do próximo byte em Quem faz.
      evento.preventDefault()
      return
    }
    if (!lido) return
    const { acao, ponto } = lido
    aoAgir(acao.tipo === 'dende' ? { ...acao, tipo: contar(acao.indice, performance.now()) } : acao, ponto)
  }

  // Em aparelhos de toque, segurar abre o menu do navegador e tomaria o gesto.
  const aoAbrirMenu = (evento: Event) => {
    if (segurando) evento.preventDefault()
  }

  const { signal } = limpeza
  const passivo = { passive: true, signal } as const
  raiz.addEventListener('pointerdown', aoApertar, passivo)
  raiz.addEventListener('focusout', aoPerderFoco, passivo)
  raiz.addEventListener('contextmenu', aoAbrirMenu, { signal })
  raiz.addEventListener('click', aoClicar, { signal })
  // Na janela inteira: no Safari, clicar num botão não lhe dá o foco, e a tecla sai do corpo da página.
  window.addEventListener('keydown', aoApertarTecla, passivo)
  window.addEventListener('keyup', aoSoltarTecla, passivo)
  window.addEventListener('pointermove', aoMover, passivo)
  window.addEventListener('pointerup', aoSoltar, passivo)
  window.addEventListener('pointercancel', aoInterromper, passivo)
  window.addEventListener('blur', aoInterromper, passivo)
  // O bloco fica onde ele estava quando começou a crescer.
  window.addEventListener('resize', desistir, passivo)
  return () => {
    desistir()
    window.clearTimeout(esquecer)
    limpeza.abort()
  }
}
