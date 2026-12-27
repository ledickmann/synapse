// Braços, ferramentas, ações e o topo: contas puras primeiro, depois a página.
// Uso: pnpm verificar:testes tests/dende.spec.ts
import { expect, test } from '@playwright/test'
import { tonsDoDende, type CorDende } from '../componentes/mascote/cores.ts'
import { desenharDende, type EstadoDende } from '../componentes/mascote/dende.ts'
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
