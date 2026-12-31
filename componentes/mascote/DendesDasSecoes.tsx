'use client'

import { useState } from 'react'
import { CONTATO_DENDE_ROTULO, PERGUNTAS_DENDE_ROTULO, SOBRE_DENDE_ROTULO, TRABALHOS_DENDE_ROTULO } from '@/lib/texto'
import type { Placa } from '../memoria/placa'
import { DendeDaSecao } from './DendeDaSecao'
import { montarContato } from './obras/montar-contato'
import { montarMemoria } from './obras/montar-memoria'
import { montarPerguntas } from './obras/montar-perguntas'
import { montarTrabalhos } from './obras/montar-trabalhos'

/** O dourado que prega o quadro torto de Trabalhos. */
export function TrabalhosDende({ movimento, filtro }: { readonly movimento: boolean; readonly filtro: string }) {
  return (
    <DendeDaSecao
      id="trabalhos"
      rotulo={TRABALHOS_DENDE_ROTULO}
      movimento={movimento}
      montar={montarTrabalhos}
      className="sinapse-trabalhos-mascote"
      classeDoBotao="sinapse-trabalhos-mascote-btn"
      mudou={filtro}
    />
  )
}

/** O azul que desce no balancim até a pergunta aberta. */
export function PerguntasDende({ movimento, filtro }: { readonly movimento: boolean; readonly filtro: string }) {
  return (
    <DendeDaSecao
      id="perguntas"
      rotulo={PERGUNTAS_DENDE_ROTULO}
      movimento={movimento}
      montar={montarPerguntas}
      className="sinapse-balancim"
      classeDoBotao="sinapse-balancim-btn"
      mudou={filtro}
    />
  )
}

/** O rosa que solda na memória o que a pessoa mudou. O balão é um `<span>` vazio, com a fala em `attr()` (X3). */
export function MemoriaDende({
  movimento,
  placa,
  mudou,
  aoTocar,
}: {
  readonly movimento: boolean
  readonly placa: Placa
  /** Muda quando as coordenadas, ao lado dele, mudam de largura. */
  readonly mudou: number
  readonly aoTocar: () => void
}) {
  const [montar] = useState(() => montarMemoria(placa))
  return (
    <DendeDaSecao
      id="leitor"
      rotulo={SOBRE_DENDE_ROTULO}
      movimento={movimento}
      montar={montar}
      className="sinapse-ram-mascote"
      classeDoBotao="sinapse-ram-mascote-btn"
      mudou={mudou}
      aoTocar={aoTocar}
    >
      <span className="sinapse-ram-balao" data-visivel="false" aria-hidden="true" />
    </DendeDaSecao>
  )
}

/** O creme que encaixa o cabo da sinapse no botão do WhatsApp. `botaoAtivo` o alegra. */
export function ContatoDende({ movimento, botaoAtivo }: { readonly movimento: boolean; readonly botaoAtivo: boolean }) {
  return (
    <DendeDaSecao
      id="aceno"
      rotulo={CONTATO_DENDE_ROTULO}
      movimento={movimento}
      montar={montarContato}
      className="sinapse-aceno"
      classeDoBotao="sinapse-aceno-btn"
      alegre={botaoAtivo}
    >
      <span className="sinapse-aceno-balao" data-visivel="false" aria-hidden="true" />
    </DendeDaSecao>
  )
}
