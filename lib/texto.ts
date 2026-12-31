// Todas as strings do site. Os fatos vêm dos outros arquivos de lib/.
import { CIDADE, MUNICIPIO, NOME_COMPLETO } from './marca'
import {
  ANOS_NEGOCIOS_LOCAIS,
  ATENDIMENTO,
  CIDADES_REGIAO,
  DIAS_ATENDIMENTO,
  HORAS_ATENDIMENTO,
  REGIAO,
  formatarListaCidades,
  type CategoriaPergunta,
  type Servico,
} from './oferta'
import type { CategoriaTrabalho, NaturezaTrabalho } from './trabalhos'

/** Atalho clicável do marquee do Hero (puro, sem visual — G21). */
export type AtalhoPapel = {
  readonly rotulo: string
  readonly href: string
  readonly servico?: Servico
}

function semQuebra(trecho: string): string {
  return trecho.replaceAll(' ', '\u00a0')
}

/** O nome gigante do hero, uma palavra por linha. */
export const NOME_GIGANTE: readonly string[] = NOME_COMPLETO.split(' ')

/** Papéis do marquee com âncora de destino e serviço opcional para pré-seleção na rede. */
export const PAPEIS_ATALHOS: readonly AtalhoPapel[] = [
  { rotulo: 'Sites', href: '#servicos', servico: 'site' },
  { rotulo: 'Sistemas', href: '#servicos', servico: 'sistema' },
  { rotulo: 'Manutenção', href: '#servicos', servico: 'manutencao' },
  { rotulo: 'Atendimento direto', href: '#quem' },
  { rotulo: MUNICIPIO, href: '#quem' },
]

export const PAPEIS: readonly string[] = PAPEIS_ATALHOS.map((p) => p.rotulo)

/** Falas curtas do mini-balão decorativo do Dendê pousado no Hero (renderizadas via `content: attr(data-fala)`). */
export const HERO_DENDE_FALAS: readonly string[] = [
  'oi, eu sou o Dendê',
  'toque no nome',
  'chama no WhatsApp',
  'vamos conversar?',
]

export const HERO_DENDE_ROTULO = 'Dendê, o mascote do site: toque para ele reagir'
export const HERO_PALAVRA_ACAO = 'ver o efeito das letras'
export const HERO_LIGAR = 'Ligar animações'
/** Desenhado por `content: attr(data-convite)` ao lado da tecla, para não entrar no texto da página (X3). */
export const HERO_LIGAR_CONVITE = 'dê play'
export const HERO_MENOS_MOVIMENTO = 'Seu aparelho pede menos movimento'
export const HERO_XRAY_TEXTO = 'Hero: decodificação binária sob demanda, brasas PixelFX e Dendê 32-bit'

export const H1 = `Faço o site do seu negócio em ${MUNICIPIO}.`
export const APOIO =
  'Também faço sistemas e cuido de sites que já existem. Você fala direto comigo, da primeira conversa até o site no ar.'
export const BOTAO_WHATSAPP = 'Chamar no WhatsApp'

export const NAV: readonly { href: string; rotulo: string }[] = [
  { href: '#servicos', rotulo: 'Serviços' },
  { href: '#trabalhos', rotulo: 'Trabalhos' },
  { href: '#quem', rotulo: 'Quem' },
  { href: '#perguntas', rotulo: 'Perguntas' },
  { href: '#contato', rotulo: 'Contato' },
]

/** Subtítulos curtos exibidos na gaveta de navegação do celular. */
export const NAV_DESCRICOES: Readonly<Record<string, string>> = {
  '#servicos': 'O que eu faço e como cada projeto funciona',
  '#trabalhos': 'Uma loja real e projetos para abrir',
  '#quem': 'Quem atende você e constrói o projeto',
  '#perguntas': 'Orçamento, atendimento e o que você precisa ter',
  '#contato': 'Monte a mensagem e chame no WhatsApp',
}

export const CABECALHO_MENU_ABRIR = 'Abrir menu de seções'
export const CABECALHO_MENU_FECHAR = 'Fechar menu de seções'
export const PULAR_CONTEUDO = 'Pular para o conteúdo'
export const CABECALHO_DENDE_ROTULO = 'Dendê na barra: ver dica desta seção'
export const CABECALHO_WHATSAPP = 'WhatsApp'
export const CABECALHO_WHATSAPP_ROTULO = 'Chamar no WhatsApp'

/** Dicas contextuais curtas exibidas pelo Dendê da barra conforme a seção ativa. */
export const DICAS_DENDE_SECAO: Readonly<Record<string, string>> = {
  topo: 'toque no nome para brincar',
  servicos: 'desenhe e veja a rede reagir',
  trabalhos: 'abra os 3 projetos',
  quem: 'conheça quem atende você',
  perguntas: 'veja como funciona o orçamento',
  contato: 'monte sua mensagem em 2 toques',
}

