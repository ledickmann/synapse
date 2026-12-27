// Braços, ferramentas, ações e o topo: contas puras primeiro, depois a página.
// Uso: pnpm verificar:testes tests/dende.spec.ts
import { expect, test } from '@playwright/test'
import {
  ALVO_BATIDA,
  ALVO_MARTELADA,
  BATIDA,
  LANCE,
  MAO_DO_LANCE,
  MARTELADA,
  marretaNoAr,
  poseDaBatida,
  poseDaMartelada,
} from '../componentes/mascote/acoes-bater.ts'
import { ARREMESSO, BITS, DESCARGA } from '../componentes/mascote/acoes-enviar.ts'
import { ALVO_DO_APERTO, poseDoAperto } from '../componentes/mascote/acoes-montar.ts'
import { COMEMORACAO_MS, SUOR_MS } from '../componentes/mascote/acoes-vida.ts'
import { ATOS, CAIXA_DO_ATO, desenharAto, type Ato } from '../componentes/mascote/atos.ts'
import { celulasDoBraco, cotoveloPara, OMBRO_D, type Celula, type Ponto } from '../componentes/mascote/bracos.ts'
import { tonsDoDende, type CorDende } from '../componentes/mascote/cores.ts'
import { desenharDende, type EstadoDende } from '../componentes/mascote/dende.ts'
import { celulasDaFerramenta, FERRAMENTAS } from '../componentes/mascote/ferramentas.ts'
import { criarQuadro, type QuadroDual } from '../componentes/pixel/buffer.ts'
import { PALETA_TESTE } from './paleta.ts'

const CORES: readonly CorDende[] = ['laranja', 'menu', 'dourado', 'rosa', 'azul', 'duvidas', 'creme']
const ESTADOS: readonly EstadoDende[] = ['idle', 'attention', 'focus', 'charging', 'firing', 'happy', 'sleepy']

/** Impressão digital de um quadro: muda se um canal de um pixel mudar. */
function impressao({ col, lit }: QuadroDual): string {
  let soma = 2166136261
  for (const plano of [col, lit]) for (const canal of plano) soma = Math.imul(soma ^ canal, 16777619)
  return (soma >>> 0).toString(16).padStart(8, '0')
}

test.describe('X15: o desenho do Dendê não muda', () => {
  // Gravadas antes de ele ganhar braços e ferramentas. Se uma mudar, o desenho que o Lucas aprovou mudou.
  const GRAVADAS: Readonly<Record<CorDende, string>> = {
    laranja: '7ec1abbd 6ca47216 12531fd3 5706603d fda4dadc e695a245 3e586294',
    menu: '6c8f2c07 857335ee 9562c778 5a910424 35c39640 b29b3cfc 0266f175',
    dourado: 'd2772102 6252f61e c7fc9798 46ec3b8a 3c0e69ef 7f9d8af2 01f6a8fe',
    rosa: '8482994f 4ded9e38 246c0010 feebade4 293d457c 15d38137 739ac22a',
    azul: 'b2c56415 16ce9700 1f810bb6 0675b405 1b7e1e41 22cc3b0a 827759ed',
    duvidas: '7d3488b4 6a7f2431 e40fff9b 5f8902c9 84c4fc22 3ca35a37 8c4170f9',
    creme: '5a9eea51 ae71337e 3d1421e2 06b3760b 8a651eac 176dd8c6 79e096ab',
  }

  for (const cor of CORES) {
    test(`X15: ${cor}, nos sete estados`, () => {
      const impressoes = ESTADOS.map((estado) => {
        const quadro = criarQuadro(48, 48)
        desenharDende(quadro, 11, 12, { ...tonsDoDende(cor, PALETA_TESTE), estado, groundShadow: true })
        return impressao(quadro)
      })
      expect(impressoes.join(' ')).toBe(GRAVADAS[cor])
    })
  }
})

const NOMES = Object.keys(ATOS) as Ato[]

function desenhar(ato: Ato, tMs: number, espelhado = false): QuadroDual {
  const quadro = criarQuadro(CAIXA_DO_ATO.w, CAIXA_DO_ATO.h)
  const { corpoX: x, corpoY: y } = CAIXA_DO_ATO
  desenharAto(quadro, PALETA_TESTE, 'laranja', ato, { x, y, tMs, espelhado })
  return quadro
}

/** Folga da célula mais próxima até um ponto, em células. */
const ateOPonto = (celulas: readonly Celula[], [x, y]: Ponto) =>
  Math.min(...celulas.map((celula) => Math.max(Math.abs(celula.x - x), Math.abs(celula.y - y))))

