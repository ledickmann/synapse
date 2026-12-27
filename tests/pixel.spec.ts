// Testes unitários puros do motor pixel dual-buffer, paleta, Dendê 32-bit, PixelFX, cortina e nebulosa.
// Uso: pnpm verificar:testes tests/pixel.spec.ts
import { expect, test, type Page } from '@playwright/test'
import {
  ALTURA_DENDE_32,
  desenharDende,
  expressaoDoEstado,
  LARGURA_DENDE_32,
  type EstadoDende,
  type ExpressaoDende,
  type OpcoesDende,
  type PoseExtraDende,
} from '../componentes/mascote/dende.ts'
import {
  CONTRATOS_CENAS_DENDE,
  desenharCenaDendeLote3,
  MICROACOES_POUSO,
  sortearMicroacaoPouso,
} from '../componentes/mascote/cenas.ts'
import { limparRedeDende, notificarReacaoDende, registrarDendeVisivel } from '../componentes/mascote/rede.ts'
import { CONTRATOS_BOTOES_LOTE1, desenharAnimacaoBotao, indiceQuadroBotao } from '../componentes/pixel/botoes.ts'
import {
  CONTRATOS_ESTADOS_LOTE2,
  desenharAnimacaoEstado,
  dividirTrechoAlterado,
  indiceQuadroEstado,
} from '../componentes/pixel/estados.ts'
import {
  CONTRATOS_PASSAGENS_LOTE4,
  desenharPassagemLote4,
  gerarChuvaSinapsesSecao,
} from '../componentes/pixel/passagens.ts'
import {
  aleatorioSemente,
  aplicarContorno1px,
  bayerPassa,
  criarQuadro,
  descarregarQuadro,
  descarregarRegiao,
  desenharAnelElipse,
  desenharDisco,
  desenharLinha,
  limiarBayer,
  limparQuadro,
  limparRegiao,
  MATRIZ_BAYER_4,
  misturarPixel,
  porPixel,
  somarBrilho,
  somarLuz,
} from '../componentes/pixel/buffer.ts'
import {
  ALTURA_CORTINA,
  desenharCortinaAbertura,
  DURACAO_CORTINA_MS,
  LARGURA_CORTINA,
} from '../componentes/pixel/cortina.ts'
import {
  calcularCaixaSujaFx,
  criarInstanciaFx,
  desenharInstanciaFx,
  unirCaixasSujas,
} from '../componentes/pixel/efeitos.ts'
import { ALTURA_FENDA, desenharFendaPrisma, LARGURA_FENDA, type CorFendaPrisma } from '../componentes/pixel/fenda.ts'
import { assinarFx, emitirFx, type EventoFx } from '../componentes/pixel/fx.ts'
import {
  ALTURA_HOLOGRAMA,
  desenharHologramaRam,
  LARGURA_HOLOGRAMA,
  type LetraHolograma,
} from '../componentes/pixel/holograma.ts'
import { comporFaiscasNebulosa, gerarNebulosaBase } from '../componentes/pixel/nebulosa.ts'
import { registrarTarefaRelogio } from '../componentes/pixel/relogio.ts'
import {
  criarRampaPixel,
  deslocarTom,
  escolherDegrauRampa,
  garantirContrasteMinimo,
  hexParaRgb,
  hsvParaRgb,
  luminanciaRelativa,
  misturarRgb,
  razaoContraste,
  rgbParaHsv,
  sombrearRgb,
  type PaletaPixel,
  type Rgb,
} from '../componentes/pixel/paleta.ts'
import { desenharSpriteNoQuadro } from '../componentes/pixel/spriteQuadro.ts'
import {
  curvaAcao,
  easeInOutQuad,
  easeOutBack,
  easeOutCubic,
  janelasDeDuracoes,
  seg,
} from '../componentes/pixel/tempo.ts'
import { CATALOGO_SPRITES } from '../lib/sprites/extras.ts'
import { compilarSprite } from '../lib/sprites/compilar.ts'
import {
  ALTURA_OPERADOR,
  desenharAtuacaoOperador,
  LARGURA_OPERADOR,
  type EstagioOperador,
} from '../componentes/rede/atuacao.ts'
import {
  ALTURA_ESCADA,
  desenharTrilhosEscadaJaco,
  LARGURA_ESCADA,
  POSICOES_TRILHOS_PADRAO,
} from '../componentes/rede/escada.ts'
import {
  linkWhatsApp,
  MENSAGEM_WHATSAPP,
  montarMensagemWhatsApp,
  NUMERO_WHATSAPP,
  OPCOES_ASSUNTO_WHATSAPP,
  OPCOES_FORMATO_WHATSAPP,
} from '../lib/contato.ts'
import { HORARIO_ATENDIMENTO, PERGUNTAS, PROCESSO_ATENDIMENTO } from '../lib/oferta.ts'
import { ligar } from './comum.ts'

/** Desligar tira a arte da página: nenhum canvas fica, nem parado (X12). */
async function ligarEDesligar(page: Page): Promise<void> {
  await ligar(page)
  await page.getByTestId('ligar-animacoes').click()
  await expect(page.locator('[data-modo="calmo"]')).toBeAttached()
  await expect(page.locator('canvas')).toHaveCount(0)
}

const PALETA_TESTE: PaletaPixel = (() => {
  const rgb = {
    fundoBaixo: hexParaRgb('#04101d'),
    fundo: hexParaRgb('#071a30'),
    fundoAlto: hexParaRgb('#0f3a5c'),
    ceu: hexParaRgb('#1f7fb0'),
    azul: hexParaRgb('#5ad2f0'),
    linha: hexParaRgb('#1d5a85'),
    poeira: hexParaRgb('#8aa0b8'),
    acento: hexParaRgb('#ff8a2a'),
    brasa: hexParaRgb('#d9471a'),
    pessego: hexParaRgb('#ffb37a'),
    dourado: hexParaRgb('#ffd166'),
    rosa: hexParaRgb('#ff6b9d'),
    estrela: hexParaRgb('#fff6e0'),
    ferrugem: hexParaRgb('#7a2e18'),
    marrom: hexParaRgb('#2e1912'),
    texto: hexParaRgb('#fff1d6'),
    textoSuave: hexParaRgb('#d9b88a'),
    logoLetra: hexParaRgb('#fbfbfb'),
    logoAcento: hexParaRgb('#bcef40'),
    whatsapp: hexParaRgb('#25d366'),
    whatsappEscuro: hexParaRgb('#128c7e'),
  }
  const hex = {
    fundoBaixo: '#04101d',
    fundo: '#071a30',
    fundoAlto: '#0f3a5c',
    ceu: '#1f7fb0',
    azul: '#5ad2f0',
    linha: '#1d5a85',
    poeira: '#8aa0b8',
    acento: '#ff8a2a',
    brasa: '#d9471a',
    pessego: '#ffb37a',
    dourado: '#ffd166',
    rosa: '#ff6b9d',
    estrela: '#fff6e0',
    ferrugem: '#7a2e18',
    marrom: '#2e1912',
    texto: '#fff1d6',
    textoSuave: '#d9b88a',
    logoLetra: '#fbfbfb',
    logoAcento: '#bcef40',
    whatsapp: '#25d366',
    whatsappEscuro: '#128c7e',
  }
  return { ...rgb, rgb, hex }
})()

function contarPixelsVisiveis(dados: Uint8ClampedArray): number {
  let total = 0
  for (let i = 3; i < dados.length; i += 4) {
    if ((dados[i] ?? 0) > 0) total += 1
  }
  return total
}

test.describe('Paleta pixel pura (componentes/pixel/paleta.ts)', () => {
  test('hexParaRgb, sombrearRgb e misturarRgb tratam entradas válidas, curtas e degeneradas', () => {
    expect(hexParaRgb('#25d366')).toEqual([37, 211, 102])
    expect(hexParaRgb('  #128C7E  ')).toEqual([18, 140, 126])
    expect(hexParaRgb('#f80')).toEqual([255, 136, 0])
    expect(hexParaRgb('invalido')).toEqual([0, 0, 0])
    expect(hexParaRgb('')).toEqual([0, 0, 0])

    expect(sombrearRgb([100, 200, 50], 0.5)).toEqual([50, 100, 25])
    expect(sombrearRgb([100, 200, 50], 3)).toEqual([255, 255, 150])
    expect(sombrearRgb([100, 200, 50], -2)).toEqual([0, 0, 0])
    expect(sombrearRgb([100, 200, 50], Number.NaN)).toEqual([0, 0, 0])
    expect(sombrearRgb([100, 200, 50], Number.POSITIVE_INFINITY)).toEqual([255, 255, 255])

    expect(misturarRgb([0, 100, 200], [100, 200, 0], 0.5)).toEqual([50, 150, 100])
    expect(misturarRgb([10, 20, 30], [200, 210, 220], -5)).toEqual([10, 20, 30])
    expect(misturarRgb([10, 20, 30], [200, 210, 220], 9)).toEqual([200, 210, 220])
    expect(misturarRgb([10, 20, 30], [200, 210, 220], Number.NaN)).toEqual([10, 20, 30])
    expect(misturarRgb([10, 20, 30], [200, 210, 220], Number.POSITIVE_INFINITY)).toEqual([200, 210, 220])
  })
})

test.describe('Motor dual-buffer (componentes/pixel/buffer.ts)', () => {
  test('criarQuadro normaliza 0x0, negativos, floats e NaN para dimensões >= 1', () => {
    for (const [w, h, espW, espH] of [
      [0, 0, 1, 1],
      [-10, -5, 1, 1],
      [Number.NaN, Number.POSITIVE_INFINITY, 1, 1],
      [12.9, 8.2, 12, 8],
    ] as const) {
      const q = criarQuadro(w, h)
      expect(q.w, `largura de (${w}, ${h})`).toBe(espW)
      expect(q.h, `altura de (${w}, ${h})`).toBe(espH)
      expect(q.col.length).toBe(espW * espH * 4)
      expect(q.lit.length).toBe(espW * espH * 4)
    }
  })

  test('porPixel, somarLuz, somarBrilho, desenharLinha e descarregarQuadro respeitam limites e saturação em 255', () => {
    const q = criarQuadro(10, 10)
    const destino = new Uint8ClampedArray(q.col.length)
    limparQuadro(q, [4, 16, 29], 0)

    // Coordenadas negativas, extremas e NaN são ignoradas sem lançar erro nem corromper pixels.
    porPixel(q, -1, 0, [255, 0, 0])
    porPixel(q, 0, -5, [255, 0, 0])
    porPixel(q, 10, 0, [255, 0, 0])
    porPixel(q, 0, 99, [255, 0, 0])
    porPixel(q, Number.NaN, 2, [255, 0, 0])
    somarLuz(q, -2, -2, [255, 255, 255], 1)
    somarLuz(q, 5, 5, [255, 255, 255], -1)
    somarLuz(q, 5, 5, [255, 255, 255], Number.NaN)
    descarregarQuadro(q, destino)
    expect(contarPixelsVisiveis(destino), 'nenhum pixel escrito fora dos limites').toBe(0)

    // Pixel sólido + luz aditiva satura exatamente em 255.
    const baseCor: Rgb = [100, 120, 80]
    porPixel(q, 3, 4, baseCor)
    somarLuz(q, 3, 4, [200, 200, 200], 1)
    somarLuz(q, 3, 4, [200, 200, 200], 1)
    const idxSolido = (4 * q.w + 3) * 4
    expect(q.lit[idxSolido]).toBe(255)
    expect(q.lit[idxSolido + 1]).toBe(255)
    expect(q.lit[idxSolido + 2]).toBe(255)

    // Luz sobre pixel transparente preserva croma e alfa aditivo na descarga.
    somarLuz(q, 7, 2, [255, 128, 64], 0.5)
    descarregarQuadro(q, destino)
    expect([destino[idxSolido], destino[idxSolido + 1], destino[idxSolido + 2], destino[idxSolido + 3]]).toEqual([
      255, 255, 255, 255,
    ])
    const idxTransp = (2 * q.w + 7) * 4
    expect(destino[idxTransp + 3], 'alfa de luz sobre fundo transparente').toBeGreaterThan(100)
    expect(destino[idxTransp], 'canal dominante normalizado').toBe(255)

    // Brilho radial decai do centro para a borda e não vaza fora do raio.
    limparQuadro(q, [0, 0, 0], 0)
    somarBrilho(q, 5, 5, 3, [255, 200, 100], 1)
    const centro = q.lit[(5 * q.w + 5) * 4] ?? 0
    const vizinho = q.lit[(5 * q.w + 6) * 4] ?? 0
    const longe = q.lit[(0 * q.w + 0) * 4] ?? 0
    expect(centro).toBeGreaterThan(vizinho)
    expect(vizinho).toBeGreaterThan(0)
    expect(longe).toBe(0)

    // Linha de Bresenham liga extremos inclusive atravessando limites do quadro.
    limparQuadro(q, [0, 0, 0], 0)
    desenharLinha(q, -2, 1, 12, 1, [90, 210, 240], [255, 209, 102], 0.5)
    for (let x = 0; x < q.w; x++) {
      expect(q.col[(1 * q.w + x) * 4 + 3], `pixel (${x}, 1) da linha`).toBe(255)
      expect(q.lit[(1 * q.w + x) * 4], `halo na linha em (${x}, 1)`).toBeGreaterThan(0)
    }
  })

  test('MATRIZ_BAYER_4 é 4x4 com todos os valores 0..15 e aleatorioSemente é determinístico', () => {
    expect(MATRIZ_BAYER_4.length).toBe(4)
    const valores = new Set<number>()
    for (const linha of MATRIZ_BAYER_4) {
      expect(linha.length).toBe(4)
      for (const v of linha) valores.add(v)
    }
    expect(valores.size).toBe(16)
    for (let i = 0; i < 16; i++) expect(valores.has(i)).toBe(true)

    const a = aleatorioSemente(42)
    const b = aleatorioSemente(42)
    const c = aleatorioSemente(99)
    const seqA = Array.from({ length: 12 }, () => a())
    const seqB = Array.from({ length: 12 }, () => b())
    const seqC = Array.from({ length: 12 }, () => c())
    expect(seqA).toEqual(seqB)
    expect(seqA).not.toEqual(seqC)
    expect(seqA.every((v) => Number.isFinite(v) && v >= 0 && v < 1)).toBe(true)
    expect(Number.isFinite(aleatorioSemente(Number.NaN)())).toBe(true)
  })
})

