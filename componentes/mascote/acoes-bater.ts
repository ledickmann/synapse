// Ações de bater: a marretada, a marreta lançada e a batida que faz o bloco deslizar.
// Cada ação é função do tempo, em células a partir do canto do corpo.
import type { Rgb } from '../pixel/paleta'
import { arremesso, chao, type DesenharAto, type OpcoesAto } from './ato'
import type { Ponto } from './bracos'
import { comecoDa, entre, faseEm, naPose } from './compasso'
import type { OpcoesCorpo, Pincel } from './pincel'

const POSES_MARTELAR = [90, 120, 45, 95, 70, 120]
/** Ponto em que a marreta bate, com a mão na altura normal. */
export const ALVO_MARTELADA: Ponto = [44, 27]
export const MARTELADA = { duracaoMs: 540, impactoMs: comecoDa(POSES_MARTELAR, 3) } as const

/** Mão e giro da marreta em cada instante. `desce` leva o golpe para uma peça que está mais alta ou mais baixa. */
export function poseDaMartelada(tMs: number, desce = 0): { readonly mao: Ponto; readonly graus: number } {
  const { pose } = faseEm(tMs, POSES_MARTELAR)
  const baixa = pose >= 2 && pose <= 4 ? desce : 0
  const [x, y] = naPose<Ponto>(
    [
      [27, 14],
      [25, 11],
      [30, 13],
      [31, 23],
      [30, 18],
      [28, 15],
    ],
    pose,
  )
  return { mao: [x, y + baixa], graus: naPose([-22, -54, 40, 92, 64, 18], pose) }
}

export const martelar: DesenharAto = (p, tMs, opcoes) => {
  const { pose, ms } = faseEm(tMs, POSES_MARTELAR)
  const [ax, ay] = opcoes.alvo ?? ALVO_MARTELADA
  const desce = ay - ALVO_MARTELADA[1]
  const { mao, graus } = poseDaMartelada(tMs, desce)
  const corpo = naPose<OpcoesCorpo>(
    [
      { estado: 'focus' },
      { estado: 'charging', crouch: -1 },
      { estado: 'firing', expr: 'focus', crownLag: -1 },
      { estado: 'firing', expr: 'focus', crouch: 1, crownSway: 1 },
      { estado: 'focus', crownLag: 1 },
      { estado: 'focus' },
    ],
    pose,
  )
  const cotovelo = naPose<Ponto>(
    [
      [27, 19],
      [26, 17],
      [28, 18],
      [27, 22 + desce / 2],
      [28, 20 + desce / 2],
      [27, 19],
    ],
    pose,
  )
  const cor = opcoes.cor ?? p.destaque
  p.corpo({ lookX: 1, lookY: pose > 2 ? 1 : 0, semBracoD: true, ...chao(opcoes), ...corpo })
  if (pose === 2) p.arco(25, 19 + desce, 13, 27, -48, 62, cor)
  p.ferramenta('marreta', mao, graus)
  p.braco(mao, corpo.crouch, cotovelo)
  if (pose < 3) return
  const semente = (Math.floor(tMs / MARTELADA.duracaoMs) % 7) + 2
  p.estalo(ax, ay, pose === 3 ? 0 : pose === 4 ? 1 : 2, cor)
  const desdeOGolpe = comecoDa(POSES_MARTELAR, pose) - MARTELADA.impactoMs + ms
  p.faiscas(ax, ay - 1, desdeOGolpe + 30, { semente, quantas: pose === 3 ? 8 : 10 })
}

export const LANCE = { duracaoMs: 900, soltaMs: 150, impactoMs: 400, voltaMs: 660 } as const
/** De onde a marreta sai, e para onde ela volta. */
export const MAO_DO_LANCE: Ponto = [30, 8]

/** Lugar da marreta no ar, ou `null` com ela na mão. */
export function marretaNoAr(tMs: number, de: Ponto, alvo: Ponto): Ponto | null {
  if (tMs < LANCE.soltaMs || tMs >= LANCE.voltaMs) return null
  const vai = tMs < LANCE.impactoMs
  const k = vai
    ? (tMs - LANCE.soltaMs) / (LANCE.impactoMs - LANCE.soltaMs)
    : 1 - (tMs - LANCE.impactoMs) / (LANCE.voltaMs - LANCE.impactoMs)
  return arremesso(de, alvo, 9, k)
}

/** Maior distância entre dois pontos do rastro, em células. */
const RASTRO = 9

/** A marreta girando no ar, com o rastro dela. */
export function desenharMarretaNoAr(p: Pincel, tMs: number, de: Ponto, alvo: Ponto): void {
  const lugar = marretaNoAr(tMs, de, alvo)
  if (!lugar) return
  // Num lance longo ela anda muito em cada instante: o rastro encurta para não virar manchas soltas pela tela.
  const celulasPorMs = Math.hypot(alvo[0] - de[0], alvo[1] - de[1]) / (LANCE.impactoMs - LANCE.soltaMs)
  const passoMs = Math.min(23, RASTRO / Math.max(0.1, celulasPorMs))
  for (let k = 1; k < 4; k++) {
    const atras = marretaNoAr(Math.max(LANCE.soltaMs, tMs - k * passoMs), de, alvo)
    if (atras) p.halo(atras[0], atras[1], 5, 0.5 - k * 0.1, p.paleta.dourado)
  }
  p.ferramenta('marreta', lugar, Math.floor(tMs / 45) * 45, [4.5, 6])
}

