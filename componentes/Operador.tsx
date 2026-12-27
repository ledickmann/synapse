'use client'

import { useEffect, useRef, useState } from 'react'
import type { Servico } from '@/lib/oferta'
import { assinarPonteiro, calcularOlhar } from './mascote/ponteiro'
import { registrarDendeVisivel } from './mascote/rede'
import { criarQuadro, descarregarQuadro, type QuadroDual } from './pixel/buffer'
import { lerPaletaPixel, type PaletaPixel } from './pixel/paleta'
import { registrarTarefaRelogio, type ControleTarefaRelogio } from './pixel/relogio'
import { ALTURA_OPERADOR, desenharAtuacaoOperador, LARGURA_OPERADOR, type EstagioOperador } from './rede/atuacao'

/** Comando de acionamento do Dendê Operador, identificado por `id` crescente para permitir preempção. */
export type PedidoOperador = {
  readonly id: number
  readonly rapido: boolean
  readonly servico: Servico
  readonly aoEncostar: () => void
}

const ANDAR_CICLO_MS = 1600
const ANDAR_RAPIDO_MS = 650
const VOLTAR_CICLO_MS = 1400
const VOLTAR_RAPIDO_MS = 650
const CARREGAR_MS = 180
const DISPARAR_MS = 340
const CICLO_OPERADOR_MS = 3600
const PASSO_ATUACAO_MS = 33
const PASSO_REPOUSO_MS = 125

/**
 * Controla o Dendê Operador 32-bit em canvas (`76x46` lógico, 1x inteiro) que liga a rede no conector.
 * Usa o relógio compartilhado `relogio.ts` (8 fps em repouso, 30 fps em atuação), reutiliza buffers
 * entre alternâncias de `movimento` e mantém quadro estático sem `rAF` em movimento reduzido (G7/X4).
 */
