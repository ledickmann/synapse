'use client'

import { Fragment, useCallback, useEffect, useRef } from 'react'
import { memoriaDaVisita } from '../memoria/visita'
import { CAIXA_VOADOR, criarQuadroVoador, desenharVoador, QUADRO_VOADOR } from '../mundo/voador'
import { descarregarQuadro } from '../pixel/buffer'
import { lerPaletaPixel } from '../pixel/paleta'
import { registrarTarefaRelogio } from '../pixel/relogio'
import { agir, anotarSecao, dendeEm, ligarLei, marcarGolpe, type Reacao } from './agir'
import type { Ponto } from './bracos'
import { lerAcao, VALORES, type Acao } from './lei'
import { IDS_DENDE, type LugarDoDende } from './rede'
import { criarTelaDaObra } from './tela-da-obra'
import { avancoDaVisita, trajetoDe, visita, type Trajeto } from './trajetos'

const PASSO_MS = 66
const VOOS_JUNTOS = 3
const LARGURA_DE_TABLET = 768
const FOLGA_DO_TOQUE_PX = 8
/** Quem clica num item do menu já teve a reação dele: as seções por onde a página passa até lá não contam. */
const ROLAGEM_DO_MENU_MS = 1600

type Voo = {
  readonly seq: number
  readonly trajeto: Trajeto
  readonly inicioMs: number
  readonly k: number
  readonly posicionarVisita?: (tMs: number) => void
}

/** Serve a um voo por vez: uma tela segue a peça, outra mostra o golpe, e `corpo` é do que voa. Presas à página. */
function criarPista(canvases: readonly HTMLCanvasElement[], corpo: HTMLCanvasElement) {
  const telas = canvases.map((canvas) => criarTelaDaObra(canvas, 'laranja'))
  const paleta = lerPaletaPixel(document.documentElement)
  const quadro = criarQuadroVoador()
  const pixels = new ImageData(quadro.w, quadro.h)
  corpo.width = quadro.w
  corpo.height = quadro.h
  let voo: Voo | null = null
  let golpe = false

  const encerrar = () => {
    voo = null
    for (const tela of telas) tela.ajustar(null)
    corpo.hidden = true
  }

  /** O que voa entra pela borda mais longe do toque, na altura dele. */
  const trazerVoador = (alvo: Ponto, larguraCss: number, k: number) => {
    const lado = alvo[0] * k < larguraCss / 2 ? -1 : 1
    const borda = lado === 1 ? 0 : Math.floor(larguraCss / k)
    const y = Math.round(alvo[1] - 12)
    const trajeto = visita(borda, lado, y, alvo)
    return {
      trajeto,
      posicionarVisita(tMs: number) {
        const x = Math.round(borda + lado * avancoDaVisita(tMs) - CAIXA_VOADOR.w / 2) + 1 - QUADRO_VOADOR.corpoX
        corpo.hidden = false
        corpo.style.width = `${quadro.w * k}px`
        corpo.style.height = `${quadro.h * k}px`
        corpo.style.left = `${x * k}px`
        corpo.style.top = `${(y - 14 - QUADRO_VOADOR.corpoY) * k}px`
        desenharVoador(quadro, paleta, tMs, lado)
        descarregarQuadro(quadro, pixels.data)
        corpo.getContext('2d')?.putImageData(pixels, 0, 0)
      },
    }
  }

  return {
    encerrar,
    livre: () => voo === null,
    desdeMs: () => voo?.inicioMs ?? 0,
    /** Começa um voo. `pagina` é a área a que ele fica preso, medida na janela. */
    comecar(reacao: Reacao, lugar: LugarDoDende | null, pagina: DOMRect, agoraMs: number, presoATela: boolean) {
      encerrar()
      for (const { style } of [...canvases, corpo]) style.position = presoATela ? 'fixed' : ''
      for (const { dataset } of canvases) dataset.quem = reacao.quem
      const k = lugar?.k ?? (pagina.width < LARGURA_DE_TABLET ? 2 : 3)
      const emCelulas = (x: number, y: number): Ponto => [
        Math.round((x - pagina.left) / k),
        Math.round((y - pagina.top) / k),
      ]
      const alvo = emCelulas(reacao.alvo.x, reacao.alvo.y)
      const chegada = lugar
        ? {
            trajeto: trajetoDe(
              reacao.ato,
              emCelulas(lugar.x, lugar.y),
              alvo,
              memoriaDaVisita.lerCampo('cliques')[0] ?? 0,
            ),
          }
        : trazerVoador(alvo, pagina.width, k)
      golpe = false
      voo = { seq: reacao.seq, inicioMs: agoraMs - chegada.trajeto.adiantadoMs, k, ...chegada }
    },
    /** Desenha um quadro e diz se o voo continua. */
    passo(agoraMs: number): boolean {
      if (!voo) return false
      const { trajeto, inicioMs, k, posicionarVisita, seq } = voo
      const ms = agoraMs - inicioMs
      if (ms >= trajeto.duracaoMs) {
        if (!golpe) marcarGolpe(seq)
        encerrar()
        return false
      }
      for (const [i, tela] of telas.entries()) {
        const { w = 0, h = 0, canto, desenhar } = trajeto.telas[i] ?? {}
        const lugar = canto?.(ms)
        tela.ajustar(lugar ? { x: lugar[0] * k, y: lugar[1] * k, w, h, k } : null)
        if (lugar) tela.pintar((p) => desenhar?.(p.mover(-lugar[0], -lugar[1]), ms))
      }
      posicionarVisita?.(ms)
      if (!golpe && ms >= trajeto.impactoMs) {
        golpe = true
        marcarGolpe(seq)
      }
      return true
    },
  }
}

