// Ações de levar e enviar: o bloco, o raio, os bits e a vassoura.
import { aleatorioSemente } from '../pixel/buffer'
import type { Rgb } from '../pixel/paleta'
import { arremesso, chao, type DesenharAto, type OpcoesAto } from './ato'
import type { Ponto } from './bracos'
import { comecoDa, entre, faseEm, naPose } from './compasso'
import type { Pincel } from './pincel'
import { desenharRaio } from './raio'

export const carregar: DesenharAto = (p, tMs, opcoes) => {
  const { pose } = faseEm(tMs, [110, 110, 110, 110])
  const erguido = pose % 2
  const dele = p.mover(0, -erguido)
  dele.corpo({
    estado: 'happy',
    expr: 'normal',
    pose: 'espreguicar',
    step: naPose([1, 0, 2, 0], pose),
    lookX: 1,
    crownLag: erguido ? 0 : 1,
    groundShadow: !opcoes.semSombra && erguido === 0,
  })
  dele.bloco(13, -6 + erguido, 9, opcoes.cor)
}

const POSES_ARREMESSAR = [150, 110, 50, 90, 260]
/** De onde o sinal sai. */
export const MAO_DO_ARREMESSO: Ponto = [31, 4]
export const ARREMESSO = { duracaoMs: 660, soltaMs: comecoDa(POSES_ARREMESSAR, 2), vooMs: 340 } as const

/** Lugar do sinal, `voouMs` depois de sair da mão. */
export const sinalNoAr = (voouMs: number, de: Ponto, alvo: Ponto): Ponto =>
  arremesso(de, alvo, 22, voouMs / ARREMESSO.vooMs)

/** O sinal no ar, com o rastro dele, e o clarão da chegada. `voouMs` conta de quando ele sai da mão. */
export function desenharSinal(p: Pincel, voouMs: number, de: Ponto, alvo: Ponto, cor: Rgb, lado = 7): void {
  const k = voouMs / ARREMESSO.vooMs
  if (k < 0) return
  if (k < 1) {
    const passo = Math.min(0.07, 9 / Math.max(1, Math.hypot(alvo[0] - de[0], alvo[1] - de[1])))
    for (let i = 3; i > 0; i--) {
      const [x, y] = arremesso(de, alvo, 22, k - i * passo)
      p.caixa(x - 2, y - 2, 4, 4, cor, 0.5 - i * 0.12)
    }
  }
  const [x, y] = sinalNoAr(voouMs, de, alvo)
  p.bloco(x, y, lado, cor)
  if (k >= 1) p.estalo(alvo[0], alvo[1], 1, cor)
}

export const arremessar: DesenharAto = (p, tMs, opcoes) => {
  const t = tMs % ARREMESSO.duracaoMs
  const { pose } = faseEm(t, POSES_ARREMESSAR)
  const alvo = opcoes.alvo ?? [64, 6]
  const cor = opcoes.cor ?? p.paleta.dourado
  const crouch = naPose<-1 | 0 | 1>([1, 1, -1, 0, 0], pose)
  const mao = naPose<Ponto>(
    [
      [25, 10],
      [22, 7],
      [30, 10],
      [32, 16],
      [28, 18],
    ],
    pose,
  )
  p.corpo({
    estado: pose < 2 ? 'charging' : 'firing',
    expr: 'focus',
    crouch,
    crownLag: naPose<-1 | 0 | 1>([0, 1, -1, 0, 0], pose),
    lookX: 1,
    semBracoD: true,
    ...chao(opcoes),
  })
  p.braco(mao, crouch)
  if (t < ARREMESSO.soltaMs) {
    p.bloco(mao[0] + 1, mao[1] - 6, 7, cor)
    return
  }
  if (!opcoes.semPeca) desenharSinal(p, t - ARREMESSO.soltaMs, MAO_DO_ARREMESSO, alvo, cor)
}

const POSES_RAIO = [150, 330, 220]
export const DESCARGA = { duracaoMs: 700, impactoMs: comecoDa(POSES_RAIO, 1), luzMs: 330 } as const

