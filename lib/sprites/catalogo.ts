// Catálogo autoral de sprites pixel art em grades inteiras estritas (G21: dados puros; G26: sem literais de cor).
// Todos os ícones de UI operam na unidade canônica `U = 2 px` CSS (`2x` inteiro), sem mixels.

import type { SpritePixel } from './tipos'

/** Pino de mapa (10x10 -> 20x20) para atendimento presencial em Blumenau e região. */
export const SPRITE_PINO: SpritePixel = {
  id: 'pino',
  largura: 10,
  altura: 10,
  paleta: { '@': 'current' },
  quadros: [
    [
      '...@@@@...',
      '..@@@@@@..',
      '.@@@@@@@@.',
      '.@@@..@@@.',
      '.@@@..@@@.',
      '..@@@@@@..',
      '...@@@@...',
      '...@@@@...',
      '....@@....',
      '....@@....',
    ],
  ],
}

/** Antena e ondas (10x10 -> 20x20) para atendimento à distância em todo o Brasil. */
export const SPRITE_SINAL: SpritePixel = {
  id: 'sinal',
  largura: 10,
  altura: 10,
  paleta: { '@': 'current' },
  quadros: [
    [
      '.@......@.',
      '@........@',
      '@.@....@.@',
      '@.@.@@.@.@',
      '@.@.@@.@.@',
      '@.@.@@.@.@',
      '@...@@...@',
      '.@..@@..@.',
      '....@@....',
      '...@@@@...',
    ],
  ],
}

/** Balão de conversa (10x10 -> 20x20, escala inteira 2x) para o mostrador de telefone em Quem faz. */
export const SPRITE_CONVERSA: SpritePixel = {
  id: 'conversa',
  largura: 10,
  altura: 10,
  paleta: { '@': 'current', o: 'fundoBaixo' },
  quadros: [
    [
      '..........',
      '.@@@@@@@@.',
      '@@@@@@@@@@',
      '@@o@oo@o@@',
      '@@o@oo@o@@',
      '@@@@@@@@@@',
      '.@@@@@@@@.',
      '..@@......',
      '.@@.......',
      '..........',
    ],
  ],
}

/** Duas folhas sobrepostas (8x8 -> 16x16, escala inteira 2x) para o botão "Copiar número". */
export const SPRITE_COPIAR: SpritePixel = {
  id: 'copiar',
  largura: 8,
  altura: 8,
  paleta: { '@': 'current' },
  quadros: [['.@@@@@..', '.@......', '.@.@@@@@', '.@.@...@', '.@.@...@', '...@...@', '...@...@', '...@@@@@']],
}

/** Ícone de pausa (8x8 -> 16x16, escala inteira 2x) para o controle do marquee no Hero. */
export const SPRITE_PAUSA: SpritePixel = {
  id: 'pausa',
  largura: 8,
  altura: 8,
  paleta: { '@': 'current' },
  quadros: [['.@@..@@.', '.@@..@@.', '.@@..@@.', '.@@..@@.', '.@@..@@.', '.@@..@@.', '.@@..@@.', '.@@..@@.']],
}

/** Ícone de reproduzir (8x8 -> 16x16, escala inteira 2x) para retomar animações no Hero. */
export const SPRITE_REPRODUZIR: SpritePixel = {
  id: 'reproduzir',
  largura: 8,
  altura: 8,
  paleta: { '@': 'current' },
  quadros: [['.@@.....', '.@@@@...', '.@@@@@..', '.@@@@@@@', '.@@@@@@@', '.@@@@@..', '.@@@@...', '.@@.....']],
}

/** Serviço 1 (12x12 -> 24x24): janela de site/loja com barra de título e blocos de conteúdo. */
export const SPRITE_SERVICO_SITE: SpritePixel = {
  id: 'servico-site',
  largura: 12,
  altura: 12,
  paleta: { '@': 'azul', '*': 'estrela', s: 'ceu', o: 'fundoBaixo' },
  quadros: [
    [
      '.@@@@@@@@@@.',
      '@*o*o@@@@@@s',
      '@@@@@@@@@@@@',
      '@oooooooooos',
      '@o********os',
      '@oooooooooos',
      '@o@@@oo@@oos',
      '@o@@@oo@@oos',
      '@oooooooooos',
      '@o@@@@@@@oos',
      '@oooooooooos',
      '.ssssssssss.',
    ],
  ],
}

/** Serviço 2 (12x12 -> 24x24): painel sob medida com barras de dados ascendentes e LED. */
export const SPRITE_SERVICO_SISTEMA: SpritePixel = {
  id: 'servico-sistema',
  largura: 12,
  altura: 12,
  paleta: { '@': 'dourado', '*': 'estrela', s: 'acento', o: 'fundoAlto' },
  quadros: [
    [
      '........**..',
      '........@@..',
      '........@@..',
      '.....**o@@..',
      '.....@@o@@..',
      '.....@@o@@..',
      '..**.@@o@@..',
      '..@@.@@o@@..',
      '..@@.@@o@@..',
      '.s@@s@@s@@s.',
      '@@@@@@@@@@@@',
      '.ssssssssss.',
    ],
  ],
}

