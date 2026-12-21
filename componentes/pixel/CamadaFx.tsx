'use client'

import { useEffect, useRef } from 'react'
import { criarQuadro, descarregarRegiao, limparRegiao, type QuadroDual } from './buffer'
import {
  calcularCaixaSujaFx,
  criarInstanciaFx,
  desenharInstanciaFx,
  unirCaixasSujas,
  type CaixaSujaFx,
  type InstanciaFx,
} from './efeitos'
import { assinarFx, type EventoFx } from './fx'
import { lerPaletaPixel, type PaletaPixel } from './paleta'
import { registrarTarefaRelogio, type ControleTarefaRelogio } from './relogio'

// Resolução lógica 32-bit travada exatamente em U = 2 px CSS (Zero Mixels),
// com limpeza e upload via dirty-rect para reduzir 95-99% do trabalho de CPU/memória por quadro.
const ESCALA_FX = 2
const MAX_EFEITOS = 24
const PASSO_MS = 32

/**
 * Camada fixa global 32-bit dos 8 PixelFX semânticos + brasas do Hero sobre Canvas 2D dual-buffer.
 * - Retorna `null` quando `ativo === false` (SSR e movimento reduzido -> 0% diff no G7/X4).
 * - Usa o relógio compartilhado `relogio.ts` estritamente sob demanda e encerra ao zerar a fila.
 * - Escuta `focusin` em `document` para acionar a mira em elementos `:focus-visible` fora de `<header>`.
 */
export function CamadaFx({ ativo }: { readonly ativo: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!ativo || !canvas) return

    let ctx: CanvasRenderingContext2D | null = null
    let paleta: PaletaPixel | null = null
    let quadroDual: QuadroDual | null = null
    let imgData: ImageData | null = null
    let fila: InstanciaFx[] = []
    let sequencia = 0
    let resizeRaf = 0
    let caixaAnterior: CaixaSujaFx | null = null
    let tarefa: ControleTarefaRelogio | null = null

    function medir() {
      if (!canvas) return
      const larguraJanela = window.innerWidth
      const alturaJanela = window.innerHeight
      if (larguraJanela < 16 || alturaJanela < 16) {
        quadroDual = null
        imgData = null
        caixaAnterior = null
        return
      }
      if (ctx === null) ctx = canvas.getContext('2d')
      if (!ctx) return
      if (paleta === null) paleta = lerPaletaPixel(document.documentElement)
      const w = Math.max(1, Math.ceil(larguraJanela / ESCALA_FX))
      const h = Math.max(1, Math.ceil(alturaJanela / ESCALA_FX))
      canvas.style.width = `${w * ESCALA_FX}px`
      canvas.style.height = `${h * ESCALA_FX}px`
      if (quadroDual !== null && quadroDual.w === w && quadroDual.h === h && imgData !== null) return
      canvas.width = w
      canvas.height = h
      quadroDual = criarQuadro(w, h)
      imgData = ctx.createImageData(w, h)
      caixaAnterior = null
      ctx.clearRect(0, 0, w, h)
    }

    function agendarResize() {
      if (quadroDual === null || resizeRaf !== 0) return
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = 0
        medir()
      })
    }

    function limparCanvasCompleto() {
      if (quadroDual && ctx) {
        if (caixaAnterior !== null) {
          limparRegiao(quadroDual, caixaAnterior.x, caixaAnterior.y, caixaAnterior.w, caixaAnterior.h)
          ctx.clearRect(caixaAnterior.x, caixaAnterior.y, caixaAnterior.w, caixaAnterior.h)
        } else {
          ctx.clearRect(0, 0, quadroDual.w, quadroDual.h)
        }
      }
      caixaAnterior = null
    }

    tarefa = registrarTarefaRelogio({
      intervaloMs: PASSO_MS,
      aoTique(agora) {
        if (document.hidden || !quadroDual || !imgData || !ctx || !paleta) {
          fila = []
          limparCanvasCompleto()
          tarefa?.pausar()
          return
        }

        let caixaAtual: CaixaSujaFx | null = null
        for (const inst of fila) {
          const c = calcularCaixaSujaFx(inst.evento, ESCALA_FX, quadroDual.w, quadroDual.h)
          caixaAtual = unirCaixasSujas(caixaAtual, c)
        }

        const caixaTotal = unirCaixasSujas(caixaAnterior, caixaAtual)
        if (caixaTotal !== null) {
          limparRegiao(quadroDual, caixaTotal.x, caixaTotal.y, caixaTotal.w, caixaTotal.h)
        }

        const restantes: InstanciaFx[] = []
        for (const inst of fila) {
          // Alinha o relógio caso o timestamp VSync preceda `performance.now()` em 1-8 ms (evita perder o 1º quadro).
          const tempoAlinhado = agora < inst.inicioMs ? inst.inicioMs : agora
          if (desenharInstanciaFx(quadroDual, inst, tempoAlinhado, ESCALA_FX, paleta)) {
            restantes.push(inst)
          }
        }
        fila = restantes

        if (fila.length === 0) {
          if (caixaTotal !== null) {
            ctx.clearRect(caixaTotal.x, caixaTotal.y, caixaTotal.w, caixaTotal.h)
          }
          caixaAnterior = null
          tarefa?.pausar()
          return
        }

        if (caixaTotal !== null) {
          descarregarRegiao(quadroDual, imgData.data, caixaTotal.x, caixaTotal.y, caixaTotal.w, caixaTotal.h)
          ctx.putImageData(imgData, 0, 0, caixaTotal.x, caixaTotal.y, caixaTotal.w, caixaTotal.h)
        }
        caixaAnterior = caixaAtual
      },
    })

    function enfileirar(evento: EventoFx) {
      if (document.hidden) return
      if (!quadroDual) medir()
      if (!quadroDual) return
      if (evento.tipo === 'mira') {
        fila = fila.filter((item) => item.evento.tipo !== 'mira')
      }
      const inst = criarInstanciaFx(evento, performance.now(), ++sequencia)
      if (fila.length >= MAX_EFEITOS) fila.shift()
      fila.push(inst)
      tarefa?.retomar(true)
    }

    const aoFocar = (e: FocusEvent) => {
      const alvo = e.target
      if (!(alvo instanceof HTMLElement)) return
      if (!alvo.matches(':focus-visible')) return
      // Dentro do cabeçalho fixo o contorno sólido de 3 px já é suficiente e evita cantoneiras vazando sobre o Hero.
      if (alvo.closest('header') !== null) return
      const r = alvo.getBoundingClientRect()
      if (r.width <= 0 || r.height <= 0) return
      enfileirar({
        tipo: 'mira',
        rect: { left: r.left, top: r.top, width: r.width, height: r.height },
        cor: 'dourado',
      })
    }

    const aoVisibilidade = () => {
      if (document.hidden) {
        tarefa?.pausar()
        fila = []
        limparCanvasCompleto()
      }
    }

    const desassinarFx = assinarFx(enfileirar)
    window.addEventListener('resize', agendarResize, { passive: true })
    document.addEventListener('focusin', aoFocar)
    document.addEventListener('visibilitychange', aoVisibilidade)

    return () => {
      desassinarFx()
      window.removeEventListener('resize', agendarResize)
      document.removeEventListener('focusin', aoFocar)
      document.removeEventListener('visibilitychange', aoVisibilidade)
      if (resizeRaf !== 0) cancelAnimationFrame(resizeRaf)
      tarefa?.destruir()
      tarefa = null
      fila = []
      caixaAnterior = null
    }
  }, [ativo])

  if (!ativo) return null
  return <canvas ref={ref} className="sinapse-fx" aria-hidden="true" />
}
