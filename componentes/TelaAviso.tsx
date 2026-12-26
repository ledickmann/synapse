import type { ReactNode } from 'react'
import { NOME_COMPLETO } from '@/lib/marca'
import { SPRITE_SINAPSE_404 } from '@/lib/sprites/extras'
import { LinkAtivo } from './LinkAtivo'
import { Monograma } from './Monograma'
import { PixelSpriteAnimado } from './pixel/PixelSpriteAnimado'

/** Moldura das telas que ficam no lugar do site (404 e falha): marca, ilustração, texto e ações. */
export function TelaAviso({
  codigo,
  titulo,
  texto,
  papel,
  children,
}: {
  readonly codigo?: string
  readonly titulo: string
  readonly texto: string
  readonly papel?: 'alert'
  readonly children: ReactNode
}) {
  return (
    <div className="sinapse-invol sinapse-nao-encontrada-invol">
      <header className="sinapse-nao-encontrada-topo">
        <LinkAtivo href="/" className="sinapse-marca" aria-label={`${NOME_COMPLETO}, início da página`}>
          <Monograma />
          <span className="sinapse-marca-nome">{NOME_COMPLETO}</span>
        </LinkAtivo>
      </header>
      <main id="conteudo-principal" className="sinapse-nao-encontrada">
        <div className="sinapse-nao-encontrada-cartao" role={papel}>
          <div className="sinapse-nao-encontrada-ilustracao" aria-hidden="true">
            <PixelSpriteAnimado
              sprite={SPRITE_SINAPSE_404}
              escala={3}
              className="sinapse-nao-encontrada-arte"
              classeTira="sinapse-404-tira"
            />
          </div>
          {codigo && <p className="sinapse-nao-encontrada-codigo">{codigo}</p>}
          <h1>{titulo}</h1>
          <p className="sinapse-nao-encontrada-texto">{texto}</p>
          <div className="sinapse-nao-encontrada-acoes">{children}</div>
        </div>
      </main>
    </div>
  )
}
