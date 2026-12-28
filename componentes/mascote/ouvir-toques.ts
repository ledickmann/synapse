// Ouve o dedo, o mouse e o teclado na página inteira e diz que ação cada toque é (X10). Um lugar só: nenhum componente
// pode barrar o clique.
import { dendeEm, type PontoNaTela } from './agir'
import { lerAcao, type Acao } from './lei'
import { IDS_DENDE, type IdDende } from './rede'
import { criarContador, forcaDaCarga, SEGURAR_MS } from './toques'

const FOLGA_DO_TOQUE_PX = 8

/** Onde o dedo ou o botão do mouse desceu. */
type Aperto = PontoNaTela & { readonly dono: Element | null }

/** Alguém segurando um Dendê. `juntou` fica verdadeiro quando o bloco começa a crescer. */
type Segurando = PontoNaTela & { readonly indice: number; readonly desdeMs: number; espera: number; juntou: boolean }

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
  /** O gesto já foi usado, ou a pessoa desistiu dele: o clique que o navegador manda depois não é um toque. */
  let gasto = false

  const parar = () => {
    const era = segurando
    segurando = null
    if (era) window.clearTimeout(era.espera)
    return era?.juntou ? era : null
  }

  const desistir = () => {
    const era = parar()
    if (!era) return
    gasto = true
    aoLargar(null)
  }

  const soltar = () => {
    const era = parar()
    if (!era) return
    gasto = true
    aoLargar(forcaDaCarga(performance.now() - era.desdeMs))
  }

  const segurar = (indice: number, ponto: PontoNaTela) => {
    desistir()
    gasto = false
    if (!movimento) return
    const novo: Segurando = { ...ponto, indice, desdeMs: performance.now(), espera: 0, juntou: false }
    novo.espera = window.setTimeout(() => {
      const id = IDS_DENDE[indice]
      novo.juntou = id !== undefined && aoJuntar(id)
    }, SEGURAR_MS)
    segurando = novo
  }

  const aoApertar = (evento: PointerEvent) => {
    const { target, clientX: x, clientY: y, isPrimary, button } = evento
    aperto = { dono: donoDe(target), x, y }
    gasto = false
    const indice = dendeDoBotao(target)
    if (isPrimary && button === 0 && indice !== null) segurar(indice, { x, y })
    else desistir()
  }

  const aoMover = (evento: PointerEvent) => {
    if (!segurando || !longeDe(segurando, evento)) return
    if (segurando.juntou) desistir()
    else parar()
  }

  const aoApertarTecla = ({ key, repeat, target }: KeyboardEvent) => {
    if (repeat) return
    if (key === 'Escape') {
      desistir()
      return
    }
    gasto = false
    const indice = key === ' ' ? dendeDoBotao(target) : null
    if (indice !== null && target instanceof Element) segurar(indice, meioDe(target))
  }

  const aoSoltarTecla = ({ key }: KeyboardEvent) => {
    if (key === ' ') soltar()
  }

  // Encostar num botão tira o foco do que o tinha: só conta quando é o que está seguro que o perde.
  const aoPerderFoco = ({ target }: FocusEvent) => {
    if (segurando && dendeDoBotao(target) === segurando.indice) desistir()
  }

  const aoClicar = (evento: MouseEvent) => {
    const lido = lerClique(evento, aperto)
    aperto = null
    parar()
    if (gasto) {
      gasto = false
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
  raiz.addEventListener('keydown', aoApertarTecla, passivo)
  raiz.addEventListener('focusout', aoPerderFoco, passivo)
  raiz.addEventListener('contextmenu', aoAbrirMenu, { signal })
  raiz.addEventListener('click', aoClicar, { signal })
  window.addEventListener('pointermove', aoMover, passivo)
  window.addEventListener('pointerup', soltar, passivo)
  window.addEventListener('pointercancel', desistir, passivo)
  window.addEventListener('keyup', aoSoltarTecla, passivo)
  window.addEventListener('blur', desistir, passivo)
  return () => {
    desistir()
    limpeza.abort()
  }
}
