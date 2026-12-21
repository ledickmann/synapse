// Tipos puros do catálogo declarativo de sprites pixel art (G21: zero React/CSS; G26: zero literais de cor).

/** Tokens simbólicos de cor que espelham `app/tokens.css` (ou `current` para `currentColor`). */
export type TokenCorSprite =
  | 'current'
  | 'fundoBaixo'
  | 'fundo'
  | 'fundoAlto'
  | 'ceu'
  | 'azul'
  | 'linha'
  | 'poeira'
  | 'acento'
  | 'brasa'
  | 'pessego'
  | 'dourado'
  | 'rosa'
  | 'estrela'
  | 'ferrugem'
  | 'marrom'
  | 'texto'
  | 'textoSuave'
  | 'whatsapp'
  | 'whatsappEscuro'

/**
 * Definição declarativa de um sprite pixel art em grade inteira.
 * Usa apenas símbolos ASCII seguros (`.`, `@`, `*`, `+`, `o`, `x`, `s`, `h`) para nunca colidir
 * com a validação de literais hexadecimais (G26). Ponto `.` indica pixel transparente.
 */
export type SpritePixel = {
  readonly id: string
  readonly largura: number
  readonly altura: number
  readonly quadros: readonly (readonly string[])[]
  readonly paleta: Readonly<Record<string, TokenCorSprite>>
}

/** Camada vetorial compilada: todos os retângulos de um mesmo símbolo/token fundidos em um único `d` de `<path>`. */
export type CamadaPathSprite = {
  readonly simbolo: string
  readonly token: TokenCorSprite
  readonly d: string
}
