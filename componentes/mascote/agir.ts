// Cada ação passa por aqui: grava na memória, escolhe quem reage e avisa. A conta é de `lei.ts`; aqui só há página.
import { gravarAcao, type EstadoDaPagina } from '../memoria/pagina'
import type { Escrita } from '../memoria/memoria'
import { memoriaDaVisita } from '../memoria/visita'
import { temMoldura } from '../mundo/medidas'
import type { Ato } from './atos'
import { atoDe, ehNoDende, escolherQuem, LEI, lerAcao, type Acao, type TipoAcao } from './lei'
import { dendesNaTela, type IdDende, type LugarDoDende } from './rede'

/** Ponto da janela, em pixels. */
export type PontoNaTela = { readonly x: number; readonly y: number }

/** `clique` conta nos cliques; `gesto` é o que a pessoa faz sem clicar; `site` é o que a página faz sozinha. */
type Origem = 'clique' | 'gesto' | 'site'

export type Reacao = {
  /** Ordem entre as reações a quem visita, a partir de 1. As do site têm zero. */
  readonly seq: number
  readonly acao: Acao
  readonly origem: Origem
  readonly quem: IdDende
  readonly ato: Ato
  readonly alvo: PontoNaTela
  readonly escritas: readonly Escrita[]
  /** Numa carga, quanto o bloco cresceu, de 0 a 1. */
  readonly forca: number
}

type Palco = {
  /** O invólucro da página, onde os testes leem o que aconteceu. */
  readonly raiz: HTMLElement
  readonly movimento: boolean
  /** Desenha o que sai da mão de quem reage. Sem `lugar`, vem o que voa. */
  readonly voar: (reacao: Reacao, lugar: LugarDoDende | null) => void
}

const ouvintes = new Set<(reacao: Reacao) => void>()
const MARCAS = ['reacoes', 'quem', 'ato', 'alvo', 'golpe'] as const
let palco: Palco | null = null
let seq = 0
let secaoAtual = 0

/** Ouve toda reação, de quem visita e do site. */
export function ouvirReacoes(ouvir: (reacao: Reacao) => void): () => void {
  ouvintes.add(ouvir)
  return () => ouvintes.delete(ouvir)
}

/** A seção em que a página já estava quando a arte abriu: ninguém rolou até ela. */
export function anotarSecao(indice: number): void {
  secaoAtual = indice
}

/** Liga a lei enquanto a arte está ligada. */
export function ligarLei(novo: Palco): () => void {
  palco = novo
  return () => {
    if (palco !== novo) return
    palco = null
    for (const marca of MARCAS) delete novo.raiz.dataset[marca]
  }
}

/** Anota que o impacto desta reação foi desenhado. Quem chama é a obra ou o voo, no quadro do golpe. */
export function marcarGolpe(qual: number): void {
  if (palco && qual > Number(palco.raiz.dataset.golpe ?? 0)) palco.raiz.dataset.golpe = String(qual)
}

/** O que a página mostra agora, lido dela mesma: uma pergunta pode abrir sem clique, pela busca do navegador. */
function lerPagina(raiz: HTMLElement): EstadoDaPagina {
  const comAcao = (tipo: TipoAcao, filtro = '') =>
    Array.from(raiz.querySelectorAll<HTMLElement>(`[data-acao^="${tipo}:"]${filtro}`), (el) => ({
      el,
      indice: lerAcao(el.dataset.acao ?? '')?.indice ?? 0,
    }))
  const abertos = (tipo: TipoAcao) =>
    comAcao(tipo).reduce((bits, { el, indice }) => (el.closest('details')?.open ? bits | (1 << indice) : bits), 0)
  const escolhido = (tipo: TipoAcao) => comAcao(tipo, '[aria-pressed="true"]')[0]?.indice ?? 0
  return {
    ligada: true,
    bastidores: raiz.dataset.xray === 'true',
    secao: secaoAtual,
    trabalhosAbertos: abertos('detalhes'),
    filtroTrabalhos: escolhido('filtro-trabalhos'),
    perguntasAbertas: abertos('pergunta'),
    filtroPerguntas: escolhido('filtro-perguntas'),
    assunto: escolhido('assunto'),
    formato: escolhido('formato'),
  }
}

/** Uma ação aconteceu em `alvo`. No calmo não há quem reaja, e devolve `null`. */
export function agir(acao: Acao, alvo: PontoNaTela, origem: Origem, forca = 0): Reacao | null {
  if (!palco) return null
  const { raiz, movimento, voar } = palco
  if (acao.tipo === 'secao') secaoAtual = acao.indice
  const escritas = gravarAcao(memoriaDaVisita, acao, lerPagina(raiz), origem === 'clique')
  const naTela = dendesNaTela(LEI[acao.tipo].quem)
  const quem = escolherQuem(acao, alvo, naTela)
  const doSite = origem === 'site'
  const reacao: Reacao = {
    seq: doSite ? 0 : ++seq,
    acao,
    origem,
    quem,
    ato: atoDe(acao, quem),
    alvo,
    escritas,
    forca,
  }
  // O que o site faz sozinho só interessa a quem cuida daquilo: ninguém entra em cena porque a página rolou.
  if (doSite && quem !== LEI[acao.tipo].quem) return reacao
  if (!doSite) {
    raiz.dataset.reacoes = String(reacao.seq)
    raiz.dataset.quem = quem
    raiz.dataset.ato = reacao.ato
    raiz.dataset.alvo = `${Math.round(alvo.x)},${Math.round(alvo.y)}`
  }
  // Chamado para lançar, o que voa vem para a frente da página, mesmo que já esteja passando lá atrás.
  const visita = quem === 'voador' && !ehNoDende(acao)
  const dele = visita ? undefined : naTela.find(({ id }) => id === quem)
  if (!movimento) {
    dele?.aoReagir?.(reacao)
    marcarGolpe(reacao.seq)
  } else if (!dele?.aoReagir?.(reacao)) voar(reacao, dele ?? null)
  for (const ouvir of ouvintes) ouvir(reacao)
  return reacao
}

/** Se uma moldura da página cobre o mundo onde este elemento está. */
function cobreOMundo(elemento: Element | null): boolean {
  for (let e = elemento; e && e !== palco?.raiz; e = e.parentElement) if (temMoldura(getComputedStyle(e))) return true
  return false
}

/** O Dendê à vista neste ponto, se houver. O que voa mora no fundo: atrás de uma moldura, ninguém o vê. */
export function dendeEm({ x, y }: PontoNaTela, tocadoEm: Element): IdDende | null {
  const [w, h] = [26, 28]
  const tocado = dendesNaTela().find(
    (dende) => Math.abs(dende.x - x) <= (w / 2) * dende.k && Math.abs(dende.y - y) <= (h / 2) * dende.k,
  )
  return tocado && !(tocado.id === 'voador' && cobreOMundo(tocadoEm)) ? tocado.id : null
}
