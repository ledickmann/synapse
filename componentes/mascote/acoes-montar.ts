// Ações de montar: cada uma mexe numa peça que fica no lugar.
import { misturarRgb } from '../pixel/paleta'
import { easeInOutQuad } from '../pixel/tempo'
import { limiarBayer } from '../mundo/ruido'
import { chao, type DesenharAto } from './ato'
import type { Ponto } from './bracos'
import { comecoDa, entre, faseEm, naPose } from './compasso'

export const POSES_ASSENTAR = [120, 90, 70, 110, 220]

export const assentar: DesenharAto = (p, tMs, opcoes) => {
  const { pose, avanco, ms } = faseEm(tMs, POSES_ASSENTAR)
  const { dourado } = p.paleta
  const bloco = naPose<Ponto>(
    [
      [13, -6],
      [entre(16, 34, avanco), entre(-8, 2, avanco)],
      [38, entre(6, 22, avanco)],
      [38, 23],
    ],
    pose,
  )
  const mao = naPose<Ponto>(
    [
      [26, 12],
      [28, 9],
      [32, entre(12, 18, avanco)],
      [32, 20],
      [entre(32, 27, avanco), entre(20, 17, avanco)],
    ],
    pose,
  )
  const crouch = naPose<-1 | 0 | 1>([0, -1, 0, 1, 0], pose)
  p.corpo({
    estado: pose > 2 ? 'happy' : 'focus',
    crouch,
    crownLag: naPose<-1 | 0 | 1>([1, 0, -1, 1, 0], pose),
    lookX: 1,
    lookY: 1,
    semBracoD: true,
    ...chao(opcoes),
  })
  p.braco(mao, crouch)
  p.bloco(bloco[0], bloco[1], 9, opcoes.cor)
  if (pose === 3) p.halo(38, 23, 11, 0.9, dourado)
  if (pose >= 3) p.faiscas(38, 27, ms + (pose === 3 ? 20 : 130), { semente: 5, quantas: 8, forca: 0.8 })
}

export const empurrar: DesenharAto = (p, tMs, opcoes) => {
  const { pose } = faseEm(tMs, [120, 120, 120, 120])
  const crouch = pose % 2 === 1 ? 1 : 0
  p.corpo({
    estado: 'focus',
    lookX: 1,
    crouch,
    crownSway: -1,
    step: naPose([1, 0, 2, 0], pose),
    semBracoD: true,
    ...chao(opcoes),
  })
  p.braco([31, 23], crouch, [27, 24], [22, 22])
  if (!opcoes.semPeca) {
    p.bloco(41, 18, 17, opcoes.cor ?? p.paleta.azul)
    for (let k = 0; k < 3; k++) p.ponto(30 - ((tMs / 60 + k * 5) % 12), 27 - (k % 2), p.paleta.pessego, 0.6)
  }
  p.braco([31, 15], crouch, [27, 17])
}

export const pintar: DesenharAto = (p, tMs, opcoes) => {
  const { pose, avanco } = faseEm(tMs, [340, 340])
  const desce = pose === 1 ? 1 - avanco : avanco
  const mao: Ponto = [30, entre(9, 21, desce)]
  const cor = opcoes.cor ?? p.paleta.dourado
  if (!opcoes.semPeca) {
    const pintado = pose === 1 ? 25 : mao[1] - 6
    for (let y = -8; y < pintado; y++) {
      for (let x = 33; x < 46; x++) {
        const aresta = x === 33 || y === -8
        const mancha = limiarBayer(x, y) > 0.8
        const tom = aresta
          ? misturarRgb(cor, p.paleta.estrela, 0.45)
          : mancha
            ? misturarRgb(cor, p.paleta.brasa, 0.25)
            : cor
        p.ponto(x, y, tom)
      }
    }
  }
  const crouch = desce > 0.66 ? 1 : desce < 0.2 ? -1 : 0
  p.corpo({
    estado: 'happy',
    expr: 'normal',
    lookX: 1,
    lookY: desce > 0.5 ? 1 : -1,
    crouch,
    crownLag: pose === 1 ? -1 : 1,
    semBracoD: true,
    ...chao(opcoes),
  })
  p.ferramenta('rolo', mao, 18, [6, 12])
  p.braco(mao, crouch, [27, (mao[1] + 21) / 2 + 2])
}