test.describe('Renderizador Dendê 32-bit 26x28 (componentes/mascote/dende.ts)', () => {
  const ESTADOS: readonly EstadoDende[] = ['idle', 'attention', 'focus', 'charging', 'firing', 'happy', 'sleepy']
  const EXPRESSOES: readonly ExpressaoDende[] = ['normal', 'happy', 'focus', 'surprised', 'sleepy']

  function opcoesBase(extra: Partial<OpcoesDende> = {}): OpcoesDende {
    return {
      body: PALETA_TESTE.azul,
      tip: PALETA_TESTE.dourado,
      core: PALETA_TESTE.dourado,
      fundo: PALETA_TESTE.fundoBaixo,
      estrela: PALETA_TESTE.estrela,
      ...extra,
    }
  }

  test('expõe grade 26x28, sombreamento multi-tom, sel-out dentro dos limites e todos os 7 estados + 5 expressões', () => {
    expect(LARGURA_DENDE_32).toBe(26)
    expect(ALTURA_DENDE_32).toBe(28)

    for (const estado of ESTADOS) {
      const expr = expressaoDoEstado(estado)
      expect(EXPRESSOES).toContain(expr)

      const q = criarQuadro(48, 48)
      const dest = new Uint8ClampedArray(q.col.length)
      limparQuadro(q, PALETA_TESTE.fundoBaixo, 0)
      desenharDende(q, 11, 10, opcoesBase({ estado, groundShadow: true, pulseY: 11 }))
      descarregarQuadro(q, dest)
      expect(contarPixelsVisiveis(dest), `pixels visíveis no estado ${estado}`).toBeGreaterThan(220)
    }

    // Todas as 5 expressões + blink produzem quadros distintos.
    const quadrosExpr: Uint8ClampedArray[] = []
    for (const expr of EXPRESSOES) {
      const q = criarQuadro(40, 40)
      const dest = new Uint8ClampedArray(q.col.length)
      limparQuadro(q, PALETA_TESTE.fundoBaixo, 0)
      desenharDende(q, 7, 7, opcoesBase({ expr, groundShadow: false }))
      descarregarQuadro(q, dest)
      quadrosExpr.push(dest)
    }
    for (let i = 0; i < quadrosExpr.length; i++) {
      for (let j = i + 1; j < quadrosExpr.length; j++) {
        expect(quadrosExpr[i], `expressões ${EXPRESSOES[i]} vs ${EXPRESSOES[j]}`).not.toEqual(quadrosExpr[j])
      }
    }

    // Sombreamento 32-bit multi-tom + sel-out sem vazar fora da caixa 26x28 no plano base `col`.
    const ox = 8
    const oy = 6
    const qBase = criarQuadro(44, 42)
    limparQuadro(qBase, PALETA_TESTE.fundoBaixo, 0)
    desenharDende(qBase, ox, oy, opcoesBase({ estado: 'idle', groundShadow: false }))

    const coresOpacas = new Set<string>()
    let pixelsSelOut = 0
    for (let y = 0; y < qBase.h; y++) {
      for (let x = 0; x < qBase.w; x++) {
        const i = (y * qBase.w + x) * 4
        const a = qBase.col[i + 3] ?? 0
        if (a === 0) continue
        expect(x >= ox && x < ox + LARGURA_DENDE_32, `pixel col em x=${x} dentro da largura 26`).toBe(true)
        expect(y >= oy && y < oy + ALTURA_DENDE_32, `pixel col em y=${y} dentro da altura 28`).toBe(true)
        if (a === 255) {
          coresOpacas.add(`${qBase.col[i]},${qBase.col[i + 1]},${qBase.col[i + 2]}`)
        } else {
          pixelsSelOut += 1
        }
      }
    }
    expect(coresOpacas.size, 'sombreamento multi-tom 32-bit (>= 7 tons)').toBeGreaterThanOrEqual(7)
    expect(pixelsSelOut, 'anti-aliasing seletivo (sel-out) presente nas diagonais').toBeGreaterThan(4)

    // Todas as 4 poses novas do Lote 3 permanecem estritamente dentro de 26x28 em `col` e geram quadros distintos.
    const POSES_NOVAS: readonly PoseExtraDende[] = ['padrao', 'espreguicar', 'polir', 'tropeco', 'carimbo']
    const quadrosPose: Uint8ClampedArray[] = []
    for (const pose of POSES_NOVAS) {
      const qPose = criarQuadro(44, 42)
      limparQuadro(qPose, PALETA_TESTE.fundoBaixo, 0)
      desenharDende(qPose, ox, oy, opcoesBase({ estado: 'idle', pose, groundShadow: false }))
      for (let y = 0; y < qPose.h; y++) {
        for (let x = 0; x < qPose.w; x++) {
          const a = qPose.col[(y * qPose.w + x) * 4 + 3] ?? 0
          if (a === 0) continue
          expect(x >= ox && x < ox + LARGURA_DENDE_32, `pose ${pose} col x=${x} dentro de 26`).toBe(true)
          expect(y >= oy && y < oy + ALTURA_DENDE_32, `pose ${pose} col y=${y} dentro de 28`).toBe(true)
        }
      }
      const destPose = new Uint8ClampedArray(qPose.col.length)
      descarregarQuadro(qPose, destPose)
      quadrosPose.push(destPose)
    }
    for (let i = 0; i < quadrosPose.length; i++) {
      for (let j = i + 1; j < quadrosPose.length; j++) {
        expect(quadrosPose[i], `poses ${POSES_NOVAS[i]} vs ${POSES_NOVAS[j]}`).not.toEqual(quadrosPose[j])
      }
    }
  })

  test('suporta wave em 3 quadros, flip no axônio 32-bit e combinações extremas sem erro', () => {
    const quadrosWave: Uint8ClampedArray[] = []
    for (const wave of [1, 2, 3] as const) {
      const q = criarQuadro(48, 44)
      const dest = new Uint8ClampedArray(q.col.length)
      limparQuadro(q, PALETA_TESTE.fundoBaixo, 0)
      desenharDende(q, 10, 8, opcoesBase({ wave, crouch: 0 }))
      descarregarQuadro(q, dest)
      quadrosWave.push(dest)
    }
    expect(quadrosWave[0]).not.toEqual(quadrosWave[1])
    expect(quadrosWave[1]).not.toEqual(quadrosWave[2])

    // Flip horizontal muda a posição do axônio estendido (`comp = 8`, ponta em ox+34 vs ox-9).
    const qDir = criarQuadro(56, 44)
    const qEsq = criarQuadro(56, 44)
    const dDir = new Uint8ClampedArray(qDir.col.length)
    const dEsq = new Uint8ClampedArray(qEsq.col.length)
    limparQuadro(qDir, PALETA_TESTE.fundoBaixo, 0)
    limparQuadro(qEsq, PALETA_TESTE.fundoBaixo, 0)
    desenharDende(qDir, 14, 8, opcoesBase({ axon: 1, flip: false }))
    desenharDende(qEsq, 14, 8, opcoesBase({ axon: 1, flip: true }))
    descarregarQuadro(qDir, dDir)
    descarregarQuadro(qEsq, dEsq)
    expect(dDir).not.toEqual(dEsq)
    // Botão terminal à direita (14 + 26 + 8 = 48, y = 8 + 22 = 30) vs à esquerda (14 + 25 - 34 = 5, y = 30).
    expect(dDir[(30 * qDir.w + 48) * 4 + 3], 'botão do axônio 32-bit à direita').toBe(255)
    expect(dEsq[(30 * qEsq.w + 5) * 4 + 3], 'botão do axônio 32-bit à esquerda com flip').toBe(255)

    // Combinações extremas (crouch, blink, crownLag, crownSway, step, origem fora da tela e NaN) não falham.
    const qPequeno = criarQuadro(8, 8)
    const dPequeno = new Uint8ClampedArray(qPequeno.col.length)
    limparQuadro(qPequeno, PALETA_TESTE.fundoBaixo, 0)
    for (const crouch of [-1, 0, 1] as const) {
      desenharDende(
        qPequeno,
        -10,
        -12,
        opcoesBase({ crouch, crownLag: -1, crownSway: 1, blink: true, step: 3, lookX: -1, lookY: 1, axon: 0.8 }),
      )
    }
    desenharDende(qPequeno, Number.NaN, 2, opcoesBase())
    descarregarQuadro(qPequeno, dPequeno)
    expect(contarPixelsVisiveis(dPequeno)).toBeGreaterThan(0)
  })
})

test.describe('Barramento e renderização de PixelFX 32-bit (fx.ts e efeitos.ts)', () => {
  test('emitirFx e assinarFx entregam eventos e respeitam cancelamento da assinatura', () => {
    const recebidos: EventoFx[] = []
    const desassinar = assinarFx((ev) => recebidos.push(ev))
    const evento: EventoFx = { tipo: 'ondas', x: 100, y: 80, cor: 'azul' }
    emitirFx(evento)
    expect(recebidos).toEqual([evento])

    desassinar()
    emitirFx({ tipo: 'ignicao', y: 200 })
    expect(recebidos.length).toBe(1)
  })

  test('todos os 7 tipos de PixelFX em escala 2 desenham pixels válidos e encerram após a duração', () => {
    const eventos: readonly EventoFx[] = [
      { tipo: 'mira', rect: { left: 40, top: 30, width: 120, height: 48 }, cor: 'dourado' },
      { tipo: 'ondas', x: 120, y: 90, cor: 'azul' },
      { tipo: 'feixe', rect: { left: 50, top: 20, width: 160, height: 100 }, cor: 'acento' },
      { tipo: 'pcb', x: 140, y: 100, cor: 'rosa' },
      { tipo: 'selo', x: 140, y: 100, texto: '+WHATSAPP', cor: 'whatsapp' },
      { tipo: 'ignicao', y: 90, cor: 'dourado' },
      { tipo: 'brasas', rect: { left: 30, top: 40, width: 140, height: 60 }, cor: 'acento' },
    ]

    for (let i = 0; i < eventos.length; i++) {
      const evento = eventos[i]
      if (!evento) continue
      const q = criarQuadro(180, 120)
      const dest = new Uint8ClampedArray(q.col.length)
      const inst = criarInstanciaFx(evento, 1000, i)

      limparQuadro(q, PALETA_TESTE.fundoBaixo, 0)
      const ativoMeio = desenharInstanciaFx(q, inst, 1000 + Math.round(inst.duracaoMs * 0.3), 2, PALETA_TESTE)
      expect(ativoMeio, `${evento.tipo} ativo durante a execução`).toBe(true)
      descarregarQuadro(q, dest)
      expect(contarPixelsVisiveis(dest), `${evento.tipo} desenhou pixels`).toBeGreaterThan(0)

      const ativoFim = desenharInstanciaFx(q, inst, 1000 + inst.duracaoMs + 1, 2, PALETA_TESTE)
      expect(ativoFim, `${evento.tipo} encerrado após a duração`).toBe(false)
    }
  })
})

