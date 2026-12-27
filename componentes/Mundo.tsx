'use client'

import { useEffect, useRef } from 'react'
import { montarMundo } from './mundo/cena'

/** O planeta dos Dendês atrás da página ligada. Sem `movimento`, ele aparece igual, mas não anda com a rolagem (X4). */
export function Mundo({ movimento }: { readonly movimento: boolean }) {
  const janelaRef = useRef<HTMLDivElement>(null)
  const telaRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (janelaRef.current && telaRef.current) return montarMundo(janelaRef.current, telaRef.current, movimento)
  }, [movimento])

  return (
    <div ref={janelaRef} className="sinapse-mundo" aria-hidden="true">
      <canvas ref={telaRef} className="sinapse-fundo" />
    </div>
  )
}
