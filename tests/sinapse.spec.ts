// A sinapse, o cabo, o Dendê que voa e a entrada do mundo (componentes/mundo/).
import { expect, test } from '@playwright/test'
import { calcularCabo, comprimentoDoCabo, pintarCabo, posicoesDosPulsos } from '../componentes/mundo/cabo.ts'
import { DURACAO_ENTRADA_MS, linhaDoAnel, raioDaEntrada } from '../componentes/mundo/entrada.ts'
import { gotasEm, pintarReceptor, pintarTerminal, semearGotas } from '../componentes/mundo/sinapse.ts'
import { CAIXA_VOADOR, rotaDoVoador, VOLTA_MS, zonaLivre, type Retangulo } from '../componentes/mundo/voador.ts'

test.describe('Sinapse: desenho (componentes/mundo/sinapse.ts)', () => {
  test('o terminal e o receptor são iguais em toda visita e cabem na caixa', () => {
    for (const pintar of [
      () => pintarTerminal(1),
      () => pintarTerminal(0.42),
      () => pintarTerminal(0.6),
      () => pintarReceptor(1),
      () => pintarReceptor(0.6),
    ]) {
      const a = pintar()
      expect(pintar()).toEqual(a)
      expect(a.celulas).toHaveLength(a.w * a.h)
      const cheias = a.celulas.reduce((soma, celula) => soma + (celula > 0 ? 1 : 0), 0)
      expect(cheias / a.celulas.length, 'parte da caixa desenhada').toBeGreaterThan(0.2)
      const lados = [0, a.w - 1].flatMap((x) => Array.from({ length: a.h }, (_, y) => a.celulas[y * a.w + x] ?? 0))
      expect(Math.max(...lados), 'nada cortado nos lados').toBe(0)
    }
  })

  test('as gotas caem do terminal ao receptor, sempre dentro do vão', () => {
    const gotas = semearGotas(58)
    for (let t = 0; t < 6000; t += 66) {
      for (const { x, y } of gotasEm(t, gotas, 36, 40)) {
        expect(Math.abs(x)).toBeLessThanOrEqual(54)
        expect(y).toBeGreaterThanOrEqual(0)
        expect(y).toBeLessThanOrEqual(40)
      }
    }
    expect(gotasEm(0, gotas, 36, 40)).toEqual(gotasEm(0, semearGotas(58), 36, 40))
  })
})

test.describe('Cabo (componentes/mundo/cabo.ts)', () => {
  const casos = [
    { nome: 'largo', cabo: { base: [335, 226], botao: [128, 229] } },
    { nome: 'largo e comprido', cabo: { base: [553, 226], botao: [222, 229] } },
    { nome: 'pela margem', cabo: { base: [146, 63], botao: [157, 436], margem: 189 } },
    { nome: 'pela margem, com botão longe', cabo: { base: [220, 54], botao: [122, 240], margem: 249 } },
  ] as const

  for (const { nome, cabo } of casos) {
    test(`${nome}: sai do receptor, chega ao botão e não tem salto`, () => {
      const pontos = calcularCabo(cabo)
      expect(pontos[0]).toEqual([...cabo.base])
      const fim = pontos.at(-1) ?? [0, 0]
      expect(Math.hypot(fim[0] - cabo.botao[0], fim[1] - cabo.botao[1])).toBeLessThan(0.01)
      const passos = pontos
        .slice(1)
        .map(([x, y], i) => Math.hypot(x - (pontos[i]?.[0] ?? 0), y - (pontos[i]?.[1] ?? 0)))
      expect(Math.max(...passos), 'maior passo, em células').toBeLessThanOrEqual(2.5)
      expect(comprimentoDoCabo(pontos)).toBeCloseTo(
        passos.reduce((soma, passo) => soma + passo, 0),
        6,
      )
      if ('margem' in cabo) expect(Math.max(...pontos.map(([x]) => x))).toBeLessThanOrEqual(cabo.margem + 0.01)
    })
  }

  test('o desenho guarda a distância de cada célula, para o pulso correr por ele', () => {
    const pontos = calcularCabo({ base: [335, 226], botao: [128, 229] })
    const { celulas, w, percurso } = pintarCabo(pontos, { w: 430, h: 260, raioInicial: 8.4, raioFinal: 2.2 })
    expect(percurso.length).toBeGreaterThan(1000)
    const distancias = percurso.map(({ distancia }) => distancia)
    expect(distancias).toEqual([...distancias].sort((a, b) => a - b))
    expect(percurso.every(({ x, y }) => (celulas[y * w + x] ?? 0) > 0)).toBe(true)
  })

  test('o pulso dá a volta em 2300 ms e recomeça sem salto', () => {
    const comprimento = 215
    for (const quantos of [2, 3]) {
      const inicio = posicoesDosPulsos(0, comprimento, quantos, 30)
      const fim = posicoesDosPulsos(2299.99, comprimento, quantos, 30)
      expect(posicoesDosPulsos(2300, comprimento, quantos, 30)).toEqual(inicio)
      // O que chega ao fim já saiu inteiro do cabo; os outros continuam de onde estavam.
      const ordenar = (lista: readonly number[]) => [...lista].sort((a, b) => a - b)
      expect(ordenar(fim).at(-1)).toBeGreaterThan(comprimento + 29)
      for (const [i, posicao] of ordenar(fim).slice(0, -1).entries()) {
        expect(posicao).toBeCloseTo(ordenar(inicio)[i + 1] ?? 0, 1)
      }
    }
  })
})