test.describe('Cortina de abertura suave em losangos 32-bit (componentes/pixel/cortina.ts)', () => {
  test('opera em 240x135 com duração ≤ 400 ms, cobre 100% em p=0, abre em losangos no meio e zera em p=1', () => {
    expect(LARGURA_CORTINA).toBe(240)
    expect(ALTURA_CORTINA).toBe(135)
    expect(DURACAO_CORTINA_MS, 'duração da cortina ≤ 400 ms (D-04 Opção B)').toBeLessThanOrEqual(400)

    const q = criarQuadro(LARGURA_CORTINA, ALTURA_CORTINA)
    const dest = new Uint8ClampedArray(q.col.length)
    const totalPixels = LARGURA_CORTINA * ALTURA_CORTINA

    desenharCortinaAbertura(q, 0, PALETA_TESTE, 7919)
    descarregarQuadro(q, dest)
    expect(contarPixelsVisiveis(dest), 'cortina opaca no quadro inicial').toBe(totalPixels)

    desenharCortinaAbertura(q, 0.56, PALETA_TESTE, 7919)
    descarregarQuadro(q, dest)
    const meioVisiveis = contarPixelsVisiveis(dest)
    expect(meioVisiveis, 'cortina parcialmente aberta no meio').toBeGreaterThan(0)
    expect(meioVisiveis, 'abertura já liberou parte significativa da viewport').toBeLessThan(totalPixels * 0.65)

    desenharCortinaAbertura(q, 1, PALETA_TESTE, 7919)
    descarregarQuadro(q, dest)
    expect(contarPixelsVisiveis(dest), 'cortina totalmente transparente ao encerrar').toBe(0)
  })
})

test.describe('Nebulosa Carina 32-bit e sinapses em anel (componentes/pixel/nebulosa.ts)', () => {
  test('gerarNebulosaBase é determinístico e comporFaiscasNebulosa soma brilho em anel sem mutar a base', () => {
    const baseA = gerarNebulosaBase(40, 28, PALETA_TESTE)
    const baseB = gerarNebulosaBase(40, 28, PALETA_TESTE)
    expect(baseA).toEqual(baseB)
    expect(baseA.length).toBe(40 * 28 * 4)

    const copiaBase = new Uint8ClampedArray(baseA)
    const saida = new Uint8ClampedArray(baseA.length)
    comporFaiscasNebulosa(
      saida,
      baseA,
      40,
      28,
      [{ c: 20, l: 10, vida: 0.5, cor: PALETA_TESTE.azul }],
      PALETA_TESTE.estrela,
    )

    expect(baseA, 'buffer base não foi mutado').toEqual(copiaBase)
    const idxCentro = (10 * 40 + 20) * 4
    const idxAnel1 = (10 * 40 + 21) * 4
    const idxAnel2 = (10 * 40 + 22) * 4
    expect((saida[idxCentro + 2] ?? 0) > (baseA[idxCentro + 2] ?? 0), 'núcleo da sinapse iluminado').toBe(true)
    expect((saida[idxAnel1 + 2] ?? 0) > (baseA[idxAnel1 + 2] ?? 0), 'anel 1 da sinapse iluminado').toBe(true)
    expect((saida[idxAnel2 + 2] ?? 0) > (baseA[idxAnel2 + 2] ?? 0), 'anel 2 da sinapse iluminado').toBe(true)
  })
})

test.describe('Dendê Operador 32-bit com acting (componentes/rede/atuacao.ts)', () => {
  test('renderiza os 5 estágios em 76x46, dispara arco elétrico até o conector e suprime arco em movimento reduzido', () => {
    expect(LARGURA_OPERADOR).toBe(76)
    expect(ALTURA_OPERADOR).toBe(46)

    const estagios: readonly EstagioOperador[] = ['parado', 'andando', 'carregando', 'disparando', 'voltando']
    const quadros: Uint8ClampedArray[] = []
    for (const estagio of estagios) {
      const q = criarQuadro(LARGURA_OPERADOR, ALTURA_OPERADOR)
      const dest = new Uint8ClampedArray(q.col.length)
      desenharAtuacaoOperador(q, PALETA_TESTE, {
        estagio,
        progresso: 0.45,
        tempoMs: 1200,
        servico: 'sistema',
        lookX: 1,
        lookY: 0,
        movimento: true,
      })
      descarregarQuadro(q, dest)
      expect(contarPixelsVisiveis(dest), `pixels visíveis no estágio ${estagio}`).toBeGreaterThan(220)
      quadros.push(dest)
    }

    // Estágios produzem quadros distintos.
    expect(quadros[0]).not.toEqual(quadros[2])
    expect(quadros[2]).not.toEqual(quadros[3])
    expect(quadros[1]).not.toEqual(quadros[4])

    // Em `disparando`, o arco bifurcado ilumina o conector de 3 pinos em x=51 (y=31, 35, 39).
    const qDisparo = criarQuadro(LARGURA_OPERADOR, ALTURA_OPERADOR)
    desenharAtuacaoOperador(qDisparo, PALETA_TESTE, {
      estagio: 'disparando',
      progresso: 0.35,
      tempoMs: 900,
      servico: 'site',
      lookX: 1,
      lookY: 0,
      movimento: true,
    })
    for (const py of [31, 35, 39]) {
      const idx = (py * qDisparo.w + 51) * 4
      expect((qDisparo.col[idx + 3] ?? 0) + (qDisparo.lit[idx] ?? 0), `pino (${51}, ${py}) iluminado`).toBeGreaterThan(
        0,
      )
    }

    // Movimento reduzido (X4/G7): suprime arco no conector e trata NaN com segurança.
    const qRed = criarQuadro(LARGURA_OPERADOR, ALTURA_OPERADOR)
    const destRed = new Uint8ClampedArray(qRed.col.length)
    desenharAtuacaoOperador(qRed, PALETA_TESTE, {
      estagio: 'disparando',
      progresso: Number.NaN,
      tempoMs: Number.NaN,
      servico: 'manutencao',
      lookX: 0,
      lookY: 0,
      movimento: false,
      quadroDiscreto: 1,
    })
    descarregarQuadro(qRed, destRed)
    expect(contarPixelsVisiveis(destRed), 'Operador visível em movimento reduzido').toBeGreaterThan(220)
    expect(destRed[(35 * qRed.w + 51) * 4 + 3], 'sem arco no conector em movimento reduzido').toBe(0)
  })
})

test.describe('Trilhos 32-bit de Escada de Jacó (componentes/rede/escada.ts)', () => {
  test('desenha 3 pares de trilhos estáticos e soma luz aditiva no arco da saída vencedora', () => {
    expect(LARGURA_ESCADA).toBe(320)
    expect(ALTURA_ESCADA).toBe(44)

    const qEstatico = criarQuadro(LARGURA_ESCADA, ALTURA_ESCADA)
    const destEstatico = new Uint8ClampedArray(qEstatico.col.length)
    desenharTrilhosEscadaJaco(qEstatico, PALETA_TESTE, {
      vencedora: 'sistema',
      progressoArco: null,
      tempoMs: 0,
      posicoes: POSICOES_TRILHOS_PADRAO,
    })
    descarregarQuadro(qEstatico, destEstatico)
    expect(contarPixelsVisiveis(destEstatico), 'trilhos estáticos desenhados').toBeGreaterThan(400)

    const qArco = criarQuadro(LARGURA_ESCADA, ALTURA_ESCADA)
    const destArco = new Uint8ClampedArray(qArco.col.length)
    desenharTrilhosEscadaJaco(qArco, PALETA_TESTE, {
      vencedora: 'sistema',
      progressoArco: 0.35,
      tempoMs: 500,
      posicoes: POSICOES_TRILHOS_PADRAO,
    })
    descarregarQuadro(qArco, destArco)
    expect(destArco, 'rajada de Escada de Jacó difere do quadro estático').not.toEqual(destEstatico)

    // Entradas degeneradas (NaN, posições fora de faixa) não falham.
    const qDeg = criarQuadro(LARGURA_ESCADA, ALTURA_ESCADA)
    desenharTrilhosEscadaJaco(qDeg, PALETA_TESTE, {
      vencedora: 'manutencao',
      progressoArco: Number.NaN,
      tempoMs: Number.NaN,
      posicoes: [-2, Number.NaN, 9],
    })
    const destDeg = new Uint8ClampedArray(qDeg.col.length)
    descarregarQuadro(qDeg, destDeg)
    expect(contarPixelsVisiveis(destDeg)).toBeGreaterThan(400)
  })
})

test.describe('Fenda de Prisma 32-bit (componentes/pixel/fenda.ts)', () => {
  test('opera em 120x90, diferencia categorias, acompanha progressoX e zera quando inativa', () => {
    expect(LARGURA_FENDA).toBe(120)
    expect(ALTURA_FENDA).toBe(90)

    const cores: readonly CorFendaPrisma[] = ['azul', 'dourado', 'pessego']
    const quadros: Uint8ClampedArray[] = []
    for (const cor of cores) {
      const q = criarQuadro(LARGURA_FENDA, ALTURA_FENDA)
      const dest = new Uint8ClampedArray(q.col.length)
      desenharFendaPrisma(q, PALETA_TESTE, {
        cor,
        progressoX: 0.45,
        progressoY: 0.5,
        intensidade: 0.9,
        tempoMs: 420,
      })
      descarregarQuadro(q, dest)
      expect(contarPixelsVisiveis(dest), `pixels visíveis da fenda ${cor}`).toBeGreaterThan(250)
      quadros.push(dest)
    }
    expect(quadros[0]).not.toEqual(quadros[1])
    expect(quadros[1]).not.toEqual(quadros[2])

    // Deslocar progressoX move o feixe diagonal.
    const qDeslocado = criarQuadro(LARGURA_FENDA, ALTURA_FENDA)
    const destDeslocado = new Uint8ClampedArray(qDeslocado.col.length)
    desenharFendaPrisma(qDeslocado, PALETA_TESTE, {
      cor: 'azul',
      progressoX: 0.85,
      progressoY: 0.5,
      intensidade: 0.9,
      tempoMs: 420,
    })
    descarregarQuadro(qDeslocado, destDeslocado)
    expect(destDeslocado, 'fenda deslocada difere da posição anterior').not.toEqual(quadros[0])

    // Intensidade zerada ou NaN limpa o quadro sem lançar erro.
    const qLimpo = criarQuadro(LARGURA_FENDA, ALTURA_FENDA)
    const destLimpo = new Uint8ClampedArray(qLimpo.col.length)
    desenharFendaPrisma(qLimpo, PALETA_TESTE, {
      cor: 'dourado',
      progressoX: Number.NaN,
      progressoY: Number.POSITIVE_INFINITY,
      intensidade: 0,
      tempoMs: Number.NaN,
    })
    descarregarQuadro(qLimpo, destLimpo)
    expect(contarPixelsVisiveis(destLimpo), 'fenda inativa deixa o quadro transparente').toBe(0)
  })
})

