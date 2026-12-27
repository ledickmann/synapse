'use client'

import { useCallback, useEffect, useRef, type RefObject } from 'react'
import type { CorTokenFx } from '../pixel/fx'
import { notificarReacaoDende, registrarDendeVisivel, type EcoRedeDende, type IdDende } from './rede'

/**
 * Conecta um Dendê ao barramento `rede.ts` (D-01=A):
 * - Registra/remove automaticamente a visibilidade via `aoMudarVisibilidade` (reaproveitando o observer de quem o desenha).
 * - Guarda o último `EcoRedeDende` recebido em `ecoRef` (zero re-render, zero rAF extra).
 * - Expõe `avisarRede(cor)` para notificar o próximo Dendê visível quando este mascote reage.
 */
export function useRedeDende(
  id: IdDende,
  movimento: boolean,
): {
  readonly ecoRef: RefObject<EcoRedeDende | null>
  readonly aoMudarVisibilidade: (visivel: boolean, dende: HTMLElement | null) => void
  readonly avisarRede: (cor: CorTokenFx) => void
} {
  const ecoRef = useRef<EcoRedeDende | null>(null)
  const dendeRef = useRef<HTMLElement | null>(null)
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
    if (!visivelRef.current || !dendeRef.current) return
    limparRef.current = registrarDendeVisivel({
      id,
      obterPosicao: () => {
        const el = dendeRef.current
        if (!el) return null
        const r = el.getBoundingClientRect()
        if (r.width <= 0 || r.height <= 0) return null
        const k = el instanceof HTMLCanvasElement ? Math.max(1, Math.round(r.width / el.width)) : 1
        return { x: r.left + r.width / 2, y: r.top + r.height / 2, k }
      },
      aoEco: (eco) => {
        if (!movimentoRef.current) return
        ecoRef.current = eco
      },
    })
  }, [id])

  const aoMudarVisibilidade = useCallback(
    (visivel: boolean, dende: HTMLElement | null) => {
      visivelRef.current = visivel
      dendeRef.current = dende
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
      const el = dendeRef.current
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
