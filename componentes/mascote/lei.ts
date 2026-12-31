// A lei da reação: para cada ação do visitante ou do site, qual Dendê reage e o que ele faz (X10). Só contas.
import { OPCOES_ASSUNTO_WHATSAPP, OPCOES_FORMATO_WHATSAPP } from '@/lib/contato'
import { PERGUNTAS, SERVICOS } from '@/lib/oferta'
import { NOME_GIGANTE, PERGUNTAS_FILTROS, TRABALHOS_FILTROS } from '@/lib/texto'
import { TRABALHOS_REAIS } from '@/lib/trabalhos'
import type { Ato } from './atos'
import { IDS_DENDE, type IdDende } from './rede'

const numeros = (quantos: number) => Array.from({ length: quantos }, (_, i) => String(i))
const idsDe = (opcoes: readonly { readonly id: string }[]) => opcoes.map(({ id }) => id)

/** Tipos de ação e, nos que pedem, os valores aceitos. A posição do valor na lista é o número que vai para a memória. */
export const VALORES = {
  ligar: null,
  ponto: null,
  letra: numeros(NOME_GIGANTE.length),
  dende: IDS_DENDE,
  repetir: IDS_DENDE,
  carga: IDS_DENDE,
  cadeia: IDS_DENDE,
  secao: ['topo', 'servicos', 'trabalhos', 'quem', 'perguntas', 'contato'],
  servico: idsDe(SERVICOS),
  pratica: null,
  acender: null,
  apagar: null,
  arrastar: null,
  baguncar: null,
  restaurar: null,
  resposta: null,
  neuronio: null,
  chip: numeros(8),
  coordenadas: null,
  direta: null,
  bastidores: null,
  'filtro-trabalhos': idsDe(TRABALHOS_FILTROS),
  detalhes: numeros(TRABALHOS_REAIS.length),
  trabalho: numeros(TRABALHOS_REAIS.length),
  pergunta: numeros(PERGUNTAS.length),
  'filtro-perguntas': idsDe(PERGUNTAS_FILTROS),
  assunto: idsDe(OPCOES_ASSUNTO_WHATSAPP),
  formato: idsDe(OPCOES_FORMATO_WHATSAPP),
  whatsapp: null,
  outro: null,
} as const satisfies Readonly<Record<string, readonly string[] | null>>

export type TipoAcao = keyof typeof VALORES

/** Uma ação. `indice` é a posição do valor em `VALORES`, ou zero nas que não têm valor. */
export type Acao = { readonly tipo: TipoAcao; readonly indice: number }

type Regra = { readonly quem: IdDende | 'mais-perto' | 'ele-mesmo'; readonly ato: Ato | 'oficio' }

/** O que cada um repete com dois toques. */
export const OFICIO: Readonly<Record<IdDende, Ato>> = {
  pouso: 'martelar',
  passeio: 'arremessar',
  operador: 'bater',
  trabalhos: 'martelar',
  leitor: 'erguer',
  perguntas: 'apertar',
  aceno: 'carimbar',
  voador: 'voar',
}

