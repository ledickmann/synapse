// Sprite isolado da antena do Farol WhatsApp (`B-01=B`, usado por `BotaoWhatsApp.tsx` em `/` e `/404`).
// Mantido em módulo próprio para evitar duplicação do catálogo inteiro de sprites entre rotas no Turbopack (G10).

import type { SpritePixel } from './tipos'

/**
 * Antena e arcos concêntricos de transmissão do Farol WhatsApp (16x10 -> 32x20 em 2x, 5 quadros).
 * Quadros: 0 = mastro iniciando, 1 = mastro + 1º arco, 2 = hit-stop com 2 arcos, 3 = queda ditherizada, 4 = mastro recolhido.
 */
export const SPRITE_WA_ANTENA: SpritePixel = {
  id: 'wa-antena',
  largura: 16,
  altura: 10,
  paleta: { '@': 'whatsapp', s: 'whatsappEscuro', '*': 'estrela', a: 'azul' },
  quadros: [
    [
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '.......*........',
      '.......@........',
      '......s@s.......',
      '......s@s.......',
    ],
    [
      '................',
      '................',
      '................',
      '.....*****......',
      '....*.....*.....',
      '...*...*...*....',
      '.......*........',
      '.......*........',
      '......s@s.......',
      '......s@s.......',
    ],
    [
      '....aaaaaaa.....',
      '..aa.......aa...',
      '.a...........a..',
      '.....*****......',
      '....*.....*.....',
      '...*...*...*....',
      '.......*........',
      '.......*........',
      '......s@s.......',
      '......s@s.......',
    ],
    [
      '.....a.a.a......',
      '..a.........a...',
      '................',
      '.....@.@.@......',
      '....@.....@.....',
      '.......*........',
      '.......@........',
      '.......@........',
      '......s@s.......',
      '......s@s.......',
    ],
    [
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '.......@........',
      '......s@s.......',
      '......s@s.......',
    ],
  ],
}
