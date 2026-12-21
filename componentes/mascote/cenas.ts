// Renderizadores puros, contratos de quadro e sorteio determinístico das cenas do Dendê (Lote 3).
// Zero literais de cor (G26), zero alocações por quadro e tolerância estrita a entradas degeneradas.

import { bayerPassa, porPixel, somarBrilho, somarLuz, type QuadroDual } from '../pixel/buffer'
import { criarRampaPixel, type PaletaPixel, type Rgb } from '../pixel/paleta'
import { curvaAcao, janelasDeDuracoes, limitar01 } from '../pixel/tempo'
import { desenharDende, type ExpressaoDende, type PoseExtraDende } from './dende'
import {
  desenharFaiscaDende,
  desenharZetaSonoDende,
  DURACAO_ECO_REDE_MS,
  MICROACOES_POUSO,
  sortearMicroacaoPouso,
  type MicroacaoPouso,
} from './pouso-micro'

export {
  desenharFaiscaDende,
  desenharZetaSonoDende,
  DURACAO_ECO_REDE_MS,
  MICROACOES_POUSO,
  sortearMicroacaoPouso,
  type MicroacaoPouso,
}

/** Duração padrão (ms) das atuações curtas contextuais por seção (D-02=A). */
export const DURACAO_ATUACAO_CURTA_MS = 900

/** Duração padrão (ms) do salto acrobático sobre o cometa no cabeçalho (D-04=A). */
export const DURACAO_SALTO_COMETA_MS = 880

/** Duração padrão (ms) do tropeço curto no passeio do cabeçalho (D-04=A). */
export const DURACAO_TROPECO_MS = 460

/** Identificadores das cenas vencedoras do Lote 3 cobertas por contrato e testes. */
export type IdCenaDendeLote3 = 'D-01' | 'D-02' | 'D-03' | 'D-04'

/** Contrato mecânico de uma cena vencedora do Lote 3. */
export type ContratoCenaDende = {
  readonly id: IdCenaDendeLote3
  readonly largura: number
  readonly altura: number
  readonly fasesMs: {
    readonly subida: number
    readonly pico: number
    readonly pausa: number
    readonly queda: number
  }
  readonly loop: 'one-shot' | 'ciclico'
  readonly fps: number
}

/** Contratos aprovados no Portão A do Lote 3 (`D-01=A, D-02=A, D-03=A, D-04=A`). */
export const CONTRATOS_CENAS_DENDE: Readonly<Record<IdCenaDendeLote3, ContratoCenaDende>> = {
  'D-01': {
    id: 'D-01',
    largura: 76,
    altura: 40,
    fasesMs: { subida: 160, pico: 200, pausa: 180, queda: 380 },
    loop: 'one-shot',
    fps: 12,
  },
  'D-02': {
    id: 'D-02',
    largura: 48,
    altura: 48,
    fasesMs: { subida: 150, pico: 200, pausa: 240, queda: 310 },
    loop: 'one-shot',
    fps: 12,
  },
  'D-03': {
    id: 'D-03',
    largura: 48,
    altura: 48,
    fasesMs: { subida: 340, pico: 180, pausa: 220, queda: 520 },
    loop: 'ciclico',
    fps: 12,
  },
  'D-04': {
    id: 'D-04',
    largura: 48,
    altura: 40,
    fasesMs: { subida: 170, pico: 220, pausa: 150, queda: 340 },
    loop: 'one-shot',
    fps: 12,
  },
}

const JANELAS_D01 = janelasDeDuracoes(CONTRATOS_CENAS_DENDE['D-01'].fasesMs)
const JANELAS_D02 = janelasDeDuracoes(CONTRATOS_CENAS_DENDE['D-02'].fasesMs)
const JANELAS_D03 = janelasDeDuracoes(CONTRATOS_CENAS_DENDE['D-03'].fasesMs)
const JANELAS_D04 = janelasDeDuracoes(CONTRATOS_CENAS_DENDE['D-04'].fasesMs)

/**
 * Adereço `D-02=A` de Trabalhos: lupa pixel art `7×7` com lente na cor da categoria e cabo diagonal.
 */
