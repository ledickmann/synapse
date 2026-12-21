// Função pura sem dependências para calcular o maior prefixo comum em limite de palavra (E-04=A).
// Mantida em módulo isolado para que `Contato.tsx` não puxe contratos de canvas/sprites no chunk inicial (G10).

/**
 * Calcula o maior prefixo comum em limite de palavra entre a mensagem anterior e a nova no Montador (E-04=A),
 * garantindo que apenas o trecho realmente alterado seja redigitado na camada visual `aria-hidden`.
 */
export function dividirTrechoAlterado(
  anterior: string,
  nova: string,
): {
  readonly prefixo: string
  readonly alterado: string
} {
  if (!anterior || anterior === nova) return { prefixo: nova, alterado: '' }
  const max = Math.min(anterior.length, nova.length)
  let corte = 0
  while (corte < max && anterior[corte] === nova[corte]) {
    corte++
  }
  // Recua até o espaço mais próximo para não fatiar o meio de uma palavra.
  if (corte < nova.length && corte > 0 && nova[corte - 1] !== ' ') {
    const ultimoEspaco = nova.lastIndexOf(' ', corte - 1)
    corte = ultimoEspaco >= 0 ? ultimoEspaco + 1 : 0
  }
  return {
    prefixo: nova.slice(0, corte),
    alterado: nova.slice(corte),
  }
}
