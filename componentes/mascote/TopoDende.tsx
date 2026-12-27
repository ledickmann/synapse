'use client'

import { useCallback, useEffect, useRef } from 'react'
import { HERO_DENDE_FALAS, HERO_DENDE_ROTULO } from '@/lib/texto'
import { BotaoDende } from './BotaoDende'
import { ObraDende, type ControleDaObra } from './ObraDende'
import { criarObraDoTopo, type ObraDoTopo } from './obras/montar-topo'
import type { Letra } from './obras/topo'
import { useRedeDende } from './useRedeDende'

/** Letra que a pessoa tocou. `vez` cresce a cada toque, para a mesma letra contar de novo. */
export type LetraTocada = Letra & { readonly vez: number }

/**
 * O laranja sobre o nome: prega a última letra três vezes e descansa; a letra tocada recebe a marreta. O balão é um
 * `<span>` vazio, com a fala em `content: attr(data-fala)` (X3), aberto e fechado pela obra.
 */
export function TopoDende({
  movimento,
  heroAtivo,
  tocada,
}: {
  readonly movimento: boolean
  readonly heroAtivo: boolean
  readonly tocada: LetraTocada | null
}) {
  const raiz = useRef<HTMLSpanElement>(null)
  const botao = useRef<HTMLButtonElement>(null)
  const balao = useRef<HTMLSpanElement>(null)
  const controle = useRef<ControleDaObra>(null)
  const obra = useRef<ObraDoTopo | null>(null)
  const ultimaVez = useRef(tocada?.vez ?? 0)
  const sinais = useRef({ sobre: false, chamando: false })
  const { ecoRef, aoMudarVisibilidade, avisarRede } = useRedeDende('pouso', movimento)

  const montar = useCallback(() => {
    const nome = raiz.current?.closest<HTMLElement>('.sinapse-nome')
    if (!nome || !raiz.current || !botao.current || !balao.current) return null
    const pecas = { nome, raiz: raiz.current, botao: botao.current, balao: balao.current }
    obra.current = criarObraDoTopo(pecas, movimento, {
      lerEco: () => ecoRef.current,
      aoMudarDeTela: aoMudarVisibilidade,
    })
    obra.current.sinalizar(sinais.current)
    return obra.current
  }, [movimento, ecoRef, aoMudarVisibilidade])

  const sinalizar = useCallback((novos: Partial<typeof sinais.current>) => {
    sinais.current = { ...sinais.current, ...novos }
    obra.current?.sinalizar(sinais.current)
    controle.current?.acordar()
  }, [])

  useEffect(() => sinalizar({ chamando: heroAtivo }), [heroAtivo, sinalizar])

  useEffect(() => {
    if (!tocada || tocada.vez === ultimaVez.current) return
    ultimaVez.current = tocada.vez
    obra.current?.tocarLetra(tocada)
    controle.current?.acordar()
    avisarRede('acento')
  }, [tocada, avisarRede])

  const aoMudarAtivo = useCallback((sobre: boolean) => sinalizar({ sobre }), [sinalizar])

  const aoTocar = () => {
    obra.current?.tocarNele()
    controle.current?.acordar()
    avisarRede('acento')
  }

  return (
    <span ref={raiz} className="sinapse-pouso">
      <ObraDende ref={controle} montar={montar} movimento={movimento} />
      <BotaoDende
        ref={botao}
        className="sinapse-pouso-btn"
        rotulo={HERO_DENDE_ROTULO}
        aoTocar={aoTocar}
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
