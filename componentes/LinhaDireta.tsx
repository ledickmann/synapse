import { linkWhatsApp } from '@/lib/contato'
import { SPRITE_CONECTOR, SPRITE_CONVERSA, SPRITE_FAISCA_ENCAIXE, SPRITE_PLUGUE } from '@/lib/sprites/catalogo'
import type { TokenCorSprite } from '@/lib/sprites/tipos'
import { SOBRE_LINHA_DIRETA } from '@/lib/texto'
import type { useAtivo } from './ativo'
import { PixelSprite } from './pixel/PixelSprite'
import { PixelSpriteAnimado } from './pixel/PixelSpriteAnimado'

const WHATSAPP_HREF = linkWhatsApp()

const CONECTOR_LIGADO: Readonly<Record<string, TokenCorSprite>> = { '@': 'whatsapp', '+': 'whatsapp' }
const PLUGUE_LIGADO: Readonly<Record<string, TokenCorSprite>> = {
  '@': 'whatsappEscuro',
  x: 'whatsapp',
  h: 'estrela',
  s: 'whatsappEscuro',
}

/**
 * Link da placa de Quem faz para o WhatsApp: ativo, o plugue encaixa no conector e a luz corre pelo cabo.
 * O estado vem de fora porque a memória da placa acende junto. O telefone só pode aparecer no `href` (X7).
 */
export function LinhaDireta({
  ativo,
  eventos,
}: {
  readonly ativo: boolean
  readonly eventos: ReturnType<typeof useAtivo>['props']
}) {
  return (
    <a
      href={WHATSAPP_HREF}
      className="sinapse-direta"
      data-acao="direta"
      data-efeito=""
      data-ativo={ativo ? 'true' : 'false'}
      {...eventos}
    >
      <span className="sinapse-direta-laco">
        <span className="sinapse-direta-cabo sinapse-direta-cabo-cima" aria-hidden="true" />
        <span className="sinapse-direta-cabo sinapse-direta-cabo-lado" aria-hidden="true" />
        <span className="sinapse-direta-cabo sinapse-direta-cabo-baixo" aria-hidden="true" />
        <span className="sinapse-direta-fileira">
          <PixelSprite
            sprite={SPRITE_CONECTOR}
            className="sinapse-direta-conector"
            cores={ativo ? CONECTOR_LIGADO : undefined}
          />
          <PixelSpriteAnimado
            sprite={SPRITE_FAISCA_ENCAIXE}
            className="sinapse-direta-faisca"
            classeTira="sinapse-direta-faisca-tira"
          />
          <PixelSprite
            sprite={SPRITE_PLUGUE}
            className="sinapse-direta-plugue"
            cores={ativo ? PLUGUE_LIGADO : undefined}
          />
          <span className="sinapse-direta-etiqueta">
            <PixelSpriteAnimado
              sprite={SPRITE_CONVERSA}
              className="sinapse-direta-balao"
              classeTira="sinapse-direta-balao-tira"
            />
            <span className="sinapse-direta-rotulo">{SOBRE_LINHA_DIRETA.rotulo}</span>
          </span>
        </span>{' '}
        <span className="sinapse-direta-frase">{SOBRE_LINHA_DIRETA.frase}</span>
      </span>{' '}
      <span className="sinapse-direta-horario">
        {SOBRE_LINHA_DIRETA.dias} <span className="sinapse-direta-horas">{SOBRE_LINHA_DIRETA.horas}</span>
      </span>
    </a>
  )
}
