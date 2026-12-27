// As cores de cada Dendê da página, num lugar só, tiradas dos tokens (G26).
import { criarRampaPixel, misturarRgb, type PaletaPixel, type Rgb } from '../pixel/paleta'
import type { OpcoesDende } from './dende'

/** Quem é quem: `laranja` no topo, `menu`, `dourado` em Trabalhos, `rosa` na memória, `azul` na rede, `duvidas`, `creme`. */
export type CorDende = 'laranja' | 'menu' | 'dourado' | 'rosa' | 'azul' | 'duvidas' | 'creme'

/** Tons que `desenharDende` pede. */
export type TonsDende = Required<Pick<OpcoesDende, 'body' | 'shadow' | 'hi' | 'tip' | 'core' | 'fundo' | 'estrela'>>

function montarTons(paleta: PaletaPixel): Readonly<Record<CorDende, TonsDende>> {
  const { fundoBaixo: fundo, estrela, dourado, acento, azul } = paleta
  const rampa = (base: Rgb, sobre = fundo) => criarRampaPixel(base, paleta, { fundo: sobre })
  const comum = { fundo, estrela }
  return {
    laranja: { ...comum, body: acento, shadow: paleta.brasa, hi: paleta.pessego, tip: dourado, core: dourado },
    menu: { ...comum, body: dourado, shadow: acento, hi: estrela, tip: estrela, core: acento },
    dourado: { ...comum, body: dourado, shadow: rampa(dourado).sombra, hi: estrela, tip: estrela, core: acento },
    rosa: {
      ...comum,
      body: paleta.rosa,
      shadow: rampa(paleta.rosa).sombra,
      hi: rampa(paleta.rosa).claro,
      tip: azul,
      core: azul,
    },
    azul: {
      ...comum,
      body: azul,
      shadow: paleta.ceu,
      hi: misturarRgb(azul, estrela, 0.55),
      tip: dourado,
      core: dourado,
    },
    duvidas: {
      ...comum,
      body: azul,
      shadow: rampa(azul).sombra,
      hi: rampa(azul).claro,
      tip: dourado,
      core: dourado,
    },
    creme: {
      ...comum,
      body: paleta.pessego,
      shadow: rampa(paleta.pessego, paleta.marrom).sombra,
      hi: estrela,
      tip: dourado,
      core: acento,
      fundo: paleta.marrom,
    },
  }
}

const prontos = new WeakMap<PaletaPixel, Readonly<Record<CorDende, TonsDende>>>()

/** Tons de um Dendê. As rampas são contas pesadas para cada quadro: ficam guardadas por paleta. */
export function tonsDoDende(cor: CorDende, paleta: PaletaPixel): TonsDende {
  let tons = prontos.get(paleta)
  if (!tons) {
    tons = montarTons(paleta)
    prontos.set(paleta, tons)
  }
  return tons[cor]
}