const meioDe = (elemento: Element) => {
  const { left, top, width, height } = elemento.getBoundingClientRect()
  return { x: left + width / 2, y: top + height / 2 }
}

/** Onde o dedo ou o botão do mouse desceu. */
type Aperto = { readonly dono: Element | null; readonly x: number; readonly y: number }

const donoDe = (alvo: EventTarget | null) => (alvo instanceof Element ? alvo.closest<HTMLElement>('[data-acao]') : null)

/** Quem arrasta para selecionar um texto, ou solta fora do botão para desistir, não está chamando ninguém. */
const arrastou = ({ dono, x, y }: Aperto, evento: MouseEvent) =>
  dono !== null || Math.hypot(evento.clientX - x, evento.clientY - y) > FOLGA_DO_TOQUE_PX

/** Lê um clique na página. Devolve `null` para o que não é ação: a rede avisa por conta própria, e desligar não reage. */
function lerClique(
  evento: MouseEvent,
  aperto: Aperto | null,
): { readonly acao: Acao; readonly ponto: { x: number; y: number } } | null {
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

/**
 * A lei em ação (X10): ouve os cliques da página inteira, avisa as mudanças de seção e desenha o que atravessa a
 * página até o alvo. Os voos ficam presos à página, então rolar no meio de um não o desalinha. Sem `movimento`, a memória
 * muda e nada voa (X4).
 */
export function Voos({
  movimento,
  aberta,
  secao,
}: {
  readonly movimento: boolean
  /** O mundo já cobriu a tela. */
  readonly aberta: boolean
  readonly secao: string
}) {
  const caixa = useRef<HTMLDivElement>(null)
  const ligada = useRef(false)
  /** A seção à vista, a última que a memória soube e a do menu, enquanto a página rola até ela. */
  const secoes = useRef({ aVista: -1, anotada: -1, indo: false, espera: 0 })

  const avisarSecao = useCallback(() => {
    const estado = secoes.current
    if (estado.indo || estado.aVista === estado.anotada) return
    estado.anotada = estado.aVista
    const item = document.querySelector(`header [data-acao="secao:${VALORES.secao[estado.aVista]}"]`)
    const alvo = item ? meioDe(item.querySelector('.sinapse-nav-neuronio') ?? item) : { x: 0, y: 0 }
    agir({ tipo: 'secao', indice: estado.aVista }, alvo, 'site')
  }, [])

  const chegar = useCallback(() => {
    window.clearTimeout(secoes.current.espera)
    secoes.current.indo = false
    avisarSecao()
  }, [avisarSecao])

  const irPara = useCallback(
    (indice: number) => {
      const estado = secoes.current
      window.clearTimeout(estado.espera)
      estado.anotada = indice
      estado.indo = indice !== estado.aVista
      if (estado.indo) estado.espera = window.setTimeout(chegar, ROLAGEM_DO_MENU_MS)
    },
    [chegar],
  )

  useEffect(() => {
    const lugar = caixa.current
    const raiz = lugar?.closest<HTMLElement>('.sinapse-invol')
    if (!lugar || !raiz) return
    const canvases = Array.from(lugar.querySelectorAll('canvas'))
    const pistas = Array.from({ length: VOOS_JUNTOS }, (_, i) => canvases.slice(i * 3, i * 3 + 3)).flatMap(
      ([peca, golpe, corpo]) => (peca && golpe && corpo ? [criarPista([peca, golpe], corpo)] : []),
    )
    const relogio = registrarTarefaRelogio({
      intervaloMs: PASSO_MS,
      aoTique: (agoraMs) => {
        const voando = pistas.filter((pista) => pista.passo(agoraMs))
        if (voando.length === 0) relogio.pausar()
      },
    })
    const voar = (reacao: Reacao, de: LugarDoDende | null) => {
      const pista = pistas.find(({ livre }) => livre()) ?? [...pistas].sort((a, b) => a.desdeMs() - b.desdeMs())[0]
      const cabecalho = raiz.querySelector('header')?.getBoundingClientRect().bottom ?? 0
      // O cabeçalho não rola com a página: o que vai até ele também não pode rolar.
      const presoATela = reacao.alvo.y <= cabecalho
      const area = presoATela ? new DOMRect(0, 0, innerWidth, innerHeight) : lugar.getBoundingClientRect()
      pista?.comecar(reacao, de, area, performance.now(), presoATela)
      relogio.retomar(true)
    }
    const desligar = ligarLei({ raiz, movimento, voar })

    let aperto: Aperto | null = null
    const aoApertar = ({ target, clientX: x, clientY: y }: PointerEvent) => {
      aperto = { dono: donoDe(target), x, y }
    }
    const aoClicar = (evento: MouseEvent) => {
      const lido = lerClique(evento, aperto)
      aperto = null
      if (!lido) return
      const { acao, ponto } = lido
      if (acao.tipo === 'secao') irPara(acao.indice)
      agir(acao, ponto, 'clique')
    }
    raiz.addEventListener('pointerdown', aoApertar, { passive: true })
    raiz.addEventListener('click', aoClicar)
    return () => {
      raiz.removeEventListener('pointerdown', aoApertar)
      raiz.removeEventListener('click', aoClicar)
      relogio.destruir()
      for (const pista of pistas) pista.encerrar()
      desligar()
    }
  }, [movimento, irPara])

  useEffect(() => {
    const estado = secoes.current
    const indice = lerAcao(`secao:${secao}`)?.indice
    if (!aberta || indice === undefined) return
    estado.aVista = indice
    if (!ligada.current) {
      estado.anotada = indice
      anotarSecao(indice)
    } else if (indice === estado.anotada) chegar()
    else avisarSecao()
  }, [aberta, secao, avisarSecao, chegar])

  useEffect(() => {
    const estado = secoes.current
    return () => window.clearTimeout(estado.espera)
  }, [])

  useEffect(() => {
    if (!aberta || ligada.current) return
    ligada.current = true
    const tecla = document.querySelector('[data-acao="ligar"]')
    if (tecla) agir({ tipo: 'ligar', indice: 0 }, meioDe(tecla), 'clique')
  }, [aberta])

  return (
    <div ref={caixa} className="sinapse-voos" aria-hidden="true">
      {Array.from({ length: VOOS_JUNTOS }, (_, i) => (
        <Fragment key={i}>
          <canvas className="sinapse-voo" width={1} height={1} hidden />
          <canvas className="sinapse-voo" width={1} height={1} hidden />
          <canvas className="sinapse-visita" width={1} height={1} hidden />
        </Fragment>
      ))}
    </div>
  )
}
