'use client'

import { useEffect, useRef } from 'react'
import { memoriaDaVisita } from '../memoria/visita'
import { CAIXA_VOADOR, criarQuadroVoador, desenharVoador, QUADRO_VOADOR } from '../mundo/voador'
import { descarregarQuadro } from '../pixel/buffer'
import { lerPaletaPixel } from '../pixel/paleta'
import { registrarTarefaRelogio } from '../pixel/relogio'
import { agir, anotarSecao, dendeEm, ligarLei, marcarGolpe, type Reacao } from './agir'
import type { Ponto } from './bracos'
import { lerAcao, type Acao } from './lei'
import { IDS_DENDE, type LugarDoDende } from './rede'
import { criarTelaDaObra } from './tela-da-obra'
import { avancoDaVisita, trajetoDe, visita, type Trajeto } from './trajetos'

const PASSO_MS = 66
const VOOS_JUNTOS = 3
const LARGURA_DE_TABLET = 768
/** Quem clica num item do menu já teve a reação dele: as seções por onde a página passa até lá não contam. */
const ROLAGEM_DO_MENU_MS = 1600

type Voo = {
  readonly seq: number
  readonly trajeto: Trajeto
  readonly inicioMs: number
  readonly origem: Ponto
  readonly posicionarVisita?: (tMs: number) => void
}

/** Um canvas que serve a um voo por vez, do tamanho do trajeto e preso à página. */
function criarPista(canvas: HTMLCanvasElement, corpo: HTMLCanvasElement) {
  const tela = criarTelaDaObra(canvas, 'laranja')
  const paleta = lerPaletaPixel(document.documentElement)
  const quadro = criarQuadroVoador()
  const pixels = new ImageData(quadro.w, quadro.h)
  corpo.width = quadro.w
  corpo.height = quadro.h
  let voo: Voo | null = null
  let golpe = false

  const encerrar = () => {
    voo = null
    tela.ajustar(null)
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
      canvas.style.position = presoATela ? 'fixed' : ''
      corpo.style.position = canvas.style.position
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
      const { x0, y0, x1, y1 } = chegada.trajeto.caixa
      const origem: Ponto = [Math.max(0, Math.floor(x0)), Math.max(0, Math.floor(y0))]
      tela.ajustar({
        x: origem[0] * k,
        y: origem[1] * k,
        w: Math.max(1, Math.min(Math.floor(pagina.width / k), Math.ceil(x1)) - origem[0]),
        h: Math.max(1, Math.min(Math.floor(pagina.height / k), Math.ceil(y1)) - origem[1]),
        k,
      })
      canvas.dataset.quem = reacao.quem
      golpe = false
      voo = { seq: reacao.seq, inicioMs: agoraMs - chegada.trajeto.adiantadoMs, origem, ...chegada }
    },
    /** Desenha um quadro e diz se o voo continua. */
    passo(agoraMs: number): boolean {
      if (!voo) return false
      const { trajeto, inicioMs, origem, posicionarVisita, seq } = voo
      const ms = agoraMs - inicioMs
      if (ms >= trajeto.duracaoMs) {
        if (!golpe) marcarGolpe(seq)
        encerrar()
        return false
      }
      tela.pintar((p) => trajeto.desenhar(p.mover(-origem[0], -origem[1]), ms))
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

/** Lê um clique na página. Devolve `null` para o que não é ação: a rede avisa por conta própria, e desligar não reage. */
function lerClique(evento: MouseEvent): { readonly acao: Acao; readonly ponto: { x: number; y: number } } | null {
  if (!(evento.target instanceof Element)) return null
  const dono = evento.target.closest<HTMLElement>('[data-acao]')
  const pelaTecla = evento.detail === 0
  const ponto = pelaTecla && dono ? meioDe(dono) : { x: evento.clientX, y: evento.clientY }
  if (dono) {
    const acao = lerAcao(dono.dataset.acao ?? '')
    return acao && acao.tipo !== 'ligar' ? { acao, ponto } : null
  }
  // Quem arrasta para selecionar um texto não está chamando ninguém.
  if (window.getSelection()?.isCollapsed === false) return null
  const tocado = dendeEm(ponto)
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
  const destino = useRef({ secao: -1, ateMs: 0 })

  useEffect(() => {
    const lugar = caixa.current
    const raiz = lugar?.closest<HTMLElement>('.sinapse-invol')
    if (!lugar || !raiz) return
    const [telas, corpos] = ['voo', 'visita'].map((nome) =>
      Array.from(lugar.querySelectorAll<HTMLCanvasElement>(`.sinapse-${nome}`)),
    )
    const pistas = (telas ?? []).flatMap((tela, i) => {
      const corpo = corpos?.[i]
      return corpo ? [criarPista(tela, corpo)] : []
    })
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

    const aoClicar = (evento: MouseEvent) => {
      const lido = lerClique(evento)
      if (!lido) return
      if (lido.acao.tipo === 'secao')
        destino.current = { secao: lido.acao.indice, ateMs: performance.now() + ROLAGEM_DO_MENU_MS }
      agir(lido.acao, lido.ponto, 'clique')
    }
    raiz.addEventListener('click', aoClicar)
    return () => {
      raiz.removeEventListener('click', aoClicar)
      relogio.destruir()
      for (const pista of pistas) pista.encerrar()
      desligar()
    }
  }, [movimento])

  useEffect(() => {
    const acao = aberta ? lerAcao(`secao:${secao}`) : null
    if (!acao) return
    if (!ligada.current) {
      anotarSecao(acao.indice)
      return
    }
    const { secao: indo, ateMs } = destino.current
    if (performance.now() < ateMs) {
      if (indo === acao.indice) destino.current = { secao: -1, ateMs: 0 }
      return
    }
    const item = document.querySelector(`header [data-acao="secao:${secao}"]`)
    agir(acao, item ? meioDe(item.querySelector('.sinapse-nav-neuronio') ?? item) : { x: 0, y: 0 }, 'site')
  }, [aberta, secao])

  useEffect(() => {
    if (!aberta || ligada.current) return
    ligada.current = true
    const tecla = document.querySelector('[data-acao="ligar"]')
    if (tecla) agir({ tipo: 'ligar', indice: 0 }, meioDe(tecla), 'clique')
  }, [aberta])

  return (
    <div ref={caixa} className="sinapse-voos" aria-hidden="true">
      {Array.from({ length: VOOS_JUNTOS }, (_, i) => (
        <canvas key={i} className="sinapse-voo" width={1} height={1} hidden />
      ))}
      {Array.from({ length: VOOS_JUNTOS }, (_, i) => (
        <canvas key={i} className="sinapse-visita" width={1} height={1} hidden />
      ))}
    </div>
  )
}
