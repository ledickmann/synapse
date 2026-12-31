'use client'

import { useEffect, type Ref } from 'react'
import { useAtivo } from '../ativo'
import type { IdDende } from './rede'

/** Botão transparente sobre um Dendê: é por ele que se toca no mascote e se chega com o Tab. O toque segue a lei (X10). */
export function BotaoDende({
  ref,
  id,
  rotulo,
  className,
  aoMudarAtivo,
  aoTocar,
}: {
  readonly ref?: Ref<HTMLButtonElement>
  readonly id: IdDende
  readonly rotulo: string
  readonly className: string
  readonly aoMudarAtivo?: (ativo: boolean) => void
  readonly aoTocar?: () => void
}) {
  const { ativo, props } = useAtivo()

  useEffect(() => {
    aoMudarAtivo?.(ativo)
  }, [ativo, aoMudarAtivo])

  return (
    <button
      ref={ref}
      type="button"
      className={`sinapse-dende-btn ${className}`}
      aria-label={rotulo}
      data-acao={`dende:${id}`}
      data-efeito=""
      data-ativo={ativo ? 'true' : 'false'}
      onClick={(evento) => {
        // Soltar o bloco, ou desistir dele, também manda um clique.
        if (!evento.defaultPrevented) aoTocar?.()
      }}
      {...props}
    />
  )
}
