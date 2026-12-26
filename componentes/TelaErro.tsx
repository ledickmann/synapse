'use client'

import { ERRO_RECARREGAR, ERRO_TEXTO, ERRO_TITULO } from '@/lib/texto'
import { useAtivo } from './ativo'
import { BotaoWhatsApp } from './BotaoWhatsApp'
import { TelaAviso } from './TelaAviso'

function BotaoRecarregar() {
  const { ativo, props } = useAtivo()
  return (
    <button
      type="button"
      className="sinapse-nao-encontrada-voltar"
      data-efeito=""
      data-ativo={ativo ? 'true' : 'false'}
      onClick={() => window.location.reload()}
      {...props}
    >
      {ERRO_RECARREGAR}
    </button>
  )
}

/**
 * Tela de quando a página inteira falha (X9). Recarrega, em vez de usar o `retry` do Next, que remontaria a página
 * com os mesmos módulos e o mesmo estado do navegador em que ela quebrou.
 */
export function TelaErro() {
  return (
    <TelaAviso titulo={ERRO_TITULO} texto={ERRO_TEXTO} papel="alert">
      <BotaoRecarregar />
      <BotaoWhatsApp testid="whatsapp-erro" emitirSelo={false} />
    </TelaAviso>
  )
}