test.describe('Holograma RAM 32-bit (componentes/pixel/holograma.ts)', () => {
  test('opera em 120x27, diferencia D/L/K e leitura/escrita, anima varredura e tolera entradas degeneradas', () => {
    expect(LARGURA_HOLOGRAMA).toBe(120)
    expect(ALTURA_HOLOGRAMA).toBe(27)

    const letras: readonly LetraHolograma[] = ['D', 'L', 'K']
    const quadrosLeitura: Uint8ClampedArray[] = []
    for (const letra of letras) {
      const q = criarQuadro(LARGURA_HOLOGRAMA, ALTURA_HOLOGRAMA)
      const dest = new Uint8ClampedArray(q.col.length)
      desenharHologramaRam(q, PALETA_TESTE, { letra, modo: 'leitura' })
      descarregarQuadro(q, dest)
      expect(contarPixelsVisiveis(dest), `pixels visíveis do holograma ${letra}`).toBeGreaterThan(250)
      quadrosLeitura.push(dest)
    }
    expect(quadrosLeitura[0], 'glifo ativo D difere de L').not.toEqual(quadrosLeitura[1])
    expect(quadrosLeitura[1], 'glifo ativo L difere de K').not.toEqual(quadrosLeitura[2])

    // Modo escrita (rosa) difere do modo leitura (azul) para a mesma letra.
    const qEscrita = criarQuadro(LARGURA_HOLOGRAMA, ALTURA_HOLOGRAMA)
    const destEscrita = new Uint8ClampedArray(qEscrita.col.length)
    desenharHologramaRam(qEscrita, PALETA_TESTE, { letra: 'D', modo: 'escrita' })
    descarregarQuadro(qEscrita, destEscrita)
    expect(destEscrita, 'modo escrita difere do modo leitura').not.toEqual(quadrosLeitura[0])

    // Linha de varredura ativa altera o quadro em relação ao quadro estático assentado.
    const qVarredura = criarQuadro(LARGURA_HOLOGRAMA, ALTURA_HOLOGRAMA)
    const destVarredura = new Uint8ClampedArray(qVarredura.col.length)
    desenharHologramaRam(qVarredura, PALETA_TESTE, {
      letra: 'D',
      modo: 'leitura',
      varredura: 0.45,
      tempoMs: 320,
    })
    descarregarQuadro(qVarredura, destVarredura)
    expect(destVarredura, 'quadro com linha de varredura difere do estático').not.toEqual(quadrosLeitura[0])

    // Entradas degeneradas não lançam exceção e intensidade 0 zera o quadro.
    const qDeg = criarQuadro(LARGURA_HOLOGRAMA, ALTURA_HOLOGRAMA)
    desenharHologramaRam(qDeg, PALETA_TESTE, {
      letra: 'K',
      modo: 'escrita',
      varredura: Number.NaN,
      intensidade: Number.POSITIVE_INFINITY,
      tempoMs: Number.NaN,
    })
    const destDeg = new Uint8ClampedArray(qDeg.col.length)
    descarregarQuadro(qDeg, destDeg)
    expect(contarPixelsVisiveis(destDeg)).toBeGreaterThan(250)

    const qVazio = criarQuadro(LARGURA_HOLOGRAMA, ALTURA_HOLOGRAMA)
    desenharHologramaRam(qVazio, PALETA_TESTE, { letra: 'L', modo: 'leitura', intensidade: 0 })
    const destVazio = new Uint8ClampedArray(qVazio.col.length)
    descarregarQuadro(qVazio, destVazio)
    expect(contarPixelsVisiveis(destVazio), 'intensidade 0 limpa o holograma').toBe(0)
  })
})

test.describe('Montador de WhatsApp e categorias de Perguntas (lib/contato.ts e lib/oferta.ts)', () => {
  test('montarMensagemWhatsApp preserva MENSAGEM_WHATSAPP no estado padrão (G4) e personaliza combinações', () => {
    expect(montarMensagemWhatsApp()).toBe(MENSAGEM_WHATSAPP)
    expect(montarMensagemWhatsApp('site', 'qualquer')).toBe(MENSAGEM_WHATSAPP)
    expect(linkWhatsApp()).toBe(`https://wa.me/${NUMERO_WHATSAPP}?text=${encodeURIComponent(MENSAGEM_WHATSAPP)}`)
    expect(linkWhatsApp(montarMensagemWhatsApp('site', 'qualquer'))).toBe(linkWhatsApp())
    expect(linkWhatsApp('   ')).toBe(linkWhatsApp())

    const personalizada = montarMensagemWhatsApp('sistema', 'presencial')
    expect(personalizada).toContain('um sistema sob medida')
    expect(personalizada).toContain('reunião presencial em Blumenau')
    expect(linkWhatsApp(personalizada)).toBe(
      `https://wa.me/${NUMERO_WHATSAPP}?text=${encodeURIComponent(personalizada)}`,
    )

    const manutencaoDistancia = montarMensagemWhatsApp('manutencao', 'distancia')
    expect(manutencaoDistancia).toContain('melhorar um site que já existe')
    expect(manutencaoDistancia).toContain('atendimento à distância')

    expect(OPCOES_ASSUNTO_WHATSAPP.length).toBe(3)
    expect(OPCOES_FORMATO_WHATSAPP.length).toBe(3)
    expect(PROCESSO_ATENDIMENTO.length).toBe(4)
    expect(HORARIO_ATENDIMENTO).toBe('segunda a sexta, das 9h às 12h e das 14h às 17h')
    expect(PERGUNTAS.length).toBe(9)
    expect(PERGUNTAS.filter((p) => p.categoria === 'comecar').length).toBe(2)
    expect(PERGUNTAS.filter((p) => p.categoria === 'atendimento').length).toBe(3)
    expect(PERGUNTAS.filter((p) => p.categoria === 'tecnico').length).toBe(4)
    expect(PERGUNTAS.filter((p) => p.ponteContato === true).length).toBe(3)
  })
})