/** Serviço 3 (12x12 -> 24x24): chave de manutenção com faísca de evolução. */
export const SPRITE_SERVICO_MANUTENCAO: SpritePixel = {
  id: 'servico-manutencao',
  largura: 12,
  altura: 12,
  paleta: { '@': 'pessego', '*': 'estrela', s: 'acento', h: 'dourado' },
  quadros: [
    [
      '..*...@@..@@',
      '.*h*.@@@..@@',
      '..*..@@@@@@@',
      '.....@@@@@@s',
      '....@@@@@ss.',
      '...@@@@ss...',
      '..@@@@s.....',
      '.@@@@s......',
      '@@@@s.......',
      '@@@s........',
      '@@s.........',
      '.s..........',
    ],
  ],
}

/** Etapa 1 do Processo (12x12 -> 24x24): conversa inicial sem compromisso. */
export const SPRITE_ETAPA_CONVERSA: SpritePixel = {
  id: 'etapa-conversa',
  largura: 12,
  altura: 12,
  paleta: { '@': 'azul', '*': 'estrela', s: 'ceu', o: 'fundoBaixo' },
  quadros: [
    [
      '.@@@@@@@@@@.',
      '@@@@@@@@@@@@',
      '@@oooooooo@s',
      '@@o**o**o*@s',
      '@@oooooooo@s',
      '@@o*****oo@s',
      '@@oooooooo@s',
      '@@@@@@@@@@@s',
      '.ss@@@sssss.',
      '...@@s......',
      '..@@s.......',
      '..ss........',
    ],
  ],
}

/** Etapa 2 do Processo (12x12 -> 24x24): proposta clara com escopo e prazo. */
export const SPRITE_ETAPA_PROPOSTA: SpritePixel = {
  id: 'etapa-proposta',
  largura: 12,
  altura: 12,
  paleta: { '@': 'dourado', '*': 'estrela', s: 'acento', o: 'fundoBaixo' },
  quadros: [
    [
      '..@@@@@@@...',
      '.@ooooooo@..',
      '.@o*****o@@.',
      '.@oooooooo@s',
      '.@o@@@@@oo@s',
      '.@oooooooo@s',
      '.@o@@oo*oo@s',
      '.@oooo*o*@s.',
      '.@oo*o*oo@s.',
      '.@ooo*ooo@s.',
      '.@ooooooo@s.',
      '..ssssssss..',
    ],
  ],
}

/** Etapa 3 do Processo (12x12 -> 24x24): construção com prévia navegável (`</>`). */
export const SPRITE_ETAPA_CONSTRUCAO: SpritePixel = {
  id: 'etapa-construcao',
  largura: 12,
  altura: 12,
  paleta: { '@': 'pessego', '*': 'estrela', s: 'acento', o: 'fundoBaixo' },
  quadros: [
    [
      '.@@@@@@@@@@.',
      '@oooooooooos',
      '@o@@oooo@@os',
      '@oooooooooos',
      '@o*oo@@oo*os',
      '@*oo@@oooo*s',
      '@o*o@@ooo*os',
      '@oo*oooo*oos',
      '@oooooooooos',
      '@o********os',
      '@oooooooooos',
      '.ssssssssss.',
    ],
  ],
}

/** Etapa 4 do Processo (12x12 -> 24x24): publicação no ar com sinal ativo. */
export const SPRITE_ETAPA_PUBLICACAO: SpritePixel = {
  id: 'etapa-publicacao',
  largura: 12,
  altura: 12,
  paleta: { '@': 'whatsapp', '*': 'estrela', s: 'whatsappEscuro', h: 'dourado' },
  quadros: [
    [
      '.....**.....',
      '....*@@*....',
      '...@@@@@@...',
      '...@@**@@...',
      '..@@@@@@@@..',
      '..@@@**@@@..',
      '.s@@@@@@@@s.',
      '.s@@ssss@@s.',
      '..ss.hh.ss..',
      '....hhhh....',
      '.....hh.....',
      '.....*......',
    ],
  ],
}

/** Filtro FAQ "Todas" (10x10 -> 20x20): grade 2x2 equilibrada. */
export const SPRITE_FAQ_TODAS: SpritePixel = {
  id: 'faq-todas',
  largura: 10,
  altura: 10,
  paleta: { '@': 'current' },
  quadros: [
    [
      '..........',
      '.@@@..@@@.',
      '.@@@..@@@.',
      '.@@@..@@@.',
      '..........',
      '..........',
      '.@@@..@@@.',
      '.@@@..@@@.',
      '.@@@..@@@.',
      '..........',
    ],
  ],
}

