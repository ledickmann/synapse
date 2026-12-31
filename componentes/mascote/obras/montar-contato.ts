// Liga a obra do Contato à página: o botão do WhatsApp em que o cabo encaixa, e o balão do creme.
import { CONTATO_DENDE_FALAS } from '@/lib/texto'
import { lugarNoLayout } from '../../mundo/medidas'
import type { MontarObra } from '../DendeDaSecao'
import {
  corpoDoCreme,
  desenharCreme,
  desenharEncaixe,
  desenharPlugue,
  medirPlugue,
  TAREFAS_DO_PLUGUE,
  VOLTA_DO_PLUGUE_MS,
  type MedidaDoPlugue,
} from './contato'
import { criarObraDaSecao } from './secao'

const TOQUE_MINIMO = 44
const FALA_MS = 2400
const FALA_DA_MENSAGEM = 1

export const montarContato: MontarObra = (raiz, botao, movimento) => {
  const balao = raiz.querySelector<HTMLElement>('.sinapse-aceno-balao')
  let medida: MedidaDoPlugue | null = null
  let fala = 0
  let falaAteMs = 0
  let alegre = false

  const falar = () => {
    if (!balao) return
    // Sem movimento ninguém redesenha a tempo de fechar o balão.
    const respondendo = movimento && performance.now() < falaAteMs
    const visivel = String(alegre || respondendo)
    if (balao.dataset.visivel !== visivel) balao.dataset.visivel = visivel
    const texto = CONTATO_DENDE_FALAS[respondendo ? fala % CONTATO_DENDE_FALAS.length : 0]
    if (texto && balao.dataset.fala !== texto) balao.dataset.fala = texto
  }

  const obra = criarObraDaSecao(
    {
      id: 'aceno',
      cor: 'creme',
      corDoAviso: 'whatsapp',
      botao,
      tarefas: TAREFAS_DO_PLUGUE,
      voltaMs: VOLTA_DO_PLUGUE_MS,
      medir() {
        const canto = lugarNoLayout(raiz)
        const secao = raiz.closest('section')
        const alvo = secao?.querySelector<HTMLElement>('.sinapse-botao-grande')
        const formulario = secao?.querySelector<HTMLElement>('.sinapse-montador')
        if (!alvo) return null
        const { x, y } = lugarNoLayout(alvo)
        medida = medirPlugue(
          { x: x - canto.x, y: y - canto.y, w: alvo.offsetWidth, h: alvo.offsetHeight },
          window.innerWidth,
          document.documentElement.clientWidth - canto.x,
        )
        if (!medida) return null
        const { tela } = medida
        const { k } = tela
        if (balao) {
          // No celular, no meio do vão entre o formulário e o botão; no computador, ao lado dele.
          const [corpoX, corpoY] = corpoDoCreme(medida, { tipo: 'descanso', ms: 0, volta: 0 })
          const fimDoFormulario = formulario ? lugarNoLayout(formulario).y + formulario.offsetHeight : y
          balao.style.left = k === 2 ? `${tela.x + (corpoX + 34) * k}px` : ''
          balao.style.top =
            k === 2
              ? `${tela.y + corpoY * k}px`
              : `${Math.round((fimDoFormulario + y - balao.offsetHeight) / 2 - canto.y)}px`
        }
        const [w, h] = [Math.max(TOQUE_MINIMO, 26 * k), Math.max(TOQUE_MINIMO, 28 * k)]
        return { tela, botao: { dx: (26 * k - w) / 2, dy: (28 * k - h) / 2, w, h } }
      },
      corpo: (momento) => (medida ? corpoDoCreme(medida, momento) : [0, 0]),
      tarefaDe({ acao: { tipo } }, agoraMs) {
        const mensagem = tipo === 'assunto' || tipo === 'formato' || tipo === 'repetir'
        if (mensagem || tipo === 'dende') {
          fala = mensagem ? FALA_DA_MENSAGEM : fala + 1
          falaAteMs = agoraMs + FALA_MS
        }
        return mensagem ? 'carimbar' : null
      },
      desenhar({ p, dele, momento, livre }) {
        if (!medida) return
        falar()
        desenharPlugue(p, medida, momento)
        desenharCreme(dele, momento, livre)
        desenharEncaixe(p, medida, momento)
      },
      aoMudarDeTela(visivel) {
        if (!visivel && balao) balao.dataset.visivel = 'false'
        return false
      },
    },
    movimento,
  )
  return {
    ...obra,
    alegrar(novo) {
      alegre = novo
      obra.alegrar(novo)
    },
  }
}