test.describe('Rampas hue-shifted e contraste perceptual (componentes/pixel/paleta.ts)', () => {
  test('luminanciaRelativa, razaoContraste, HSV round-trip e criarRampaPixel evitam deriva para verde e preservam CR', () => {
    expect(luminanciaRelativa([0, 0, 0])).toBeCloseTo(0, 5)
    expect(luminanciaRelativa([255, 255, 255])).toBeCloseTo(1, 5)
    expect(razaoContraste([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 1)

    for (const cor of [
      PALETA_TESTE.dourado,
      PALETA_TESTE.acento,
      PALETA_TESTE.pessego,
      PALETA_TESTE.rosa,
      PALETA_TESTE.azul,
      PALETA_TESTE.whatsapp,
    ]) {
      const hsv = rgbParaHsv(cor)
      const volta = hsvParaRgb(hsv)
      expect(Math.abs(volta[0] - cor[0])).toBeLessThanOrEqual(1)
      expect(Math.abs(volta[1] - cor[1])).toBeLessThanOrEqual(1)
      expect(Math.abs(volta[2] - cor[2])).toBeLessThanOrEqual(1)

      const rampa = criarRampaPixel(cor, PALETA_TESTE, { fundo: PALETA_TESTE.fundo })
      expect(razaoContraste(rampa.sombra, PALETA_TESTE.fundo)).toBeGreaterThanOrEqual(2.45)
      expect(razaoContraste(rampa.profunda, PALETA_TESTE.fundo)).toBeGreaterThanOrEqual(1.75)
      expect(luminanciaRelativa(rampa.profunda)).toBeLessThanOrEqual(luminanciaRelativa(rampa.sombra) + 0.01)
      expect(luminanciaRelativa(rampa.sombra)).toBeLessThan(luminanciaRelativa(rampa.base))
      expect(luminanciaRelativa(rampa.base)).toBeLessThan(luminanciaRelativa(rampa.pico))
      expect(escolherDegrauRampa(rampa.degraus, 0)).toEqual(rampa.profunda)
      expect(escolherDegrauRampa(rampa.degraus, 1)).toEqual(PALETA_TESTE.estrela)
    }

    // Tons quentes sombreados giram para âmbar/vinho (jamais entram na faixa verde 70..160°).
    for (const quente of [PALETA_TESTE.dourado, PALETA_TESTE.acento, PALETA_TESTE.pessego]) {
      const sombra = deslocarTom(quente, PALETA_TESTE, -0.5)
      const [h] = rgbParaHsv(sombra)
      expect(h < 60 || h > 240, `matiz de sombra quente (${h.toFixed(1)}°) não cruza o verde`).toBe(true)
    }

    const ajustada = garantirContrasteMinimo(PALETA_TESTE.fundoAlto, PALETA_TESTE.fundoBaixo, 3, PALETA_TESTE.estrela)
    expect(razaoContraste(ajustada, PALETA_TESTE.fundoBaixo)).toBeGreaterThanOrEqual(2.95)
  })
})

test.describe('Primitivas avançadas de buffer.ts, tempo.ts, novos PixelFX e hit-stop real', () => {
  test('limiarBayer centrado, misturarPixel, pré-multiplicação, dirty-rect, disco e Midpoint elíptico', () => {
    expect(limiarBayer(0, 0)).toBeCloseTo(0.5 / 16, 6)
    expect(limiarBayer(-4.3, 12.9)).toBeGreaterThan(0)
    expect(bayerPassa(0, 0, 0.0001)).toBe(false)
    expect(bayerPassa(0, 0, 1)).toBe(true)

    const q = criarQuadro(24, 24)
    const dest = new Uint8ClampedArray(q.col.length)
    limparQuadro(q, PALETA_TESTE.fundoBaixo, 0)

    // Porter-Duff source-over jamais rebaixa o alfa de um pixel opaco subjacente.
    porPixel(q, 5, 5, [200, 100, 50], 255)
    misturarPixel(q, 5, 5, [20, 40, 220], 128)
    expect(q.col[(5 * q.w + 5) * 4 + 3]).toBe(255)

    // Pré-multiplicação em 0 < ca < 255 evita vazamento de 100% da cor base quando luz forte incide.
    porPixel(q, 10, 10, [255, 0, 0], 15)
    somarLuz(q, 10, 10, [0, 0, 200], 0.8)
    descarregarQuadro(q, dest)
    const idxSemi = (10 * q.w + 10) * 4
    expect(dest[idxSemi]).toBeLessThan(40)
    expect(dest[idxSemi + 2]).toBeGreaterThan(200)

    // Midpoint elíptico, disco, contorno e limpeza/descarga por região suja.
    limparRegiao(q, 0, 0, 24, 24)
    desenharDisco(q, 12, 12, 4, PALETA_TESTE.azul)
    desenharAnelElipse(q, 12, 12, 9, 5, PALETA_TESTE.dourado, 255, PALETA_TESTE.dourado, 0.4)
    const masc = new Uint8Array(9)
    masc[4] = 1
    aplicarContorno1px(q, masc, 3, 3, 1, 1, () => ({ rgb: PALETA_TESTE.estrela, alfa: 220 }), 4)
    dest.fill(0)
    descarregarRegiao(q, dest, 0, 0, 24, 24)
    expect(contarPixelsVisiveis(dest)).toBeGreaterThan(60)
  })

  test('curvaAcao, faisca, varredura, dirty-rect de PixelFX, hit-stop congelado do Operador e wave=3 sob flip', () => {
    expect(curvaAcao(0, { subida: 0.2, pico: 0.3, pausa: 0.4 }).fase).toBe('subida')
    expect(curvaAcao(0.25, { subida: 0.2, pico: 0.3, pausa: 0.4 }).emPico).toBe(true)
    expect(curvaAcao(0.35, { subida: 0.2, pico: 0.3, pausa: 0.4 }).emHitStop).toBe(true)
    expect(curvaAcao(1, { subida: 0.2, pico: 0.3, pausa: 0.4 }).forca).toBe(0)
    expect(easeOutCubic(1)).toBe(1)
    expect(easeInOutQuad(0.5)).toBe(0.5)
    expect(easeOutBack(0.5)).toBeGreaterThan(0.9)
    expect(seg(0.5, 0.2, 0.8)).toBeCloseTo(0.5, 5)

    // Conversão de durações em ms para janelas normalizadas de curvaAcao (casos assimétricos e degenerados).
    const janelasAssimetricas = janelasDeDuracoes({ subida: 90, pico: 40, pausa: 60, queda: 230 })
    expect(janelasAssimetricas.subida).toBeCloseTo(90 / 420, 6)
    expect(janelasAssimetricas.pico).toBeCloseTo(130 / 420, 6)
    expect(janelasAssimetricas.pausa).toBeCloseTo(190 / 420, 6)
    expect(curvaAcao(0.1, janelasAssimetricas).fase).toBe('subida')
    expect(curvaAcao(110 / 420, janelasAssimetricas).fase).toBe('pico')
    expect(curvaAcao(160 / 420, janelasAssimetricas).fase).toBe('pausa')
    expect(curvaAcao(300 / 420, janelasAssimetricas).fase).toBe('queda')
    expect(curvaAcao(1, janelasAssimetricas).forca).toBe(0)

    expect(janelasDeDuracoes({ subida: 0, pico: 0, pausa: 0, queda: 0 })).toEqual({ subida: 0, pico: 0, pausa: 0 })
    expect(janelasDeDuracoes({ subida: -10, pico: -5, pausa: Number.NaN, queda: Number.NEGATIVE_INFINITY })).toEqual({
      subida: 0,
      pico: 0,
      pausa: 0,
    })
    expect(curvaAcao(1, janelasDeDuracoes({ subida: 0, pico: 0, pausa: 0, queda: 0 })).forca).toBe(0)
    const janelasMistas = janelasDeDuracoes({
      subida: Number.NaN,
      pico: -20,
      pausa: 50,
      queda: 50,
    })
    expect(janelasMistas).toEqual({ subida: 0, pico: 0, pausa: 0.5 })
    const janelasInfinito = janelasDeDuracoes({
      subida: Number.POSITIVE_INFINITY,
      pico: 25,
      pausa: 25,
      queda: 50,
    })
    expect(janelasInfinito).toEqual({ subida: 0, pico: 0.25, pausa: 0.5 })

    const novosEventos: readonly EventoFx[] = [
      { tipo: 'faisca', x: 100, y: 80, cor: 'whatsapp' },
      { tipo: 'varredura', rect: { left: 40, top: 30, width: 120, height: 60 }, cor: 'azul' },
    ]
    for (const ev of novosEventos) {
      const q = criarQuadro(120, 80)
      const dest = new Uint8ClampedArray(q.col.length)
      const inst = criarInstanciaFx(ev, 0, 7)
      limparQuadro(q, PALETA_TESTE.fundoBaixo, 0)
      expect(desenharInstanciaFx(q, inst, inst.duracaoMs * 0.35, 2, PALETA_TESTE)).toBe(true)
      descarregarQuadro(q, dest)
      expect(contarPixelsVisiveis(dest), `pixels visíveis em ${ev.tipo}`).toBeGreaterThan(10)

      limparQuadro(q, PALETA_TESTE.fundoBaixo, 0)
      expect(desenharInstanciaFx(q, inst, inst.duracaoMs, 2, PALETA_TESTE)).toBe(false)
      descarregarQuadro(q, dest)
      expect(contarPixelsVisiveis(dest), `zero pixels no encerramento de ${ev.tipo}`).toBe(0)

      const caixa = calcularCaixaSujaFx(ev, 2, q.w, q.h)
      expect(caixa).not.toBeNull()
      expect(unirCaixasSujas(caixa, null)).toEqual(caixa)
    }

    // Durante o hit-stop (progresso < 90/340), a geometria do arco do Operador permanece congelada mesmo mudando tempoMs.
    const qA = criarQuadro(LARGURA_OPERADOR, ALTURA_OPERADOR)
    const qB = criarQuadro(LARGURA_OPERADOR, ALTURA_OPERADOR)
    desenharAtuacaoOperador(qA, PALETA_TESTE, {
      estagio: 'disparando',
      progresso: 0.1,
      tempoMs: 10,
      servico: 'site',
      lookX: 1,
      lookY: 0,
      movimento: true,
    })
    desenharAtuacaoOperador(qB, PALETA_TESTE, {
      estagio: 'disparando',
      progresso: 0.1,
      tempoMs: 65,
      servico: 'site',
      lookX: 1,
      lookY: 0,
      movimento: true,
    })
    expect(qA.col).toEqual(qB.col)
    expect(qA.lit).toEqual(qB.lit)

    // Dendê wave=3 com flip=true nunca escreve fora de [ox..ox+LARGURA_DENDE_32-1].
    const qFlip = criarQuadro(LARGURA_DENDE_32 + 4, ALTURA_DENDE_32 + 4)
    limparQuadro(qFlip, PALETA_TESTE.fundoBaixo, 0)
    desenharDende(qFlip, 2, 2, {
      body: PALETA_TESTE.pessego,
      tip: PALETA_TESTE.whatsapp,
      core: PALETA_TESTE.whatsapp,
      fundo: PALETA_TESTE.marrom,
      estrela: PALETA_TESTE.estrela,
      wave: 3,
      flip: true,
    })
    // Coluna x=0 (2 px à esquerda de ox=2) deve continuar limpa (zero vazamento em x = ox - 1).
    for (let y = 0; y < qFlip.h; y++) {
      expect(qFlip.col[(y * qFlip.w + 0) * 4 + 3]).toBe(0)
    }
  })
})

test.describe('Catálogo declarativo de sprites (lib/sprites/)', () => {
  test('todos os sprites têm dimensões inteiras consistentes, zero "#" e compilam para paths não vazios', () => {
    expect(CATALOGO_SPRITES.length).toBeGreaterThanOrEqual(15)
    for (const sprite of CATALOGO_SPRITES) {
      expect(Number.isInteger(sprite.largura) && sprite.largura > 0, `${sprite.id}: largura`).toBe(true)
      expect(Number.isInteger(sprite.altura) && sprite.altura > 0, `${sprite.id}: altura`).toBe(true)
      expect(sprite.quadros.length, `${sprite.id}: ao menos 1 quadro`).toBeGreaterThan(0)
      for (const quadro of sprite.quadros) {
        expect(quadro.length, `${sprite.id}: linhas == altura`).toBe(sprite.altura)
        for (const linha of quadro) {
          expect(linha.length, `${sprite.id}: colunas == largura`).toBe(sprite.largura)
          expect(linha.includes('#'), `${sprite.id}: sem '#' que colida com G26`).toBe(false)
        }
      }
      const compilado = compilarSprite(sprite)
      expect(compilado[0]?.length ?? 0, `${sprite.id}: camadas compiladas > 0`).toBeGreaterThan(0)

      const q = criarQuadro(sprite.largura, sprite.altura)
      const dest = new Uint8ClampedArray(q.col.length)
      limparQuadro(q, PALETA_TESTE.fundoBaixo, 0)
      desenharSpriteNoQuadro(q, sprite, 0, 0, PALETA_TESTE)
      descarregarQuadro(q, dest)
      expect(contarPixelsVisiveis(dest), `${sprite.id}: desenha no QuadroDual`).toBeGreaterThan(0)
    }

    // Resiliência a entradas degeneradas em desenharSpriteNoQuadro.
    const primeiro = CATALOGO_SPRITES[0]
    if (primeiro) {
      const qDeg = criarQuadro(12, 12)
      desenharSpriteNoQuadro(qDeg, primeiro, Number.NaN, Number.POSITIVE_INFINITY, PALETA_TESTE, {
        escala: Number.NaN,
      })
    }
  })
})

test.describe('Animações de botões e CTAs do Lote 1 (B-01 a B-05)', () => {
  test('contratos têm dimensões inteiras, zero vazamento, paleta válida, contraste >= 3:1 e fases determinísticas', () => {
    expect(CONTRATOS_BOTOES_LOTE1.length).toBe(5)

    for (const contrato of CONTRATOS_BOTOES_LOTE1) {
      const { sprite, fasesMs, fundo: nomeFundo, coresPermitidas } = contrato
      expect(Number.isInteger(sprite.largura) && sprite.largura > 0, `${contrato.id}: largura`).toBe(true)
      expect(Number.isInteger(sprite.altura) && sprite.altura > 0, `${contrato.id}: altura`).toBe(true)
      expect(sprite.quadros.length, `${contrato.id}: multi-quadro`).toBeGreaterThanOrEqual(3)

      const fundoRgb = PALETA_TESTE[nomeFundo]
      const permitidas = new Set(coresPermitidas.map((n) => PALETA_TESTE[n].join(',')))
      permitidas.add(PALETA_TESTE.texto.join(','))

      const margem = 2
      const indicesVistos = new Set<number>()
      let melhorContraste = 0

      for (let passo = 0; passo <= 20; passo++) {
        const p = passo / 20
        const idx = indiceQuadroBotao(p, fasesMs, sprite.quadros.length)
        expect(idx).toBeGreaterThanOrEqual(0)
        expect(idx).toBeLessThan(sprite.quadros.length)
        indicesVistos.add(idx)

        const q = criarQuadro(sprite.largura + margem * 2, sprite.altura + margem * 2)
        limparQuadro(q, fundoRgb, 0)
        desenharAnimacaoBotao(q, contrato, margem, margem, p, PALETA_TESTE)

        const dest = new Uint8ClampedArray(q.col.length)
        descarregarQuadro(q, dest)

        // Verifica zero vazamento na moldura de 2 px ao redor e aderência estrita à paleta.
        for (let y = 0; y < q.h; y++) {
          for (let x = 0; x < q.w; x++) {
            const i = (y * q.w + x) * 4
            const a = q.col[i + 3] ?? 0
            const dentro = x >= margem && x < margem + sprite.largura && y >= margem && y < margem + sprite.altura
            if (!dentro) {
              expect(a, `${contrato.id} p=${p} vazou em (${x},${y})`).toBe(0)
            } else if (a > 0) {
              const cor: Rgb = [q.col[i] ?? 0, q.col[i + 1] ?? 0, q.col[i + 2] ?? 0]
              expect(permitidas.has(cor.join(',')), `${contrato.id} cor fora da paleta`).toBe(true)
              melhorContraste = Math.max(melhorContraste, razaoContraste(cor, fundoRgb))
            }
          }
        }
      }

      // Garante progressão real entre quadros e contraste WCAG >= 3:1 sobre o fundo da seção.
      expect(indicesVistos.size, `${contrato.id}: múltiplos quadros ativos`).toBeGreaterThanOrEqual(3)
      expect(melhorContraste, `${contrato.id}: contraste >= 3:1`).toBeGreaterThanOrEqual(3)

      // Determinismo exato no pico (mesmo buffer em duas execuções).
      const q1 = criarQuadro(sprite.largura, sprite.altura)
      const q2 = criarQuadro(sprite.largura, sprite.altura)
      desenharAnimacaoBotao(q1, contrato, 0, 0, 0.35, PALETA_TESTE)
      desenharAnimacaoBotao(q2, contrato, 0, 0, 0.35, PALETA_TESTE)
      expect(q1.col).toEqual(q2.col)
      expect(q1.lit).toEqual(q2.lit)

      // Resiliência a entradas degeneradas (NaN, Infinity, negativas e > 1).
      const qDeg = criarQuadro(sprite.largura, sprite.altura)
      desenharAnimacaoBotao(qDeg, contrato, Number.NaN, 0, 0.5, PALETA_TESTE)
      desenharAnimacaoBotao(qDeg, contrato, 0, Number.POSITIVE_INFINITY, 0.5, PALETA_TESTE)
      desenharAnimacaoBotao(qDeg, contrato, 0, 0, Number.NaN, PALETA_TESTE)
      desenharAnimacaoBotao(qDeg, contrato, 0, 0, -5, PALETA_TESTE)
      desenharAnimacaoBotao(qDeg, contrato, 0, 0, 99, PALETA_TESTE)
      expect(indiceQuadroBotao(Number.NaN, fasesMs, 0)).toBe(0)
      expect(indiceQuadroBotao(0.5, fasesMs, Number.NaN)).toBe(0)
    }
  })

  test('X4: animações de botões e CTAs ficam totalmente paradas com menos movimento e com a arte desligada', async ({
    browser,
  }) => {
    const seletoresLote1 = [
      '.sinapse-wa-antena-tira',
      '.sinapse-wa-pulso-crista',
      '.sinapse-wa-vesiculas i',
      '.sinapse-led-smd-tira',
      '.sinapse-pausa-metamorfose-tira',
      '.sinapse-nav-neuronio-tira',
      '.sinapse-rodape-topo-tira',
      '.sinapse-rodape-replay-tira',
      '.sinapse-saida-janela-tira',
    ].join(', ')

    // 1. Movimento reduzido do sistema: mesmo com hover/foco nos botões, zero animações CSS ativas.
    const ctxReduzido = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
    const paginaReduzida = await ctxReduzido.newPage()
    await paginaReduzida.goto('/', { waitUntil: 'networkidle' })
    await ligar(paginaReduzida)
    await paginaReduzida.locator('[data-testid="whatsapp-hero"]').hover()
    await paginaReduzida.locator('.sinapse-nav-link').first().hover()
    const animacoesReduzido = await paginaReduzida.evaluate((sel) => {
      return Array.from(document.querySelectorAll(sel)).reduce((acc, el) => acc + el.getAnimations().length, 0)
    }, seletoresLote1)
    expect(animacoesReduzido).toBe(0)
    await ctxReduzido.close()

    // 2. Site desligado depois de ligado: as tiras somem com a arte.
    const ctxNormal = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'no-preference',
    })
    const paginaNormal = await ctxNormal.newPage()
    await paginaNormal.goto('/', { waitUntil: 'networkidle' })
    await ligarEDesligar(paginaNormal)
    await paginaNormal.locator('[data-testid="whatsapp-hero"]').hover()
    await paginaNormal.locator('.sinapse-nav-link').first().hover()
    const animacoesDesligado = await paginaNormal.evaluate((sel) => {
      return Array.from(document.querySelectorAll(sel)).reduce((acc, el) => acc + el.getAnimations().length, 0)
    }, seletoresLote1)
    expect(animacoesDesligado).toBe(0)
    await ctxNormal.close()
  })
})

