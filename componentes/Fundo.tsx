'use client'

import { useEffect, useRef } from 'react'
import { comporFaiscasNebulosa, gerarNebulosaBase, type FaiscaNebulosa } from './pixel/nebulosa'
import { lerPaletaPixel, type PaletaPixel, type Rgb } from './pixel/paleta'
import { gerarChuvaSinapsesSecao } from './pixel/passagens'
import { registrarTarefaRelogio, type ControleTarefaRelogio } from './pixel/relogio'

// Fundo 32-bit: a nebulosa de Carina em grade inteira exata (10 px CSS por célula lógica, Zero Mixels),
// com céu ditherizado, estrelas de cruz cristalina, crista retroiluminada e sinapses com decaimento em anel.
// INTERVALO_MS > VIDA_MS garante que o relógio compartilhado durma completamente entre rajadas espontâneas.

const CELULA = 10
const VIDA_MS = 920
const INTERVALO_MS = 1250
const PASSO_QUADRO_MS = 66

/**
 * Fundo 32-bit da nebulosa de Carina em pixels com sinapses em anel (Canvas 2D).
 * Não monta em movimento reduzido (G7/X4), trava a escala em 10x inteiros exatos,
 * usa o relógio compartilhado apenas enquanto há faíscas ativas, reage à troca de seção
 * com chuva curta de sinapses (`P-04=A`) sem repintar `gerarNebulosaBase` e respeita G15.
 */
