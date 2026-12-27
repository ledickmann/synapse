'use client'

import { startTransition, useCallback, useDeferredValue, useEffect, useState } from 'react'
import { quandoOcioso } from './ocioso'

const SECOES_COM_ARTE = ['topo', 'servicos', 'trabalhos', 'quem', 'perguntas', 'contato'] as const

type SecaoComArte = (typeof SECOES_COM_ARTE)[number]

type Carga = { readonly ordem: readonly SecaoComArte[]; readonly vivas: number }

/** `fora`: site calmo, nada montado. `reserva`: só a caixa que segura o lugar. `viva`: a camada de verdade. */
export type EstadoArte = 'fora' | 'reserva' | 'viva'

const CALMO: Carga = { ordem: [], vivas: 0 }

function comecarPor(secaoNaTela: string): Carga {
  const primeira = SECOES_COM_ARTE.find((secao) => secao === secaoNaTela) ?? 'topo'
  return { ordem: [primeira, ...SECOES_COM_ARTE.filter((secao) => secao !== primeira)], vivas: 1 }
}

/**
 * Liga e desliga a arte (X12). `ligado` muda no próprio clique; a arte (`montada`, `arteDe`) vem num segundo passo, que o
 * React fatia, para o clique não travar a página. As reservas entram todas juntas, para a altura mudar uma vez só, e as
 * camadas montam uma seção por vez, em tempo ocioso, começando pela que está na tela. Desligar tira tudo de uma vez.
 */
export function useLigar() {
  const [carga, setCarga] = useState(CALMO)
  const adiada = useDeferredValue(carga)
  const ligado = carga !== CALMO
  const naTela = ligado ? adiada : CALMO
  const montada = naTela !== CALMO
  const completo = montada && naTela.vivas >= naTela.ordem.length

  useEffect(() => {
    if (!montada || completo) return
    return quandoOcioso(() =>
      startTransition(() => {
        setCarga((atual) => (atual === CALMO ? atual : { ...atual, vivas: atual.vivas + 1 }))
      }),
    )
  }, [montada, completo, naTela.vivas])

  const ligar = useCallback((secao: string) => {
    setCarga((atual) => (atual === CALMO ? comecarPor(secao) : atual))
  }, [])

  const alternar = useCallback((secao: string) => {
    setCarga((atual) => (atual === CALMO ? comecarPor(secao) : CALMO))
  }, [])

  const arteDe = (secao: SecaoComArte): EstadoArte => {
    if (!montada) return 'fora'
    return naTela.ordem.indexOf(secao) < naTela.vivas ? 'viva' : 'reserva'
  }

  return { ligado, montada, completo, ligar, alternar, arteDe }
}