test.describe('Animações de estados sem retorno do Lote 2 (E-02 a E-07)', () => {
  test('contratos de estados têm dimensões inteiras, zero vazamento, paleta válida, contraste >= 3:1 e laço coerente', () => {
    expect(CONTRATOS_ESTADOS_LOTE2.length).toBe(2)

    for (const contrato of CONTRATOS_ESTADOS_LOTE2) {
      const { sprite, fasesMs, fundo: nomeFundo, coresPermitidas, loop } = contrato
      expect(Number.isInteger(sprite.largura) && sprite.largura > 0, `${contrato.id}: largura`).toBe(true)
      expect(Number.isInteger(sprite.altura) && sprite.altura > 0, `${contrato.id}: altura`).toBe(true)

      const fundoRgb = PALETA_TESTE[nomeFundo]
      const permitidas = new Set(coresPermitidas.map((n) => PALETA_TESTE[n].join(',')))
      permitidas.add(PALETA_TESTE.texto.join(','))

      const margem = 2
      const indicesVistos = new Set<number>()
      let melhorContraste = 0

      for (let passo = 0; passo <= 20; passo++) {
        const p = passo / 20
        const idx = indiceQuadroEstado(p, fasesMs, sprite.quadros.length, loop)
        expect(idx).toBeGreaterThanOrEqual(0)
        expect(idx).toBeLessThan(sprite.quadros.length)
        indicesVistos.add(idx)

        const q = criarQuadro(sprite.largura + margem * 2, sprite.altura + margem * 2)
        limparQuadro(q, fundoRgb, 0)
        desenharAnimacaoEstado(q, contrato, margem, margem, p, PALETA_TESTE)

        for (let y = 0; y < q.h; y++) {
          for (let x = 0; x < q.w; x++) {
            const i = (y * q.w + x) * 4
            const a = q.col[i + 3] ?? 0
            const dentro = x >= margem && x < margem + sprite.largura && y >= margem && y < margem + sprite.altura
            if (!dentro) {
              expect(a, `${contrato.id} p=${p} vazou em (${x},${y})`).toBe(0)
            } else if (a > 0) {
              const cor: Rgb = [q.col[i] ?? 0, q.col[i + 1] ?? 0, q.col[i + 2] ?? 0]
              expect(permitidas.has(cor.join(',')), `${contrato.id} cor fora da paleta`).toBe(true)
              melhorContraste = Math.max(melhorContraste, razaoContraste(cor, fundoRgb))
            }
          }
        }
      }

      if (loop === 'estatico') {
        expect(indicesVistos.size, `${contrato.id}: estático`).toBe(1)
      } else {
        expect(indicesVistos.size, `${contrato.id}: múltiplos quadros`).toBeGreaterThanOrEqual(3)
      }
      if (loop === 'ciclico') {
        expect(indiceQuadroEstado(0, fasesMs, sprite.quadros.length, loop)).toBe(
          indiceQuadroEstado(1, fasesMs, sprite.quadros.length, loop),
        )
      }
      expect(melhorContraste, `${contrato.id}: contraste >= 3:1`).toBeGreaterThanOrEqual(3)

      // Determinismo e tolerância a entradas degeneradas.
      const q1 = criarQuadro(sprite.largura, sprite.altura)
      const q2 = criarQuadro(sprite.largura, sprite.altura)
      desenharAnimacaoEstado(q1, contrato, 0, 0, 0.35, PALETA_TESTE)
      desenharAnimacaoEstado(q2, contrato, 0, 0, 0.35, PALETA_TESTE)
      expect(q1.col).toEqual(q2.col)

      const qDeg = criarQuadro(sprite.largura, sprite.altura)
      desenharAnimacaoEstado(qDeg, contrato, Number.NaN, 0, 0.5, PALETA_TESTE)
      desenharAnimacaoEstado(qDeg, contrato, 0, Number.POSITIVE_INFINITY, Number.NaN, PALETA_TESTE)
      expect(indiceQuadroEstado(Number.NaN, fasesMs, 0, loop)).toBe(0)
    }

    // Prefixo comum de redigitação LCD (E-04=A) nunca fatia no meio de uma palavra.
    const corte = dividirTrechoAlterado(
      'Oi Lucas, vi seu site e quero conversar sobre um site novo.',
      'Oi Lucas, vi seu site e quero conversar sobre um sistema sob medida.',
    )
    expect(corte.prefixo).toBe('Oi Lucas, vi seu site e quero conversar sobre um ')
    expect(corte.alterado).toBe('sistema sob medida.')
    expect(dividirTrechoAlterado('mesmo', 'mesmo')).toEqual({ prefixo: 'mesmo', alterado: '' })
  })

  test('X4: animações do Lote 2 (home e página 404) não rodam com menos movimento nem no calmo, e <details> funciona sem JS', async ({
    browser,
  }) => {
    const seletoresLote2 = [
      '.sinapse-perguntas-lista[data-roteando="true"] .sinapse-pergunta',
      '.sinapse-rede-chuvisco',
      '.sinapse-rede-restaurar',
      '.sinapse-404-tira',
    ].join(', ')

    // 1. Página 404 em movimento reduzido: tira 48x24 congelada (getAnimations() vazio) e Zero Mixels.
    const ctx404 = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
    const pagina404 = await ctx404.newPage()
    await pagina404.goto('/nao-existe', { waitUntil: 'networkidle' })
    const anim404 = await pagina404.evaluate((sel) => {
      return Array.from(document.querySelectorAll(sel)).reduce((acc, el) => acc + el.getAnimations().length, 0)
    }, seletoresLote2)
    expect(anim404).toBe(0)
    await ctx404.close()

    // 2. Home desligada: filtrar Perguntas e trocar chip do Montador gera 0 animações CSS e 0 camada digitando.
    const ctxHome = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' })
    const paginaHome = await ctxHome.newPage()
    await paginaHome.goto('/', { waitUntil: 'networkidle' })
    await ligarEDesligar(paginaHome)
    await paginaHome.locator('.sinapse-perguntas-filtro[data-categoria="comecar"]').click()
    await paginaHome.locator('.sinapse-montador-chip[data-grupo="assunto"][data-valor="sistema"]').click()
    const estadoDesligado = await paginaHome.evaluate(
      (sel) => ({
        anims: Array.from(document.querySelectorAll(sel)).reduce((acc, el) => acc + el.getAnimations().length, 0),
        camadasDigitacao: document.querySelectorAll('.sinapse-montador-camada').length,
      }),
      seletoresLote2,
    )
    expect(estadoDesligado.anims).toBe(0)
    expect(estadoDesligado.camadasDigitacao).toBe(0)
    await ctxHome.close()

    // 3. Fechamento e abertura de <details> (E-03=A) funcionam sem JavaScript.
    const ctxSemJs = await browser.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false })
    const paginaSemJs = await ctxSemJs.newPage()
    await paginaSemJs.goto('/', { waitUntil: 'domcontentloaded' })
    const primeiraPergunta = paginaSemJs.locator('.sinapse-pergunta').first()
    await primeiraPergunta.locator('summary').click()
    await expect(primeiraPergunta).toHaveAttribute('open', '')
    await primeiraPergunta.locator('summary').click()
    await expect(primeiraPergunta).not.toHaveAttribute('open', '')
    await ctxSemJs.close()
  })
})

