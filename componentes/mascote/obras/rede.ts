// A obra da rede: o azul num elevador ao lado do quadriculado, pondo e tirando os blocos. Contas e desenho, sem página.
import { ALVO_BATIDA, bater, corpoDoLance, desenharGolpe } from '../acoes-bater'
import { ARREMESSO, arremessar, raio, varrer } from '../acoes-enviar'
import { empurrar, puxar } from '../acoes-montar'
import { assustar, COMEMORACAO_MS, comemorar, SUSTO_MS } from '../acoes-vida'
import { arremesso } from '../ato'
import type { Ponto } from '../bracos'
import { entre } from '../compasso'
import type { Pincel } from '../pincel'
import type { CelulaSensor } from '../../rede/geometria'
import { GRADE } from '../../rede/modelo'
import { TEMPOS, type MomentoDaRede } from '../../rede/obra'
import { alturaNaLinha, MAO_DO_BLOCO_Y, meioDa, type Posto } from '../../rede/posto'

export type CenaDaRede = {
  readonly posto: Posto
  readonly momento: MomentoDaRede
  /** Se um quadradinho do desenho guarda 1. */
  readonly aceso: (lin: number, col: number) => boolean
  /** Lado do alvo de quem lança para longe. */
  readonly vira: -1 | 1
}

/** Quanto o bloco voa até cair no quadriculado, e o intervalo entre um e outro. */
const PUNHADO = { soltaMs: 160, vooMs: 300, cadaMs: 25 } as const
const BRILHO_DO_ENCAIXE_MS = 160

const desacelera = (k: number) => 1 - (1 - Math.min(1, Math.max(0, k))) ** 2

/** Mastro, plataforma e a pilha de blocos atrás dele. */
export function desenharElevador(
  p: Pincel,
  { grade, corpoX, mastroX, plataformaAteX, tela }: Posto,
  pes: number,
): void {
  const { fundoBaixo, azul, ceu, linha } = p.paleta
  const [alto, baixo] = [grade.y - 6, grade.y + GRADE * grade.passo + 6]
  p.caixa(mastroX - 1, alto - 1, 11, baixo - alto + 2, fundoBaixo, 0.85)
  p.caixa(mastroX, alto, 1, baixo - alto, azul)
  p.caixa(mastroX + 8, alto, 1, baixo - alto, linha)
  for (let y = alto; y < baixo; y += 8) {
    const volta = ((y - alto) / 8) % 2 === 1
    for (let i = 1; i < 8 && y + i < baixo; i++) p.ponto(mastroX + (volta ? 8 - i : i), y + i, linha)
    p.caixa(mastroX, y, 9, 1, ceu)
  }
  const [x, w] = [mastroX - 2, plataformaAteX - mastroX + 2]
  p.caixa(x - 1, pes - 1, w + 2, 6, fundoBaixo)
  p.caixa(x, pes, w, 4, ceu)
  p.caixa(x, pes, w, 1, azul)
  p.caixa(x, pes + 3, w, 1, linha)
  for (let i = 7; i < w - 3; i += 12) p.caixa(x + i, pes + 1, 1, 2, linha)

  const lado = grade.passo
  const colunas = tela.k === 2 ? [-10, -5] : [-3]
  for (const [i, dx] of colunas.entries())
    for (let j = 0; j < 2 - i; j++) p.bloco(corpoX + dx, pes - lado / 2 - j * (lado + 1), lado, azul)
}

/** O bloco preso à marreta: onde ele espera a batida, a contar do corpo. */
const esperaDoBloco = (lado: number) => ALVO_BATIDA[0] + 1 + Math.floor(lado / 2)

function rastro(p: Pincel, x: number, y: number, ate: number, lado: number) {
  for (let i = 1; i < 6; i++) {
    const atras = x - i * lado
    if (atras > ate) p.caixa(atras - lado / 2, y - lado / 2 + 1, lado - 1, lado - 2, p.paleta.dourado, 0.6 - i * 0.1)
  }
}