export function Fundo({ ativo, secaoAtiva = 'topo' }: { readonly ativo: boolean; readonly secaoAtiva?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const dispararChuvaRef = useRef<((secao: string) => void) | null>(null)
  const secaoAnteriorRef = useRef(secaoAtiva)

  useEffect(() => {
    if (secaoAtiva === secaoAnteriorRef.current) return
    secaoAnteriorRef.current = secaoAtiva
    if (ativo) {
      dispararChuvaRef.current?.(secaoAtiva)
    }
  }, [ativo, secaoAtiva])

  useEffect(() => {
    const canvas = ref.current
    if (!ativo || !canvas) return

    let ctx: CanvasRenderingContext2D | null = null
    let paleta: PaletaPixel | null = null
    let montado = true
    let colunas = 0
    let linhas = 0
    let basePixels: Uint8ClampedArray | null = null
    let imgData: ImageData | null = null
    let faiscas: FaiscaNebulosa[] = []
    let resizeRaf = 0
    let intervalo = 0
    let ultimo = 0
    let idleId: number | null = null
    let fallbackTimer = 0
    let tarefa: ControleTarefaRelogio | null = null
    let tarefaAtiva = false

    function desenhar() {
      if (!basePixels || !imgData || !ctx || !paleta) return
      comporFaiscasNebulosa(imgData.data, basePixels, colunas, linhas, faiscas, paleta.estrela)
      ctx.putImageData(imgData, 0, 0)
    }

    function medir() {
      if (!montado || !canvas) return
      const larguraJanela = window.innerWidth
      const alturaJanela = window.innerHeight
      if (larguraJanela < 16 || alturaJanela < 16) return
      if (ctx === null) ctx = canvas.getContext('2d')
      if (!ctx) return
      if (paleta === null) paleta = lerPaletaPixel(document.documentElement)

      // Math.ceil + dimensões CSS exatas `colunas * CELULA` garantem 10x inteiros sem mixels em viewports ímpares.
      colunas = Math.max(1, Math.ceil(larguraJanela / CELULA))
      linhas = Math.max(1, Math.ceil(alturaJanela / CELULA))
      canvas.width = colunas
      canvas.height = linhas
      canvas.style.width = `${colunas * CELULA}px`
      canvas.style.height = `${linhas * CELULA}px`
      basePixels = gerarNebulosaBase(colunas, linhas, paleta)
      imgData = ctx.createImageData(colunas, linhas)
      desenhar()
    }

    tarefa = registrarTarefaRelogio({
      intervaloMs: PASSO_QUADRO_MS,
      aoTique(agora) {
        if (!montado || document.hidden) {
          tarefaAtiva = false
          tarefa?.pausar()
          return
        }
        const dt = ultimo > 0 ? Math.min(120, Math.max(16, agora - ultimo)) : PASSO_QUADRO_MS
        ultimo = agora
        for (const f of faiscas) f.vida -= dt / VIDA_MS
        faiscas = faiscas.filter((f) => f.vida > 0)
        desenhar()
        if (faiscas.length === 0) {
          ultimo = 0
          tarefaAtiva = false
          tarefa?.pausar()
        }
      },
    })

    function acordar() {
      if (!document.hidden && faiscas.length > 0 && !tarefaAtiva) {
        tarefaAtiva = true
        if (ultimo === 0) ultimo = performance.now()
        tarefa?.retomar(true)
      }
    }

    function acender(c: number, l: number, cor: Rgb) {
      if (c < 0 || l < 0 || c >= colunas || l >= linhas) return
      const existente = faiscas.find((f) => f.c === c && f.l === l)
      if (existente) existente.vida = 1
      else faiscas.push({ c, l, vida: 1, cor })
      acordar()
    }

    dispararChuvaRef.current = (secao: string) => {
      if (!montado || document.hidden || colunas <= 0 || linhas <= 0 || !paleta) return
      const chuva = gerarChuvaSinapsesSecao(colunas, linhas, secao, paleta)
      for (const nova of chuva) {
        const existente = faiscas.find((f) => f.c === nova.c && f.l === nova.l)
        if (existente) existente.vida = Math.max(existente.vida, nova.vida)
        else faiscas.push({ c: nova.c, l: nova.l, vida: nova.vida, cor: nova.cor })
      }
      acordar()
    }

    function iniciar() {
      if (!montado) return
      medir()
      if (intervalo === 0) {
        intervalo = window.setInterval(() => {
          if (document.hidden || colunas <= 0 || linhas <= 0 || !paleta) return
          const c = Math.floor(Math.random() * colunas)
          const l = Math.floor(Math.random() * linhas)
          const sorteio = Math.random()
          acender(c, l, sorteio < 0.5 ? paleta.azul : sorteio < 0.8 ? paleta.dourado : paleta.rosa)
          if (Math.random() < 0.5) acender(c + (Math.random() < 0.5 ? 1 : -1), l, paleta.azul)
        }, INTERVALO_MS)
      }
    }

    let ultimaCelula = ''
    const aoMover = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || colunas <= 0 || linhas <= 0 || !paleta) return
      const c = Math.floor(e.clientX / CELULA)
      const l = Math.floor(e.clientY / CELULA)
      const chave = `${c}:${l}`
      if (chave === ultimaCelula) return
      ultimaCelula = chave
      acender(c, l, paleta.acento)
    }
    const aoTocar = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return
      if (colunas <= 0 || linhas <= 0 || !paleta) return
      const c = Math.floor(e.clientX / CELULA)
      const l = Math.floor(e.clientY / CELULA)
      acender(c, l, paleta.dourado)
    }
    const aoRedimensionar = () => {
      if (colunas <= 0 || resizeRaf !== 0) return
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = 0
        medir()
      })
    }
    const aoVisibilidade = () => {
      if (document.hidden) {
        tarefaAtiva = false
        tarefa?.pausar()
      } else if (faiscas.length > 0 && !tarefaAtiva) {
        tarefaAtiva = true
        ultimo = performance.now()
        tarefa?.retomar(true)
      }
    }

    if (typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(iniciar, { timeout: 600 })
    } else {
      fallbackTimer = window.setTimeout(iniciar, 450)
    }

    window.addEventListener('resize', aoRedimensionar, { passive: true })
    window.addEventListener('pointermove', aoMover, { passive: true })
    window.addEventListener('pointerdown', aoTocar, { passive: true })
    document.addEventListener('visibilitychange', aoVisibilidade)
    return () => {
      montado = false
      dispararChuvaRef.current = null
      if (idleId !== null && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId)
      }
      if (fallbackTimer !== 0) window.clearTimeout(fallbackTimer)
      if (intervalo !== 0) window.clearInterval(intervalo)
      if (resizeRaf !== 0) cancelAnimationFrame(resizeRaf)
      window.removeEventListener('resize', aoRedimensionar)
      window.removeEventListener('pointermove', aoMover)
      window.removeEventListener('pointerdown', aoTocar)
      document.removeEventListener('visibilitychange', aoVisibilidade)
      tarefa?.destruir()
      tarefa = null
    }
  }, [ativo])

  if (!ativo) return null
  return <canvas ref={ref} className="sinapse-fundo" aria-hidden="true" />
}