test.describe('Cenas do Dendê — Lote 3 (D-01 a D-04)', () => {
  test('contratos D-01..D-04 têm dimensões inteiras, 0 vazamento em col, determinismo, fechamento de laço e toleram degeneradas', () => {
    const margem = 8
    for (const contrato of Object.values(CONTRATOS_CENAS_DENDE)) {
      const { id, largura, altura, loop, fps, fasesMs } = contrato
      expect(Number.isInteger(largura) && largura > 0, `${id} largura`).toBe(true)
      expect(Number.isInteger(altura) && altura > 0, `${id} altura`).toBe(true)
      expect(fps >= 8 && fps <= 15, `${id} fps`).toBe(true)
      expect(fasesMs.subida + fasesMs.pico + fasesMs.pausa + fasesMs.queda, `${id} duração`).toBeGreaterThan(0)

      // Sem vazamento fora da caixa lógica em `col` ao longo de p em 0..1 (passos de 0,1).
      const qMaior = criarQuadro(largura + margem * 2, altura + margem * 2)
      let vazamento: string | null = null
      for (let k = 0; k <= 10 && vazamento === null; k++) {
        const p = k / 10
        limparQuadro(qMaior, PALETA_TESTE.fundoBaixo, 0)
        desenharCenaDendeLote3(id, qMaior, margem, margem, p, PALETA_TESTE)
        for (let y = 0; y < qMaior.h && vazamento === null; y++) {
          const foraY = y < margem || y >= margem + altura
          for (let x = 0; x < qMaior.w; x++) {
            const foraX = x < margem || x >= margem + largura
            if (!foraX && !foraY) continue
            const a = qMaior.col[(y * qMaior.w + x) * 4 + 3] ?? 0
            if (a !== 0) {
              vazamento = `${id} vazamento col em (${x - margem},${y - margem}) p=${p} a=${a}`
              break
            }
          }
        }
      }
      expect(vazamento, `${id} sem vazamento col`).toBeNull()

      // Fechamento de laço (ciclico: p=0 == p=1; one-shot: p=1 == p=1.1) e determinismo.
      const q0 = criarQuadro(largura, altura)
      const q1 = criarQuadro(largura, altura)
      const q1b = criarQuadro(largura, altura)
      const qPicoA = criarQuadro(largura, altura)
      const qPicoB = criarQuadro(largura, altura)
      limparQuadro(q0, PALETA_TESTE.fundoBaixo, 0)
      limparQuadro(q1, PALETA_TESTE.fundoBaixo, 0)
      limparQuadro(q1b, PALETA_TESTE.fundoBaixo, 0)
      limparQuadro(qPicoA, PALETA_TESTE.fundoBaixo, 0)
      limparQuadro(qPicoB, PALETA_TESTE.fundoBaixo, 0)
      desenharCenaDendeLote3(id, q0, 0, 0, 0, PALETA_TESTE)
      desenharCenaDendeLote3(id, q1, 0, 0, 1, PALETA_TESTE)
      desenharCenaDendeLote3(id, q1b, 0, 0, 1.1, PALETA_TESTE)
      desenharCenaDendeLote3(id, qPicoA, 0, 0, 0.38, PALETA_TESTE)
      desenharCenaDendeLote3(id, qPicoB, 0, 0, 0.38, PALETA_TESTE)

      expect(qPicoA.col, `${id} determinismo col`).toEqual(qPicoB.col)
      expect(qPicoA.lit, `${id} determinismo lit`).toEqual(qPicoB.lit)
      expect(contarPixelsVisiveis(qPicoA.col), `${id} pixels visíveis no pico`).toBeGreaterThan(180)
      if (loop === 'ciclico') {
        expect(q0.col, `${id} cíclico fecha col`).toEqual(q1.col)
        expect(q0.lit, `${id} cíclico fecha lit`).toEqual(q1.lit)
      } else {
        expect(q1.col, `${id} one-shot assenta col`).toEqual(q1b.col)
        expect(q1.lit, `${id} one-shot assenta lit`).toEqual(q1b.lit)
      }

      // Entradas degeneradas não lançam erro.
      const qDeg = criarQuadro(largura, altura)
      desenharCenaDendeLote3(id, qDeg, Number.NaN, 0, 0.5, PALETA_TESTE)
      desenharCenaDendeLote3(id, qDeg, 0, Number.POSITIVE_INFINITY, Number.NaN, PALETA_TESTE)
    }
  })

  test('sortearMicroacaoPouso (D-03=A) é determinístico, cobre as 4 microações e nunca repete em seguida', () => {
    expect(sortearMicroacaoPouso(0)).toBeNull()
    expect(sortearMicroacaoPouso(-2)).toBeNull()
    expect(sortearMicroacaoPouso(Number.NaN)).toBeNull()
    expect(sortearMicroacaoPouso(1)).toBeNull()
    expect(sortearMicroacaoPouso(3)).toBeNull()

    const vistas = new Set<string>()
    let anterior: string | null = null
    for (let ciclo = 2; ciclo <= 60; ciclo += 2) {
      const a = sortearMicroacaoPouso(ciclo, 1337)
      const b = sortearMicroacaoPouso(ciclo, 1337)
      expect(a).toBe(b)
      expect(a).not.toBeNull()
      expect(a, `não repetir no ciclo ${ciclo}`).not.toBe(anterior)
      if (a !== null) vistas.add(a)
      anterior = a
    }
    expect(vistas.size).toBe(MICROACOES_POUSO.length)
  })

  test('Rede de Dendês (D-01=A) aciona apenas o próximo mascote visível mais próximo e limpa no StrictMode', () => {
    limparRedeDende()
    const recebidos: Array<{ readonly alvo: string; readonly dx: number; readonly dy: number }> = []
    const limparPouso = registrarDendeVisivel(
      'pouso',
      () => ({ x: 100, y: 200 }),
      () => recebidos.push({ alvo: 'pouso', dx: 0, dy: 0 }),
    )
    const limparPasseio = registrarDendeVisivel(
      'passeio',
      () => ({ x: 260, y: 40 }),
      (eco) => recebidos.push({ alvo: 'passeio', dx: eco.direcaoX, dy: eco.direcaoY }),
    )
    const limparAceno = registrarDendeVisivel(
      'aceno',
      () => ({ x: 900, y: 2200 }),
      (eco) => recebidos.push({ alvo: 'aceno', dx: eco.direcaoX, dy: eco.direcaoY }),
    )

    const escolhido = notificarReacaoDende({ origemId: 'pouso', x: 100, y: 200, cor: 'acento' }, 500)
    expect(escolhido).toBe('passeio')
    expect(recebidos).toEqual([{ alvo: 'passeio', dx: -1, dy: 1 }])

    // Entradas degeneradas retornam null sem quebrar.
    expect(notificarReacaoDende({ origemId: 'pouso', x: Number.NaN, y: 200, cor: 'acento' }, 600)).toBeNull()

    limparPouso()
    limparPasseio()
    limparAceno()
    expect(notificarReacaoDende({ origemId: 'pouso', x: 100, y: 200, cor: 'acento' }, 700)).toBeNull()
  })

  test('X4: mascotes do Lote 3 congelam com hash de pixels idêntico com menos movimento e somem ao desligar', async ({
    browser,
  }) => {
    const lerHashesMascotes = () =>
      Array.from(document.querySelectorAll<HTMLCanvasElement>('canvas[data-mascote]')).map((c) => {
        const ctx = c.getContext('2d')
        if (!ctx || c.width === 0 || c.height === 0) return 'vazio'
        const d = ctx.getImageData(0, 0, c.width, c.height).data
        let h = 2166136261
        for (let i = 0; i < d.length; i++) {
          h = Math.imul(h ^ (d[i] ?? 0), 16777619) >>> 0
        }
        return `${c.width}x${c.height}:${h.toString(16)}`
      })

    // 1. Movimento reduzido nativo (`reducedMotion: 'reduce'`).
    const ctxRed = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
    const pRed = await ctxRed.newPage()
    await pRed.goto('/', { waitUntil: 'networkidle' })
    await ligar(pRed)
    const pintados = () =>
      pRed.locator('.sinapse-pouso canvas, .sinapse-passeio canvas').evaluateAll(
        (els) =>
          els.filter(
            (el) =>
              el instanceof HTMLCanvasElement &&
              el
                .getContext('2d')
                ?.getImageData(0, 0, el.width, el.height)
                .data.some((byte) => byte > 0),
          ).length,
      )
    await expect.poll(pintados, 'Dendês da primeira tela desenhados').toBe(2)
    const h1 = await pRed.evaluate(lerHashesMascotes)
    expect(h1.length).toBeGreaterThanOrEqual(2)
    await expect.poll(async () => pRed.evaluate(lerHashesMascotes), { timeout: 600, intervals: [180, 180] }).toEqual(h1)
    await ctxRed.close()

    // 2. Site desligado: nenhum mascote fica na página.
    const ctxDesligado = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'no-preference',
    })
    const pDesligado = await ctxDesligado.newPage()
    await pDesligado.goto('/', { waitUntil: 'networkidle' })
    await ligarEDesligar(pDesligado)
    await ctxDesligado.close()
  })
})

test.describe('Passagem entre seções — Lote 4 (P-01 a P-04)', () => {
  test('contratos P-01..P-04 têm dimensões inteiras, 0 vazamento em col, determinismo, assento one-shot e toleram degeneradas', () => {
    const margem = 6
    for (const contrato of Object.values(CONTRATOS_PASSAGENS_LOTE4)) {
      const { id, largura, altura, fps, fasesMs } = contrato
      expect(Number.isInteger(largura) && largura > 0, `${id} largura`).toBe(true)
      expect(Number.isInteger(altura) && altura > 0, `${id} altura`).toBe(true)
      expect(fps >= 8 && fps <= 15, `${id} fps`).toBe(true)
      expect(fasesMs.subida + fasesMs.pico + fasesMs.pausa + fasesMs.queda, `${id} duração`).toBeGreaterThan(0)

      const qMaior = criarQuadro(largura + margem * 2, altura + margem * 2)
      let vazamento: string | null = null
      for (let k = 0; k <= 10 && vazamento === null; k++) {
        const p = k / 10
        limparQuadro(qMaior, PALETA_TESTE.fundoBaixo, 0)
        desenharPassagemLote4(id, qMaior, margem, margem, p, PALETA_TESTE, 1337)
        for (let y = 0; y < qMaior.h && vazamento === null; y++) {
          const foraY = y < margem || y >= margem + altura
          for (let x = 0; x < qMaior.w; x++) {
            const foraX = x < margem || x >= margem + largura
            if (!foraX && !foraY) continue
            const a = qMaior.col[(y * qMaior.w + x) * 4 + 3] ?? 0
            if (a !== 0) {
              vazamento = `${id} vazamento col em (${x - margem},${y - margem}) p=${p}`
              break
            }
          }
        }
      }
      expect(vazamento, `${id} sem vazamento col`).toBeNull()

      const q1 = criarQuadro(largura, altura)
      const q1b = criarQuadro(largura, altura)
      const qA = criarQuadro(largura, altura)
      const qB = criarQuadro(largura, altura)
      limparQuadro(q1, PALETA_TESTE.fundoBaixo, 0)
      limparQuadro(q1b, PALETA_TESTE.fundoBaixo, 0)
      limparQuadro(qA, PALETA_TESTE.fundoBaixo, 0)
      limparQuadro(qB, PALETA_TESTE.fundoBaixo, 0)
      desenharPassagemLote4(id, q1, 0, 0, 1, PALETA_TESTE, 42)
      desenharPassagemLote4(id, q1b, 0, 0, 1.1, PALETA_TESTE, 42)
      desenharPassagemLote4(id, qA, 0, 0, 0.4, PALETA_TESTE, 42)
      desenharPassagemLote4(id, qB, 0, 0, 0.4, PALETA_TESTE, 42)

      expect(qA.col, `${id} determinismo col`).toEqual(qB.col)
      expect(qA.lit, `${id} determinismo lit`).toEqual(qB.lit)
      expect(q1.col, `${id} assento one-shot col`).toEqual(q1b.col)
      expect(q1.lit, `${id} assento one-shot lit`).toEqual(q1b.lit)
      expect(contarPixelsVisiveis(qA.col), `${id} pixels visíveis`).toBeGreaterThan(80)

      const qDeg = criarQuadro(largura, altura)
      desenharPassagemLote4(id, qDeg, Number.NaN, 0, 0.5, PALETA_TESTE, Number.NaN)
      desenharPassagemLote4(id, qDeg, 0, Number.POSITIVE_INFINITY, Number.NaN, PALETA_TESTE, 42)
    }
  })

  test('gerarChuvaSinapsesSecao (P-04=A) é determinístico, fica na faixa do céu e diferencia seções', () => {
    expect(gerarChuvaSinapsesSecao(0, 0, 'servicos', PALETA_TESTE)).toEqual([])
    expect(gerarChuvaSinapsesSecao(Number.NaN, 50, 'servicos', PALETA_TESTE)).toEqual([])

    const a1 = gerarChuvaSinapsesSecao(144, 90, 'trabalhos', PALETA_TESTE)
    const a2 = gerarChuvaSinapsesSecao(144, 90, 'trabalhos', PALETA_TESTE)
    const b1 = gerarChuvaSinapsesSecao(144, 90, 'quem', PALETA_TESTE)
    expect(a1).toEqual(a2)
    expect(a1.length).toBe(10)
    expect(a1).not.toEqual(b1)
    for (const f of a1) {
      expect(f.c >= 1 && f.c < 143).toBe(true)
      expect(f.l >= 1 && f.l < Math.floor(90 * 0.64)).toBe(true)
      expect(f.vida > 0 && f.vida <= 1).toBe(true)
    }
  })

  test('X4: passagens do Lote 4 (P-01..P-03) não rodam com menos movimento nem no calmo, e os títulos seguem 100% visíveis', async ({
    browser,
  }) => {
    const seletoresLote4 = [
      '.sinapse-dither-pulso',
      '.sinapse-crista-brasas',
      '.sinapse-rodape-placa-chao',
      '.sinapse-titulo-pcb',
    ].join(', ')

    // 1. Movimento reduzido nativo.
    const ctxRed = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
    const pRed = await ctxRed.newPage()
    await pRed.goto('/', { waitUntil: 'networkidle' })
    await ligar(pRed)
    await pRed.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    const red = await pRed.evaluate((sel) => {
      const anims = Array.from(document.querySelectorAll(sel)).reduce((acc, el) => acc + el.getAnimations().length, 0)
      const titulos = ['#sinapse-trabalhos-titulo', '#sinapse-sobre-titulo', '#sinapse-contato-titulo'].map((id) => {
        const el = document.querySelector(id)
        return el ? Number.parseFloat(getComputedStyle(el).opacity) : 0
      })
      return { anims, titulos }
    }, seletoresLote4)
    expect(red.anims).toBe(0)
    expect(red.titulos.every((op) => op >= 0.99)).toBe(true)
    await ctxRed.close()

    // 2. Site desligado.
    const ctxDesligado = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'no-preference',
    })
    const pDesligado = await ctxDesligado.newPage()
    await pDesligado.goto('/', { waitUntil: 'networkidle' })
    await ligarEDesligar(pDesligado)
    await pDesligado.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    const animsDesligado = await pDesligado.evaluate((sel) => {
      return Array.from(document.querySelectorAll(sel)).reduce((acc, el) => acc + el.getAnimations().length, 0)
    }, seletoresLote4)
    expect(animsDesligado).toBe(0)
    await ctxDesligado.close()
  })
})

