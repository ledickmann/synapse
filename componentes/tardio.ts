import type { ComponentType } from 'react'

function SemCamada() {
  return null
}

/**
 * Carga de uma camada decorativa para o `dynamic()`. Se o script falhar, entrega a reserva, que recebe as mesmas
 * props e fica parada no lugar da camada: sem ela, a falha sobe pelo React e troca o site pela tela de erro (X9).
 */
export async function comReserva<P>(
  carga: Promise<ComponentType<P>>,
  Reserva: ComponentType<P> = SemCamada,
): Promise<ComponentType<P>> {
  try {
    return await carga
  } catch (erro) {
    console.error(erro)
    return Reserva
  }
}