/** Ação sem linha aqui não compila. */
export const LEI = {
  ligar: { quem: 'pouso', ato: 'martelar' },
  ponto: { quem: 'mais-perto', ato: 'lancar' },
  letra: { quem: 'pouso', ato: 'lancar' },
  dende: { quem: 'ele-mesmo', ato: 'assustar' },
  repetir: { quem: 'ele-mesmo', ato: 'oficio' },
  carga: { quem: 'ele-mesmo', ato: 'arremessar' },
  cadeia: { quem: 'ele-mesmo', ato: 'comemorar' },
  secao: { quem: 'passeio', ato: 'arremessar' },
  servico: { quem: 'operador', ato: 'assentar' },
  pratica: { quem: 'operador', ato: 'puxar' },
  acender: { quem: 'operador', ato: 'bater' },
  apagar: { quem: 'operador', ato: 'puxar' },
  arrastar: { quem: 'operador', ato: 'bater' },
  baguncar: { quem: 'operador', ato: 'arremessar' },
  restaurar: { quem: 'operador', ato: 'varrer' },
  resposta: { quem: 'operador', ato: 'comemorar' },
  neuronio: { quem: 'operador', ato: 'raio' },
  chip: { quem: 'leitor', ato: 'erguer' },
  coordenadas: { quem: 'leitor', ato: 'erguer' },
  direta: { quem: 'leitor', ato: 'empurrar' },
  bastidores: { quem: 'leitor', ato: 'apertar' },
  'filtro-trabalhos': { quem: 'trabalhos', ato: 'martelar' },
  detalhes: { quem: 'trabalhos', ato: 'martelar' },
  trabalho: { quem: 'trabalhos', ato: 'martelar' },
  pergunta: { quem: 'perguntas', ato: 'apertar' },
  'filtro-perguntas': { quem: 'perguntas', ato: 'apertar' },
  assunto: { quem: 'aceno', ato: 'carimbar' },
  formato: { quem: 'aceno', ato: 'carimbar' },
  whatsapp: { quem: 'mais-perto', ato: 'arremessar' },
  outro: { quem: 'mais-perto', ato: 'lancar' },
} as const satisfies Readonly<Record<TipoAcao, Regra>>

const ehTipo = (texto: string): texto is TipoAcao => Object.hasOwn(VALORES, texto)

/** Lê o `data-acao` de um elemento, como `pergunta:3` ou `whatsapp`. Texto fora da lista dá `null`. */
export function lerAcao(texto: string): Acao | null {
  const [tipo = '', valor, ...sobra] = texto.split(':')
  if (!ehTipo(tipo) || sobra.length > 0) return null
  const aceitos: readonly string[] | null = VALORES[tipo]
  if (!aceitos) return valor === undefined ? { tipo, indice: 0 } : null
  const indice = valor === undefined ? -1 : aceitos.indexOf(valor)
  return indice < 0 ? null : { tipo, indice }
}

type NaTela = { readonly id: IdDende; readonly x: number; readonly y: number }

/**
 * Quem reage: o da regra, se estiver na tela; senão, o mais perto do ponto. Sem ninguém à vista, vem o que voa. Ele não
 * concorre com os outros, porque mora no fundo da página.
 */
export function escolherQuem(
  { tipo, indice }: Acao,
  alvo: { readonly x: number; readonly y: number },
  naTela: readonly NaTela[],
): IdDende {
  const { quem }: Regra = LEI[tipo]
  const daRegra = naTela.find(({ id }) => id === (quem === 'ele-mesmo' ? IDS_DENDE[indice] : quem))
  if (daRegra) return daRegra.id
  const longe = ({ x, y }: NaTela) => Math.hypot(x - alvo.x, y - alvo.y)
  const [perto] = naTela.filter(({ id }) => id !== 'voador').sort((a, b) => longe(a) - longe(b))
  return perto?.id ?? 'voador'
}

/** O que ele faz: o ato da regra, se a ação é dele ou de qualquer um. Quem só substitui lança a marreta. */
export function atoDe({ tipo, indice }: Acao, quem: IdDende): Ato {
  const regra: Regra = LEI[tipo]
  const ato = regra.ato === 'oficio' ? OFICIO[quem] : regra.ato
  if (regra.quem === 'ele-mesmo') return IDS_DENDE[indice] === quem ? ato : 'lancar'
  if (quem === 'voador') return 'lancar'
  return regra.quem === 'mais-perto' || regra.quem === quem ? ato : 'lancar'
}

/** Se a ação é um toque no próprio Dendê, e não um pedido em outro lugar da página. */
export const ehNoDende = ({ tipo }: Acao): boolean => LEI[tipo].quem === 'ele-mesmo'