test.describe('Dendê que voa (componentes/mundo/voador.ts)', () => {
  test('faz um oito dentro da zona, a cada 7,2 s', () => {
    const zona = { x: 280, y: 60, ax: 26, ay: 11 }
    expect(rotaDoVoador(VOLTA_MS, zona).x).toBeCloseTo(rotaDoVoador(0, zona).x, 6)
    for (let i = 0; i < 40; i++) {
      const { x, y, lado } = rotaDoVoador((i / 40) * VOLTA_MS, zona)
      expect(Math.abs(x - zona.x)).toBeLessThanOrEqual(zona.ax)
      expect(Math.abs(y - zona.y)).toBeLessThanOrEqual(zona.ay)
      expect([-1, 1]).toContain(lado)
    }
  })

  test('acha o maior vão livre, sem encostar em nenhuma peça', () => {
    // Do cabeçalho até a faixa: é entre o nome e a sinapse que ele voa no topo.
    const area: Retangulo = { x0: 0, y0: 64, x1: 1280, y1: 340 }
    const pecas: Retangulo[] = [
      { x0: 64, y0: 63, x1: 625, y1: 332 },
      { x0: 0, y0: 340, x1: 1280, y1: 390 },
      { x0: 460, y0: 400, x1: 1110, y1: 660 },
      { x0: 985, y0: 0, x1: 1280, y1: 700 },
    ]
    const caixa = { w: CAIXA_VOADOR.w * 3, h: CAIXA_VOADOR.h * 3 }
    const zona = zonaLivre(area, pecas, caixa, 6)
    expect(zona).not.toBeNull()
    if (!zona) return
    expect(zona.x1 - zona.x0).toBeGreaterThanOrEqual(caixa.w)
    expect(zona.y1 - zona.y0).toBeGreaterThanOrEqual(caixa.h)
    for (const peca of pecas) {
      const encosta = zona.x0 < peca.x1 && zona.x1 > peca.x0 && zona.y0 < peca.y1 && zona.y1 > peca.y0
      expect(encosta, JSON.stringify(peca)).toBe(false)
    }
    expect(zona.x0, 'entre a tecla e a sinapse').toBeGreaterThan(625)
    expect(zonaLivre({ x0: 0, y0: 0, x1: 80, y1: 80 }, [], caixa, 6), 'sem lugar, sem voo').toBeNull()
  })
})

test.describe('Entrada do mundo (componentes/mundo/entrada.ts)', () => {
  test('o anel cresce do toque até passar da tela, e nunca encolhe', () => {
    expect(DURACAO_ENTRADA_MS).toBeLessThanOrEqual(1200)
    expect(raioDaEntrada(0, 500)).toBe(0)
    expect(raioDaEntrada(1, 500)).toBeGreaterThan(500)
    let antes = 0
    for (let p = 0; p <= 1; p += 0.02) {
      const raio = raioDaEntrada(p, 500)
      expect(raio).toBeGreaterThanOrEqual(antes)
      antes = raio
    }
  })

  test('cada linha do anel tem o miolo cheio e a borda desfeita em Bayer', () => {
    const linha = new Uint8Array(200)
    linhaDoAnel(linha, 50, { x: 100, y: 50, raio: 40 })
    expect(
      linha.slice(75, 126).every((v) => v === 1),
      'miolo',
    ).toBe(true)
    expect(
      linha.slice(0, 50).every((v) => v === 0),
      'fora',
    ).toBe(true)
    linhaDoAnel(linha, 120, { x: 100, y: 50, raio: 40 })
    expect(
      linha.every((v) => v === 0),
      'linha fora do anel',
    ).toBe(true)
  })
})
