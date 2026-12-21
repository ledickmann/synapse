'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { criarQuadro, descarregarQuadro } from './pixel/buffer'
import { ALTURA_CORTINA, desenharCortinaAbertura, DURACAO_CORTINA_MS, LARGURA_CORTINA } from './pixel/cortina'
import { lerPaletaPixel } from './pixel/paleta'

const PASSO_QUADRO_MS = 28
/** Escala inteira isotrópica da cortina (`3 * U = 6 px` CSS): elimina distorção 3:1 e reduz 4,6x pixels no mobile. */
const ESCALA_CORTINA = 6

/** Propriedades da abertura animada (cortina em losangos 32-bit + fallback CSS sem JS vindo do servidor). */
export type PropsCarregamento = {
  readonly ativo: boolean
  readonly sequenciaReplay: number
  readonly fallbackBoot?: ReactNode
}

/**
 * Abertura em duas camadas complementares:
 * - Sem JS (`ativo === false` no SSR): exibe `fallbackBoot` pré-renderizado no servidor em `app/page.tsx`
 *   (mantém `Mascote.tsx` fora do bundle JS do cliente — G10) e oculto sob movimento reduzido (G7/X4).
 * - Com JS no modo normal (`ativo === true`): projeta a cortina Canvas 2D dual-buffer em escala `6x`
 *   isotrópica (≤ 400 ms, preservando LCP em G8/G23), encerra o `rAF` e desmonta ao concluir.
 */
export function Carregamento({ ativo, sequenciaReplay, fallbackBoot }: PropsCarregamento) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [concluidaSeq, setConcluidaSeq] = useState(-1)
  const mostrarCortina = ativo && concluidaSeq !== sequenciaReplay

  useEffect(() => {
    if (!mostrarCortina) return
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const paleta = lerPaletaPixel(document.documentElement)
    const vw =
      typeof window !== 'undefined' && window.innerWidth >= 16 ? window.innerWidth : LARGURA_CORTINA * ESCALA_CORTINA
    const vh =
      typeof window !== 'undefined' && window.innerHeight >= 16 ? window.innerHeight : ALTURA_CORTINA * ESCALA_CORTINA
    const w = Math.max(16, Math.ceil(vw / ESCALA_CORTINA))
    const h = Math.max(16, Math.ceil(vh / ESCALA_CORTINA))

    const quadro = criarQuadro(w, h)
    const imgData = ctx.createImageData(quadro.w, quadro.h)
    canvas.width = quadro.w
    canvas.height = quadro.h
    canvas.style.width = `${quadro.w * ESCALA_CORTINA}px`
    canvas.style.height = `${quadro.h * ESCALA_CORTINA}px`

    let inicioMs = 0
    const semente = (sequenciaReplay + 1) * 7919
    let ultimoDesenho = 0
    let rafId = 0
    let encerrado = false

    function pintar(progresso: number) {
      if (!ctx) return
      desenharCortinaAbertura(quadro, progresso, paleta, semente)
      descarregarQuadro(quadro, imgData.data)
      ctx.putImageData(imgData, 0, 0)
    }

    function tique(agora: number) {
      rafId = 0
      if (encerrado) return
      if (inicioMs === 0) inicioMs = agora
      const decorrido = Math.max(0, agora - inicioMs)
      const p = decorrido / DURACAO_CORTINA_MS

      if (document.hidden || p >= 1) {
        ctx?.clearRect(0, 0, quadro.w, quadro.h)
        encerrado = true
        setConcluidaSeq(sequenciaReplay)
        return
      }

      if (ultimoDesenho === 0 || agora - ultimoDesenho >= PASSO_QUADRO_MS) {
        ultimoDesenho = agora
        pintar(p)
      }
      rafId = requestAnimationFrame(tique)
    }

    pintar(0)
    rafId = requestAnimationFrame(tique)

    return () => {
      encerrado = true
      if (rafId !== 0) cancelAnimationFrame(rafId)
    }
  }, [mostrarCortina, sequenciaReplay])

  if (ativo) {
    if (!mostrarCortina) return null
    return (
      <canvas
        ref={ref}
        className="sinapse-boot-canvas"
        width={LARGURA_CORTINA}
        height={ALTURA_CORTINA}
        data-cortina-seq={sequenciaReplay}
        aria-hidden="true"
      />
    )
  }

  return <>{fallbackBoot ?? null}</>
}
