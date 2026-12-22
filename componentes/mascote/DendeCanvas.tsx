'use client'

import { useEffect, useRef } from 'react'
import { criarQuadro, descarregarQuadro, type QuadroDual } from '../pixel/buffer'
import { lerPaletaPixel, type PaletaPixel } from '../pixel/paleta'
import { registrarTarefaRelogio, type ControleTarefaRelogio } from '../pixel/relogio'
import type { EstadoDende } from './dende'
import { assinarPonteiro, calcularOlhar, lerPonteiro } from './ponteiro'

const PASSO_ATIVO_MS = 66
/** Harmônico 2:1 de `PASSO_ATIVO_MS` e `Fundo.tsx` (66 ms) para coalescência exata no relógio compartilhado. */
const PASSO_REPOUSO_MS = 132
const CICLO_PADRAO_MS = 3800

/** Contexto passado ao callback `desenhar` a cada quadro discreto de `DendeCanvas`. */
export type ContextoQuadroDende = {
  readonly tempoMs: number
  readonly quadro: number
  readonly movimento: boolean
  readonly estado: EstadoDende
  readonly lookX: -1 | 0 | 1
  readonly lookY: -1 | 0 | 1
  readonly cicloMs: number
  readonly ociosidadeMs: number
}

/** Propriedades do canvas reutilizável do mascote Dendê 32-bit. */
export type PropsDendeCanvas = {
  readonly largura: number
  readonly altura: number
  readonly className?: string
  readonly movimento: boolean
  readonly estado: EstadoDende
  readonly desenhar: (quadro: QuadroDual, paleta: PaletaPixel, contexto: ContextoQuadroDende) => void
  readonly cicloMs?: number
  /** Callback opcional acionado quando o canvas entra ou sai da viewport (reaproveita o mesmo observer). */
  readonly aoMudarVisibilidade?: (visivel: boolean, canvas: HTMLCanvasElement | null) => void
}

/**
 * Canvas reutilizável do mascote Dendê 32-bit sobre `QuadroDual` (G26).
 * - Marca `className="sinapse-mascote ..."` e `data-mascote=""`.
 * - Usa o relógio compartilhado `relogio.ts` (8 fps em repouso, 15 fps em interação) e pausa
 *   fora da viewport (`IntersectionObserver` com `rootMargin: 40px`) ou quando `document.hidden`.
 * - Mantém buffers reutilizáveis entre alternâncias de `movimento` e renderiza um quadro estático
 *   sem `rAF` nem timer em movimento reduzido ou pausa manual (D-05 / WCAG 2.2.2 / G7 / X4).
 */
