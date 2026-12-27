'use client'

import { useEffect, type Ref } from 'react'
import { useAtivo } from '../ativo'

/** Botão transparente sobre um Dendê: é por ele que se toca no mascote e se chega com o Tab. */
export function BotaoDende({
  ref,
  rotulo,
  className,
  aoTocar,
  aoMudarAtivo,
}: {
  readonly ref?: Ref<HTMLButtonElement>
  readonly rotulo: string
  readonly className: string
  readonly aoTocar: () => void
  readonly aoMudarAtivo?: (ativo: boolean) => void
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
      data-efeito=""
      data-ativo={ativo ? 'true' : 'false'}
      onClick={aoTocar}
      {...props}
    />
  )
}