test.describe('As 24 ações (componentes/mascote/atos.ts)', () => {
  test('são 24, com nove ferramentas', () => {
    expect(NOMES).toHaveLength(24)
    expect(FERRAMENTAS).toHaveLength(9)
  })

  test('a mesma ação no mesmo instante é o mesmo desenho, e cada uma se mexe', () => {
    for (const ato of NOMES) {
      const { duracaoMs } = ATOS[ato]
      const instantes = Array.from({ length: 8 }, (_, i) => (i / 8) * Math.max(duracaoMs, 900))
      const voltas = [1, 2].map(() => instantes.map((tMs) => impressao(desenhar(ato, tMs))))
      expect(voltas[0], ato).toEqual(voltas[1])
      expect(new Set(voltas[0]).size, `${ato} tem mais de uma pose`).toBeGreaterThan(1)
    }
  })

  test('nenhuma sai da caixa dela, em nenhum instante', () => {
    const { w, h } = CAIXA_DO_ATO
    for (const ato of NOMES) {
      for (let tMs = 0; tMs < Math.max(ATOS[ato].duracaoMs, 1000); tMs += 45) {
        const { col, lit } = desenhar(ato, tMs)
        let naBorda = 0
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            if (x > 0 && y > 0 && x < w - 1 && y < h - 1) continue
            const i = (y * w + x) * 4
            naBorda += (col[i + 3] ?? 0) + (lit[i] ?? 0) + (lit[i + 1] ?? 0) + (lit[i + 2] ?? 0)
          }
        }
        expect(naBorda, `${ato} aos ${tMs} ms`).toBe(0)
      }
    }
  })

  test('espelhada, a ação é a mesma ao contrário', () => {
    const { w, h, corpoX } = CAIXA_DO_ATO
    const direta = desenhar('martelar', MARTELADA.impactoMs)
    const espelhada = desenhar('martelar', MARTELADA.impactoMs, true)
    let diferentes = 0
    for (let y = 0; y < h; y++) {
      for (let x = 20; x < 110; x++) {
        const dela = (y * w + (corpoX * 2 + 25 - x)) * 4
        const dele = (y * w + x) * 4
        if (Math.abs((direta.col[dele + 3] ?? 0) - (espelhada.col[dela + 3] ?? 0)) > 1) diferentes += 1
      }
    }
    expect(diferentes).toBe(0)
  })

  test('no instante do golpe, a ferramenta encosta no alvo', () => {
    for (const desce of [-6, -3, 0]) {
      const { mao, graus } = poseDaMartelada(MARTELADA.impactoMs + 1, desce)
      const alvo: Ponto = [ALVO_MARTELADA[0], ALVO_MARTELADA[1] + desce]
      expect(
        ateOPonto(celulasDaFerramenta('marreta', mao, graus, PALETA_TESTE), alvo),
        `marretada, ${desce}`,
      ).toBeLessThanOrEqual(1)
    }
    const batida = poseDaBatida(BATIDA.impactoMs + 1)
    const marreta = celulasDaFerramenta('marreta', batida.mao, batida.graus, PALETA_TESTE, [4.5, 12])
    expect(ateOPonto(marreta, ALVO_BATIDA), 'batida de lado').toBeLessThanOrEqual(1)
    for (const tMs of [0, 130, 260, 379]) {
      const { mao } = poseDoAperto(tMs)
      const raio = Math.hypot(mao[0] - ALVO_DO_APERTO[0], mao[1] - ALVO_DO_APERTO[1])
      expect(raio, 'a chave gira em volta do parafuso').toBeCloseTo(12.5, 5)
    }
    const alvo: Ponto = [-80, 40]
    expect(marretaNoAr(LANCE.impactoMs, MAO_DO_LANCE, alvo)).toEqual([alvo[0], expect.closeTo(alvo[1], 5)])
    expect(marretaNoAr(LANCE.soltaMs - 1, MAO_DO_LANCE, alvo), 'na mão antes de soltar').toBeNull()
    expect(marretaNoAr(LANCE.voltaMs, MAO_DO_LANCE, alvo), 'de volta na mão').toBeNull()
  })

  test('todo braço começa no ombro e termina na mão', () => {
    const tons = tonsDoDende('laranja', PALETA_TESTE)
    for (const mao of [
      [30, 20],
      [25, 9],
      [35, 13],
    ] satisfies Ponto[]) {
      const celulas = celulasDoBraco([OMBRO_D, cotoveloPara(mao), mao], tons, PALETA_TESTE)
      expect(ateOPonto(celulas, OMBRO_D), 'ombro').toBe(0)
      expect(ateOPonto(celulas, mao), 'mão').toBe(0)
    }
  })

  test('os tempos são os do plano', () => {
    expect(MARTELADA).toEqual({ duracaoMs: 540, impactoMs: 255 })
    expect([LANCE.impactoMs, LANCE.voltaMs]).toEqual([400, 660])
    expect(BATIDA.deslizaMs).toBe(190)
    expect(ARREMESSO.vooMs).toBe(340)
    expect([DESCARGA.impactoMs, DESCARGA.luzMs]).toEqual([150, 330])
    expect(BITS).toEqual({ cadenciaMs: 70, vooMs: 320 })
    expect([COMEMORACAO_MS, SUOR_MS]).toEqual([640, 900])
  })
})
