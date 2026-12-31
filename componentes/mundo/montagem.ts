// Onde a sinapse e o cabo ficam em cada largura, a partir das peças da página. Contas puras, em células.
import type { AncorasDoCabo } from './cabo'
import { RAIZ } from './sinapse'
import type { Retangulo } from './voador'

type Ponto = { readonly x: number; readonly y: number }
type Brilho = Ponto & { readonly raio: number; readonly forca: number }

/** Um canvas da sinapse: o canto dele na página em pixels CSS, o tamanho em células e o que vai dentro. */
export type Montagem = {
  readonly nome: 'larga' | 'topo' | 'contato'
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
  readonly k: number
  readonly terminal: Ponto & { readonly escala: number }
  readonly receptor: (Ponto & { readonly escala: number }) | null
  readonly cabo:
    | (AncorasDoCabo & {
        readonly raioInicial: number
        readonly raioFinal: number
        readonly pulsos: number
        readonly cauda: number
        readonly halo: number
      })
    | null
  readonly gotas: Ponto & { readonly quantas: number; readonly largura: number; readonly queda: number }
  /** Névoa dourada em volta das gotas. */
  readonly nevoa: readonly Brilho[]
  /** Só na larga: até onde ela acompanha a tela, e a que distância do alto. Dali em diante, sobe com a página. */
  readonly presa: { readonly alto: number; readonly trilho: number } | null
}

/** Escalas em que cada peça é desenhada. */
export const ESCALAS = { larga: 1, topo: 0.42, contato: 0.6 } as const

/** Do centro do bulbo até a borda direita da tela, em células. */
const BULBO_ATE_A_BORDA = 56
const BULBO_Y = 95
const RECEPTOR = { x: -12, y: 98 } as const
const CABO_ABAIXO_DA_RAIZ = 3
const LARGA_ALTURA = 264

type Larga = {
  readonly larguraDaTela: number
  readonly alturaDaTela: number
  readonly alturaDaPagina: number
  readonly k: number
  readonly botao: Retangulo
}

/** No computador, a sinapse fica presa à direita da tela, e o cabo termina no botão do Contato, no fim da página. */
export function montarLarga({ larguraDaTela, alturaDaTela, alturaDaPagina, k, botao }: Larga): Montagem {
  const fim = Math.floor(botao.x1 / k) - 1
  const esquerda = fim - 4
  const w = Math.ceil(larguraDaTela / k) - esquerda
  const bulbo = { x: w - BULBO_ATE_A_BORDA, y: BULBO_Y }
  const receptor = { x: bulbo.x + RECEPTOR.x, y: bulbo.y + RECEPTOR.y }
  const base = [receptor.x + RAIZ.x, receptor.y + RAIZ.y] as const
  const chegada = base[1] + CABO_ABAIXO_DA_RAIZ
  const alturaDaChegada = (chegada + 0.5) * k
  const meioDoBotao = (botao.y0 + botao.y1) / 2
  // Numa tela alta, o botão nunca sobe até onde o cabo chega: a sinapse inteira desce para encontrá-lo.
  const botaoNoFim = meioDoBotao - Math.max(0, alturaDaPagina - alturaDaTela)
  const alto = Math.max(0, Math.ceil((botaoNoFim - alturaDaChegada) / k) * k)
  return {
    nome: 'larga',
    x: esquerda * k,
    y: alto,
    w,
    h: LARGA_ALTURA,
    k,
    terminal: { ...bulbo, escala: ESCALAS.larga },
    receptor: { ...receptor, escala: ESCALAS.larga },
    cabo: {
      base,
      botao: [fim - esquerda, chegada],
      raioInicial: 8.4,
      raioFinal: 2.2,
      pulsos: 2,
      cauda: 30,
      halo: 9,
    },
    gotas: { x: bulbo.x, y: bulbo.y + 33, quantas: 58, largura: 36, queda: 40 },
    nevoa: [
      { x: receptor.x + 6, y: bulbo.y + 54, raio: 34, forca: 0.42 },
      // Um brilho em cada boca do terminal por onde as gotas saem.
      ...Array.from({ length: 7 }, (_, i) => ({ x: bulbo.x - 26 + i * 8.6, y: bulbo.y + 30, raio: 6, forca: 0.55 })),
    ],
    presa: { alto, trilho: Math.round(meioDoBotao - alturaDaChegada) + LARGA_ALTURA * k },
  }
}

