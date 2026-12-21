'use client'

import { useEffect, useRef } from 'react'
import type { Servico } from '@/lib/oferta'
import { criarQuadro, descarregarQuadro, type QuadroDual } from '../pixel/buffer'
import { lerPaletaPixel, type PaletaPixel } from '../pixel/paleta'
import { registrarTarefaRelogio, type ControleTarefaRelogio } from '../pixel/relogio'
import {
  ALTURA_ESCADA,
  desenharTrilhosEscadaJaco,
  DURACAO_ESCADA_MS,
  LARGURA_ESCADA,
  POSICOES_TRILHOS_PADRAO,
  type PosicoesTrilhos,
} from './escada'
import { SERVICOS_ORDEM } from './modelo'

const BREAKPOINT_CARTOES_PX = 900
const ESCALA_ESCADA = 2
/** Cadência alinhada à semente do arco (`45 ms`), evitando rasterização ociosa em telas 60-120 Hz. */
const PASSO_ESCADA_MS = 45

type MedidasEscada = {
  readonly wLogico: number | null
  readonly hLogico: number | null
  readonly posicoes: PosicoesTrilhos
}

/** Lê todas as geometrias do contêiner e dos cartões numa única fase antes de qualquer escrita DOM. */
function lerMedidasEscada(container: HTMLElement, grade: HTMLDivElement | null): MedidasEscada {
  const caixa = container.getBoundingClientRect()
  const wLogico =
    caixa.width > 0 && caixa.height > 0 ? Math.max(120, Math.min(720, Math.ceil(caixa.width / ESCALA_ESCADA))) : null
  const hLogico =
    caixa.width > 0 && caixa.height > 0 ? Math.max(12, Math.min(44, Math.round(caixa.height / ESCALA_ESCADA))) : null

  if (
    typeof window === 'undefined' ||
    window.innerWidth < BREAKPOINT_CARTOES_PX ||
    grade === null ||
    caixa.width <= 0 ||
    wLogico === null
  ) {
    return { wLogico, hLogico, posicoes: POSICOES_TRILHOS_PADRAO }
  }

  const larguraRealCss = wLogico * ESCALA_ESCADA
  const fracoes: number[] = []
  for (const id of SERVICOS_ORDEM) {
    const el = grade.querySelector<HTMLElement>(`.sinapse-servico[data-servico="${id}"]`)
    if (el === null) return { wLogico, hLogico, posicoes: POSICOES_TRILHOS_PADRAO }
    const r = el.getBoundingClientRect()
    const fracao = (r.left + r.width / 2 - caixa.left) / larguraRealCss
    if (!Number.isFinite(fracao)) return { wLogico, hLogico, posicoes: POSICOES_TRILHOS_PADRAO }
    fracoes.push(Math.min(0.92, Math.max(0.08, fracao)))
  }
  const f0 = fracoes[0]
  const f1 = fracoes[1]
  const f2 = fracoes[2]
  if (f0 === undefined || f1 === undefined || f2 === undefined) {
    return { wLogico, hLogico, posicoes: POSICOES_TRILHOS_PADRAO }
  }
  return { wLogico, hLogico, posicoes: [f0, f1, f2] }
}

/**
 * Canvas 2D dual-buffer 32-bit em escala travada `2x` (`U = 2 px`, Zero Mixels) ligando a moldura da
 * rede neural aos 3 cartões de serviço com rajada finita (~1,4 s) de Escada de Jacó em `relogio.ts`.
 */
