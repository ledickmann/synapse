'use client'

import { useEffect, useRef, type RefObject } from 'react'
import { criarQuadro, descarregarQuadro, type QuadroDual } from './buffer'
import type { CorFendaPrisma, EstadoFendaPrisma } from './fenda'
import { lerPaletaPixel } from './paleta'
import { registrarTarefaRelogio, type ControleTarefaRelogio } from './relogio'
import { easeInOutQuad } from './tempo'

const PASSO_QUADRO_MS = 33
const DURACAO_VARREDURA_FOCO_MS = 950
/** Escala inteira `2 * U = 4 px` CSS para cobrir a prévia 4:3 sem mixels e com ~40% menos pixels no desktop. */
const ESCALA_FENDA = 4
const LARGURA_PADRAO = 96
const ALTURA_PADRAO = 72

type FnDesenharFenda = (
  quadro: QuadroDual,
  paleta: ReturnType<typeof lerPaletaPixel>,
  estado: EstadoFendaPrisma,
) => void

/** Coordenada normalizada (`0..1`) do ponteiro sobre a prévia 4:3 do cartão. */
export type PonteiroFenda = {
  readonly x: number
  readonly y: number
}

/** Propriedades da camada transparente de Fenda de Prisma 32-bit sobre cada trabalho. */
export type PropsFendaPrisma = {
  readonly cor: CorFendaPrisma
  readonly ativo: boolean
  readonly movimento: boolean
  readonly ponteiroRef: RefObject<PonteiroFenda | null>
}

/**
 * Camada Canvas 2D dual-buffer 32-bit em escala travada `4x` (composição `source-over` normal,
 * `pointer-events: none`, `aria-hidden="true"`), com o desenho pedido por `import()` só no hover ou no foco,
 * preservando o orçamento inicial de JS (G10) e reutilizando buffers via `useRef`.
 */
export function FendaPrisma({ cor, ativo, movimento, ponteiroRef }: PropsFendaPrisma) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const desenhouRef = useRef(false)
  const quadroRef = useRef<QuadroDual | null>(null)
  const imgDataRef = useRef<ImageData | null>(null)
  const desenharFnRef = useRef<FnDesenharFenda | null>(null)

  // Mantém a escala inteira `4x` sincronizada com a caixa `.sinapse-trabalho-imagem` (Zero Mixels).
  useEffect(() => {
    const canvas = canvasRef.current
    const pai = canvas?.parentElement
    if (!canvas || !pai) return

    const sincronizarDimensoes = () => {
      const r = pai.getBoundingClientRect()
      if (r.width < 16 || r.height < 12) return
      const w = Math.max(16, Math.ceil(r.width / ESCALA_FENDA))
      const h = Math.max(12, Math.ceil(r.height / ESCALA_FENDA))
      canvas.style.width = `${w * ESCALA_FENDA}px`
      canvas.style.height = `${h * ESCALA_FENDA}px`
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
        quadroRef.current = null
        imgDataRef.current = null
      }
    }

    sincronizarDimensoes()
    if (typeof ResizeObserver === 'undefined') return
    const obs = new ResizeObserver(sincronizarDimensoes)
    obs.observe(pai)
    return () => obs.disconnect()
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    if (!ativo || !movimento) {
      if (desenhouRef.current) {
        const ctxLimpar = canvas.getContext('2d')
        ctxLimpar?.clearRect(0, 0, canvas.width, canvas.height)
        desenhouRef.current = false
      }
      return
    }

    let cancelado = false
    let tarefa: ControleTarefaRelogio | null = null
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const paleta = lerPaletaPixel(document.documentElement)
    const limpar = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      desenhouRef.current = false
    }

    const iniciar = (desenharFendaPrisma: FnDesenharFenda) => {
      if (cancelado) return
      const w = Math.max(16, canvas.width)
      const h = Math.max(12, canvas.height)
      if (quadroRef.current === null || quadroRef.current.w !== w || quadroRef.current.h !== h) {
        quadroRef.current = criarQuadro(w, h)
        imgDataRef.current = ctx.createImageData(w, h)
      }

      let inicioMs = 0
      let modoPonteiro = ponteiroRef.current !== null
      let atualX = ponteiroRef.current ? ponteiroRef.current.x : -0.18
      let atualY = ponteiroRef.current ? ponteiroRef.current.y : 0.48
      let intensidade = 0.25

      tarefa = registrarTarefaRelogio({
        intervaloMs: PASSO_QUADRO_MS,
        aoTique(agoraMs) {
          if (cancelado || document.hidden) {
            limpar()
            tarefa?.pausar()
            return
          }
          if (inicioMs === 0) inicioMs = agoraMs

          const alvoPonteiro = ponteiroRef.current
          if (alvoPonteiro !== null) modoPonteiro = true

          if (modoPonteiro && alvoPonteiro !== null) {
            atualX += (alvoPonteiro.x - atualX) * 0.24
            atualY += (alvoPonteiro.y - atualY) * 0.24
            intensidade = Math.min(1, intensidade + 0.16)
          } else {
            const progresso = Math.min(1, Math.max(0, (agoraMs - inicioMs) / DURACAO_VARREDURA_FOCO_MS))
            if (progresso >= 1) {
              limpar()
              tarefa?.pausar()
              return
            }
            const curva = easeInOutQuad(progresso)
            atualX = -0.2 + curva * 1.4
            atualY = 0.52 - Math.sin(progresso * Math.PI) * 0.12
            intensidade = Math.sin(progresso * Math.PI)
          }

          const cw = Math.max(16, canvas.width)
          const ch = Math.max(12, canvas.height)
          if (quadroRef.current === null || quadroRef.current.w !== cw || quadroRef.current.h !== ch) {
            quadroRef.current = criarQuadro(cw, ch)
            imgDataRef.current = ctx.createImageData(cw, ch)
          }
          const q = quadroRef.current
          const img = imgDataRef.current
          if (!q || !img) return

          desenharFendaPrisma(q, paleta, {
            cor,
            progressoX: atualX,
            progressoY: atualY,
            intensidade,
            tempoMs: agoraMs,
          })
          descarregarQuadro(q, img.data)
          ctx.putImageData(img, 0, 0)
          desenhouRef.current = true
        },
      })
      tarefa.retomar(true)
    }

    if (desenharFnRef.current !== null) {
      iniciar(desenharFnRef.current)
    } else {
      void import('./fenda').then(
        (mod) => {
          desenharFnRef.current = mod.desenharFendaPrisma
          iniciar(mod.desenharFendaPrisma)
        },
        (erro: unknown) => console.error(erro),
      )
    }

    return () => {
      cancelado = true
      tarefa?.destruir()
      tarefa = null
      limpar()
    }
  }, [ativo, movimento, cor, ponteiroRef])

  return (
    <canvas
      ref={canvasRef}
      className="sinapse-trabalho-fenda"
      width={LARGURA_PADRAO}
      height={ALTURA_PADRAO}
      aria-hidden="true"
    />
  )
}
