// Liga a obra da rede à página: a medida do quadriculado, a agenda que ele divide com o motor e o botão sobre ele.
import { enderecoDoPixel, MAPA } from '../../memoria/mapa'
import { memoriaDaVisita } from '../../memoria/visita'
import { canteiro } from '../../rede/canteiro'
import { GRADE } from '../../rede/modelo'
import { alturaNaLinha, calcularPostoDende, type Posto } from '../../rede/posto'
import { descansarArmado, dormir } from '../acoes-vida'
import { marcarGolpe } from '../agir'
import type { TipoAcao } from '../lei'
import { MANIAS } from '../manias'
import type { Obra } from '../ObraDende'
import { assinarPonteiro, calcularOlhar } from '../ponteiro'
import { IDS_DENDE, notificarReacaoDende, type EcoRedeDende } from '../rede'
import { maniaEm } from '../ritmo'
import { dormindoHa } from '../sono'
import { acenarAoVizinho } from './gestos'
import { desenharObraDaRede } from './rede'

const LARGURA_DE_TABLET = 768
const SEMENTE = IDS_DENDE.indexOf('operador')
/** Nestas, o motor da rede faz o pedido logo depois da reação, com os quadradinhos que mudam. */
const DO_MOTOR: ReadonlySet<TipoAcao> = new Set(['servico', 'acender', 'apagar', 'arrastar', 'baguncar', 'restaurar'])

const px = (valor: number) => `${valor}px`

/** Com menos movimento, ele fica parado ao lado do desenho pronto, com a marreta na mão (X4). */
export function criarObraDaRede(
  botao: HTMLElement,
  movimento: boolean,
): Obra & { readonly sobre: (sobre: boolean) => void } {
  const largarPonteiro = assinarPonteiro()
  let posto: Posto | null = null
  let ladoDoAlvo: -1 | 1 = 1
  let sobre = false
  let eco: EcoRedeDende | null = null

  const aceso = (lin: number, col: number) => {
    const { endereco, mascara } = enderecoDoPixel(lin, col)
    return ((memoriaDaVisita.lerCampo('desenho')[endereco - MAPA.desenho[0]] ?? 0) & mascara) !== 0
  }

  /** O bloco aceso mais perto da linha em que ele está, da esquerda para a direita. */
  const blocoPerto = (linha: number) => {
    const linhas = Array.from({ length: GRADE }, (_, lin) => lin).sort(
      (a, b) => Math.abs(a - linha) - Math.abs(b - linha),
    )
    for (const lin of linhas) for (let col = 0; col < GRADE; col++) if (aceso(lin, col)) return { lin, col }
    return null
  }

  return {
    id: 'operador',
    cor: 'azul',
    corpo: () => posto && [posto.corpoX, alturaNaLinha(posto, canteiro.em(performance.now()).linha)],
    medir() {
      const geometria = canteiro.geometria()
      posto = geometria && calcularPostoDende(geometria, window.innerWidth >= LARGURA_DE_TABLET ? 2 : 1)
      // Esconder quem tem o foco mandaria a pessoa de volta ao começo da página.
      botao.hidden = !posto && document.activeElement !== botao
      if (!posto) return null
      const { x, y, w, h } = posto.botao
      Object.assign(botao.style, { left: px(x), top: px(y), width: px(w), height: px(h) })
      return posto.tela
    },
    desenhar(p, agoraMs) {
      if (!posto) return false
      const momento = canteiro.em(movimento ? agoraMs : 0)
      let agindo = momento.tipo !== 'descanso'
      desenharObraDaRede(p, { posto, momento, aceso, vira: ladoDoAlvo }, (dele) => {
        const sono = dormindoHa(agoraMs)
        const naMania = movimento ? maniaEm(momento.ms, SEMENTE, MANIAS.operador.duracaoMs) : null
        if (sono !== null) dormir(dele, sono, {})
        else if (movimento && acenarAoVizinho(dele, eco, agoraMs)) agindo = true
        else if (naMania !== null) {
          agindo = true
          MANIAS.operador.desenhar(dele, naMania)
        } else
          descansarArmado(
            dele,
            movimento ? agoraMs : 0,
            { ...(movimento ? calcularOlhar(botao) : { blink: false }), estado: sobre ? 'happy' : 'idle' },
            SEMENTE,
          )
      })
      if (movimento) marcarGolpe(canteiro.golpeDado(agoraMs))
      return agindo
    },
    aoReagir({ acao: { tipo }, ato, alvo, seq }) {
      if (!movimento) return true
      const agoraMs = performance.now()
      if (tipo === 'resposta') {
        canteiro.gesticular('comemorar', agoraMs)
        return true
      }
      notificarReacaoDende({ origemId: 'operador', ...alvo, cor: 'azul' })
      if (DO_MOTOR.has(tipo)) {
        canteiro.anotar(seq)
        return true
      }
      if (tipo === 'pratica') return canteiro.gesticular('corda', agoraMs, seq)
      if (tipo === 'repetir') {
        // Bate de novo num bloco que já está no lugar: o desenho da pessoa não muda.
        const celula = blocoPerto(canteiro.em(agoraMs).linha)
        if (!celula) return canteiro.gesticular('corda', agoraMs, seq)
        canteiro.anotar(seq)
        canteiro.pedir({ tipo: 'bater', ...celula }, agoraMs)
        return true
      }
      const { left, width } = botao.getBoundingClientRect()
      ladoDoAlvo = alvo.x < left + width / 2 ? -1 : 1
      const gesto =
        tipo === 'dende' || tipo === 'cadeia'
          ? 'agrado'
          : ato === 'raio'
            ? 'raio'
            : ato === 'arremessar'
              ? 'envio'
              : 'longe'
      canteiro.gesticular(gesto, agoraMs)
      return false
    },
    aoCarregar(segurando) {
      if (segurando) canteiro.gesticular('carga', performance.now())
      else canteiro.largar(performance.now())
    },
    aoEco(novo) {
      if (movimento) eco = novo
    },
    sobre(novo) {
      sobre = novo
    },
    encerrar: largarPonteiro,
  }
}
