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
 * Tela de quando a página inteira falha (X9). Recarrega de verdade, em vez do `retry` do Next, porque um script
 * que não carregou só volta a ser pedido com a página nova.
 */
export function TelaErro() {
  return (
    <TelaAviso titulo={ERRO_TITULO} texto={ERRO_TEXTO} papel="alert">
      <BotaoRecarregar />
      <BotaoWhatsApp testid="whatsapp-erro" emitirSelo={false} />
    </TelaAviso>
  )
}