export const SOBRE_TITULO = 'Quem faz'
export const SOBRE_LIDE = `Sou ${NOME_COMPLETO}, desenvolvedor em ${semQuebra(CIDADE)}. ${semQuebra('Eu atendo')}, desenho e construo o seu projeto.`
export const SOBRE_DESTAQUE = `Antes da tecnologia, trabalhei cerca de ${ANOS_NEGOCIOS_LOCAIS} anos por conta própria, atendendo negócios de ${MUNICIPIO}. Por isso, primeiro entendo o seu negócio, e só depois construo.`
export const SOBRE_ROTAS = {
  perto: `Em ${formatarListaCidades([MUNICIPIO, ...CIDADES_REGIAO])}, reunião presencial a combinar.`,
  longe: `Para Santa Catarina e ${REGIAO.distancia}, atendo à distância.`,
} as const
export const SOBRE_TRAJETORIA_TITULO = 'De onde vem a experiência'
export const SOBRE_LINKEDIN_ROTULO = 'Ver perfil no LinkedIn'
export const AVISO_NOVA_ABA = '(abre em nova aba)'
export const SOBRE_DENDE_ROTULO = 'Dendê rosa, que grava na memória: toque para ele ler o próximo byte'
export const SOBRE_DENDE_FALA_LEITURA = 'lendo a memória'
export const SOBRE_DENDE_FALA_ESCRITA = 'gravando na memória'
/** Placa de Quem faz: o telefone nunca entra aqui, só no `href` do link (X7). */
export const SOBRE_LINHA_DIRETA = {
  rotulo: 'WhatsApp',
  frase: 'Fale direto comigo',
  dias: `${DIAS_ATENDIMENTO.charAt(0).toUpperCase()}${DIAS_ATENDIMENTO.slice(1)},`,
  horas: HORAS_ATENDIMENTO,
} as const
export const SOBRE_DIP_RAIO_X = 'Bastidores técnicos'
export const SOBRE_DIP_DESCRICAO = 'Para quem avalia o código: mostra como cada seção foi construída.'
export const SOBRE_XRAY_TEXTO =
  'Quem faz: placa PCB em CSS, RAM com os 64 bytes desta visita (chip, batida e linha), Dendê leitor e chave DIP'

/** Blumenau, SC: as coordenadas mostradas na placa de Quem faz. */
export const COORDENADAS = { lat: '-26.9189', lon: '-49.0658' } as const

/**
 * Converte COORDENADAS em graus com vírgula e hemisfério ("26,9189° S" e "49,0658° O").
 * Valida faixa geográfica e finitude para falhar explicitamente em build caso os dados fiquem inválidos.
 */
export function coordenadaFormatada(coordenadas: { readonly lat: string; readonly lon: string } = COORDENADAS): {
  readonly lat: string
  readonly lon: string
} {
  const formatar = (bruto: string, positivo: string, negativo: string, limite: number) => {
    const limpo = bruto.trim()
    if (limpo === '') throw new RangeError('Coordenada vazia não pode ser formatada')
    const numero = Number(limpo)
    if (!Number.isFinite(numero) || Math.abs(numero) > limite) {
      throw new RangeError(`Coordenada fora da faixa válida: ${bruto}`)
    }
    const absoluto = Math.abs(numero).toFixed(4).replace('.', ',')
    return `${absoluto}° ${numero < 0 ? negativo : positivo}`
  }
  return {
    lat: formatar(coordenadas.lat, 'N', 'S', 90),
    lon: formatar(coordenadas.lon, 'L', 'O', 180),
  }
}

export const SERVICOS_TITULO = 'Serviços'
export const SERVICOS_APOIO =
  'Um site novo, um sistema para a rotina ou a melhora do que você já tem. Escolha o que parece com o seu caso e veja como funciona.'
