import type { ReactNode } from 'react'
import type { EstadoArte } from './ligar'

/** Camada de arte de uma seção: a reserva segura o lugar até chegar a vez dela, e no site calmo não entra nada (X12). */
export function Camada({
  arte,
  reserva = null,
  children,
}: {
  readonly arte: EstadoArte
  readonly reserva?: ReactNode
  readonly children: ReactNode
}) {
  if (arte === 'fora') return null
  return arte === 'viva' ? children : reserva
}