export const puxar: DesenharAto = (p, tMs, opcoes) => {
  const { pose } = faseEm(tMs, [170, 150, 150, 170])
  const recuo = naPose([0, 2, 4, 1], pose)
  const { fundoBaixo, dourado, brasa } = p.paleta
  const alvo = opcoes.alvo ?? [70, 8]
  const crouch = pose === 1 || pose === 2 ? 1 : 0
  p.mover(-recuo, 0).corpo({
    estado: 'charging',
    expr: 'focus',
    lookX: 1,
    crouch,
    crownSway: pose === 2 ? -1 : 0,
    crownLag: pose === 2 ? 1 : 0,
    step: naPose([0, 1, 0, 2], pose),
    semBracoD: true,
    ...chao(opcoes),
  })
  const dele = p.mover(-recuo, 0)
  const corda = misturarRgb(dourado, brasa, 0.45)
  const passos = Math.max(1, Math.ceil(Math.max(Math.abs(alvo[0] - 25), Math.abs(alvo[1] - 20))))
  const pontos = Array.from({ length: passos + 1 }, (_, i): Ponto => [
    entre(25, alvo[0], i / passos),
    entre(20, alvo[1], i / passos),
  ])
  for (const [x, y] of pontos) p.caixa(x, y - 1, 1, 4, fundoBaixo)
  pontos.forEach(([x, y], i) => p.caixa(x, y, 1, 2, (i >> 1) % 2 === 1 ? dourado : corda))
  dele.braco([29 - recuo, 20], crouch, [25, 23], [21, 22])
  dele.braco([33 - recuo, 17], crouch, [27, 20])
}

export const ler: DesenharAto = (p, tMs, opcoes) => {
  const { pose } = faseEm(tMs, [700, 500, 700])
  const achou = pose === 1
  p.corpo({
    estado: 'focus',
    expr: achou ? 'happy' : 'normal',
    lookX: 1,
    lookY: pose === 0 ? 1 : 0,
    blink: tMs % 3700 < 130,
    semBracoD: true,
    ...chao(opcoes),
  })
  p.desenho('planta', [29, achou ? 4 : 3])
  p.braco([30, 14], 0, [27, 19])
}

const POSES_SOLDAR = [900, 260]
/** Ponta do ferro de solda. */
export const PONTA_DA_SOLDA: Ponto = [41, 25]

export const soldar: DesenharAto = (p, tMs, opcoes) => {
  const passo = Math.floor(tMs / 66)
  const ligada = faseEm(tMs, POSES_SOLDAR).pose === 0
  const { estrela, azul, dourado, acento } = p.paleta
  const mao: Ponto = [29, 18 + (passo % 4 === 1 ? 1 : 0)]
  p.corpo({
    estado: 'focus',
    lookX: 1,
    spark: ligada ? 1 : 0.4,
    crownLag: passo % 6 < 3 ? 0 : 1,
    semBracoD: true,
    ...chao(opcoes),
  })
  p.ferramenta('ferro', mao, 121)
  if (ligada) {
    const [x, y] = PONTA_DA_SOLDA
    const par = passo % 2 === 0
    p.halo(x, y, par ? 10 : 13, 0.95, passo % 3 === 0 ? estrela : azul)
    p.caixa(x - 1, y - 1, 3, 3, estrela)
    p.caixa(x - (par ? 3 : 4), y, par ? 7 : 9, 1, estrela)
    p.caixa(x, y - (par ? 4 : 3), 1, par ? 9 : 7, estrela)
    for (let k = 0; k < 4; k++) {
      const t = tMs + k * 95
      p.faiscas(x, y, t % 380, {
        semente: 11 + k + (Math.floor(t / 380) % 5),
        quantas: 4,
        cores: [estrela, azul, dourado, acento],
        chao: 29,
      })
    }
  }
  p.braco(mao, 0, [27, 21])
  p.desenho('mascara', [6, 13])
}

const POSES_APERTAR = [260, 120, 60]
/** Centro do que a chave aperta. */
export const ALVO_DO_APERTO: Ponto = [41, 18]

/** Mão e giro da chave: ela fica apontada para o centro, e a mão anda em volta dele. */
export function poseDoAperto(tMs: number): { readonly mao: Ponto; readonly graus: number } {
  const { pose, avanco } = faseEm(tMs, POSES_APERTAR)
  const giro = naPose([entre(-38, 34, easeInOutQuad(avanco)), 34, entre(34, -38, avanco)], pose) * (Math.PI / 180)
  const [cx, cy] = ALVO_DO_APERTO
  const mao: Ponto = [cx - 12.5 * Math.cos(giro), cy + 12.5 * Math.sin(giro)]
  return { mao, graus: (Math.atan2(cx - mao[0], mao[1] - cy) * 180) / Math.PI }
}

