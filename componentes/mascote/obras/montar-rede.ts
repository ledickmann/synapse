// Liga a obra da rede à página: a medida do quadriculado, a agenda que ele divide com o motor e o botão sobre ele.
import { enderecoDoPixel, MAPA } from '../../memoria/mapa'
import { memoriaDaVisita } from '../../memoria/visita'
import { canteiro } from '../../rede/canteiro'
import { alturaNaLinha, calcularPostoDende, type Posto } from '../../rede/posto'
import { descansarArmado } from '../acoes-vida'
import { marcarGolpe } from '../agir'
import type { TipoAcao } from '../lei'
import type { Obra } from '../ObraDende'
import { assinarPonteiro, calcularOlhar } from '../ponteiro'
import { notificarReacaoDende } from '../rede'
import { desenharObraDaRede } from './rede'

const LARGURA_DE_TABLET = 768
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

  const aceso = (lin: number, col: number) => {
    const { endereco, mascara } = enderecoDoPixel(lin, col)
    return ((memoriaDaVisita.lerCampo('desenho')[endereco - MAPA.desenho[0]] ?? 0) & mascara) !== 0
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
      desenharObraDaRede(p, { posto, momento, aceso, vira: ladoDoAlvo }, (dele) =>
        descansarArmado(dele, movimento ? agoraMs : 0, {
          ...(movimento ? calcularOlhar(botao) : { blink: false }),
          estado: sobre ? 'happy' : 'idle',
        }),
      )
      if (movimento) marcarGolpe(canteiro.golpeDado(agoraMs))
      return momento.tipo !== 'descanso'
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
      const { left, width } = botao.getBoundingClientRect()
      ladoDoAlvo = alvo.x < left + width / 2 ? -1 : 1
      const gesto = tipo === 'dende' ? 'agrado' : ato === 'raio' ? 'raio' : ato === 'arremessar' ? 'envio' : 'longe'
      canteiro.gesticular(gesto, agoraMs)
      return false
    },
    sobre(novo) {
      sobre = novo
    },
    encerrar: largarPonteiro,
  }
}