test.describe('Refatoração do Lote 5 (R-01 feixe, R-02 fenda, R-03 varredura, R-04 marquee)', () => {
  test('R-01=A (feixe perimetral) e R-03=A (varredura cabeçote fino) preservam o centro limpo, respeitam caixa suja e encerram em p=1', () => {
    const eventoFeixe: EventoFx = { tipo: 'feixe', rect: { left: 40, top: 30, width: 120, height: 80 }, cor: 'acento' }
    const instFeixe = criarInstanciaFx(eventoFeixe, 0, 11)
    const sujaFeixe = calcularCaixaSujaFx(eventoFeixe, 2, 160, 120)
    expect(sujaFeixe).not.toBeNull()

    const qFeixe = criarQuadro(160, 120)
    limparQuadro(qFeixe, PALETA_TESTE.fundoBaixo, 0)
    expect(desenharInstanciaFx(qFeixe, instFeixe, instFeixe.duracaoMs * 0.45, 2, PALETA_TESTE)).toBe(true)

    // Miolo do retângulo de feixe (`x0+4..x1-4`, `y0+4..y1-4`) fica 100% desobstruído para o conteúdo aberto.
    let pixelsMioloFeixe = 0
    for (let y = 19; y <= 51; y++) {
      for (let x = 24; x <= 75; x++) {
        if ((qFeixe.col[(y * qFeixe.w + x) * 4 + 3] ?? 0) > 0) pixelsMioloFeixe += 1
      }
    }
    expect(pixelsMioloFeixe, 'feixe perimetral não cobre o conteúdo central').toBe(0)

    // Todo pixel pintado em `col` e `lit` de `feixe` cabe na caixa suja (zero vazamento).
    let vazamentoFeixe: string | null = null
    if (sujaFeixe) {
      for (let y = 0; y < qFeixe.h && vazamentoFeixe === null; y++) {
        for (let x = 0; x < qFeixe.w; x++) {
          const fora =
            x < sujaFeixe.x || x >= sujaFeixe.x + sujaFeixe.w || y < sujaFeixe.y || y >= sujaFeixe.y + sujaFeixe.h
          if (!fora) continue
          const idx = (y * qFeixe.w + x) * 4
          if (
            (qFeixe.col[idx + 3] ?? 0) > 0 ||
            (qFeixe.lit[idx] ?? 0) + (qFeixe.lit[idx + 1] ?? 0) + (qFeixe.lit[idx + 2] ?? 0) > 0
          ) {
            vazamentoFeixe = `feixe vazou em (${x},${y})`
            break
          }
        }
      }
    }
    expect(vazamentoFeixe).toBeNull()
    expect(desenharInstanciaFx(qFeixe, instFeixe, instFeixe.duracaoMs + 10, 2, PALETA_TESTE)).toBe(false)

    // R-03=A: varredura cabeçote fino mantém miolo mais leve que bordas e respeita caixa suja.
    const eventoVar: EventoFx = { tipo: 'varredura', rect: { left: 40, top: 30, width: 120, height: 60 }, cor: 'azul' }
    const instVar = criarInstanciaFx(eventoVar, 0, 12)
    const sujaVar = calcularCaixaSujaFx(eventoVar, 2, 160, 120)
    expect(sujaVar).not.toBeNull()

    const qVar = criarQuadro(160, 120)
    limparQuadro(qVar, PALETA_TESTE.fundoBaixo, 0)
    expect(desenharInstanciaFx(qVar, instVar, instVar.duracaoMs * 0.4, 2, PALETA_TESTE)).toBe(true)

    let pixelsBorda = 0
    let pixelsCentro = 0
    for (let x = 20; x < 80; x++) {
      for (let y = 15; y < 45; y++) {
        const opaco = (qVar.col[(y * qVar.w + x) * 4 + 3] ?? 0) > 0
        if (!opaco) continue
        if (y <= 17 || y >= 42) pixelsBorda += 1
        else pixelsCentro += 1
      }
    }
    expect(pixelsBorda, 'bordas do cabeçote fino acesas').toBeGreaterThan(10)
    // Densidade por linha no miolo (24 linhas) deve ser bem menor que nas bordas (6 linhas).
    expect(pixelsCentro / 24, 'miolo mais leve que as bordas').toBeLessThan(pixelsBorda / 6)

    let vazamentoVar: string | null = null
    if (sujaVar) {
      for (let y = 0; y < qVar.h && vazamentoVar === null; y++) {
        for (let x = 0; x < qVar.w; x++) {
          const fora = x < sujaVar.x || x >= sujaVar.x + sujaVar.w || y < sujaVar.y || y >= sujaVar.y + sujaVar.h
          if (!fora) continue
          const idx = (y * qVar.w + x) * 4
          if (
            (qVar.col[idx + 3] ?? 0) > 0 ||
            (qVar.lit[idx] ?? 0) + (qVar.lit[idx + 1] ?? 0) + (qVar.lit[idx + 2] ?? 0) > 0
          ) {
            vazamentoVar = `varredura vazou em (${x},${y})`
            break
          }
        }
      }
    }
    expect(vazamentoVar).toBeNull()
    expect(desenharInstanciaFx(qVar, instVar, instVar.duracaoMs + 10, 2, PALETA_TESTE)).toBe(false)
  })

  test('R-02=A (Lâmina Facetada) é determinística, usa contraste de borda + cantoneiras e tolera entradas degeneradas', () => {
    const qA = criarQuadro(LARGURA_FENDA, ALTURA_FENDA)
    const qB = criarQuadro(LARGURA_FENDA, ALTURA_FENDA)
    desenharFendaPrisma(qA, PALETA_TESTE, {
      cor: 'azul',
      progressoX: 0.5,
      progressoY: 0.5,
      intensidade: 1,
      tempoMs: 180,
    })
    desenharFendaPrisma(qB, PALETA_TESTE, {
      cor: 'azul',
      progressoX: 0.5,
      progressoY: 0.5,
      intensidade: 1,
      tempoMs: 180,
    })
    expect(qA.col).toEqual(qB.col)
    expect(qA.lit).toEqual(qB.lit)

    // Cantoneira superior esquerda (2,2) deve estar acesa no pico para garantir leitura no foco por teclado.
    expect(qA.col[(2 * LARGURA_FENDA + 2) * 4 + 3]).toBeGreaterThan(150)

    // Entradas degeneradas (NaN / quadro pequeno) não quebram.
    const qPeq = criarQuadro(4, 4)
    desenharFendaPrisma(qPeq, PALETA_TESTE, {
      cor: 'dourado',
      progressoX: Number.NaN,
      progressoY: Number.POSITIVE_INFINITY,
      intensidade: Number.NaN,
      tempoMs: Number.NaN,
    })
    expect(contarPixelsVisiveis(qPeq.col)).toBe(0)
  })

  test('X4: Marquee (R-04=0 preservado por TBT) e Fenda de Prisma (R-02=A) congelam com menos movimento e somem ao desligar', async ({
    browser,
  }) => {
    const verificarCongelamento = async (modo: 'reduzido' | 'desligado') => {
      const ctx = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        reducedMotion: modo === 'reduzido' ? 'reduce' : 'no-preference',
      })
      const page = await ctx.newPage()
      await page.goto('/', { waitUntil: 'networkidle' })
      if (modo === 'desligado') await ligarEDesligar(page)
      else await ligar(page)

      const animsMarquee = await page.evaluate(() => {
        const trilho = document.querySelector('.sinapse-marquee-trilho')
        const animsTrilho = trilho ? trilho.getAnimations().length : 0
        const animsSeparadores = Array.from(document.querySelectorAll('.sinapse-papel')).reduce((acc, el) => {
          return acc + el.getAnimations({ subtree: false }).length
        }, 0)
        return { animsTrilho, animsSeparadores }
      })
      expect(animsMarquee.animsTrilho, `trilho marquee congelado (${modo})`).toBe(0)
      expect(animsMarquee.animsSeparadores, `separadores marquee congelados (${modo})`).toBe(0)

      // Foca primeiro cartão de Trabalhos e confirma que o canvas da Fenda permanece zerado/estático.
      const card = page.locator('#trabalhos .sinapse-trabalho-principal').first()
      await card.focus()
      if (modo === 'desligado') {
        await expect(page.locator('canvas')).toHaveCount(0)
        await ctx.close()
        return
      }
      const lerSomaFenda = () =>
        page.evaluate(() => {
          const canvas = document.querySelector('#trabalhos canvas.sinapse-trabalho-fenda') as HTMLCanvasElement | null
          if (!canvas) return -1
          const ctx2d = canvas.getContext('2d')
          if (!ctx2d) return -1
          const dados = ctx2d.getImageData(0, 0, canvas.width, canvas.height).data
          let soma = 0
          for (let i = 3; i < dados.length; i += 4) soma += dados[i] ?? 0
          return soma
        })
      const somaAntes = await lerSomaFenda()
      expect(somaAntes, `fenda limpa (${modo})`).toBe(0)
      await expect.poll(lerSomaFenda, { timeout: 600 }).toBe(somaAntes)
      await ctx.close()
    }

    await verificarCongelamento('reduzido')
    await verificarCongelamento('desligado')
  })
})

test.describe('Relógio compartilhado (componentes/pixel/relogio.ts)', () => {
  test('coalesce tarefas harmônicas (66 ms e 132 ms) na mesma grade de fase e evita rAF duplicado em retomar(true)', () => {
    const g = globalThis as Record<string, unknown>
    const origWindow = g.window
    const origRaf = g.requestAnimationFrame
    const origCancelRaf = g.cancelAnimationFrame
    const origPerformance = g.performance

    let agoraMs = 0
    let proximoId = 1
    let chamadasRaf = 0
    const timers = new Map<number, { readonly quando: number; readonly fn: () => void }>()
    const rafs = new Map<number, { readonly quando: number; readonly fn: (ts: number) => void }>()

    const mockWindow = {
      setTimeout(fn: () => void, ms: number): number {
        const id = proximoId++
        timers.set(id, { quando: agoraMs + Math.max(0, ms), fn })
        return id
      },
      clearTimeout(id: number): void {
        timers.delete(id)
      },
    }
    const mockRaf = (fn: (ts: number) => void): number => {
      chamadasRaf += 1
      const id = proximoId++
      // Simula VSync real de 60 Hz (~16 ms após o pedido).
      rafs.set(id, { quando: agoraMs + 16, fn })
      return id
    }
    const mockCancelRaf = (id: number): void => {
      rafs.delete(id)
    }

    g.window = mockWindow
    g.requestAnimationFrame = mockRaf
    g.cancelAnimationFrame = mockCancelRaf
    g.performance = { now: () => agoraMs }

    let tFundo: ReturnType<typeof registrarTarefaRelogio> | null = null
    let tDende: ReturnType<typeof registrarTarefaRelogio> | null = null
    try {
      let tiquesFundo = 0
      let tiquesDende = 0
      tFundo = registrarTarefaRelogio({
        intervaloMs: 66,
        aoTique() {
          tiquesFundo += 1
        },
      })
      tDende = registrarTarefaRelogio({
        intervaloMs: 132,
        aoTique() {
          tiquesDende += 1
        },
      })

      // 1. Múltiplos `retomar(true)` antes do próximo VSync devem solicitar apenas 1 rAF (zero cancel/re-request).
      tFundo.retomar(true)
      tFundo.retomar(true)
      tDende.retomar(true)
      expect(chamadasRaf, 'apenas 1 rAF agendado para múltiplos retomar(true)').toBe(1)

      // 2. Simula 2000 ms com Fundo (66 ms) e Dendê (132 ms) defasados inicialmente: devem coalescer em <= 32 rAFs.
      chamadasRaf = 0
      tFundo.pausar()
      tDende.pausar()
      agoraMs = 0
      tDende.retomar(false)
      agoraMs = 40
      tFundo.retomar(true)

      while (agoraMs <= 2000) {
        let proxTempo = Number.POSITIVE_INFINITY
        let tipo: 'timer' | 'raf' | null = null
        let idEscolhido = 0

        for (const [id, t] of timers) {
          if (t.quando < proxTempo) {
            proxTempo = t.quando
            tipo = 'timer'
            idEscolhido = id
          }
        }
        for (const [id, r] of rafs) {
          if (r.quando < proxTempo) {
            proxTempo = r.quando
            tipo = 'raf'
            idEscolhido = id
          }
        }
        if (tipo === null || proxTempo > 2000) break
        agoraMs = proxTempo
        if (tipo === 'timer') {
          const item = timers.get(idEscolhido)
          timers.delete(idEscolhido)
          item?.fn()
        } else {
          const item = rafs.get(idEscolhido)
          rafs.delete(idEscolhido)
          item?.fn(agoraMs)
        }
      }

      expect(tiquesFundo, 'Fundo pintou regularmente em 2s').toBeGreaterThanOrEqual(24)
      expect(tiquesDende, 'Dendê pintou regularmente em 2s').toBeGreaterThanOrEqual(12)
      expect(chamadasRaf, 'tarefas 66 ms + 132 ms coalescidas bem abaixo do teto de 40 rAFs/2s').toBeLessThanOrEqual(32)

      // 3. Ao pausar todas as tarefas, nenhum timer nem rAF resta agendado.
      tFundo.pausar()
      tDende.pausar()
      expect(timers.size, 'zero timers após pausar').toBe(0)
      expect(rafs.size, 'zero rAFs pendentes após pausar').toBe(0)
    } finally {
      tFundo?.destruir()
      tDende?.destruir()
      g.window = origWindow
      g.requestAnimationFrame = origRaf
      g.cancelAnimationFrame = origCancelRaf
      g.performance = origPerformance
    }
  })
})
