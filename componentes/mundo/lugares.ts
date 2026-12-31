// Acha na página o lugar da sinapse e os vãos em que o Dendê voa.
import type { Janela } from './cena'
import { medirElemento, medirPecas } from './medidas'
import { ESCALAS, montarContato, montarLarga, montarTopo, type Montagem } from './montagem'
import { ALTURAS_VOADOR, CAIXA_VOADOR, zonaLivre, type Retangulo } from './voador'

/** Daqui para cima, a sinapse cabe ao lado do nome; abaixo, ela se divide entre o topo e o Contato. */
const LARGURA_DA_LARGA = 1024
const FOLGA_DO_VOO = 4
/**
 * Aparecem e somem, ou são só a tela de um Dendê, quase toda vazia: o voo não conta com o lugar deles. O balancim conta:
 * ele sobe e desce a coluna inteira.
 */
const NAO_CONTA =
  '.sinapse-obra:not(.sinapse-balancim > *), .sinapse-balao, .sinapse-tecla-balao, .sinapse-tecla-faisca, .sinapse-so-leitor, .sinapse-aceno-balao'

/** A sinapse aparece inteira ao lado da página? */
export const ehLarga = (largura: number) => largura >= LARGURA_DA_LARGA

/** Onde cada canvas da sinapse fica. `alturaDaPagina` não conta com eles: medida junto, a altura velha a seguraria. */
export function medirMontagens({ largura, altura, k }: Janela, alturaDaPagina: number): readonly Montagem[] {
  const contato = document.querySelector<HTMLElement>('#contato')
  const botao = contato && medirElemento('.sinapse-botao-grande', contato)
  if (!contato || !botao) return []
  if (ehLarga(largura)) return [montarLarga({ larguraDaTela: largura, alturaDaTela: altura, alturaDaPagina, k, botao })]
  const tecla = medirElemento('.sinapse-tecla')
  const secao = medirElemento('#contato')
  const texto = medirElemento('.sinapse-contato-texto', contato)
  const formulario = medirElemento('.sinapse-montador', contato)
  return [
    ...(tecla ? [montarTopo({ larguraDaTela: largura, k, tecla })] : []),
    ...(secao && texto && formulario
      ? [montarContato({ larguraDaTela: largura, k, secao, texto, formulario, botao })]
      : []),
  ]
}

/** Parte de cada seção em que o voo fica bem: acima da faixa, da rede, dos quadros e do botão, e na margem de Perguntas. */
function medirParte(secao: string, largura: number, cabecalho: number): Retangulo | null {
  const limite = medirElemento(`#${secao}`)
  const acimaDe = (seletor: string): Retangulo | null => {
    const peca = medirElemento(seletor)
    return limite && peca && { x0: peca.x0, y0: limite.y0, x1: largura, y1: peca.y0 }
  }
  switch (secao) {
    case 'topo': {
      const parte = acimaDe('.sinapse-marquee')
      return parte && { ...parte, y0: cabecalho }
    }
    case 'servicos':
      return acimaDe('.sinapse-rede-moldura')
    case 'trabalhos':
      return acimaDe('.sinapse-trabalho')
    case 'contato':
      return acimaDe('#contato .sinapse-botao-grande')
    default: {
      const lista = medirElemento('#perguntas details')
      return limite && lista && { ...limite, x0: 0, x1: lista.x0 }
    }
  }
}

function areaDaSinapse({ nome, x, k, terminal, w }: Montagem): Retangulo {
  const alcance = (ESCALAS[nome] * 46 + 2) * k
  return { x0: x + terminal.x * k - alcance, y0: 0, x1: x + w * k, y1: Number.POSITIVE_INFINITY }
}

/**
 * Vãos livres da página. Só a parte que chega à tela é medida, e uma vez: medir a página inteira de um golpe travaria a
 * entrada num aparelho lento.
 */
export function criarVaos({ largura, altura, k }: Janela, cabecalho: number, montagens: readonly Montagem[]) {
  const larga = ehLarga(largura)
  const tamanhos = ALTURAS_VOADOR.map((h) => ({ w: CAIXA_VOADOR.w * k, h: h * k }))
  const daSinapse = montagens.filter(({ nome }) => nome !== 'contato').map(areaDaSinapse)
  const partes = (larga ? ['topo', 'servicos', 'trabalhos', 'perguntas', 'contato'] : ['topo']).flatMap((secao) => {
    const elemento = document.getElementById(secao)
    const parte = medirParte(secao, largura, cabecalho)
    return elemento && parte ? [{ secao, elemento, parte }] : []
  })
  const prontos = new Map<string, Retangulo | null>()

  /** Vãos das partes à vista com a página rolada em `rolagem`. */
  return (rolagem: number): readonly Retangulo[] =>
    partes.flatMap(({ secao, elemento, parte }) => {
      const aMostra = Math.min(altura, parte.y1 - rolagem) - Math.max(cabecalho, parte.y0 - rolagem)
      if (tamanhos.every(({ h }) => aMostra < h)) return []
      let vao = prontos.get(secao)
      if (vao === undefined) {
        const pecas = [...medirPecas(elemento, NAO_CONTA), ...daSinapse]
        vao = tamanhos.reduce<Retangulo | null>(
          (achado, caixa) => achado ?? zonaLivre(parte, pecas, caixa, FOLGA_DO_VOO),
          null,
        )
        prontos.set(secao, vao)
      }
      return vao ? [vao] : []
    })
}