/** Filtro FAQ "Começar" (10x10 -> 20x20): bandeira de ponto de partida. */
export const SPRITE_FAQ_COMECAR: SpritePixel = {
  id: 'faq-comecar',
  largura: 10,
  altura: 10,
  paleta: { '@': 'current' },
  quadros: [
    [
      '..@@......',
      '..@@@@@@..',
      '..@@@@@@@.',
      '..@@@@@@..',
      '..@@......',
      '..@@......',
      '..@@......',
      '..@@......',
      '.@@@@.....',
      '..........',
    ],
  ],
}

/** Filtro FAQ "Atendimento" (10x10 -> 20x20): relógio pixelado. */
export const SPRITE_FAQ_ATENDIMENTO: SpritePixel = {
  id: 'faq-atendimento',
  largura: 10,
  altura: 10,
  paleta: { '@': 'current' },
  quadros: [
    [
      '..@@@@@@..',
      '.@@....@@.',
      '@@..@@..@@',
      '@@..@@..@@',
      '@@..@@@@@@',
      '@@......@@',
      '@@......@@',
      '.@@....@@.',
      '..@@@@@@..',
      '..........',
    ],
  ],
}

/** Filtro FAQ "Técnico" (10x10 -> 20x20): chip PCB com pinos externos nítidos nas 4 faces. */
export const SPRITE_FAQ_TECNICO: SpritePixel = {
  id: 'faq-tecnico',
  largura: 10,
  altura: 10,
  paleta: { '@': 'current' },
  quadros: [
    [
      '...@..@...',
      '..@@@@@@..',
      '.@@@@@@@@.',
      '@.@....@.@',
      '..@.@@.@..',
      '..@.@@.@..',
      '@.@....@.@',
      '.@@@@@@@@.',
      '..@@@@@@..',
      '...@..@...',
    ],
  ],
}

/**
 * Ilustração estática 404 (48x24 -> 192x96 em 4x, Server Component 0 B JS):
 * mini-Dendê piramidal curioso à esquerda diante de uma trilha sináptica partida com faísca central.
 */
export const SPRITE_SINAPSE_404: SpritePixel = {
  id: 'sinapse-404',
  largura: 48,
  altura: 24,
  paleta: {
    '@': 'acento',
    s: 'brasa',
    h: 'dourado',
    '*': 'estrela',
    o: 'azul',
    c: 'ceu',
    l: 'linha',
    p: 'fundoBaixo',
  },
  quadros: [
    [
      '................................................',
      '.....*....*....*................................',
      '......@...@...@.........hhh.....................',
      '.......@..@..@.........h...h....................',
      '........@@@@@..............h....................',
      '..........@...............h.....................',
      '.........@@@.............h......................',
      '........@@@@@...................................',
      '.......@@@@@@@...........*......................',
      '......@@p@@@p@@.................................',
      '......@@*@@@*@@.................................',
      '.....@@@@@@@@@@@................................',
      '....@@@@@hhh@@@@@................*..............',
      '...s@@@@h***h@@@@s..............*h*.............',
      '...s@@@@@hhh@@@@@s.............*h*h*............',
      '..ss@@@@@@@@@@@@@ss..llcccoo...*@*@*..ooocccll..',
      '..ss@@@@@@@@@@@@@ss..lcooooo....*h*...ooooocl...',
      '..s..ss.......ss..s..lcooooo.....*....ooooocl...',
      '.....ss.......ss.....llcccoo..........ooocccll..',
      '.....ss.......ss.......l...................l....',
      '....sss.......sss......l...................l....',
      '......................lll.................lll...',
      '................................................',
      '................................................',
    ],
  ],
}

/** Lista completa do catálogo para validação automatizada em testes unitários e folhas de contato. */
export const CATALOGO_SPRITES: readonly SpritePixel[] = [
  SPRITE_PINO,
  SPRITE_SINAL,
  SPRITE_CONVERSA,
  SPRITE_COPIAR,
  SPRITE_PAUSA,
  SPRITE_REPRODUZIR,
  SPRITE_SERVICO_SITE,
  SPRITE_SERVICO_SISTEMA,
  SPRITE_SERVICO_MANUTENCAO,
  SPRITE_ETAPA_CONVERSA,
  SPRITE_ETAPA_PROPOSTA,
  SPRITE_ETAPA_CONSTRUCAO,
  SPRITE_ETAPA_PUBLICACAO,
  SPRITE_FAQ_TODAS,
  SPRITE_FAQ_COMECAR,
  SPRITE_FAQ_ATENDIMENTO,
  SPRITE_FAQ_TECNICO,
  SPRITE_SINAPSE_404,
]
