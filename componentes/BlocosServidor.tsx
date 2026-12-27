// Blocos puramente estáticos renderizados no servidor (Server Components -> 0 B no bundle JS cliente, G10).

import { PROCESSO_ATENDIMENTO } from '@/lib/oferta'
import {
  SPRITE_ETAPA_CONSTRUCAO,
  SPRITE_ETAPA_CONVERSA,
  SPRITE_ETAPA_PROPOSTA,
  SPRITE_ETAPA_PUBLICACAO,
} from '@/lib/sprites/extras'
import { SERVICOS_PROCESSO_SUBTITULO, SERVICOS_PROCESSO_TITULO } from '@/lib/texto'
import { PixelSprite } from './pixel/PixelSprite'

const SPRITES_PROCESSO = [
  SPRITE_ETAPA_CONVERSA,
  SPRITE_ETAPA_PROPOSTA,
  SPRITE_ETAPA_CONSTRUCAO,
  SPRITE_ETAPA_PUBLICACAO,
] as const

/**
 * Faixa de 4 etapas do processo de atendimento (`#servicos`) renderizada no servidor,
 * com 4 ícones pixel art `12x12` (`24x24`, 2x inteiro) e barra LED progressiva 1/4 a 4/4.
 */
export function ProcessoAtendimento() {
  return (
    <div className="sinapse-processo" aria-labelledby="sinapse-processo-titulo">
      <div className="sinapse-processo-topo">
        <h3 id="sinapse-processo-titulo" className="sinapse-processo-titulo">
          {SERVICOS_PROCESSO_TITULO}
        </h3>
        <p className="sinapse-processo-subtitulo">{SERVICOS_PROCESSO_SUBTITULO}</p>
      </div>
      <ol className="sinapse-processo-lista">
        {PROCESSO_ATENDIMENTO.map((etapa, indice) => {
          const sprite = SPRITES_PROCESSO[indice] ?? SPRITE_ETAPA_CONVERSA
          const passo = indice + 1
          return (
            <li key={etapa.titulo} className="sinapse-processo-etapa" data-passo={passo}>
              <div className="sinapse-processo-cabeca" data-arte="" aria-hidden="true">
                <span className="sinapse-processo-icone">
                  <PixelSprite sprite={sprite} escala={2} />
                </span>
                <span className="sinapse-processo-progresso">
                  {[1, 2, 3, 4].map((led) => (
                    <i key={led} data-aceso={led <= passo ? 'true' : 'false'} />
                  ))}
                </span>
              </div>
              <h4 className="sinapse-processo-etapa-titulo">{etapa.titulo}</h4>
              <p className="sinapse-processo-etapa-texto">{etapa.texto}</p>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