export const raio: DesenharAto = (p, tMs, opcoes) => {
  const { pose, ms } = faseEm(tMs, POSES_RAIO)
  p.corpo({
    estado: pose === 0 ? 'charging' : 'firing',
    expr: pose === 0 ? 'focus' : 'surprised',
    crouch: naPose<-1 | 0 | 1>([1, -1, 0], pose),
    axon: naPose([0.2, 1, 0.4], pose),
    spark: 1,
    lookX: 1,
    ...chao(opcoes),
  })
  if (pose === 1) desenharRaio(p, [35, 22], opcoes.alvo ?? [70, -8], opcoes.cor ?? p.destaque, 3 + Math.floor(ms / 66))
}

/** Um bit sai a cada `CADENCIA_MS` e leva `VOO_MS` até o lugar dele. */
export const BITS = { cadenciaMs: 70, vooMs: 320 } as const

/** Lugar de cada um dos 8 bits, em leque sobre a cabeça. O primeiro é o mais alto, à esquerda. */
export function lugarDoBit(i: number, abertura = 1): Ponto {
  const angulo = Math.PI + ((i + 0.5) / 8) * Math.PI
  const longe = 22 * (0.4 + 0.6 * Math.min(1, Math.max(0, abertura)))
  return [13 + Math.cos(angulo) * longe * 1.2, 10 + Math.sin(angulo) * longe]
}

/** Os 8 bits de `byte` saindo da cabeça, com a origem no canto do corpo. `desvio` leva o leque aberto para o lado. */
export function desenharBits(p: Pincel, tMs: number, byte: number, cor: Rgb, desvio = 0): void {
  for (let i = 0; i < 8; i++) {
    const abertura = (tMs - i * BITS.cadenciaMs) / BITS.vooMs
    if (abertura <= 0) continue
    const [noLeque, y] = lugarDoBit(i, abertura)
    const x = noLeque + desvio * Math.min(1, abertura)
    const aceso = ((byte >> (7 - i)) & 1) === 1
    if (aceso) p.halo(x, y, 4, 0.4, cor)
    p.bloco(x, y, 5, cor, aceso, Math.min(1, abertura * 1.4))
  }
}

/** `byte` é o que ele ergue; `desvio`, o de `desenharBits`. */
export function erguerByte(p: Pincel, tMs: number, byte: number, opcoes: OpcoesAto = {}, desvio = 0): void {
  const cor = opcoes.cor ?? p.paleta.azul
  p.halo(13, 12, 24, 0.3, cor)
  p.corpo({ estado: 'firing', pose: 'espreguicar', expr: 'focus', spark: 1, ...chao(opcoes) })
  desenharBits(p, tMs, byte, cor, desvio)
}

export const erguer: DesenharAto = (p, tMs, opcoes) => erguerByte(p, tMs % 2400, 65, opcoes)

export const varrer: DesenharAto = (p, tMs, opcoes) => {
  const { pose, avanco } = faseEm(tMs, [220, 90, 200, 90])
  const { dourado, azul, rosa } = p.paleta
  const graus = naPose([entre(-26, 24, avanco), 24, entre(24, -26, avanco), -26], pose)
  const mao: Ponto = [35, 13]
  p.corpo({
    estado: 'happy',
    expr: 'normal',
    lookX: 1,
    lookY: 1,
    crownSway: pose === 0 ? 1 : pose === 2 ? -1 : 0,
    semBracoD: true,
    ...chao(opcoes),
  })
  p.ferramenta('vassoura', mao, -graus, [5, 3])
  if (!opcoes.semPeca) {
    const sorteio = aleatorioSemente(4)
    for (let k = 0; k < 7; k++) {
      const vida = (tMs / 620 + sorteio()) % 1
      const longe = sorteio()
      const cor = naPose([dourado, azul, rosa], k % 3)
      p.caixa(42 + vida * 26 + longe * 6, 25 - Math.sin(vida * Math.PI) * (4 + longe * 9), 2, 2, cor, 1 - vida * 0.6)
    }
  }
  p.braco(mao)
}