export function desenharAderecoLupa(
  f: QuadroDual,
  cx: number,
  cy: number,
  paleta: PaletaPixel,
  corLente: Rgb,
  forca: number,
): void {
  if (!Number.isFinite(cx) || !Number.isFinite(cy) || !Number.isFinite(forca) || forca <= 0.05) return
  const x0 = Math.round(cx)
  const y0 = Math.round(cy)
  const inten = limitar01(forca)

  const aro: readonly (readonly [number, number])[] = [
    [-1, -3],
    [0, -3],
    [1, -3],
    [-2, -2],
    [2, -2],
    [-3, -1],
    [3, -1],
    [-3, 0],
    [3, 0],
    [-3, 1],
    [3, 1],
    [-2, 2],
    [2, 2],
    [-1, 3],
    [0, 3],
    [1, 3],
  ]
  for (const [dx, dy] of aro) {
    if (inten < 0.9 && !bayerPassa(x0 + dx, y0 + dy, inten * 1.25)) continue
    porPixel(f, x0 + dx, y0 + dy, dy < 0 ? paleta.estrela : paleta.dourado)
  }

  const lente: readonly (readonly [number, number])[] = [
    [-1, -1],
    [0, -1],
    [-1, 0],
    [0, 0],
    [1, 0],
    [0, 1],
  ]
  for (const [dx, dy] of lente) {
    if (!bayerPassa(x0 + dx, y0 + dy, inten * 0.9)) continue
    porPixel(f, x0 + dx, y0 + dy, dx === -1 && dy === -1 ? paleta.estrela : corLente)
    somarLuz(f, x0 + dx, y0 + dy, corLente, 0.5 * inten)
  }

  for (let k = 1; k <= 3; k++) {
    if (inten < 0.9 && !bayerPassa(x0 - 2 - k, y0 + 2 + k, inten * 1.25)) continue
    porPixel(f, x0 - 2 - k, y0 + 2 + k, paleta.acento)
  }

  if (inten > 0.4) somarBrilho(f, x0, y0, 3.6, corLente, 0.42 * inten)
}

/**
 * Adereço `D-02=A` de Perguntas: mini-rede neural `3×3` iluminada num balão compacto sobre a copa.
 */
export function desenharAderecoMiniRede(
  f: QuadroDual,
  cx: number,
  cy: number,
  paleta: PaletaPixel,
  corAtiva: Rgb,
  forca: number,
): void {
  if (!Number.isFinite(cx) || !Number.isFinite(cy) || !Number.isFinite(forca) || forca <= 0.05) return
  const x0 = Math.round(cx)
  const y0 = Math.round(cy)
  const inten = limitar01(forca)

  // Moldura compacta 11x7 com bico inferior apontando para a copa.
  for (let dx = -5; dx <= 5; dx++) {
    if (inten >= 0.9 || bayerPassa(x0 + dx, y0 - 3, inten * 1.25)) porPixel(f, x0 + dx, y0 - 3, paleta.azul)
    if (inten >= 0.9 || bayerPassa(x0 + dx, y0 + 3, inten * 1.25)) porPixel(f, x0 + dx, y0 + 3, paleta.azul)
  }
  for (let dy = -2; dy <= 2; dy++) {
    if (inten >= 0.9 || bayerPassa(x0 - 5, y0 + dy, inten * 1.25)) porPixel(f, x0 - 5, y0 + dy, paleta.azul)
    if (inten >= 0.9 || bayerPassa(x0 + 5, y0 + dy, inten * 1.25)) porPixel(f, x0 + 5, y0 + dy, paleta.azul)
  }
  if (bayerPassa(x0, y0 + 4, inten * 1.2)) porPixel(f, x0, y0 + 4, paleta.azul)

  // 3 colunas de nós conectados (entrada -> oculta -> saída).
  const nos: readonly (readonly [number, number, boolean])[] = [
    [-3, -1, false],
    [-3, 1, false],
    [0, -1, true],
    [0, 1, true],
    [3, 0, true],
  ]
  for (const [dx, dy, aceso] of nos) {
    if (!bayerPassa(x0 + dx, y0 + dy, inten * 1.3)) continue
    porPixel(f, x0 + dx, y0 + dy, aceso ? paleta.estrela : corAtiva)
    somarLuz(f, x0 + dx, y0 + dy, aceso ? corAtiva : paleta.azul, 0.55 * inten)
  }
  // Sinapses pontilhadas entre as camadas.
  for (const [dx, dy] of [
    [-2, -1],
    [-1, 0],
    [-2, 1],
    [1, -1],
    [2, 0],
    [1, 1],
  ] as const) {
    if (bayerPassa(x0 + dx, y0 + dy, inten * 0.95)) {
      porPixel(f, x0 + dx, y0 + dy, corAtiva)
    }
  }
}

