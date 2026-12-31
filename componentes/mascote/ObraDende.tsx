'use client'

import { useEffect, useImperativeHandle, useRef, type Ref } from 'react'
import { avisarPecas } from '../mundo/aviso'
import { registrarTarefaRelogio } from '../pixel/relogio'
import type { Reacao } from './agir'
import type { Ponto } from './bracos'
import type { CorDende } from './cores'
import { ALTURA_DENDE_32, LARGURA_DENDE_32 } from './dende'
import type { Pincel } from './pincel'
import { registrarDendeVisivel, type EcoRedeDende, type IdDende } from './rede'
import { criarTelaDaObra, type LugarDaTela } from './tela-da-obra'

const PASSO_AGINDO_MS = 66
const PASSO_PARADO_MS = 132

/** O que muda de uma obra para outra. */
export type Obra = {
  readonly id: IdDende
  readonly cor: CorDende
  /** Mede a página. `null` esconde a obra. */
  readonly medir: () => LugarDaTela | null
  /** Canto do corpo dele, em células do canvas. */
  readonly corpo: () => Ponto | null
  /** Desenha um quadro, com a origem do pincel no canto do canvas, e diz se ele ainda age. */
  readonly desenhar: (p: Pincel, agoraMs: number) => boolean
  /** Hora do golpe que falta, ou `Infinity`: ele ganha um quadro só dele. */
  readonly golpeEm?: () => number
  readonly aoMudarDeTela?: (visivel: boolean, agoraMs: number) => void
  /** É a vez dele. `true` diz que a obra desenha tudo, até o golpe; senão, o que sai da mão dele voa por `Voos`. */
  readonly aoReagir?: (reacao: Reacao) => boolean
  /** Atende a página mesmo com o corpo fora da janela, se a peça dele estiver à vista. */
  readonly vemDeLonge?: boolean
  /** A pessoa começou a segurar nele, ou desistiu. */
  readonly aoCarregar?: (segurando: boolean) => void
  /** Outro Dendê reagiu perto dele. */
  readonly aoEco?: (eco: EcoRedeDende) => void
  readonly encerrar?: () => void
}

export type ControleDaObra = {
  /** Desenha já, sem esperar o próximo passo do relógio. */
  readonly acordar: () => void
  /** A peça dela mudou de lugar sem a seção mudar de tamanho. */
  readonly medir: () => void
}

/** Mantém uma obra desenhada enquanto ela está na tela. A página só é medida quando a seção muda de tamanho. */
function montarObra(canvas: HTMLCanvasElement, obra: Obra, movimento: boolean) {
  const tela = criarTelaDaObra(canvas, obra.cor)
  let lugar: LugarDaTela | null = null
  let visivel = false
  let montada = true
  let sairDaLista = () => {}

  const pintar = (agoraMs: number) => tela.pintar((p) => obra.desenhar(p, agoraMs)) ?? false

  const relogio = registrarTarefaRelogio({
    intervaloMs: PASSO_AGINDO_MS,
    aoTique: (agoraMs) => {
      if (!visivel) {
        relogio.pausar()
        return
      }
      relogio.definirIntervalo(pintar(agoraMs) ? PASSO_AGINDO_MS : PASSO_PARADO_MS)
      if (obra.golpeEm) relogio.marcar(obra.golpeEm())
    },
  })

  const acordar = () => {
    if (!movimento) {
      pintar(performance.now())
      return
    }
    relogio.definirIntervalo(PASSO_AGINDO_MS)
    if (visivel) relogio.retomar(true)
  }

  const medir = () => {
    const novo = obra.medir()
    if (JSON.stringify(novo) !== JSON.stringify(lugar)) avisarPecas()
    lugar = novo
    tela.ajustar(novo)
    if (novo) pintar(performance.now())
  }

  const entrarNaLista = () =>
    registrarDendeVisivel({
      id: obra.id,
      obterPosicao() {
        const corpo = obra.corpo()
        if (!lugar || !corpo) return null
        const { left, top } = canvas.getBoundingClientRect()
        const { k } = lugar
        return { x: left + (corpo[0] + LARGURA_DENDE_32 / 2) * k, y: top + (corpo[1] + ALTURA_DENDE_32 / 2) * k, k }
      },
      vemDeLonge: obra.vemDeLonge,
      aoEco: obra.aoEco,
      aoCarregar(segurando) {
        obra.aoCarregar?.(segurando)
        acordar()
      },
      aoReagir(reacao) {
        const cuida = obra.aoReagir?.(reacao) ?? false
        acordar()
        return cuida
      },
    })

  const olharTamanho = new ResizeObserver(medir)
  const secao = canvas.closest('section, header, footer')
  if (secao) olharTamanho.observe(secao)
  // A fonte que chega depois muda o lugar das letras sem mudar, às vezes, o tamanho da seção.
  void document.fonts.ready.then(() => {
    if (montada) medir()
  })
  const olharTela = new IntersectionObserver((entradas) => {
    const naTela = entradas.at(-1)?.isIntersecting ?? false
    if (naTela === visivel) return
    visivel = naTela
    sairDaLista()
    sairDaLista = visivel ? entrarNaLista() : () => {}
    obra.aoMudarDeTela?.(visivel, performance.now())
    if (movimento && visivel) relogio.retomar(true)
  })
  olharTela.observe(canvas)

  return {
    acordar,
    medir,
    parar() {
      montada = false
      sairDaLista()
      relogio.destruir()
      olharTamanho.disconnect()
      olharTela.disconnect()
      obra.encerrar?.()
    },
  }
}

/**
 * Canvas de uma obra, preso à própria seção: não recebe clique, e o toque no Dendê é do `BotaoDende`. `montar` tem de
 * ser estável: outra função refaz a obra. Sem `movimento`, ela é desenhada uma vez e fica parada (X4).
 */
export function ObraDende({
  montar,
  movimento,
  className = '',
  ref,
}: {
  readonly montar: () => Obra | null
  readonly movimento: boolean
  readonly className?: string
  readonly ref?: Ref<ControleDaObra>
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const controle = useRef<ControleDaObra | null>(null)

  useImperativeHandle(
    ref,
    () => ({ acordar: () => controle.current?.acordar(), medir: () => controle.current?.medir() }),
    [],
  )

  useEffect(() => {
    const canvas = canvasRef.current
    const obra = canvas && montar()
    if (!obra) return
    const montada = montarObra(canvas, obra, movimento)
    controle.current = montada
    return () => {
      controle.current = null
      montada.parar()
    }
  }, [montar, movimento])

  return (
    <canvas
      ref={canvasRef}
      className={`sinapse-mascote sinapse-obra ${className}`}
      width={1}
      height={1}
      data-mascote=""
      aria-hidden="true"
    />
  )
}
