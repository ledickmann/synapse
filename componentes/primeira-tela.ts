// Cada `import()` fica só aqui: escrito também dentro do `dynamic()`, o Turbopack gera outro arquivo com o mesmo código,
// e adiantar um não adianta o outro.

export const baixarFundo = () => import('./Fundo')
export const baixarEfeitos = () => import('./pixel/CamadaFx')
export const baixarPouso = () => import('./mascote/PousoDende')
export const baixarPasseio = () => import('./mascote/PasseioDende')

/** Baixa os scripts da primeira tela antes do clique. Se falhar aqui, a reserva de cada camada resolve no play (X9). */
export function adiantarPrimeiraTela(menosMovimento: boolean): void {
  const cargas: Promise<unknown>[] = [baixarPouso()]
  if (window.matchMedia('(min-width: 1024px)').matches) cargas.push(baixarPasseio())
  if (!menosMovimento) cargas.push(baixarFundo(), baixarEfeitos())
  void Promise.allSettled(cargas)
}