/**
 * Adereço `D-02=A` do Dendê Leitor (Sobre): carimbo de selo verde (`ok`) ou fumaça Bayer (`!ok`).
 */
export function desenharAderecoCarimbo(
  f: QuadroDual,
  cx: number,
  cy: number,
  paleta: PaletaPixel,
  ok: boolean,
  forca: number,
): void {
  if (!Number.isFinite(cx) || !Number.isFinite(cy) || !Number.isFinite(forca) || forca <= 0.05) return
  const x0 = Math.round(cx)
  const y0 = Math.round(cy)
  const inten = limitar01(forca)

  if (ok) {
    // Plaquinha de carimbo verde 7x5 com visto ✓ em estrela.
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        if (inten < 0.9 && !bayerPassa(x0 + dx, y0 + dy, inten * 1.25)) continue
        const borda = Math.abs(dx) === 3 || Math.abs(dy) === 2
        porPixel(f, x0 + dx, y0 + dy, borda ? paleta.whatsapp : paleta.fundoBaixo)
      }
    }
    const visto: readonly (readonly [number, number])[] = [
      [-2, 0],
      [-1, 1],
      [0, 0],
      [1, -1],
      [2, -1],
    ]
    for (const [dx, dy] of visto) {
      if (bayerPassa(x0 + dx, y0 + dy, inten * 1.35)) {
        porPixel(f, x0 + dx, y0 + dy, paleta.estrela)
        somarLuz(f, x0 + dx, y0 + dy, paleta.whatsapp, 0.65 * inten)
      }
    }
    somarBrilho(f, x0, y0, 3.2, paleta.whatsapp, 0.45 * inten)
    return
  }

  // Falha de cópia: fumaça Bayer em poeira/ferrugem + X em acento.
  const pontos: readonly (readonly [number, number, Rgb])[] = [
    [-2, -2, paleta.acento],
    [2, -2, paleta.acento],
    [-1, -1, paleta.estrela],
    [1, -1, paleta.estrela],
    [0, 0, paleta.estrela],
    [-1, 1, paleta.acento],
    [1, 1, paleta.acento],
    [-2, 2, paleta.ferrugem],
    [2, 2, paleta.ferrugem],
    [0, -2, paleta.poeira],
  ]
  for (const [dx, dy, rgb] of pontos) {
    if (bayerPassa(x0 + dx, y0 + dy, inten * 1.2)) {
      porPixel(f, x0 + dx, y0 + dy, rgb)
      somarLuz(f, x0 + dx, y0 + dy, paleta.acento, 0.35 * inten)
    }
  }
}

/**
 * Adereço `D-02=A` do Dendê Acenando (Contato): indicador pixelado apontando para o chip escolhido.
 */
export function desenharAderecoSinalChip(
  f: QuadroDual,
  cx: number,
  cy: number,
  paleta: PaletaPixel,
  direcao: -1 | 0 | 1,
  forca: number,
): void {
  if (!Number.isFinite(cx) || !Number.isFinite(cy) || !Number.isFinite(forca) || forca <= 0.05) return
  const x0 = Math.round(cx)
  const y0 = Math.round(cy)
  const inten = limitar01(forca)

  // Chevrão direcional apontando para o Montador abaixo/lateral.
  const pts: readonly (readonly [number, number])[] =
    direcao < 0
      ? [
          [1, -1],
          [0, 0],
          [-1, 1],
          [0, 1],
          [-1, 0],
        ]
      : direcao > 0
        ? [
            [-1, -1],
            [0, 0],
            [1, 1],
            [0, 1],
            [1, 0],
          ]
        : [
            [-1, 0],
            [1, 0],
            [0, 1],
            [0, 0],
            [0, -1],
          ]

  for (const [dx, dy] of pts) {
    if (!bayerPassa(x0 + dx, y0 + dy, inten * 1.3)) continue
    porPixel(f, x0 + dx, y0 + dy, dx === 0 && dy === 1 ? paleta.estrela : paleta.dourado)
    somarLuz(f, x0 + dx, y0 + dy, paleta.dourado, 0.55 * inten)
  }
}

/**
 * Renderizador determinístico unificado das 4 cenas vencedoras do Lote 3 (`D-01`..`D-04`)
 * usado na folha de contato (`dende-variantes.png`) e nos testes unitários (`tests/pixel.spec.ts`).
 */