export function DendeCanvas({
  largura,
  altura,
  className = '',
  movimento,
  estado,
  desenhar,
  cicloMs = CICLO_PADRAO_MS,
  aoMudarVisibilidade,
}: PropsDendeCanvas) {
  const ref = useRef<HTMLCanvasElement>(null)
  const desenhoRef = useRef(desenhar)
  const estadoRef = useRef(estado)
  const movimentoRef = useRef(movimento)
  const cicloRef = useRef(cicloMs)
  const visibilidadeRef = useRef(aoMudarVisibilidade)
  const sincronizarRef = useRef<(() => void) | null>(null)

  const larguraSegura = Number.isFinite(largura) ? Math.max(1, Math.floor(largura)) : 1
  const alturaSegura = Number.isFinite(altura) ? Math.max(1, Math.floor(altura)) : 1
  const cicloSeguro = Number.isFinite(cicloMs) ? Math.max(1000, Math.round(cicloMs)) : CICLO_PADRAO_MS

  useEffect(() => {
    desenhoRef.current = desenhar
    estadoRef.current = estado
    movimentoRef.current = movimento
    cicloRef.current = cicloSeguro
    visibilidadeRef.current = aoMudarVisibilidade
    sincronizarRef.current?.()
  }, [desenhar, estado, movimento, cicloSeguro, aoMudarVisibilidade])

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return

    let ctx: CanvasRenderingContext2D | null = null
    let paleta: PaletaPixel | null = null
    let quadroDual: QuadroDual | null = null
    let imgData: ImageData | null = null
    let desassinarPonteiro: (() => void) | null = null
    let visivel = typeof IntersectionObserver === 'undefined'
    let contadorQuadros = 0
    let tarefa: ControleTarefaRelogio | null = null

    function garantirPronto(): boolean {
      if (!canvas) return false
      if (ctx !== null && paleta !== null && quadroDual !== null && imgData !== null) return true
      ctx = canvas.getContext('2d')
      if (!ctx) return false
      paleta = lerPaletaPixel(document.documentElement)
      quadroDual = criarQuadro(larguraSegura, alturaSegura)
      imgData = ctx.createImageData(quadroDual.w, quadroDual.h)
      if (canvas.width !== quadroDual.w) canvas.width = quadroDual.w
      if (canvas.height !== quadroDual.h) canvas.height = quadroDual.h
      if (desassinarPonteiro === null) desassinarPonteiro = assinarPonteiro()
      return true
    }

    function pintar(agoraMs: number) {
      if (!canvas || !garantirPronto() || !ctx || !paleta || !quadroDual || !imgData) return
      const ponteiro = lerPonteiro()
      const olhar = movimentoRef.current ? calcularOlhar(canvas) : { lookX: 0 as const, lookY: 0 as const }
      const ociosidadeMs = ponteiro.ultimaAtividadeMs > 0 ? Math.max(0, agoraMs - ponteiro.ultimaAtividadeMs) : 0

      desenhoRef.current(quadroDual, paleta, {
        tempoMs: agoraMs,
        quadro: contadorQuadros,
        movimento: movimentoRef.current,
        estado: estadoRef.current,
        lookX: olhar.lookX,
        lookY: olhar.lookY,
        cicloMs: cicloRef.current,
        ociosidadeMs,
      })
      descarregarQuadro(quadroDual, imgData.data)
      ctx.putImageData(imgData, 0, 0)
    }

    tarefa = registrarTarefaRelogio({
      intervaloMs: estadoRef.current === 'idle' ? PASSO_REPOUSO_MS : PASSO_ATIVO_MS,
      aoTique(agoraMs) {
        if (!visivel || document.hidden || !movimentoRef.current) {
          tarefa?.pausar()
          return
        }
        contadorQuadros += 1
        pintar(agoraMs)
      },
    })

    function sincronizarCiclo() {
      if (!visivel || document.hidden) {
        tarefa?.pausar()
        return
      }
      if (!movimentoRef.current) {
        tarefa?.pausar()
        contadorQuadros = 0
        pintar(performance.now())
        return
      }
      const intervalo = estadoRef.current === 'idle' ? PASSO_REPOUSO_MS : PASSO_ATIVO_MS
      tarefa?.definirIntervalo(intervalo)
      pintar(performance.now())
      tarefa?.retomar(false)
    }

    sincronizarRef.current = sincronizarCiclo

    let observador: IntersectionObserver | null = null
    if (typeof IntersectionObserver !== 'undefined') {
      observador = new IntersectionObserver(
        (entradas) => {
          const primeira = entradas[0]
          if (!primeira) return
          visivel = primeira.isIntersecting
          visibilidadeRef.current?.(visivel, canvas)
          sincronizarCiclo()
        },
        { rootMargin: '40px 0px', threshold: 0 },
      )
      observador.observe(canvas)
    } else {
      visibilidadeRef.current?.(true, canvas)
      sincronizarCiclo()
    }

    const aoVisibilidade = () => {
      sincronizarCiclo()
    }
    document.addEventListener('visibilitychange', aoVisibilidade)

    return () => {
      sincronizarRef.current = null
      visibilidadeRef.current?.(false, null)
      tarefa?.destruir()
      tarefa = null
      desassinarPonteiro?.()
      observador?.disconnect()
      document.removeEventListener('visibilitychange', aoVisibilidade)
    }
  }, [larguraSegura, alturaSegura])

  const classes = `sinapse-mascote sinapse-mascote-canvas${className ? ` ${className}` : ''}`
  return (
    <canvas
      ref={ref}
      className={classes}
      width={larguraSegura}
      height={alturaSegura}
      data-mascote=""
      data-estado={estado}
      data-ciclo-ms={cicloSeguro}
      aria-hidden="true"
    />
  )
}
