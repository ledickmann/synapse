'use client'

import { useEffect, useRef } from 'react'
import { criarQuadro, descarregarQuadro, type QuadroDual } from './buffer'
import type { EstadoHolograma, LetraHolograma, ModoHolograma } from './holograma'
import { lerPaletaPixel, type PaletaPixel } from './paleta'
import { registrarTarefaRelogio, type ControleTarefaRelogio } from './relogio'

const LARGURA_HOLOGRAMA = 120
const ALTURA_HOLOGRAMA = 27
const PASSO_QUADRO_MS = 45
const CICLO_VARREDURA_MS = 780

type FnDesenharHolograma = (quadro: QuadroDual, paleta: PaletaPixel, estado: EstadoHolograma) => void

/** Propriedades do canvas holográfico 32-bit `"DLK"` montado sobre os 8 chips DIMM da RAM. */
export type PropsHologramaRam = {
  readonly letra: LetraHolograma
  readonly modo: ModoHolograma
  readonly animando: boolean
  readonly movimento: boolean
}

/**
 * Canvas 2D dual-buffer 32-bit (`120x27`, degraus CSS inteiros `1x/2x/3x` — Zero Mixels)
 * com o renderizador pedido por `import()` ao chegar perto da tela ou na primeira rajada (G10)
 * e varredura finita controlada pelo relógio compartilhado `relogio.ts` (0 `rAF` ocioso / G7 / X4).
 */
export function HologramaRam({ letra, modo, animando, movimento }: PropsHologramaRam) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const estadoRef = useRef({ letra, modo, animando, movimento })
  const redesenharRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    estadoRef.current = { letra, modo, animando, movimento }
    redesenharRef.current?.()
  }, [letra, modo, animando, movimento])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    let montado = true
    let ctx: CanvasRenderingContext2D | null = null
    let paleta: PaletaPixel | null = null
    let quadro: QuadroDual | null = null
    let imgData: ImageData | null = null
    let desenharFn: FnDesenharHolograma | null = null
    let carregando = false
    let pronto = false
    let inicioRajadaMs = 0
    let tarefa: ControleTarefaRelogio | null = null

    const pintar = (varredura?: number, tempoMs = 0) => {
      if (!pronto || !ctx || !paleta || !quadro || !imgData || !desenharFn) return
      const atual = estadoRef.current
      desenharFn(quadro, paleta, {
        letra: atual.letra,
        modo: atual.modo,
        varredura,
        intensidade: varredura !== undefined ? 1 : 0.86,
        tempoMs,
      })
      descarregarQuadro(quadro, imgData.data)
      ctx.putImageData(imgData, 0, 0)
    }

    tarefa = registrarTarefaRelogio({
      intervaloMs: PASSO_QUADRO_MS,
      aoTique(agoraMs) {
        const atual = estadoRef.current
        if (!montado || !atual.animando || !atual.movimento || document.hidden) {
          tarefa?.pausar()
          if (montado && pronto) pintar(undefined, 0)
          return
        }
        if (inicioRajadaMs === 0) inicioRajadaMs = agoraMs
        const progresso = (Math.max(0, agoraMs - inicioRajadaMs) % CICLO_VARREDURA_MS) / CICLO_VARREDURA_MS
        pintar(progresso, agoraMs)
      },
    })

    const sincronizar = () => {
      if (!montado) return
      const atual = estadoRef.current
      if (!pronto) {
        if (atual.animando) garantirPronto()
        return
      }
      if (atual.animando && atual.movimento && !document.hidden) {
        inicioRajadaMs = performance.now()
        pintar(0, inicioRajadaMs)
        tarefa?.retomar(true)
      } else {
        tarefa?.pausar()
        pintar(undefined, 0)
      }
    }

    const garantirPronto = () => {
      if (!montado || pronto || carregando) return
      carregando = true
      void import('./holograma').then(
        (mod) => {
          carregando = false
          if (!montado) return
          ctx = canvas.getContext('2d')
          if (!ctx) return
          desenharFn = mod.desenharHologramaRam
          paleta = lerPaletaPixel(document.documentElement)
          quadro = criarQuadro(LARGURA_HOLOGRAMA, ALTURA_HOLOGRAMA)
          imgData = ctx.createImageData(quadro.w, quadro.h)
          if (canvas.width !== quadro.w) canvas.width = quadro.w
          if (canvas.height !== quadro.h) canvas.height = quadro.h
          pronto = true
          sincronizar()
        },
        (erro: unknown) => {
          carregando = false
          console.error(erro)
        },
      )
    }

    redesenharRef.current = sincronizar

    let observadorProximidade: IntersectionObserver | null = null
    if (typeof IntersectionObserver !== 'undefined') {
      observadorProximidade = new IntersectionObserver(
        (entradas) => {
          if (entradas.some((e) => e.isIntersecting)) {
            observadorProximidade?.disconnect()
            garantirPronto()
          }
        },
        { rootMargin: '160px 0px' },
      )
      observadorProximidade.observe(canvas)
    } else {
      garantirPronto()
    }

    const aoVisibilidade = () => sincronizar()
    document.addEventListener('visibilitychange', aoVisibilidade)

    return () => {
      montado = false
      redesenharRef.current = null
      tarefa?.destruir()
      tarefa = null
      observadorProximidade?.disconnect()
      document.removeEventListener('visibilitychange', aoVisibilidade)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="sinapse-ram-holograma"
      width={LARGURA_HOLOGRAMA}
      height={ALTURA_HOLOGRAMA}
      data-letra={letra}
      data-modo={modo}
      aria-hidden="true"
    />
  )
}
