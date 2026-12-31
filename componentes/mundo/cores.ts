// Tons do mundo, misturados dos tokens de app/tokens.css (G26), e a conta que passa uma camada de tons para cores.
import { misturarRgb, sombrearRgb, type PaletaPixel, type Rgb } from '../pixel/paleta'

/** Tom mais claro atrás de um texto: acima dele, a letra perde contraste (X14). */
export const TOM_DE_LEITURA = 3

/** Rampa de `tons` cores em linha reta entre as paradas. */
export function criarRampa(paradas: readonly Rgb[], tons: number): readonly Rgb[] {
  return Array.from({ length: tons }, (_, i) => {
    const lugar = (i / (tons - 1)) * (paradas.length - 1)
    const antes = Math.min(paradas.length - 2, Math.floor(lugar))
    const de = paradas[antes] ?? [0, 0, 0]
    return misturarRgb(de, paradas[antes + 1] ?? de, lugar - antes)
  })
}

/** Dez tons de neurônio, do marrom escuro ao laranja. */
export function rampaDoNeuronio({ marrom, ferrugem, brasa, acento }: PaletaPixel): readonly Rgb[] {
  return criarRampa(
    [
      sombrearRgb(marrom, 0.7),
      marrom,
      misturarRgb(marrom, ferrugem, 0.35),
      misturarRgb(marrom, ferrugem, 0.7),
      ferrugem,
      misturarRgb(ferrugem, brasa, 0.35),
      misturarRgb(ferrugem, brasa, 0.7),
      brasa,
      acento,
    ],
    10,
  )
}

/** Oito tons de céu, mais fechados que os do neurônio: distância é menos contraste. */
export function rampaDoCeu({ marrom, ferrugem, brasa }: PaletaPixel): readonly Rgb[] {
  return criarRampa(
    [
      sombrearRgb(marrom, 0.45),
      sombrearRgb(marrom, 0.75),
      marrom,
      misturarRgb(marrom, ferrugem, 0.4),
      misturarRgb(marrom, ferrugem, 0.75),
      ferrugem,
      misturarRgb(ferrugem, brasa, 0.35),
    ],
    8,
  )
}

/** Cor opaca num inteiro, na ordem de bytes que o `ImageData` espera. */
export function empacotar([r, g, b]: Rgb): number {
  return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0
}

/** Cor como o `fillStyle` de um canvas espera. */
export function paraCss(cor: Rgb): string {
  return `#${cor.map((canal) => canal.toString(16).padStart(2, '0')).join('')}`
}

/** Passa células para pixels por uma tabela com a cor de cada valor. */
export function colorir(celulas: Uint8Array, cores: Uint32Array, destino: Uint32Array): void {
  for (let i = 0; i < celulas.length; i++) destino[i] = cores[celulas[i] ?? 0] ?? 0
}