type Topo = { readonly larguraDaTela: number; readonly k: number; readonly tecla: Retangulo }

/** No celular, o terminal pende do cabeçalho, e as gotas caem na tecla. */
export function montarTopo({ larguraDaTela, k, tecla }: Topo): Montagem {
  const centro = Math.round((tecla.x0 + tecla.x1) / 2 / k) - 2
  const chao = Math.round(tecla.y0 / k) - 1
  const esquerda = centro - 24
  return {
    nome: 'topo',
    x: esquerda * k,
    y: 0,
    w: Math.ceil(larguraDaTela / k) - esquerda,
    h: chao + 3,
    k,
    terminal: { x: centro - esquerda, y: chao - 25, escala: ESCALAS.topo },
    receptor: null,
    cabo: null,
    gotas: { x: centro + 1 - esquerda, y: chao - 12, quantas: 14, largura: 12, queda: 13 },
    nevoa: [{ x: centro + 1 - esquerda, y: chao - 6, raio: 16, forca: 0.4 }],
    presa: null,
  }
}

type Contato = {
  readonly larguraDaTela: number
  readonly k: number
  readonly secao: Retangulo
  readonly texto: Retangulo
  readonly formulario: Retangulo
  readonly botao: Retangulo
}

const CENTRO_ATE_A_BORDA = 43
const TERMINAL_ACIMA_DA_SECAO = 34
const PESCOCO_ACIMA_DO_BULBO = 92

/** No celular, o receptor fica ao lado do título, e o cabo desce pela margem direita até o botão. */
export function montarContato({ larguraDaTela, k, secao, texto, formulario, botao }: Contato): Montagem {
  const largura = Math.ceil(larguraDaTela / k)
  const centro = largura - CENTRO_ATE_A_BORDA
  const terminalY = Math.round(secao.y0 / k) - TERMINAL_ACIMA_DA_SECAO
  const receptorY = Math.floor(texto.y0 / k) - 34
  const fimX = Math.floor(botao.x1 / k) - 1
  const fimY = Math.floor((botao.y0 + botao.y1) / 2 / k)
  const esquerda = Math.min(centro - 32, fimX - 4)
  const topo = terminalY - PESCOCO_ACIMA_DO_BULBO
  const margem = Math.round((formulario.x1 + larguraDaTela) / 2 / k)
  // O cabo cabe na margem sem encostar no formulário, por mais estreita que ela seja.
  const raioDaMargem = Math.max(1.5, ((larguraDaTela - formulario.x1) / k - 2) / 2)
  return {
    nome: 'contato',
    x: esquerda * k,
    y: topo * k,
    w: largura - esquerda,
    h: fimY + 8 - topo,
    k,
    terminal: { x: centro - esquerda, y: terminalY - topo, escala: ESCALAS.contato },
    receptor: { x: centro - esquerda, y: receptorY - topo, escala: ESCALAS.contato },
    cabo: {
      base: [
        centro + Math.round(RAIZ.x * ESCALAS.contato) - esquerda,
        receptorY + Math.round(RAIZ.y * ESCALAS.contato) - topo,
      ],
      botao: [fimX - esquerda, fimY - topo],
      margem: margem - esquerda,
      raioInicial: Math.min(3.4, raioDaMargem),
      raioFinal: Math.min(2.2, raioDaMargem),
      pulsos: 3,
      cauda: 26,
      halo: 6,
    },
    gotas: {
      x: centro + 2 - esquerda,
      y: terminalY + 19 - topo,
      quantas: 24,
      largura: 19,
      queda: Math.max(4, receptorY - terminalY - 28),
    },
    nevoa: [{ x: centro + 2 - esquerda, y: Math.round((terminalY + receptorY) / 2) - topo, raio: 16, forca: 0.4 }],
    presa: null,
  }
}