export function TrilhosEscadaJaco({
  ativo,
  vencedora,
  disparoId,
  gradeRef,
}: {
  readonly ativo: boolean
  readonly vencedora: Servico
  readonly disparoId: number
  readonly gradeRef: React.RefObject<HTMLDivElement | null>
}) {
  const envoltorioRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const posicoesRef = useRef<PosicoesTrilhos>(POSICOES_TRILHOS_PADRAO)
  const vencedoraRef = useRef<Servico>(vencedora)
  const desenharEstaticoRef = useRef<(() => void) | null>(null)
  const iniciarRajadaRef = useRef<(() => void) | null>(null)
  const ultimoDisparoRef = useRef(0)

  useEffect(() => {
    vencedoraRef.current = vencedora
  }, [vencedora])

  useEffect(() => {
    const envoltorio = envoltorioRef.current
    const canvas = canvasRef.current
    if (!envoltorio || !canvas) return

    let ctx: CanvasRenderingContext2D | null = null
    let paleta: PaletaPixel | null = null
    let quadro: QuadroDual | null = null
    let imgData: ImageData | null = null
    let observadorResize: ResizeObserver | null = null
    let montado = true
    let pronto = false
    let resizeRaf = 0
    let inicioRajada = 0
    let rajadaAtiva = false
    let tarefa: ControleTarefaRelogio | null = null

    const pintar = (progressoArco: number | null, agora: number) => {
      if (!ctx || !paleta || !quadro || !imgData) return
      desenharTrilhosEscadaJaco(quadro, paleta, {
        vencedora: vencedoraRef.current,
        progressoArco,
        tempoMs: agora,
        posicoes: posicoesRef.current,
      })
      descarregarQuadro(quadro, imgData.data)
      ctx.putImageData(imgData, 0, 0)
    }

    const pararRajada = () => {
      rajadaAtiva = false
      tarefa?.pausar()
    }

    tarefa = registrarTarefaRelogio({
      intervaloMs: PASSO_ESCADA_MS,
      aoTique(agora) {
        if (!montado || !rajadaAtiva || document.hidden) {
          pararRajada()
          if (montado) pintar(null, agora)
          return
        }
        if (inicioRajada === 0) inicioRajada = agora
        const progresso = Math.max(0, (agora - inicioRajada) / DURACAO_ESCADA_MS)
        if (progresso >= 1) {
          pararRajada()
          pintar(null, agora)
          return
        }
        pintar(progresso, agora)
      },
    })

    const atualizarPosicoes = () => {
      if (!montado || !ctx) return
      const { wLogico, hLogico, posicoes } = lerMedidasEscada(envoltorio, gradeRef.current)
      posicoesRef.current = posicoes

      const alvoW = wLogico ?? LARGURA_ESCADA
      const alvoH = hLogico ?? ALTURA_ESCADA
      canvas.style.width = `${alvoW * ESCALA_ESCADA}px`
      canvas.style.height = `${alvoH * ESCALA_ESCADA}px`
      if (quadro === null || imgData === null || quadro.w !== alvoW || quadro.h !== alvoH) {
        quadro = criarQuadro(alvoW, alvoH)
        imgData = ctx.createImageData(quadro.w, quadro.h)
        if (canvas.width !== quadro.w) canvas.width = quadro.w
        if (canvas.height !== quadro.h) canvas.height = quadro.h
      }

      if (!rajadaAtiva) pintar(null, performance.now())
    }

    const agendarMedir = () => {
      if (!montado || !pronto || resizeRaf !== 0) return
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = 0
        atualizarPosicoes()
      })
    }

    const garantirPronto = (): boolean => {
      if (!montado) return false
      if (pronto) return true
      ctx = canvas.getContext('2d')
      if (!ctx) return false
      pronto = true
      paleta = lerPaletaPixel(document.documentElement)

      if (typeof ResizeObserver !== 'undefined') {
        observadorResize = new ResizeObserver(agendarMedir)
        observadorResize.observe(envoltorio)
        if (gradeRef.current !== null) observadorResize.observe(gradeRef.current)
      }

      atualizarPosicoes()
      return true
    }

    desenharEstaticoRef.current = () => {
      pararRajada()
      if (montado && pronto) pintar(null, performance.now())
    }

    iniciarRajadaRef.current = () => {
      if (!montado || !garantirPronto()) return
      if (!ativo || document.hidden) {
        pararRajada()
        pintar(null, performance.now())
        return
      }
      pararRajada()
      inicioRajada = 0
      rajadaAtiva = true
      pintar(0, performance.now())
      tarefa?.retomar(true)
    }

    // Sincroniza dimensões lógicas/CSS em 2x inteiros já na montagem (sem alocar QuadroDual antes de entrar na tela).
    const medidasIniciais = lerMedidasEscada(envoltorio, gradeRef.current)
    const initW = medidasIniciais.wLogico ?? LARGURA_ESCADA
    const initH = medidasIniciais.hLogico ?? ALTURA_ESCADA
    canvas.width = initW
    canvas.height = initH
    canvas.style.width = `${initW * ESCALA_ESCADA}px`
    canvas.style.height = `${initH * ESCALA_ESCADA}px`

    let observadorProximidade: IntersectionObserver | null = null
    if (typeof IntersectionObserver !== 'undefined') {
      observadorProximidade = new IntersectionObserver(
        (entradas) => {
          if (entradas.some((e) => e.isIntersecting)) {
            observadorProximidade?.disconnect()
            garantirPronto()
          }
        },
        { rootMargin: '240px 0px' },
      )
      observadorProximidade.observe(envoltorio)
    } else {
      garantirPronto()
    }

    const aoVisibilidade = () => {
      if (document.hidden) {
        pararRajada()
      } else if (montado && pronto) {
        pintar(null, performance.now())
      }
    }
    document.addEventListener('visibilitychange', aoVisibilidade)

    return () => {
      montado = false
      desenharEstaticoRef.current = null
      iniciarRajadaRef.current = null
      tarefa?.destruir()
      tarefa = null
      if (resizeRaf !== 0) cancelAnimationFrame(resizeRaf)
      observadorProximidade?.disconnect()
      observadorResize?.disconnect()
      document.removeEventListener('visibilitychange', aoVisibilidade)
    }
  }, [ativo, gradeRef])

  useEffect(() => {
    if (disparoId > 0 && disparoId !== ultimoDisparoRef.current) {
      ultimoDisparoRef.current = disparoId
      iniciarRajadaRef.current?.()
    } else {
      desenharEstaticoRef.current?.()
    }
  }, [vencedora, disparoId])

  return (
    <div ref={envoltorioRef} className="sinapse-trilhos-jaco-caixa" aria-hidden="true">
      <canvas
        ref={canvasRef}
        className="sinapse-trilhos-jaco"
        width={LARGURA_ESCADA}
        height={ALTURA_ESCADA}
        data-vencedora={vencedora}
        aria-hidden="true"
      />
    </div>
  )
}