export const SERVICOS_PRATICA_TITULO = 'Como funciona na prática'
export const SERVICOS_PROCESSO_TITULO = 'Como funciona do primeiro contato até ir ao ar'
export const SERVICOS_PROCESSO_SUBTITULO = 'Quatro etapas, todas direto comigo pelo WhatsApp.'
export const REDE_DEMONSTRACAO_ROTULO = 'Demonstração interativa: a rede neural reconhece cada serviço pelo desenho.'
export const REDE_BOTAO_RUIDO = 'Bagunçar'
export const REDE_BOTAO_RESTAURAR = 'Restaurar'
export const TRABALHOS_DENDE_ROTULO = 'Dendê dourado, que prega os quadros: toque para ele reagir'
export const PERGUNTAS_DENDE_ROTULO = 'Dendê azul no balancim, que abre as perguntas: toque para ele reagir'
export const REDE_DENDE_ROTULO = 'Dendê azul, que põe os blocos na rede: toque para ele reagir'
export const REDE_CONTA = {
  titulo: 'memória',
  antes: 'antes',
  troca: 'troca',
  gravado: 'gravado',
  vira: 'vira',
} as const
export const REDE_TELEMETRIA_PADRAO = 'Toque num serviço: a rede tenta reconhecer o desenho dele.'
export const SERVICOS_XRAY_TEXTO =
  'Rede 16-28-28-3: pintura contínua 12×12, uma agenda só para a rede e o Dendê e Escada de Jacó dual-buffer'

/** Rótulos curtos compartilhados pelas chaves táteis e pelas saídas da rede neural. */
export const ROTULOS_SERVICOS_CURTOS: Readonly<Record<Servico, string>> = {
  site: 'Site',
  sistema: 'Sistema',
  manutencao: 'Manutenção',
}

/** Frase embaixo da rede, também para leitor de tela: quantos pixels mudaram e se a rede manteve a resposta. */
export function fraseEstadoRede(
  leitura: {
    readonly trocados: number
    readonly servico: Servico
    readonly vencedora: Servico
    readonly confianca: number
    readonly restaurada: boolean
  } | null,
): string {
  if (leitura === null) return REDE_TELEMETRIA_PADRAO
  const { trocados, servico, vencedora } = leitura
  const resposta = `${ROTULOS_SERVICOS_CURTOS[vencedora]} (${leitura.confianca}%)`
  if (trocados > 0) {
    const alterados = trocados === 1 ? '1 pixel alterado' : `${trocados} pixels alterados`
    const reacao = vencedora === servico ? 'a rede ainda vê' : 'agora a rede vê'
    return `${alterados} em ${ROTULOS_SERVICOS_CURTOS[servico]}: ${reacao} ${resposta}.`
  }
  if (leitura.restaurada) return `Desenho restaurado: a rede reconhece ${resposta}.`
  return REDE_TELEMETRIA_PADRAO
}

/** Palavras desenhadas no canvas da rede, que não entram no texto da página (X3). */
export const REDE_PALAVRAS = {
  titulo: 'rede neural',
  estagios: { sensor: 'desenho', camadas: 'leitura', saida: 'resposta' },
  sensor: 'desenho',
  convite: 'toque e desenhe',
  pooling: 'resumo',
  camadas: ['entrada', 'camada 1', 'camada 2', 'resposta'],
  maximo: 'máx',
  certeza: 'certeza',
  ligada: 'ligada',
  espera: 'em espera',
  neuronio: 'neurônio',
  sinal: 'sinal',
  ligacoes: 'ligações',
} as const

/** Etiqueta do canvas que conta os pixels alterados. */
export function etiquetaTrocados(quantidade: number): string {
  return `${quantidade} ${quantidade === 1 ? 'trocado' : 'trocados'}`
}

export const SERVICOS_LINHAS: Readonly<Record<Servico, string>> = {
  site: 'Um site que abre rápido no celular. A gente decide junto o que ele mostra: serviços, horário, mapa, botão do WhatsApp.',
  sistema: 'Um painel para controlar pedidos, agenda ou cadastros num lugar só, em vez de caderno e planilha.',
  manutencao:
    'Seu site já existe e precisa melhorar? Corrijo falhas e crio páginas novas, sem refazer o que funciona bem.',
}

export const FRASE_GIGANTE = `${ATENDIMENTO}.`

export const TRABALHOS_TITULO = 'Trabalhos'
export const TRABALHOS_APOIO = `Uma loja real de ${MUNICIPIO} e dois projetos demonstrativos, todos no ar. Toque para abrir.`
export const TRABALHOS_FILTRO_ROTULO = 'Filtrar trabalhos por categoria'
export const TRABALHOS_LINK_CODIGO = 'Ver código'
export const TRABALHOS_BOTAO_DETALHES = 'Detalhes'
export const TRABALHOS_CTA_TEXTO = 'Viu algo que serviria para o seu negócio? Me conta, e eu avalio o caso.'
export const TRABALHOS_XRAY_TEXTO =
  'Trabalhos: grade 4:3 responsiva, filtros progressivos, Fenda de Prisma 32-bit, Belezuura em Shopify Headless com CI/CD GitHub Actions e Docker em VPS, e Smash Burger em Vue 3'

/** Selos transparentes diferenciando caso real em produção de projetos demonstrativos (CDC art. 37). */
export const TRABALHOS_NATUREZA_ROTULO: Readonly<Record<NaturezaTrabalho, string>> = {
  real: 'Loja real em Blumenau',
  demonstrativo: 'Projeto demonstrativo',
}

