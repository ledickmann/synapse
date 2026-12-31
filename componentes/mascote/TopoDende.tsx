'use client'

import { useCallback, useEffect, useRef } from 'react'
import { HERO_DENDE_FALAS, HERO_DENDE_ROTULO } from '@/lib/texto'
import { BotaoDende } from './BotaoDende'
import { ObraDende, type ControleDaObra } from './ObraDende'
import { criarObraDoTopo, type ObraDoTopo } from './obras/montar-topo'

/**
 * O laranja sobre o nome: prega a última letra três vezes e descansa; a letra tocada recebe a marreta. O balão é um
 * `<span>` vazio, com a fala em `content: attr(data-fala)` (X3), aberto e fechado pela obra.
 */
export function TopoDende({ movimento, heroAtivo }: { readonly movimento: boolean; readonly heroAtivo: boolean }) {
  const raiz = useRef<HTMLSpanElement>(null)
  const botao = useRef<HTMLButtonElement>(null)
  const balao = useRef<HTMLSpanElement>(null)
  const controle = useRef<ControleDaObra>(null)
  const obra = useRef<ObraDoTopo | null>(null)
  const sinais = useRef({ sobre: false, chamando: false })

  const montar = useCallback(() => {
    const nome = raiz.current?.closest<HTMLElement>('.sinapse-nome')
    if (!nome || !raiz.current || !botao.current || !balao.current) return null
    obra.current = criarObraDoTopo({ nome, raiz: raiz.current, botao: botao.current, balao: balao.current }, movimento)
    obra.current.sinalizar(sinais.current)
    return obra.current
  }, [movimento])

  const sinalizar = useCallback((novos: Partial<typeof sinais.current>) => {
    sinais.current = { ...sinais.current, ...novos }
    obra.current?.sinalizar(sinais.current)
    controle.current?.acordar()
  }, [])

  useEffect(() => sinalizar({ chamando: heroAtivo }), [heroAtivo, sinalizar])

  const aoMudarAtivo = useCallback((sobre: boolean) => sinalizar({ sobre }), [sinalizar])

  return (
    <span ref={raiz} className="sinapse-pouso">
      <ObraDende ref={controle} montar={montar} movimento={movimento} />
      <BotaoDende
        ref={botao}
        id="pouso"
        className="sinapse-pouso-btn"
        rotulo={HERO_DENDE_ROTULO}
        aoMudarAtivo={aoMudarAtivo}
      />
      <span
        ref={balao}
        className="sinapse-balao"
        data-fala={HERO_DENDE_FALAS[0]}
        data-aberto="false"
        aria-hidden="true"
      />
    </span>
  )
}