/** Desenha o elevador e o que o azul está fazendo. `descansar` é de quem conhece a página: para onde ele olha. */
export function desenharObraDaRede(
  p: Pincel,
  { posto, momento, aceso, vira }: CenaDaRede,
  descansar: (p: Pincel) => void,
): void {
  const { grade, corpoX, tela } = posto
  const { tipo, trabalho, ms, linha } = momento
  const lado = grade.passo
  const { azul, dourado, rosa } = p.paleta
  const corpoY = alturaNaLinha(posto, linha)
  desenharElevador(p, posto, corpoY + 28)
  const dele = p.mover(corpoX, corpoY)
  const meio = ({ lin, col }: CelulaSensor): Ponto => [meioDa(grade.x, lado, col), meioDa(grade.y, lado, lin)]
  const semPeca = { semPeca: true } as const
  const espera = corpoX + esperaDoBloco(lado)

  switch (tipo) {
    case 'descanso':
      descansar(dele)
      return
    case 'bater':
    case 'arrastar': {
      if (!trabalho || !('lin' in trabalho)) return
      const [x, y] = meio(trabalho)
      const batida = Math.max(0, ms - TEMPOS.sobeMs)
      // Nas linhas de cima o corpo já parou no teto: só a marreta sobe até o bloco.
      bater(dele, batida, {
        ...semPeca,
        alvo: [ALVO_BATIDA[0], Math.round(y) - corpoY - MAO_DO_BLOCO_Y + ALVO_BATIDA[1]],
      })
      const desde = (batida % TEMPOS.voltaMs) - (TEMPOS.golpeMs - TEMPOS.sobeMs)
      if (desde < 0) {
        p.bloco(espera, y, lado, azul)
        return
      }
      const encaixa = TEMPOS.encaixeMs - TEMPOS.golpeMs
      if (desde < encaixa) {
        const aqui = entre(espera, x, desacelera(desde / encaixa))
        rastro(p, aqui, y, espera, lado)
        p.bloco(aqui, y, lado, dourado)
      } else if (desde < encaixa + BRILHO_DO_ENCAIXE_MS) p.estalo(x, y, desde < encaixa + 80 ? 1 : 2, dourado)
      return
    }
    case 'puxar': {
      if (!trabalho || !('lin' in trabalho)) return
      const [x, y] = meio(trabalho)
      const volta = desacelera((ms - TEMPOS.golpeMs) / (TEMPOS.encaixeMs - TEMPOS.golpeMs))
      const lanca = Math.min(1, ms / TEMPOS.sobeMs)
      const ponta = ms < TEMPOS.golpeMs ? entre(espera, x, lanca) : entre(x, espera, volta)
      puxar(dele, ms, { ...semPeca, alvo: [ponta - corpoX, Math.round(y) - corpoY] })
      p.bloco(ms < TEMPOS.golpeMs ? x : ponta, y, lado, ms < TEMPOS.golpeMs ? azul : dourado)
      if (ms >= TEMPOS.golpeMs) desenharGolpe(p, ms - TEMPOS.golpeMs, [x, y], azul)
      return
    }
    case 'regravar': {
      empurrar(dele, ms, semPeca)
      const descida = (ms - TEMPOS.sobeMs) / TEMPOS.linhaMs
      if (descida < 0 || descida >= GRADE) return
      const lin = Math.floor(descida)
      const chega = desacelera(descida - lin)
      for (let col = 0; col < GRADE; col++) {
        if (!aceso(lin, col)) continue
        const [x, y] = meio({ lin, col })
        p.bloco(entre(espera, x, chega), y, lado, dourado)
      }
      return
    }
    case 'baguncar': {
      arremessar(dele, ms + ARREMESSO.soltaMs - PUNHADO.soltaMs, { ...semPeca, cor: rosa })
      if (!trabalho || !('celulas' in trabalho)) return
      for (const [i, celula] of trabalho.celulas.entries()) {
        const voa = (ms - PUNHADO.soltaMs - i * PUNHADO.cadaMs) / PUNHADO.vooMs
        if (voa < 0) continue
        const alvo = meio(celula)
        const [x, y] = arremesso([corpoX + 31, corpoY + 4], alvo, 20, voa)
        if (voa < 1) p.bloco(x, y, lado, rosa)
        else if (voa < 1.5) p.estalo(alvo[0], alvo[1], voa < 1.25 ? 1 : 2, rosa)
      }
      return
    }
    case 'restaurar': {
      varrer(dele, ms, semPeca)
      if (!trabalho || !('celulas' in trabalho)) return
      const leva = Math.min(1, Math.max(0, (ms - 120) / 340))
      for (const celula of trabalho.celulas) {
        const [x, y] = meio(celula)
        if (leva < 1) p.bloco(entre(x, espera, leva), entre(y, corpoY + 24, leva), lado, rosa, true, 1 - leva * 0.6)
      }
      return
    }
    case 'comemorar':
      comemorar(dele, ms % COMEMORACAO_MS, {})
      return
    case 'agrado':
      if (ms < SUSTO_MS) assustar(dele, ms, {})
      else comemorar(dele, ms - SUSTO_MS, {})
      return
    case 'corda':
      puxar(dele, ms, { ...semPeca, alvo: [36, 2 - Math.floor(tela.h / 6)] })
      return
    case 'longe':
      corpoDoLance(dele, ms, vira)
      return
    case 'envio':
      arremessar(dele, ms, semPeca)
      return
    case 'raio':
      raio(dele, ms, semPeca)
  }
}