export function desenharCenaDendeLote3(
  id: IdCenaDendeLote3,
  f: QuadroDual,
  ox: number,
  oy: number,
  pBruto: number,
  paleta: PaletaPixel,
): void {
  if (!Number.isFinite(ox) || !Number.isFinite(oy)) return
  const p = limitar01(Number.isFinite(pBruto) ? pBruto : 0)
  const bx = Math.round(ox)
  const by = Math.round(oy)
  const repouso = p <= 0 || p >= 1

  if (id === 'D-01') {
    const acao = curvaAcao(p, JANELAS_D01)
    const oyE = repouso ? by + 8 : acao.emPico ? by + 4 : by + 8
    const crouchE: -1 | 0 | 1 = repouso ? 0 : acao.fase === 'subida' ? 1 : acao.emPico ? -1 : 0
    desenharDende(f, bx + 4, oyE, {
      body: paleta.acento,
      shadow: paleta.brasa,
      hi: paleta.pessego,
      tip: paleta.dourado,
      core: paleta.dourado,
      fundo: paleta.fundoBaixo,
      estrela: paleta.estrela,
      crouch: crouchE,
      lookX: repouso ? 0 : 1,
      expr: repouso ? 'normal' : acao.emPico || acao.emHitStop ? 'happy' : 'normal',
      spark: repouso ? 0.14 : 0.85,
      pulseY: acao.emPico ? 8 : undefined,
      groundShadow: true,
    })

    const percebeu = !repouso && p >= JANELAS_D01.subida
    const emEco = !repouso && (acao.emHitStop || (acao.fase === 'queda' && acao.progressoFase < 0.72))
    const rampaAzul = criarRampaPixel(paleta.azul, paleta, { fundo: paleta.fundoBaixo })
    desenharDende(f, bx + 46, by + 8, {
      body: paleta.azul,
      shadow: rampaAzul.sombra,
      hi: rampaAzul.claro,
      tip: paleta.dourado,
      core: paleta.dourado,
      fundo: paleta.fundoBaixo,
      estrela: paleta.estrela,
      crouch: percebeu ? (acao.emPico ? 1 : acao.emHitStop ? -1 : 0) : 0,
      crownSway: percebeu ? -1 : 0,
      lookX: percebeu ? -1 : 0,
      expr: !percebeu ? 'normal' : acao.emPico ? 'surprised' : emEco ? 'happy' : 'normal',
      wave: !emEco ? 0 : acao.emHitStop ? 2 : acao.progressoFase < 0.35 ? 3 : 1,
      flip: true,
      spark: percebeu ? 0.78 : 0.14,
      groundShadow: true,
    })
    if (percebeu && (acao.emPico || acao.emHitStop)) {
      desenharFaiscaDende(f, bx + 49, by + 7, paleta.dourado, paleta.estrela, 2, acao.emPico ? 0.9 : 0.55)
    }
    return
  }

  if (id === 'D-02') {
    const acao = curvaAcao(p, JANELAS_D02)
    const rampaDourado = criarRampaPixel(paleta.dourado, paleta, { fundo: paleta.fundoBaixo })
    desenharDende(f, bx + 7, by + 16, {
      body: paleta.dourado,
      shadow: rampaDourado.sombra,
      hi: paleta.estrela,
      tip: repouso ? paleta.estrela : paleta.azul,
      core: paleta.acento,
      fundo: paleta.fundoBaixo,
      estrela: paleta.estrela,
      crouch: repouso ? 0 : acao.fase === 'subida' ? 1 : acao.emPico || acao.emHitStop ? -1 : 0,
      crownSway: repouso ? 0 : 1,
      lookX: repouso ? 0 : 1,
      lookY: repouso ? 0 : -1,
      expr: repouso ? 'normal' : acao.emPico || acao.emHitStop ? 'focus' : 'happy',
      wave: repouso ? 0 : acao.emPico || acao.emHitStop ? 2 : 1,
      spark: repouso ? 0.14 : 0.84,
      groundShadow: true,
    })
    if (!repouso) {
      const deslocY = acao.fase === 'subida' ? Math.round((1 - acao.progressoFase) * 6) : 0
      const fLupa =
        acao.fase === 'subida' ? 0.4 + acao.progressoFase * 0.6 : acao.emPico || acao.emHitStop ? 1 : acao.forca
      desenharAderecoLupa(f, bx + 39, by + 14 + deslocY, paleta, paleta.azul, fLupa)
    }
    return
  }

  if (id === 'D-03') {
    const acao = curvaAcao(p, JANELAS_D03)
    const pose: PoseExtraDende = !repouso && acao.fase === 'subida' ? 'espreguicar' : 'padrao'
    const oyD = !repouso && acao.emPico ? by + 14 : by + 16
    const expr: ExpressaoDende = repouso
      ? 'normal'
      : acao.fase === 'subida'
        ? 'focus'
        : acao.emPico
          ? 'surprised'
          : acao.emHitStop || acao.progressoFase < 0.45
            ? 'happy'
            : 'normal'
    desenharDende(f, bx + 11, oyD, {
      body: paleta.acento,
      shadow: paleta.brasa,
      hi: paleta.pessego,
      tip: paleta.dourado,
      core: paleta.dourado,
      fundo: paleta.fundoBaixo,
      estrela: paleta.estrela,
      pose,
      crouch: repouso ? 0 : acao.fase === 'subida' ? 1 : acao.emPico ? -1 : acao.emHitStop ? 1 : 0,
      crownLag: !repouso && acao.emPico ? 1 : 0,
      crownSway: !repouso && acao.emPico ? -1 : !repouso && acao.emHitStop ? 1 : 0,
      lookX: !repouso && !acao.emHitStop && acao.fase !== 'subida' ? 1 : 0,
      lookY: !repouso && acao.fase === 'subida' ? -1 : 0,
      expr,
      spark: repouso ? 0.16 : acao.emPico ? 0.94 : 0.48,
      groundShadow: true,
    })
    if (!repouso && (acao.emPico || acao.emHitStop || (acao.fase === 'queda' && acao.progressoFase < 0.55))) {
      const tF = acao.emPico
        ? acao.progressoFase * 0.35
        : acao.emHitStop
          ? 0.35 + acao.progressoFase * 0.3
          : 0.65 + (acao.progressoFase / 0.55) * 0.35
      const fx = Math.round(bx + 29 + tF * 11)
      const fy = Math.round(by + 19 - Math.sin(tF * Math.PI) * 9)
      desenharFaiscaDende(f, fx, fy, paleta.dourado, paleta.estrela, tF < 0.5 ? 2 : 1, 1 - tF * 0.7)
    }
    return
  }

  // D-04: salto acrobático sobre o cometa no fio de progresso.
  const acao = curvaAcao(p, JANELAS_D04)
  for (let x = 2; x <= 45; x++) {
    porPixel(f, bx + x, by + 38, paleta.linha)
  }
  if (!repouso) {
    const cx = Math.round(4 + p * 40)
    porPixel(f, bx + cx, by + 38, paleta.estrela)
    porPixel(f, bx + cx - 1, by + 38, paleta.dourado)
    somarLuz(f, bx + cx, by + 38, paleta.dourado, 0.85)
  }
  const oyD = !repouso && (acao.emPico || acao.emHitStop) ? by + 2 : by + 8
  desenharDende(f, bx + 11, oyD, {
    body: paleta.dourado,
    shadow: paleta.acento,
    hi: paleta.estrela,
    tip: paleta.estrela,
    core: paleta.acento,
    fundo: paleta.fundoBaixo,
    estrela: paleta.estrela,
    crouch: repouso
      ? 0
      : acao.fase === 'subida'
        ? 1
        : acao.emPico || acao.emHitStop
          ? -1
          : acao.progressoFase < 0.35
            ? 1
            : 0,
    crownLag: !repouso && (acao.emPico || acao.emHitStop) ? 1 : !repouso && acao.progressoFase < 0.35 ? -1 : 0,
    expr: repouso ? 'normal' : acao.fase === 'subida' ? 'focus' : 'happy',
    lookX: 1,
    spark: repouso ? 0.16 : acao.emPico || acao.emHitStop ? 0.94 : 0.45,
    pulseY: !repouso && acao.emPico ? 18 - acao.progressoFase * 16 : undefined,
    groundShadow: oyD >= by + 6,
  })
  if (!repouso && acao.fase === 'queda' && acao.progressoFase < 0.3) {
    desenharFaiscaDende(f, bx + 24, by + 36, paleta.dourado, paleta.estrela, 1, 0.7)
  }
}