export function Operador({
  movimento,
  pedido,
}: {
  readonly movimento: boolean
  readonly pedido: PedidoOperador | null
}) {
  const [estagio, setEstagio] = useState<EstagioOperador>('parado')
  const [rapido, setRapido] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const estagioRef = useRef<EstagioOperador>('parado')
  const inicioEstagioRef = useRef(0)
  const duracaoEstagioRef = useRef(1)
  const servicoRef = useRef<Servico>('site')
  const fimCaminhadaRef = useRef(0)
  const movimentoRef = useRef(movimento)
  const sincronizarRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    movimentoRef.current = movimento
    sincronizarRef.current?.()
  }, [movimento])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    let ctx: CanvasRenderingContext2D | null = null
    let paleta: PaletaPixel | null = null
    let quadro: QuadroDual | null = null
    let imgData: ImageData | null = null
    let desassinarPonteiro: (() => void) | null = null
    let visivel = typeof IntersectionObserver === 'undefined'
    let tarefa: ControleTarefaRelogio | null = null
    let sairDaLista = () => {}

    const entrarNaLista = () =>
      registrarDendeVisivel({
        id: 'operador',
        obterPosicao() {
          const { left, top, width, height } = canvas.getBoundingClientRect()
          return { x: left + width / 2, y: top + height / 2, k: Math.max(1, Math.round(width / LARGURA_OPERADOR)) }
        },
        // O que a rede faz sozinha, ele já acompanha andando até o conector.
        aoReagir: ({ origem }) => origem === 'site',
      })

    const garantirPronto = (): boolean => {
      if (ctx !== null && paleta !== null && quadro !== null && imgData !== null) return true
      ctx = canvas.getContext('2d')
      if (!ctx) return false
      paleta = lerPaletaPixel(document.documentElement)
      quadro = criarQuadro(LARGURA_OPERADOR, ALTURA_OPERADOR)
      imgData = ctx.createImageData(quadro.w, quadro.h)
      if (canvas.width !== quadro.w) canvas.width = quadro.w
      if (canvas.height !== quadro.h) canvas.height = quadro.h
      if (desassinarPonteiro === null) desassinarPonteiro = assinarPonteiro()
      return true
    }

    const pintar = (agora: number) => {
      if (!garantirPronto() || !ctx || !paleta || !quadro || !imgData) return
      const dur = Math.max(1, duracaoEstagioRef.current)
      const progresso =
        estagioRef.current === 'parado' ? 0 : Math.min(1, Math.max(0, (agora - inicioEstagioRef.current) / dur))
      const olhar =
        movimentoRef.current && estagioRef.current === 'parado'
          ? calcularOlhar(canvas)
          : { lookX: 0 as const, lookY: 0 as const }

      desenharAtuacaoOperador(quadro, paleta, {
        estagio: estagioRef.current,
        progresso,
        tempoMs: agora,
        servico: servicoRef.current,
        lookX: olhar.lookX,
        lookY: olhar.lookY,
        movimento: movimentoRef.current,
        quadroDiscreto: 0,
      })
      descarregarQuadro(quadro, imgData.data)
      ctx.putImageData(imgData, 0, 0)
    }

    tarefa = registrarTarefaRelogio({
      intervaloMs: PASSO_REPOUSO_MS,
      aoTique(agora) {
        if (!visivel || document.hidden || !movimentoRef.current) {
          tarefa?.pausar()
          return
        }
        pintar(agora)
      },
    })

    const sincronizar = () => {
      if (!visivel || document.hidden) {
        tarefa?.pausar()
        return
      }
      const agora = performance.now()
      pintar(agora)
      if (!movimentoRef.current) {
        tarefa?.pausar()
        return
      }
      const intervalo = estagioRef.current === 'parado' ? PASSO_REPOUSO_MS : PASSO_ATUACAO_MS
      tarefa?.definirIntervalo(intervalo)
      tarefa?.retomar(estagioRef.current !== 'parado')
    }

    sincronizarRef.current = sincronizar

    let observador: IntersectionObserver | null = null
    if (typeof IntersectionObserver !== 'undefined') {
      observador = new IntersectionObserver(
        (entradas) => {
          const primeira = entradas[0]
          if (!primeira) return
          visivel = primeira.isIntersecting
          sairDaLista()
          sairDaLista = visivel ? entrarNaLista() : () => {}
          sincronizar()
        },
        { rootMargin: '60px 0px', threshold: 0 },
      )
      observador.observe(canvas)
    } else {
      sincronizar()
    }

    const aoVisibilidade = () => sincronizar()
    document.addEventListener('visibilitychange', aoVisibilidade)

    return () => {
      sincronizarRef.current = null
      sairDaLista()
      tarefa?.destruir()
      tarefa = null
      desassinarPonteiro?.()
      observador?.disconnect()
      document.removeEventListener('visibilitychange', aoVisibilidade)
    }
  }, [])

  useEffect(() => {
    let vivo = true
    let timer = 0

    const definirEstagio = (proximo: EstagioOperador, duracaoMs: number) => {
      estagioRef.current = proximo
      inicioEstagioRef.current = performance.now()
      duracaoEstagioRef.current = Math.max(1, duracaoMs)
      setEstagio(proximo)
      sincronizarRef.current?.()
    }

    if (!movimento) {
      if (pedido !== null) {
        servicoRef.current = pedido.servico
        timer = window.setTimeout(() => {
          if (!vivo) return
          if (estagioRef.current !== 'parado') definirEstagio('parado', 1)
          pedido.aoEncostar()
        }, 0)
      } else if (estagioRef.current !== 'parado') {
        timer = window.setTimeout(() => {
          if (vivo && estagioRef.current !== 'parado') definirEstagio('parado', 1)
        }, 0)
      }
      return () => {
        vivo = false
        window.clearTimeout(timer)
      }
    }

    if (pedido === null) return

    const esperar = (ms: number) =>
      new Promise<void>((resolver) => {
        timer = window.setTimeout(resolver, ms)
      })

    const tempoAndar = pedido.rapido ? ANDAR_RAPIDO_MS : ANDAR_CICLO_MS
    const tempoVoltar = pedido.rapido ? VOLTAR_RAPIDO_MS : VOLTAR_CICLO_MS
    servicoRef.current = pedido.servico

    const executar = async () => {
      await esperar(0)
      if (!vivo) return

      const atual = estagioRef.current
      if (atual === 'carregando' || atual === 'disparando') {
        // Já encostado no conector: recarrega imediatamente sem caminhar parado.
      } else if (atual === 'andando') {
        const restante = Math.max(60, Math.min(tempoAndar, fimCaminhadaRef.current - performance.now()))
        await esperar(restante)
      } else {
        setRapido(pedido.rapido)
        fimCaminhadaRef.current = performance.now() + tempoAndar
        definirEstagio('andando', tempoAndar)
        await esperar(tempoAndar)
      }
      if (!vivo) return

      definirEstagio('carregando', CARREGAR_MS)
      await esperar(CARREGAR_MS)
      if (!vivo) return

      definirEstagio('disparando', DISPARAR_MS)
      const metadeDisparo = Math.round(DISPARAR_MS * 0.5)
      await esperar(metadeDisparo)
      if (!vivo) return
      pedido.aoEncostar()
      await esperar(DISPARAR_MS - metadeDisparo)
      if (!vivo) return

      setRapido(pedido.rapido)
      definirEstagio('voltando', tempoVoltar)
      await esperar(tempoVoltar)
      if (!vivo) return
      definirEstagio('parado', 1)
    }

    void executar()
    return () => {
      vivo = false
      window.clearTimeout(timer)
    }
  }, [movimento, pedido])

  return (
    <span
      className="sinapse-operador"
      data-estado={estagio}
      data-rapido={rapido ? 'true' : 'false'}
      data-mascote=""
      aria-hidden="true"
    >
      <canvas
        ref={canvasRef}
        className="sinapse-mascote sinapse-operador-canvas"
        width={LARGURA_OPERADOR}
        height={ALTURA_OPERADOR}
        data-mascote=""
        data-estado={estagio}
        data-ciclo-ms={CICLO_OPERADOR_MS}
        aria-hidden="true"
      />
    </span>
  )
}