/** Clarão e faíscas onde a marreta lançada bate, `desdeMs` depois do golpe. */
export function desenharGolpe(p: Pincel, desdeMs: number, [x, y]: Ponto, cor?: Rgb): void {
  if (desdeMs < 0) return
  if (desdeMs < 260) p.estalo(x, y, desdeMs < 80 ? 0 : desdeMs < 160 ? 1 : 2, cor)
  p.faiscas(x, y, desdeMs, { semente: 5, quantas: 14 })
}

/** O corpo de quem lança. `vira` é o lado do alvo. */
export function corpoDoLance(p: Pincel, tMs: number, vira: -1 | 1, opcoes: OpcoesAto = {}): void {
  const armando = tMs < LANCE.soltaMs
  const vazia = !armando && tMs < LANCE.voltaMs
  const mao: Ponto = armando ? [23, 8] : vazia ? [31, 12] : [27, 14]
  const crouch = armando ? 1 : tMs < LANCE.impactoMs ? -1 : 0
  p.corpo({
    estado: armando ? 'charging' : 'firing',
    expr: 'focus',
    crouch,
    lookX: vira,
    lookY: -1,
    semBracoD: true,
    ...chao(opcoes),
  })
  p.braco(mao, crouch, [Math.max(25, (mao[0] + 25) / 2), 17])
  if (!vazia) p.ferramenta('marreta', mao, armando ? -70 : -20)
}

export const lancar: DesenharAto = (p, tMs, opcoes) => {
  const t = tMs % LANCE.duracaoMs
  const alvo = opcoes.alvo ?? [52, -4]
  corpoDoLance(p, t, alvo[0] < 13 ? -1 : 1, opcoes)
  desenharMarretaNoAr(p, t, MAO_DO_LANCE, alvo)
  desenharGolpe(p, t - LANCE.impactoMs, alvo, opcoes.cor)
}

const POSES_BATER = [110, 60, 90, 120, 160]
export const BATIDA = { duracaoMs: 540, impactoMs: comecoDa(POSES_BATER, 2), deslizaMs: 190 } as const
/** Lado do bloco em que a marreta bate para ele deslizar. */
export const ALVO_BATIDA: Ponto = [37, 21]
/** Altura do meio do bloco, com ele no chão. */
const BLOCO_NO_CHAO_Y = 23

/** Mão e giro da marreta na batida de lado. */
export function poseDaBatida(tMs: number): { readonly mao: Ponto; readonly graus: number } {
  const { pose } = faseEm(tMs, POSES_BATER)
  const mao = naPose<Ponto>(
    [
      [25, 9],
      [27, 10],
      [31, 11],
      [32, 11],
      [28, 11],
    ],
    pose,
  )
  return { mao, graus: naPose([250, 214, 176, 132, 160], pose) }
}

export const bater: DesenharAto = (p, tMs, opcoes) => {
  const { pose, ms } = faseEm(tMs, POSES_BATER)
  const [ax, ay] = opcoes.alvo ?? ALVO_BATIDA
  const sobe = pose > 0 && pose < 4 ? ay - ALVO_BATIDA[1] : 0
  const { mao: naAltura, graus } = poseDaBatida(tMs)
  const mao: Ponto = [naAltura[0], naAltura[1] + sobe]
  const { estrela, azul, dourado, acento } = p.paleta
  const corpo = naPose<OpcoesCorpo>(
    [
      { estado: 'charging', crownSway: -1 },
      { estado: 'firing', expr: 'focus', crownLag: -1 },
      { estado: 'firing', expr: 'focus', crouch: 1, crownSway: 1 },
      { estado: 'happy', crownSway: 1 },
      { estado: 'focus' },
    ],
    pose,
  )
  p.corpo({ lookX: 1, lookY: 1, semBracoD: true, ...chao(opcoes), ...corpo })
  p.braco(mao, corpo.crouch, [Math.max(26, (mao[0] + 25) / 2), 17 + sobe / 2])
  if (pose === 2) p.arco(30, 10 + sobe, 9, 18, 128, 196, azul)
  p.ferramenta('marreta', mao, graus, [4.5, 12])
  if (!opcoes.semPeca) {
    const desde = Math.max(0, (tMs % BATIDA.duracaoMs) - BATIDA.impactoMs)
    const x = entre(ax + 5, ax + 25, Math.min(1, desde / BATIDA.deslizaMs))
    if (desde > 0)
      for (let k = 1; k < 5; k++)
        p.caixa(Math.max(ax + 3, x - 4 - k * 5), BLOCO_NO_CHAO_Y - 3, 5, 6, dourado, 0.6 - k * 0.12)
    p.bloco(x, BLOCO_NO_CHAO_Y, 9, opcoes.cor)
  }
  if (pose !== 2 && pose !== 3) return
  p.estalo(ax, ay, pose === 2 ? 0 : 1)
  p.faiscas(ax - 2, ay, ms + (pose === 2 ? 20 : 110), {
    semente: 4,
    quantas: 8,
    cores: [estrela, azul, dourado, acento],
  })
}
