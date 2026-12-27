'use client'

import { useEffect, useRef, useState } from 'react'
import { criarQuadro, descarregarQuadro } from './pixel/buffer'
import { ALTURA_CORTINA, desenharCortinaAbertura, DURACAO_CORTINA_MS, LARGURA_CORTINA } from './pixel/cortina'
import { lerPaletaPixel } from './pixel/paleta'

const PASSO_QUADRO_MS = 28
/** Escala inteira isotrópica da cortina (`3 * U = 6 px` CSS): elimina distorção 3:1 e reduz 4,6x pixels no mobile. */
const ESCALA_CORTINA = 6

/**
 * Passagem do play: uma cortina em losangos cobre a tela e se abre sobre a arte. Toca ao montar e a cada `sequencia`
 * nova ("Rever abertura"), para o `rAF` e desmonta o canvas ao terminar. Sem movimento, conta como já vista, para não
 * tocar sozinha se o aparelho deixar de pedir menos movimento (X4).
 */
export function Carregamento({ sequencia, movimento }: { readonly sequencia: number; readonly movimento: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [concluida, setConcluida] = useState(-1)
  const mostrar = movimento && concluida !== sequencia
  if (!movimento && concluida !== sequencia) setConcluida(sequencia)

  useEffect(() => {
    if (!mostrar) return
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const paleta = lerPaletaPixel(document.documentElement)
    const vw = window.innerWidth >= 16 ? window.innerWidth : LARGURA_CORTINA * ESCALA_CORTINA
    const vh = window.innerHeight >= 16 ? window.innerHeight : ALTURA_CORTINA * ESCALA_CORTINA
    const quadro = criarQuadro(
      Math.max(16, Math.ceil(vw / ESCALA_CORTINA)),
      Math.max(16, Math.ceil(vh / ESCALA_CORTINA)),
    )
    const imgData = ctx.createImageData(quadro.w, quadro.h)
    canvas.width = quadro.w
    canvas.height = quadro.h
    canvas.style.width = `${quadro.w * ESCALA_CORTINA}px`
    canvas.style.height = `${quadro.h * ESCALA_CORTINA}px`

    const semente = (sequencia + 1) * 7919
    let inicioMs = 0
    let ultimoDesenho = 0
    let rafId = 0

    const pintar = (progresso: number) => {
      desenharCortinaAbertura(quadro, progresso, paleta, semente)
      descarregarQuadro(quadro, imgData.data)
      ctx.putImageData(imgData, 0, 0)
    }

    const tique = (agora: number) => {
      if (inicioMs === 0) inicioMs = agora
      const p = Math.max(0, agora - inicioMs) / DURACAO_CORTINA_MS
      if (document.hidden || p >= 1) {
        setConcluida(sequencia)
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
    return () => cancelAnimationFrame(rafId)
  }, [mostrar, sequencia])

  if (!mostrar) return null
  return (
    <canvas
      ref={ref}
      className="sinapse-boot-canvas"
      width={LARGURA_CORTINA}
      height={ALTURA_CORTINA}
      data-cortina-seq={sequencia}
      aria-hidden="true"
    />
  )
}
