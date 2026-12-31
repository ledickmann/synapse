// Leva a peça de um Dendê até o alvo, por cima da página: a marreta, o sinal, os bits e a visita do que voa.
import { memoriaDaVisita } from '../memoria/visita'
import { CAIXA_VOADOR, criarQuadroVoador, desenharVoador, QUADRO_VOADOR } from '../mundo/voador'
import { descarregarQuadro } from '../pixel/buffer'
import { lerPaletaPixel } from '../pixel/paleta'
import { marcarGolpe, type Reacao } from './agir'
import type { Ponto } from './bracos'
import type { LugarDoDende } from './rede'
import { criarTelaDaObra } from './tela-da-obra'
import { ladoDaCarga } from './toques'
import { avancoDaVisita, trajetoDe, visita, type Trajeto } from './trajetos'

const LARGURA_DE_TABLET = 768

type Voo = {
  readonly seq: number
  readonly trajeto: Trajeto
  readonly inicioMs: number
  readonly k: number
  readonly posicionarVisita?: (tMs: number) => void
}

/** Serve a um voo por vez: uma tela segue a peça, outra mostra o golpe, e `corpo` é do que voa. Presas à página. */
export function criarPista(canvases: readonly HTMLCanvasElement[], corpo: HTMLCanvasElement) {
  const telas = canvases.map((canvas) => criarTelaDaObra(canvas, 'laranja'))
  const paleta = lerPaletaPixel(document.documentElement)
  const quadro = criarQuadroVoador()
  const pixels = new ImageData(quadro.w, quadro.h)
  corpo.width = quadro.w
  corpo.height = quadro.h
  let voo: Voo | null = null
  let golpe = false

  const encerrar = () => {
    voo = null
    for (const tela of telas) tela.ajustar(null)
    corpo.hidden = true
  }

  /** O que voa entra pela borda mais longe do toque, na altura dele. */
  const trazerVoador = (alvo: Ponto, larguraCss: number, k: number) => {
    const lado = alvo[0] * k < larguraCss / 2 ? -1 : 1
    const borda = lado === 1 ? 0 : Math.floor(larguraCss / k)
    const y = Math.round(alvo[1] - 12)
    const trajeto = visita(borda, lado, y, alvo)
    return {
      trajeto,
      posicionarVisita(tMs: number) {
        const x = Math.round(borda + lado * avancoDaVisita(tMs) - CAIXA_VOADOR.w / 2) + 1 - QUADRO_VOADOR.corpoX
        corpo.hidden = false
        corpo.style.width = `${quadro.w * k}px`
        corpo.style.height = `${quadro.h * k}px`
        corpo.style.left = `${x * k}px`
        corpo.style.top = `${(y - 14 - QUADRO_VOADOR.corpoY) * k}px`
        desenharVoador(quadro, paleta, tMs, lado)
        descarregarQuadro(quadro, pixels.data)
        corpo.getContext('2d')?.putImageData(pixels, 0, 0)
      },
    }
  }

  return {
    encerrar,
    livre: () => voo === null,
    desdeMs: () => voo?.inicioMs ?? 0,
    /** Hora do golpe que falta, ou `Infinity`. */
    golpeEm: () => (voo && !golpe ? voo.inicioMs + voo.trajeto.impactoMs : Number.POSITIVE_INFINITY),
    /** Começa um voo. `pagina` é a área a que ele fica preso, medida na janela. */
    comecar(reacao: Reacao, lugar: LugarDoDende | null, pagina: DOMRect, agoraMs: number, presoATela: boolean) {
      encerrar()
      for (const { style } of [...canvases, corpo]) style.position = presoATela ? 'fixed' : ''
      for (const { dataset } of canvases) dataset.quem = reacao.quem
      const k = lugar?.k ?? (pagina.width < LARGURA_DE_TABLET ? 2 : 3)
      const emCelulas = (x: number, y: number): Ponto => [
        Math.round((x - pagina.left) / k),
        Math.round((y - pagina.top) / k),
      ]
      const alvo = emCelulas(reacao.alvo.x, reacao.alvo.y)
      const chegada = lugar
        ? {
            trajeto: trajetoDe(
              reacao.ato,
              emCelulas(lugar.x, lugar.y),
              alvo,
              memoriaDaVisita.lerCampo('cliques')[0] ?? 0,
              reacao.acao.tipo === 'carga' ? ladoDaCarga(reacao.forca) : undefined,
            ),
          }
        : trazerVoador(alvo, pagina.width, k)
      golpe = false
      voo = { seq: reacao.seq, inicioMs: agoraMs - chegada.trajeto.adiantadoMs, k, ...chegada }
    },
    /** Desenha um quadro e diz se o voo continua. */
    passo(agoraMs: number): boolean {
      if (!voo) return false
      const { trajeto, inicioMs, k, posicionarVisita, seq } = voo
      const ms = agoraMs - inicioMs
      if (ms >= trajeto.duracaoMs) {
        if (!golpe) marcarGolpe(seq)
        encerrar()
        return false
      }
      for (const [i, tela] of telas.entries()) {
        const { w = 0, h = 0, canto, desenhar } = trajeto.telas[i] ?? {}
        const lugar = canto?.(ms)
        tela.ajustar(lugar ? { x: lugar[0] * k, y: lugar[1] * k, w, h, k } : null)
        if (lugar) tela.pintar((p) => desenhar?.(p.mover(-lugar[0], -lugar[1]), ms))
      }
      posicionarVisita?.(ms)
      if (!golpe && ms >= trajeto.impactoMs) {
        golpe = true
        marcarGolpe(seq)
      }
      return true
    },
  }
}
