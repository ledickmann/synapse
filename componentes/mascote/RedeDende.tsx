'use client'

import { useCallback, useEffect, useRef } from 'react'
import { REDE_DENDE_ROTULO } from '@/lib/texto'
import { canteiro } from '../rede/canteiro'
import { BotaoDende } from './BotaoDende'
import { ObraDende, type ControleDaObra } from './ObraDende'
import { criarObraDaRede } from './obras/montar-rede'

/** O azul que constrói a rede, ao lado do quadriculado. Trabalha na agenda do motor, que manda os pedidos. */
export function RedeDende({ movimento }: { readonly movimento: boolean }) {
  const botao = useRef<HTMLButtonElement>(null)
  const controle = useRef<ControleDaObra>(null)
  const obra = useRef<ReturnType<typeof criarObraDaRede> | null>(null)

  const montar = useCallback(() => {
    if (!botao.current) return null
    obra.current = criarObraDaRede(botao.current, movimento)
    return obra.current
  }, [movimento])

  useEffect(
    () =>
      canteiro.assinar((mudouDeLugar) => {
        if (mudouDeLugar) controle.current?.medir()
        else controle.current?.acordar()
      }),
    [],
  )

  const aoMudarAtivo = useCallback((sobre: boolean) => {
    obra.current?.sobre(sobre)
    controle.current?.acordar()
  }, [])

  return (
    <span className="sinapse-operador">
      <ObraDende ref={controle} className="sinapse-operador-canvas" montar={montar} movimento={movimento} />
      <BotaoDende
        ref={botao}
        id="operador"
        className="sinapse-operador-btn"
        rotulo={REDE_DENDE_ROTULO}
        aoMudarAtivo={aoMudarAtivo}
      />
    </span>
  )
}
