// Como cada dado da visita vira bytes.
import { SERVICOS_ORDEM, type ResultadoPassada } from '../rede/modelo'
import { LIMIAR_ATIVACAO_CONTA } from '../rede/sinapses'
import { MAPA, type CampoMemoria } from './mapa'

/** Junta bits em bytes, do mais alto para o mais baixo. O que sobra do último byte fica em zero. */
function juntarBits(bits: readonly boolean[]): Uint8Array {
  const bytes = new Uint8Array(Math.ceil(bits.length / 8))
  bits.forEach((aceso, i) => {
    if (aceso) bytes[i >> 3] = (bytes[i >> 3] ?? 0) | (0x80 >> (i & 7))
  })
  return bytes
}

/** Bits de cada campo da rede, a partir da mesma passada que o painel mostra. */
export function codificarCamposDaRede(r: ResultadoPassada) {
  const quadradinhos = r.grade.flatMap((linha) => Array.from(linha, (celula) => celula === '#'))
  const aceso = (ativacao: number) => ativacao > LIMIAR_ATIVACAO_CONTA
  const blocos = r.x.map((parte) => Math.round(parte * 9))
  return {
    desenho: juntarBits(quadradinhos),
    resumo: Uint8Array.from(
      { length: blocos.length / 2 },
      (_, i) => ((blocos[i * 2] ?? 0) << 4) | (blocos[i * 2 + 1] ?? 0),
    ),
    camada1: juntarBits(r.h1.map(aceso)),
    camada2: juntarBits(r.h2.map(aceso)),
    resposta: Uint8Array.from(r.saidas, (certeza) => Math.round(certeza * 100)),
    vencedora: Uint8Array.of(SERVICOS_ORDEM.indexOf(r.vencedora)),
    trocados: Uint8Array.of(r.trocados.length),
  } satisfies Partial<Record<CampoMemoria, Uint8Array>>
}

/** Tudo o que a rede guarda, na ordem do mapa: do primeiro byte do desenho à conta de quadradinhos trocados. */
export function codificarRede(r: ResultadoPassada): Uint8Array {
  const campos = codificarCamposDaRede(r)
  const inicio = MAPA.desenho[0]
  const bytes = new Uint8Array(MAPA.trocados[0] + MAPA.trocados[1] - inicio)
  for (const campo of Object.keys(campos) as (keyof typeof campos)[]) bytes.set(campos[campo], MAPA[campo][0] - inicio)
  return bytes
}

/** Inteiro de 32 bits com sinal, com o byte menor primeiro. */
export function codificarI32(valor: number): Uint8Array {
  if (!Number.isInteger(valor) || valor !== (valor | 0)) throw new RangeError(`Não cabe em 32 bits: ${valor}`)
  const bytes = new Uint8Array(4)
  new DataView(bytes.buffer).setInt32(0, valor, true)
  return bytes
}
