// Dendê: neurônio piramidal em pixel art, 13 por 14 células (largura ímpar para simetria na coluna 6).
// Somente os caracteres `. # o n *` entram nas strings para evitar falso positivo na checagem de hex do G26.
// Legenda: `.` vazio, `#` corpo, `o` olho (fundo-baixo), `n` núcleo, `*` ponta da copa.

export const SPRITE_DENDE: readonly string[] = [
  '.*....*....*.', // r0: copa — 3 pontas (faíscas)
  '..#...#...#..', // r1: copa — ramos
  '...#..#..#...', // r2
  '....#.#.#....', // r3
  '.....###.....', // r4: copa — junção
  '......#......', // r5: dendrito apical (pescoço)
  '.....###.....', // r6: corpo triangular (soma)
  '....#####....', // r7
  '...##o#o##...', // r8: olhos de 2 células de altura
  '..###o#o###..', // r9
  '.####nnn####.', // r10: núcleo (luz)
  '#############', // r11: base do corpo
  '.#..#...#..#.', // r12: dendritos basais (fora) e pés (dentro)
  '#..##...##..#', // r13
]
