// A mania de cada Dendê: o que ele faz sozinho, de vez em quando, com a peça dele. Desenho puro, com a origem no corpo.
import { empurrar, ler } from './acoes-montar'
import type { Ponto } from './bracos'
import { faseEm, naPose } from './compasso'
import type { Pincel } from './pincel'
import type { IdDende } from './rede'

export type Mania = {
  readonly duracaoMs: number
  readonly desenhar: (p: Pincel, tMs: number) => void
}

const LEITURA_MS = 1900
const ITENS_DO_MENU = 5
const PULINHO_MS = 264

/** Lê a planta e, com ela lida, olha para a letra e confirma com a cabeça. */
const conferirLetra: Mania = {
  duracaoMs: LEITURA_MS + 792,
  desenhar(p, tMs) {
    if (tMs < LEITURA_MS) {
      ler(p, tMs, {})
      return
    }
    const abaixa = Math.floor((tMs - LEITURA_MS) / 198) % 2
    p.corpo({ estado: 'happy', lookX: 1, lookY: 1, crouch: abaixa === 1 ? 1 : 0, crownLag: 1, groundShadow: true })
  },
}

/** Um pulinho por item do menu, com o olhar neles. */
const contarItens: Mania = {
  duracaoMs: (ITENS_DO_MENU + 1) * PULINHO_MS,
  desenhar(p, tMs) {
    const { pose } = faseEm(tMs, [66, 66, 66, 66])
    const contando = tMs < ITENS_DO_MENU * PULINHO_MS
    const pulo = contando ? naPose([0, 3, 4, 2], pose) : 0
    p.mover(0, -pulo).corpo({
      estado: contando ? 'focus' : 'happy',
      expr: 'normal',
      lookX: 1,
      crouch: contando && pose === 0 ? 1 : 0,
      crownLag: pulo > 0 ? 1 : 0,
      groundShadow: pulo === 0,
    })
  },
}

/** Ajeita a pilha de blocos que fica atrás dele. */
const ajeitarPilha: Mania = {
  duracaoMs: 1440,
  desenhar: (p, tMs) => empurrar(p.espelhar(), tMs, { semPeca: true }),
}

/** Passa o rolo na moldura em que pisa. */
const pintarMoldura: Mania = {
  duracaoMs: 2112,
  desenhar(p, tMs) {
    const { pose, avanco } = faseEm(tMs, [352, 352])
    const vai = pose === 0 ? avanco : 1 - avanco
    const mao: Ponto = [30 + Math.round(vai * 8), 19]
    p.corpo({
      estado: 'happy',
      expr: 'normal',
      lookX: 1,
      lookY: 1,
      crouch: 1,
      crownSway: pose === 0 ? 1 : -1,
      semBracoD: true,
      groundShadow: true,
    })
    p.ferramenta('rolo', mao, 180, [6, 12])
    p.braco(mao, 1)
  },
}

/** Agacha, bate de leve no chip e olha se ele responde. */
const conferirChip: Mania = {
  duracaoMs: 1716,
  desenhar(p, tMs) {
    const { pose } = faseEm(tMs, [264, 132, 176])
    const batendo = tMs < 1144
    const mao: Ponto = batendo && pose === 1 ? [31, 26] : [31, 20]
    p.corpo({
      estado: batendo ? 'focus' : 'happy',
      expr: 'normal',
      lookX: 1,
      lookY: 1,
      crouch: batendo ? 1 : 0,
      crownLag: pose === 1 ? 1 : 0,
      semBracoD: true,
      groundShadow: true,
    })
    if (batendo && pose === 1) p.estalo(33, 27, 1, p.paleta.azul)
    p.braco(mao, batendo ? 1 : 0)
  },
}

/** Descansa no balanço: quem sobe e desce é o balancim. */
const balancar: Mania = {
  duracaoMs: 2640,
  desenhar(p, tMs) {
    const lado = naPose<-1 | 0 | 1>([-1, 0, 1, 0], Math.floor(tMs / 330) % 4)
    p.corpo({ estado: 'happy', expr: 'normal', pose: 'espreguicar', lookX: 1, crownSway: lado })
  },
}

/** Vira o carimbo e olha a base dele. */
const olharCarimbo: Mania = {
  duracaoMs: 1980,
  desenhar(p, tMs) {
    const { pose } = faseEm(tMs, [330, 990, 660])
    const mao: Ponto = [30, naPose([15, 11, 13], pose)]
    p.corpo({
      estado: pose === 2 ? 'happy' : 'focus',
      expr: 'normal',
      lookX: 1,
      lookY: pose === 1 ? -1 : 0,
      crownLag: pose === 1 ? 1 : 0,
      semBracoD: true,
      groundShadow: true,
    })
    p.ferramenta('carimbo', mao, naPose([90, 180, 0], pose), [6, 2])
    p.braco(mao)
  },
}

/** Quanto o balancim sobe ou desce com ele. */
export const balancoDoBalancim = (tMs: number) => Math.round(Math.sin((tMs / balancar.duracaoMs) * Math.PI * 4) * 3)

/** O que voa tem a dele em `mundo/voador.ts`. */
export const MANIAS: Readonly<Record<Exclude<IdDende, 'voador'>, Mania>> = {
  pouso: conferirLetra,
  passeio: contarItens,
  operador: ajeitarPilha,
  trabalhos: pintarMoldura,
  leitor: conferirChip,
  perguntas: balancar,
  aceno: olharCarimbo,
}
