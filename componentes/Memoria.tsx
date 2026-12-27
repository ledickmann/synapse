'use client'

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type MouseEvent } from 'react'
import { useAtivo } from './ativo'
import { MemoriaDende } from './mascote/DendesDasSecoes'
import type { Foco, ModoRam } from './memoria/foco'
import { CHIPS, decodificar, emHex } from './memoria/mapa'
import { CelulasDoChip, Pente } from './memoria/Pente'
import { criarPlaca, legendaDo, type EstadoDaPlaca } from './memoria/placa'
import { memoriaDaVisita, ultimaEscrita } from './memoria/visita'
import { VisorRam } from './memoria/VisorRam'
import { emitirFx } from './pixel/fx'

function ChipRam({
  chip,
  bytes,
  janela,
  foco,
  escolhido,
  aoTocar,
}: {
  readonly chip: number
  readonly bytes: readonly [number, number]
  readonly janela: number
  readonly foco: Foco
  readonly escolhido: boolean
  readonly aoTocar: (chip: number, evento: MouseEvent<HTMLButtonElement>) => void
}) {
  const { ativo, props } = useAtivo()
  const noChip = Array.from({ length: foco.bytes }, (_, i) => foco.endereco + i).find((byte) => byte % CHIPS === chip)
  const acesa = noChip === undefined ? null : noChip - janela < CHIPS ? 0 : 1
  return (
    <button
      type="button"
      className="sinapse-ram-chip"
      data-chip={chip}
      data-acao={`chip:${chip}`}
      data-selecionado={acesa === null ? 'false' : 'true'}
      data-efeito=""
      data-ativo={ativo ? 'true' : 'false'}
      aria-pressed={escolhido}
      aria-label={`Chip ${chip} da memória RAM, endereço ${decodificar(noChip ?? janela + chip).hex}`}
      onClick={(evento) => aoTocar(chip, evento)}
      {...props}
    >
      <CelulasDoChip bytes={bytes} acesa={acesa} modo={foco.modo} />
    </button>
  )
}

function escrever(estado: EstadoDaPlaca) {
  const { foco } = estado
  const { hex, binario, linha, batida, chip } = decodificar(foco.endereco)
  return {
    hex,
    binario,
    linha: `linha ${emHex(linha, 3)}`,
    batida: `batida ${batida}`,
    chip: foco.bytes > 1 ? 'todos' : `chip ${chip}`,
    legenda: legendaDo(estado),
  }
}

/**
 * Pente de memória com os 64 bytes desta visita (X13): o visor mostra 16 por vez, em duas batidas, e cada chip guarda
 * os dois dele. Tocar num chip lê a primeira batida, depois a segunda e, no terceiro toque, passa à janela seguinte.
 * Tudo é desenho em nós `aria-hidden` (X3). Só o que a pessoa mudou se mexe: o rosa solda os bits dele no chip.
 */
export function Memoria({
  movimento,
  lendoAssinatura,
  leiturasDoLugar,
  aoMudarModo,
  aoLer,
}: {
  readonly movimento: boolean
  readonly lendoAssinatura: boolean
  /** Quantas vezes as coordenadas foram tocadas. */
  readonly leiturasDoLugar: number
  readonly aoMudarModo: (modo: ModoRam) => void
  readonly aoLer: () => void
}) {
  const [placa] = useState(() => criarPlaca(memoriaDaVisita, ultimaEscrita()))
  const estado = useSyncExternalStore(placa.assinar, placa.estado, placa.estado)
  const ultimaLeitura = useRef(0)
  const { bytes, janela, foco, escolhido, pousados } = estado

  useEffect(() => aoMudarModo(foco.modo), [foco.modo, aoMudarModo])

  useEffect(() => placa.lerAssinatura(lendoAssinatura), [placa, lendoAssinatura])

  useEffect(() => {
    if (leiturasDoLugar === ultimaLeitura.current) return
    ultimaLeitura.current = leiturasDoLugar
    placa.lerCoordenadas()
  }, [leiturasDoLugar, placa])

  const aoTocar = useCallback(
    (chip: number, evento: MouseEvent<HTMLButtonElement>) => {
      placa.tocarChip(chip)
      aoLer()
      if (!movimento) return
      const { left, top, width, height } = evento.currentTarget.getBoundingClientRect()
      const [x, y] = evento.detail === 0 ? [left + width / 2, top + height / 2] : [evento.clientX, evento.clientY]
      emitirFx({ tipo: 'pcb', x, y, cor: 'azul' })
    },
    [placa, aoLer, movimento],
  )

  const lerProximo = useCallback(() => {
    placa.lerProximo()
    aoLer()
  }, [placa, aoLer])

  return (
    <Pente
      modo={foco.modo}
      endereco={escrever(estado)}
      recebendo={pousados !== null}
      visor={<VisorRam bytes={bytes} janela={janela} foco={foco} pousados={pousados} />}
      chips={Array.from({ length: CHIPS }, (_, chip) => (
        <ChipRam
          key={chip}
          chip={chip}
          bytes={[bytes[chip] ?? 0, bytes[chip + CHIPS] ?? 0]}
          janela={janela}
          foco={foco}
          escolhido={escolhido === chip}
          aoTocar={aoTocar}
        />
      ))}
    >
      <MemoriaDende movimento={movimento} placa={placa} aoTocar={lerProximo} />
    </Pente>
  )
}
