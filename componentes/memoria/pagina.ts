// O que a memória guarda da página: o que está aberto, filtrado e escolhido, e quantas ações houve. Só contas.
import { TRABALHOS_FILTROS } from '@/lib/texto'
import { TRABALHOS_REAIS } from '@/lib/trabalhos'
import type { Acao } from '../mascote/lei'
import type { CampoMemoria } from './mapa'
import type { Escrita, Memoria } from './memoria'

/** Filtros, seção, assunto e formato são a posição de cada um na lista dele; abertos, um bit por item. */
export type EstadoDaPagina = {
  readonly ligada: boolean
  readonly bastidores: boolean
  readonly secao: number
  readonly trabalhosAbertos: number
  readonly filtroTrabalhos: number
  readonly perguntasAbertas: number
  readonly filtroPerguntas: number
  readonly assunto: number
  readonly formato: number
}

/** Número sem sinal, com o byte menor primeiro. O que passa do tamanho dá a volta e recomeça do zero. */
export const emBytes = (valor: number, quantos: number) =>
  Uint8Array.from({ length: quantos }, (_, i) => Math.floor(valor / 256 ** i) % 256)

/** O número guardado em `bytes`, com o menor primeiro. */
export const deBytes = (bytes: Uint8Array) => bytes.reduce((soma, byte, i) => soma + byte * 256 ** i, 0)

export function codificarPagina(p: EstadoDaPagina) {
  return {
    secao: Uint8Array.of(p.secao),
    trabalhos: Uint8Array.of(p.trabalhosAbertos),
    perguntas: emBytes(p.perguntasAbertas, 2),
    filtros: Uint8Array.of((p.filtroTrabalhos << 4) | p.filtroPerguntas),
    contato: Uint8Array.of((p.assunto << 4) | p.formato),
    estado: Uint8Array.of((p.ligada ? 1 : 0) | (p.bastidores ? 2 : 0)),
  } satisfies Partial<Record<CampoMemoria, Uint8Array>>
}

/** Trabalhos que um filtro deixa na página, um bit cada. Os outros saem dela, e com eles os detalhes abertos. */
function visiveisCom(filtro: number): number {
  const categoria = TRABALHOS_FILTROS[filtro]?.id
  return TRABALHOS_REAIS.reduce(
    (bits, trabalho, i) => (categoria === 'todos' || categoria === trabalho.categoria ? bits | (1 << i) : bits),
    0,
  )
}

/** Como a página fica depois da ação. As que não mexem nela a deixam igual. */
export function depoisDe(p: EstadoDaPagina, { tipo, indice }: Acao): EstadoDaPagina {
  switch (tipo) {
    case 'ligar':
      return { ...p, ligada: true }
    case 'bastidores':
      return { ...p, bastidores: !p.bastidores }
    case 'secao':
      return { ...p, secao: indice }
    case 'detalhes':
      return { ...p, trabalhosAbertos: p.trabalhosAbertos ^ (1 << indice) }
    case 'filtro-trabalhos':
      return { ...p, filtroTrabalhos: indice, trabalhosAbertos: p.trabalhosAbertos & visiveisCom(indice) }
    case 'pergunta':
      return { ...p, perguntasAbertas: p.perguntasAbertas ^ (1 << indice) }
    case 'filtro-perguntas':
      return { ...p, filtroPerguntas: indice, perguntasAbertas: 0 }
    case 'assunto':
      return { ...p, assunto: indice }
    case 'formato':
      return { ...p, formato: indice }
    default:
      return p
  }
}

/** Grava uma ação: como a página fica, mais um nas ações e, se veio de um clique, mais um nos cliques. */
export function gravarAcao(
  memoria: Memoria,
  acao: Acao,
  antes: EstadoDaPagina,
  porClique: boolean,
): readonly Escrita[] {
  const maisUm = (campo: 'cliques' | 'acoes', quanto: number) => {
    const bytes = memoria.lerCampo(campo)
    return emBytes(deBytes(bytes) + quanto, bytes.length)
  }
  return memoria.escrever({
    cliques: maisUm('cliques', porClique ? 1 : 0),
    acoes: maisUm('acoes', 1),
    ...codificarPagina(depoisDe(antes, acao)),
  })
}
