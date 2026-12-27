// Ações de ir e de sentir, e as poses de quem está só parado ou andando.
import { misturarRgb } from '../pixel/paleta'
import { OMBRO_E, type Ponto } from './bracos'
import { aleatorioSemente } from '../pixel/buffer'
import { chao, type DesenharAto } from './ato'
import { faseEm, naPose } from './compasso'
import type { OpcoesCorpo, Pincel } from './pincel'

/** Piscada de quem está à toa, em intervalos que não batem com os de outro Dendê. */
const piscando = (tMs: number, semente: number) => (tMs + semente * 977) % 3700 < 130

/** Parado: pisca, respira pela copa e olha para onde a página mandar. */
export function desenharParado(p: Pincel, tMs: number, corpo: OpcoesCorpo = {}, semente = 0): void {
  p.corpo({
    estado: 'idle',
    blink: piscando(tMs, semente),
    crownLag: Math.floor(tMs / 900) % 2 === 0 ? 1 : 0,
    groundShadow: true,
    ...corpo,
  })
}

/** Parado, com a marreta na mão, entre um serviço e outro. */
export function descansarArmado(p: Pincel, tMs: number, corpo: OpcoesCorpo = {}): void {
  desenharParado(p, tMs, { ...corpo, semBracoD: true })
  p.ferramenta('marreta', [29, 17], 10)
  p.braco([29, 17])
}

/** Andando no lugar: quem muda a posição é a obra. */
export function desenharAndando(p: Pincel, tMs: number, corpo: OpcoesCorpo = {}): void {
  const { pose } = faseEm(tMs, [110, 110, 110, 110])
  const erguido = pose % 2
  p.mover(0, -erguido).corpo({
    estado: 'idle',
    step: naPose([1, 0, 2, 0], pose),
    lookX: 1,
    crownLag: erguido ? 0 : 1,
    groundShadow: erguido === 0,
    ...corpo,
  })
}

/* ---------- Ir ---------- */

export const escalar: DesenharAto = (p, tMs, opcoes) => {
  const { pose } = faseEm(tMs, [150, 150])
  const { fundoBaixo, pessego, brasa, ferrugem } = p.paleta
  if (!opcoes.semPeca) {
    const madeira = misturarRgb(brasa, ferrugem, 0.4)
    for (const x of [4, 18]) {
      p.caixa(x, -26, 4, 60, fundoBaixo)
      p.caixa(x + 1, -26, 1, 60, pessego)
      p.caixa(x + 2, -26, 1, 60, madeira)
    }
    for (let y = -24; y < 34; y += 6) {
      p.caixa(7, y - 1, 11, 3, fundoBaixo)
      p.caixa(7, y, 11, 1, pessego)
    }
  }
  const sobe = pose === 1
  const dele = p.mover(0, sobe ? -2 : 0)
  const crouch = sobe ? -1 : 0
  dele.corpo({
    estado: 'focus',
    expr: 'normal',
    lookY: -1,
    crouch,
    step: pose + 1,
    semBracoD: true,
    semBracoE: true,
  })
  dele.braco([7, sobe ? 13 : 9], crouch, [0, 15], OMBRO_E)
  dele.braco([18, sobe ? 9 : 13], crouch, [25, 15])
}

export const descer: DesenharAto = (p, tMs, opcoes) => {
  const { fundoBaixo, pessego, brasa, ferrugem, dourado } = p.paleta
  const balanco = Math.round(Math.sin(tMs / 700) * 3)
  const dele = p.mover(0, balanco)
  if (!opcoes.semPeca) {
    const corda = misturarRgb(dourado, brasa, 0.5)
    for (const x of [-2, 27]) {
      p.caixa(x - 1, -24, 3, 51 + balanco, fundoBaixo, 0.75)
      for (let y = -24; y < 27 + balanco; y++) p.ponto(x, y, ((y + 24) >> 1) % 2 === 1 ? dourado : corda)
    }
  }
  dele.corpo({ estado: 'happy', pose: 'espreguicar', expr: 'normal', lookY: 1 })
  if (opcoes.semPeca) return
  dele.caixa(-7, 27, 40, 6, fundoBaixo)
  dele.caixa(-6, 28, 38, 4, misturarRgb(brasa, ferrugem, 0.35))
  dele.caixa(-6, 28, 38, 1, pessego)
  dele.caixa(-6, 31, 38, 1, ferrugem)
  for (let x = 1; x < 29; x += 12) dele.caixa(x, 29, 1, 2, ferrugem)
}

const FAGULHAS = 16