/** Texto do link principal de cada trabalho conforme a categoria da entrega. */
export const TRABALHOS_LINK_POR_CATEGORIA: Readonly<Record<CategoriaTrabalho, string>> = {
  site: 'Abrir o site',
  sistema: 'Abrir o sistema',
  loja: 'Abrir a loja',
}

/** Rótulos curtos das categorias usados nos cartões de trabalhos. */
export const TRABALHOS_CATEGORIAS_ROTULO: Readonly<Record<CategoriaTrabalho, string>> = {
  site: 'Site',
  sistema: 'Sistema',
  loja: 'Loja',
}

/** Opções do filtro progressivo da seção de Trabalhos (sempre começa em `todos` para paridade X3). */
export const TRABALHOS_FILTROS: readonly { readonly id: 'todos' | CategoriaTrabalho; readonly rotulo: string }[] = [
  { id: 'todos', rotulo: 'Todos' },
  { id: 'site', rotulo: 'Site' },
  { id: 'sistema', rotulo: 'Sistema' },
  { id: 'loja', rotulo: 'Loja' },
]

export const PERGUNTAS_TITULO = 'Dúvidas antes de chamar'
export const PERGUNTAS_FILTRO_ROTULO = 'Filtrar perguntas por assunto'
export const PERGUNTAS_PONTE_CONTATO = 'Montar mensagem no WhatsApp'
export const PERGUNTAS_XRAY_TEXTO =
  'Perguntas: filtros progressivos, acordeões nativos com PixelFX feixe e ponte direta ao montador'

/** Opções do filtro progressivo de perguntas (inicia em `todas` para paridade X3 sem JS). */
export const PERGUNTAS_FILTROS: readonly { readonly id: 'todas' | CategoriaPergunta; readonly rotulo: string }[] = [
  { id: 'todas', rotulo: 'Todas' },
  { id: 'comecar', rotulo: 'Começar' },
  { id: 'atendimento', rotulo: 'Atendimento' },
  { id: 'tecnico', rotulo: 'Técnico' },
]

export const CONTATO_TITULO = 'Contato'
export const CONTATO_TEXTO = `Me conta o que o seu negócio precisa. ${semQuebra('Eu mesmo')} respondo e, se fizer sentido, preparo a proposta.`
export const CONTATO_MONTADOR_ASSUNTO = 'Escolha o assunto (opcional):'
export const CONTATO_MONTADOR_FORMATO = 'Como prefere conversar:'
export const CONTATO_MONTADOR_PREVIA_ROTULO = 'Sua mensagem sai pronta:'
export const CONTATO_CARGA_DICA = `Respondo de ${DIAS_ATENDIMENTO}, ${HORAS_ATENDIMENTO.split(' e ').map(semQuebra).join(' e ')}.`
export const CONTATO_DENDE_ROTULO = 'Dendê creme, que liga o cabo no botão: toque para ele reagir'
export const CONTATO_DENDE_FALAS: readonly string[] = ['chama aí', 'mensagem pronta', 'vamos conversar']
export const CONTATO_XRAY_TEXTO =
  'Contato: montador em 2 toques com link dinâmico wa.me, Farol WhatsApp e Dendê que encaixa o cabo no botão'
export const RODAPE_TOPO = 'Voltar ao topo'
export const RODAPE_REVER_ABERTURA = 'Rever abertura'

export const NAO_ENCONTRADA_CODIGO = 'Erro 404'
export const NAO_ENCONTRADA_TITULO = 'Página não encontrada'
export const NAO_ENCONTRADA_TEXTO =
  'Este endereço não existe ou mudou de lugar. Volte para o início e veja os serviços, ou me chame no WhatsApp.'
export const NAO_ENCONTRADA_VOLTAR = 'Voltar para o início'

export const ERRO_TITULO = 'Esta página não abriu direito'
export const ERRO_TEXTO =
  'Uma parte do site falhou. Recarregue a página para tentar de novo ou fale direto comigo pelo WhatsApp.'
export const ERRO_RECARREGAR = 'Recarregar a página'

/** Trechos de script que flutuam atrás do texto (decorativos, aria-hidden). "01000100 01001100 01001011" é DLK em ASCII. */
export const TRECHOS: readonly (readonly string[])[] = [
  ['const disparar = (x) =>', '  x > limiar ? x : 0', 'rede.camadas.map(disparar)'],
  ['01000100 01001100 01001011', 'peso += taxa * erro', 'while (erro > 0.01) treinar()'],
  ['fetch("/orcamento")', '  .then(ler)', '  .then(responder)'],
]
