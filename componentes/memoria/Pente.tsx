import type { ReactNode } from 'react'
import type { ModoRam } from './foco'

const CHIPS = Array.from({ length: 8 }, (_, chip) => chip)
const CELULAS = Array.from({ length: 16 }, (_, celula) => celula)

/** O endereço em destaque, já em texto. Sai por `content: attr(...)`: é desenho, não texto da página (X3). */
export type EnderecoEscrito = {
  readonly hex: string
  readonly binario: string
  readonly linha: string
  readonly batida: string
  readonly chip: string
  readonly legenda: string
}

const NO_COMECO: EnderecoEscrito = {
  hex: '0x4010',
  binario: '0100000000010000',
  linha: 'linha 100',
  batida: 'batida 2',
  chip: 'chip 0',
  legenda: '',
}

/** Um pedaço do endereço, bit por bit, com o nome dele embaixo. */
function Bits({ parte, bits, rotulo }: { readonly parte: string; readonly bits: string; readonly rotulo: string }) {
  return (
    <div className="sinapse-ram-parte" data-parte={parte} data-rotulo={rotulo}>
      {Array.from(bits, (bit, i) => (
        <i key={i} data-v={bit} />
      ))}
    </div>
  )
}

/** O pente no slot, com o endereço em destaque embaixo. Sem estado: serve à memória viva e à reserva dela. */
export function Pente({
  modo,
  visor,
  chips,
  endereco,
  recebendo = false,
  children,
}: {
  readonly modo: ModoRam
  readonly visor: ReactNode
  readonly chips: ReactNode
  readonly endereco: EnderecoEscrito
  /** Uma escrita ainda está pousando no chip. */
  readonly recebendo?: boolean
  readonly children?: ReactNode
}) {
  const { hex, binario, linha, batida, chip, legenda } = endereco
  return (
    <div className="sinapse-ram" data-modo={modo} data-recebendo={recebendo ? '' : undefined}>
      {children}
      <div className="sinapse-ram-slot">
        <span className="sinapse-ram-trava" aria-hidden="true" />
        <div className="sinapse-ram-pente">
          <div className="sinapse-ram-visor" aria-hidden="true">
            {visor}
          </div>
          <div className="sinapse-ram-chips" role="group" aria-label="Chips da memória RAM">
            {chips}
          </div>
          <div className="sinapse-ram-contatos" aria-hidden="true">
            <span className="sinapse-ram-pinos" />
            <span className="sinapse-ram-chanfro" />
            <span className="sinapse-ram-pinos" />
          </div>
        </div>
        <span className="sinapse-ram-trava" aria-hidden="true" />
      </div>
      <div className="sinapse-ram-rodape" aria-hidden="true">
        <span className="sinapse-ram-endereco" data-endereco={hex} data-modo={modo} />
        <span className="sinapse-ram-legenda" data-legenda={legenda} />
      </div>
      <div className="sinapse-ram-aberto" aria-hidden="true">
        <Bits parte="linha" bits={binario.slice(0, 10)} rotulo={linha} />
        <Bits parte="batida" bits={binario.slice(10, 13)} rotulo={batida} />
        <Bits parte="chip" bits={binario.slice(13)} rotulo={chip} />
      </div>
    </div>
  )
}

/** Células de um chip: o byte da primeira batida em cima, o da segunda embaixo. `acesas` são as do destaque. */
export function CelulasDoChip({
  bytes: [primeiro, segundo],
  acesa,
  modo,
}: {
  readonly bytes: readonly [number, number]
  readonly acesa: 0 | 1 | null
  readonly modo: ModoRam
}) {
  return CELULAS.map((celula) => {
    const batida = celula < 8 ? 0 : 1
    const bit = ((batida === 0 ? primeiro : segundo) >> (7 - (celula % 8))) & 1
    return (
      <i key={celula} data-bit={bit} data-aceso={bit === 1 && acesa === batida ? modo : undefined} aria-hidden="true" />
    )
  })
}

/** Segura o lugar da memória enquanto o script dela não chega, ou se ele falhar (X9). */
export function MemoriaReservada() {
  return (
    <Pente
      modo="leitura"
      visor={null}
      endereco={NO_COMECO}
      chips={CHIPS.map((chip) => (
        <span key={chip} className="sinapse-ram-chip">
          <CelulasDoChip bytes={[0, 0]} acesa={null} modo="leitura" />
        </span>
      ))}
    />
  )
}
