'use client'

import { useCallback, useEffect, useRef, useState, type FocusEvent } from 'react'
import { CABECALHO_DENDE_ROTULO, DICAS_DENDE_SECAO } from '@/lib/texto'
import { DendeDaSecao } from './DendeDaSecao'
import { montarMenu } from './obras/montar-menu'

const DICA_MS = 3800

/** O dourado do menu, que arremessa um bloco no item da seção. Tocado, ou com o foco do teclado, dá a dica dela. */
export function MenuDende({ movimento, secaoAtiva }: { readonly movimento: boolean; readonly secaoAtiva: string }) {
  const [aberta, setAberta] = useState(false)
  const espera = useRef(0)

  const fechar = useCallback(() => {
    window.clearTimeout(espera.current)
    setAberta(false)
  }, [])

  const abrir = useCallback(() => {
    setAberta(true)
    window.clearTimeout(espera.current)
    espera.current = window.setTimeout(fechar, DICA_MS)
  }, [fechar])

  useEffect(() => () => window.clearTimeout(espera.current), [])

  const aoFocar = (evento: FocusEvent) => {
    if (evento.target.matches(':focus-visible')) abrir()
  }

  return (
    <div className="sinapse-passeio" onFocus={aoFocar} onBlur={fechar}>
      <DendeDaSecao
        id="passeio"
        rotulo={CABECALHO_DENDE_ROTULO}
        movimento={movimento}
        montar={montarMenu}
        className="sinapse-passeio-obra"
        classeDoBotao="sinapse-passeio-btn"
        aoTocar={abrir}
      />
      <span className="sinapse-dende-dica" role="status" aria-live="polite" data-visivel={aberta ? 'true' : 'false'}>
        {aberta ? (DICAS_DENDE_SECAO[secaoAtiva] ?? DICAS_DENDE_SECAO.topo ?? '') : ''}
      </span>
    </div>
  )
}
