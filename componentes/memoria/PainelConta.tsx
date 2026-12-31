'use client'

import { useSyncExternalStore } from 'react'
import { REDE_CONTA } from '@/lib/texto'
import { bitsDe, contaDaEscrita, type Conta } from './conta'
import { emHex } from './mapa'
import { memoriaDaVisita } from './visita'

let ultima: Conta | null = null
const ouvintes = new Set<() => void>()
memoriaDaVisita.assinar((escritas) => {
  const nova = contaDaEscrita(escritas)
  if (!nova) return
  ultima = nova
  for (const ouvir of ouvintes) ouvir()
})

function assinar(ouvir: () => void) {
  ouvintes.add(ouvir)
  return () => {
    ouvintes.delete(ouvir)
    if (ouvintes.size === 0) ultima = null
  }
}

const useConta = () =>
  useSyncExternalStore(
    assinar,
    () => ultima,
    () => null,
  )

const LINHAS = [
  { campo: 'antes', rotulo: REDE_CONTA.antes },
  { campo: 'mascara', rotulo: REDE_CONTA.troca },
  { campo: 'depois', rotulo: REDE_CONTA.gravado },
] as const

/** Ao lado do resumo: o byte de antes, a troca e o que ficou gravado. Todo texto sai por `attr()` (X3). */
export function PainelConta() {
  const conta = useConta()
  return (
    <div className="sinapse-conta" data-vazia={conta ? 'false' : 'true'} aria-hidden="true">
      <span className="sinapse-conta-titulo" data-texto={REDE_CONTA.titulo} />
      <div className="sinapse-conta-caixa">
        <span className="sinapse-conta-endereco" data-texto={conta?.hex} data-lugar={conta?.lugar} />
        {LINHAS.map(({ campo, rotulo }) => (
          <span key={campo} className="sinapse-conta-linha" data-campo={campo}>
            <span className="sinapse-conta-bits">
              {bitsDe(conta?.[campo] ?? 0).map((bit, i) => (
                <i key={i} data-bit={bit} />
              ))}
            </span>
            <b data-texto={emHex(conta?.[campo] ?? 0)} data-rotulo={rotulo} />
          </span>
        ))}
      </div>
    </div>
  )
}

/** No celular, a mesma conta em uma linha, embaixo da frase da rede. O lugar dela já nasce reservado. */
export function LinhaDaConta() {
  const conta = useConta()
  const texto = conta && `${conta.hex}: ${emHex(conta.antes)} ${REDE_CONTA.vira} ${emHex(conta.depois)}`
  return <span className="sinapse-conta-resumo" data-texto={texto ?? ''} aria-hidden="true" />
}
