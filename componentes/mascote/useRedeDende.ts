'use client'

import { useCallback, useEffect, useRef, type RefObject } from 'react'
import type { CorTokenFx } from '../pixel/fx'
import { notificarReacaoDende, registrarDendeVisivel, type EcoRedeDende, type IdDende } from './rede'

/**
 * Conecta uma instância de `DendeCanvas` ao barramento `rede.ts` (D-01=A):
 * - Registra/remove automaticamente a visibilidade via `aoMudarVisibilidade` (reaproveitando o observer do canvas).
 * - Guarda o último `EcoRedeDende` recebido em `ecoRef` (zero re-render, zero rAF extra).
 * - Expõe `avisarRede(cor)` para notificar o próximo Dendê visível quando este mascote reage.
 */
export function useRedeDende(
  id: IdDende,
  movimento: boolean,
): {
  readonly ecoRef: RefObject<EcoRedeDende | null>
  readonly aoMudarVisibilidade: (visivel: boolean, canvas: HTMLCanvasElement | null) => void
  readonly avisarRede: (cor: CorTokenFx) => void
} {
  const ecoRef = useRef<EcoRedeDende | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const visivelRef = useRef(false)
  const movimentoRef = useRef(movimento)
  const limparRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    movimentoRef.current = movimento
    if (!movimento) {
      ecoRef.current = null
    }
  }, [movimento])

  const sincronizarRegistro = useCallback(() => {
    limparRef.current?.()
    limparRef.current = null
    if (!visivelRef.current || !canvasRef.current) return
    limparRef.current = registrarDendeVisivel(
      id,
      () => {
        const el = canvasRef.current
        if (!el) return null
        const r = el.getBoundingClientRect()
        if (r.width <= 0 || r.height <= 0) return null
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
      },
      (eco) => {
        if (!movimentoRef.current) return
        ecoRef.current = eco
      },
    )
  }, [id])

  const aoMudarVisibilidade = useCallback(
    (visivel: boolean, canvas: HTMLCanvasElement | null) => {
      visivelRef.current = visivel
      canvasRef.current = canvas
      sincronizarRegistro()
    },
    [sincronizarRegistro],
  )

  useEffect(() => {
    return () => {
      limparRef.current?.()
      limparRef.current = null
    }
  }, [])

  const avisarRede = useCallback(
    (cor: CorTokenFx) => {
      if (!movimentoRef.current) return
      const el = canvasRef.current
      if (!el) return
      const r = el.getBoundingClientRect()
      if (r.width <= 0 || r.height <= 0) return
      notificarReacaoDende({
        origemId: id,
        x: r.left + r.width / 2,
        y: r.top + r.height / 2,
        cor,
      })
    },
    [id],
  )

  return { ecoRef, aoMudarVisibilidade, avisarRede }
}