export const apertar: DesenharAto = (p, tMs, opcoes) => {
  const { pose, avanco } = faseEm(tMs, POSES_APERTAR)
  const { mao, graus } = poseDoAperto(tMs)
  const [cx, cy] = ALVO_DO_APERTO
  const cor = opcoes.cor ?? p.paleta.dourado
  const crouch = pose === 0 && avanco > 0.5 ? 1 : 0
  if (!opcoes.semPeca) {
    p.caixa(cx - 1, cy - 4, 3, 9, cor)
    p.caixa(cx - 4, cy - 1, 9, 3, cor)
  }
  p.corpo({ estado: 'focus', lookX: 1, crouch, semBracoD: true, ...chao(opcoes) })
  p.ferramenta('chave', mao, graus, [6.5, 14.5])
  if (pose === 1) {
    for (const [a, b] of [
      [-9, -3],
      [-8, 4],
      [8, -5],
      [9, 3],
      [0, -9],
      [1, 9],
    ] as const)
      p.caixa(cx + a, cy + b, 2, 1, cor)
  }
  p.braco(mao, crouch, [26, (mao[1] + 21) / 2 + 1])
}

const EMPURRAO_MS = 375

export const encaixar: DesenharAto = (p, tMs, opcoes) => {
  const { fundoBaixo, estrela, dourado, poeira, fundoAlto, brasa, whatsapp } = p.paleta
  const t = tMs % (EMPURRAO_MS * 4)
  const falta = 3 - Math.floor(t / EMPURRAO_MS)
  const [x, y] = [35 - falta, 19]
  if (!opcoes.semPeca) {
    p.caixa(48, y - 13, 26, 27, fundoBaixo)
    p.caixa(49, y - 12, 25, 25, dourado)
    p.caixa(49, y - 12, 25, 1, estrela)
  }
  p.caixa(x - 1, y - 7, 14, 15, fundoBaixo)
  p.caixa(x, y - 6, 12, 13, misturarRgb(poeira, fundoAlto, 0.4))
  p.caixa(x, y - 6, 12, 1, estrela)
  p.caixa(x + 3, y - 3, 6, 7, fundoBaixo)
  p.caixa(x + 4, y - 2, 4, 5, falta > 0 ? brasa : whatsapp)
  empurrar(p.mover(-1 - falta, 0), tMs, { ...opcoes, semPeca: true })
  if (falta === 0) p.estalo(49, y, t < EMPURRAO_MS * 3 + 125 ? 0 : 1)
}

const POSES_CARIMBAR = [130, 130, 50, 130, 200]
export const CARIMBADA = { duracaoMs: 640, impactoMs: comecoDa(POSES_CARIMBAR, 3) } as const

export const carimbar: DesenharAto = (p, tMs, opcoes) => {
  const { pose, avanco, ms } = faseEm(tMs, POSES_CARIMBAR)
  const { fundoBaixo, estrela, pessego, rosa } = p.paleta
  const y = naPose([entre(8, 4, avanco), 3, entre(5, 15, avanco), 16, entre(16, 8, avanco)], pose)
  const mao: Ponto = [34, y]
  const crouch = naPose<-1 | 0 | 1>([0, -1, 0, 1, 0], pose)
  p.corpo({
    estado: pose === 3 ? 'happy' : 'focus',
    lookX: 1,
    lookY: 1,
    crouch,
    crownLag: naPose<-1 | 0 | 1>([0, 1, -1, 1, 0], pose),
    semBracoD: true,
    ...chao(opcoes),
  })
  if (!opcoes.semPeca) {
    p.caixa(24, 25, 22, 5, fundoBaixo)
    p.caixa(25, 26, 20, 2, estrela)
    p.caixa(25, 28, 20, 1, pessego)
    if (pose >= 3) p.caixa(29, 26, 11, 1, rosa)
  }
  p.ferramenta('carimbo', mao, 0, [6, 2])
  if (pose === 3) {
    for (const [a, b] of [
      [25, 23],
      [22, 21],
      [43, 23],
      [46, 21],
    ] as const)
      p.caixa(a, b, 2, 1, estrela)
    p.faiscas(34, 24, ms, { semente: 9, quantas: 6, cores: [estrela, rosa, rosa], forca: 0.7 })
  }
  p.braco(mao, crouch, [27, (y + 21) / 2 + 1])
}
