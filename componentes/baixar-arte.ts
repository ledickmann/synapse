// Só aqui a arte é pedida. O mesmo `import()` escrito em outro lugar viraria outro arquivo com o mesmo código, e
// adiantar um não adiantaria o outro.

/** Arte da primeira tela. */
export const baixarArte = () => import('./arte')

/** Arte das outras seções, que se apoia na da primeira tela. */
export const baixarSecoes = () => baixarArte().then((arte) => arte.baixarSecoes())

/** Baixa a primeira tela antes do clique. Se falhar aqui, a reserva de cada camada resolve no play (X9). */
export function adiantarPrimeiraTela(): void {
  baixarArte().catch(() => {})
}