export const voar: DesenharAto = (p, tMs) => {
  const { estrela, dourado, acento, brasa } = p.paleta
  const dele = p.mover(0, -7 + Math.round(Math.sin(tMs / 260) * 2))
  for (let k = 0; k < FAGULHAS; k++) {
    const vida = (tMs / 360 + k / FAGULHAS) % 1
    const lado = vida < 0.5 ? 2 : 1
    const cor = vida < 0.22 ? estrela : vida < 0.45 ? dourado : vida < 0.7 ? acento : brasa
    dele.caixa(13 + Math.sin(k * 5 + Math.floor(tMs / 66)) * 2.6 - vida * 9, 27 + vida * 17, lado, lado, cor)
  }
  dele.corpo({
    estado: 'happy',
    expr: 'normal',
    pose: 'espreguicar',
    lookX: 1,
    crouch: -1,
    crownSway: naPose<-1 | 0 | 1>([-1, 0, 1, 0], Math.floor(tMs / 90) % 4),
    spark: 0.9,
  })
}

/* ---------- Sentir ---------- */

const POSES_COMEMORAR = [90, 260, 90, 200]
export const COMEMORACAO_MS = 640
const CONFETES = 12

export const comemorar: DesenharAto = (p, tMs, opcoes) => {
  const { pose, avanco } = faseEm(tMs, POSES_COMEMORAR)
  const { dourado, azul, rosa, estrela } = p.paleta
  const pulo = pose === 1 ? Math.round(Math.sin(avanco * Math.PI) * 11) : 0
  const sorteio = aleatorioSemente(8)
  for (let k = 0; k < CONFETES; k++) {
    const vida = (tMs / 900 + sorteio()) % 1
    const x = -14 + sorteio() * 54 + Math.sin(vida * 9 + k) * 2
    const altura = (k + Math.floor(tMs / 90)) % 2 === 1 ? 2 : 1
    const cor = naPose([dourado, azul, rosa, estrela], k % 4)
    p.caixa(x, -22 + vida * 44, 2, altura, cor, Math.min(1, (1 - vida) * 2))
  }
  p.mover(0, -pulo).corpo({
    estado: 'happy',
    pose: 'espreguicar',
    crouch: pose === 0 || pose === 2 ? 1 : pose === 1 ? -1 : 0,
    crownLag: pose === 1 ? 1 : 0,
    spark: 1,
    groundShadow: !opcoes.semSombra && pulo === 0,
  })
}

const POSES_SUAR = [160, 160, 160, 420]
export const SUOR_MS = 900

export const suar: DesenharAto = (p, tMs, opcoes) => {
  const { pose, ms } = faseEm(tMs, POSES_SUAR)
  const mao = naPose<Ponto>(
    [
      [25, 14],
      [20, 13],
      [25, 12],
      [27, 17],
    ],
    pose,
  )
  const crouch = pose === 3 ? 0 : 1
  p.corpo({
    estado: 'happy',
    expr: pose < 3 ? 'happy' : 'normal',
    blink: pose === 1,
    crouch,
    semBracoD: true,
    ...chao(opcoes),
  })
  p.braco(mao, crouch, [27, 19])
  if (pose < 2) return
  const t = pose === 2 ? ms : ms + 160
  for (const [vx, vy] of [
    [0.05, -0.05],
    [0.07, -0.03],
    [0.035, -0.065],
  ] as const) {
    const y = 11 + vy * t + 0.00022 * t * t
    if (y >= 27) continue
    p.caixa(26 + vx * t, y, 1, 2, p.paleta.azul)
    p.ponto(26 + vx * t, y, p.paleta.estrela)
  }
}

export const SUSTO_MS = 520

export const assustar: DesenharAto = (p, tMs) => {
  const { estrela, dourado } = p.paleta
  const pulo = tMs % SUSTO_MS < 260 ? 2 : 0
  const dele = p.mover(0, -pulo)
  dele.corpo({ estado: 'attention', expr: 'surprised', crouch: -1, crownLag: 1, spark: 1 })
  for (const [x, y] of [
    [-4, 4],
    [-7, 9],
    [29, 4],
    [32, 9],
  ] as const)
    p.caixa(x, y, 2, 1, estrela)
  p.caixa(12, -12, 3, 6, dourado)
  p.caixa(12, -4, 3, 2, dourado)
}

export const dormir: DesenharAto = (p, tMs, opcoes) => {
  const { azul } = p.paleta
  p.corpo({
    estado: 'sleepy',
    crouch: 1,
    crownLag: Math.floor(tMs / 900) % 2 === 1 ? 1 : 0,
    spark: 0.1,
    ...chao(opcoes),
  })
  for (let k = 0; k < 3; k++) {
    const vida = (tMs / 2400 + k / 3) % 1
    const [x, y] = [Math.round(22 + vida * 13 + Math.sin(vida * 8) * 2), Math.round(4 - vida * 22)]
    const lado = vida < 0.4 ? 3 : 4
    const alfa = Math.min(1, (1 - vida) * 1.8)
    p.caixa(x, y, lado, 1, azul, alfa)
    p.caixa(x, y + lado, lado, 1, azul, alfa)
    for (let j = 1; j < lado; j++) p.ponto(x + lado - 1 - j, y + j, azul, alfa)
  }
}
