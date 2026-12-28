// O que todo Dendê de seção sabe fazer: levar susto e comemorar, lançar para longe, enviar o sinal e acenar ao vizinho.
import { corpoDoLance, LANCE } from '../acoes-bater'
import { ARREMESSO, arremessar } from '../acoes-enviar'
import { assustar, COMEMORACAO_MS, comemorar, SUSTO_MS } from '../acoes-vida'
import type { Pincel } from '../pincel'
import type { EcoRedeDende } from '../rede'
import { CARGA_CHEIA_MS, SEGURAR_MS } from '../toques'

/** Só o corpo: a marreta de `longe`, o sinal de `envio` e o bloco que cresce em `carga` ficam em outra tela. */
export type GestoComum = 'agrado' | 'longe' | 'envio' | 'carga'

export const DURACAO_DO_GESTO: Readonly<Record<GestoComum, number>> = {
  agrado: SUSTO_MS + 2 * COMEMORACAO_MS,
  longe: LANCE.duracaoMs,
  envio: ARREMESSO.duracaoMs,
  carga: Number.POSITIVE_INFINITY,
}

export const DURACAO_DO_ACENO_MS = 920

/** `vira` é o lado do alvo de quem lança. */
export function desenharGesto(p: Pincel, gesto: GestoComum, ms: number, vira: -1 | 1): void {
  if (gesto === 'longe') corpoDoLance(p, ms, vira)
  else if (gesto === 'envio') arremessar(p, ms, { semPeca: true })
  else if (gesto === 'carga') {
    // Mais pesado a cada instante, até tremer com o bloco cheio.
    const cheio = ms >= CARGA_CHEIA_MS - SEGURAR_MS
    p.corpo({
      estado: 'charging',
      expr: 'focus',
      pose: 'espreguicar',
      crouch: cheio && Math.floor(ms / 66) % 2 === 1 ? 1 : 0,
      crownLag: Math.floor(ms / 198) % 2 === 1 ? 1 : 0,
      spark: Math.min(1, ms / (CARGA_CHEIA_MS - SEGURAR_MS)),
      groundShadow: true,
    })
  } else if (ms < SUSTO_MS) assustar(p, ms, {})
  else comemorar(p, ms - SUSTO_MS, {})
}

/** Um vizinho reagiu: ele olha para lá e acena. Devolve `false` quando o aceno já acabou. */
export function acenarAoVizinho(p: Pincel, eco: EcoRedeDende | null, agoraMs: number): boolean {
  const ms = eco ? agoraMs - eco.instanteMs : -1
  if (!eco || ms < 0 || ms >= DURACAO_DO_ACENO_MS) return false
  p.corpo({
    estado: ms < 360 ? 'attention' : 'happy',
    lookX: eco.direcaoX,
    lookY: eco.direcaoY,
    wave: ms < 260 || ms >= 760 ? 0 : ms < 500 ? 2 : 3,
    groundShadow: true,
  })
  return true
}
