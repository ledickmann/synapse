// Os números do visor em células, de 0 a F. Cada desenho são as linhas dele, de cima para baixo.

export type Fonte = { readonly largura: number; readonly altura: number; readonly desenhos: readonly string[] }

export const FONTE_GRANDE: Fonte = {
  largura: 5,
  altura: 7,
  desenhos: [
    '01110 10001 10011 10101 11001 10001 01110',
    '00100 01100 00100 00100 00100 00100 01110',
    '01110 10001 00001 00110 01000 10000 11111',
    '11110 00001 00001 01110 00001 00001 11110',
    '10010 10010 10010 11111 00010 00010 00010',
    '11111 10000 11110 00001 00001 10001 01110',
    '01110 10000 11110 10001 10001 10001 01110',
    '11111 00001 00010 00100 01000 01000 01000',
    '01110 10001 10001 01110 10001 10001 01110',
    '01110 10001 10001 01111 00001 00001 01110',
    '01110 10001 10001 11111 10001 10001 10001',
    '11110 10001 10001 11110 10001 10001 11110',
    '01111 10000 10000 10000 10000 10000 01111',
    '11110 10001 10001 10001 10001 10001 11110',
    '11111 10000 10000 11110 10000 10000 11111',
    '11111 10000 10000 11110 10000 10000 10000',
  ],
}

export const FONTE_PEQUENA: Fonte = {
  largura: 3,
  altura: 5,
  desenhos: [
    '111 101 101 101 111',
    '010 110 010 010 111',
    '111 001 111 100 111',
    '111 001 011 001 111',
    '101 101 111 001 001',
    '111 100 111 001 111',
    '111 100 111 101 111',
    '111 001 010 010 010',
    '111 101 111 101 111',
    '111 101 111 001 111',
    '010 101 111 101 101',
    '110 101 110 101 110',
    '011 100 100 100 011',
    '110 101 101 101 110',
    '111 100 110 100 111',
    '111 100 110 100 100',
  ],
}

/** Células acesas de um byte, com dois algarismos, a partir do canto dele. */
export function celulasDoByte(
  { largura, desenhos }: Fonte,
  byte: number,
): readonly (readonly [x: number, y: number])[] {
  return [byte >> 4, byte & 15].flatMap((algarismo, qual) =>
    (desenhos[algarismo] ?? '')
      .split(' ')
      .flatMap((linha, y) =>
        Array.from(linha).flatMap((celula, x) => (celula === '1' ? [[qual * (largura + 1) + x, y] as const] : [])),
      ),
  )
}
