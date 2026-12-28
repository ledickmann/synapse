# O site é o mundo dos Dendês

Data: 2026-12-27. Base: `develop` em `50b54df`, depois do merge de `feat/imagens-dos-projetos`. Termina no `develop`; a ida para o `main` é decisão do Lucas.

**Aprovado em 27/12.** Cada etapa roda numa sessão nova, quando o Lucas abrir, e termina num PR para `develop`. Substitui a frente 5 do plano de 26/12.

## Contexto

O Lucas quer que o site **abra calmo**, sem pixel art nem movimento, e que a tecla ao lado do nome **ligue tudo**. Ligado, o site é o planeta dos Dendês: uma inteligência artificial que vive noutro universo e está construindo esta página. O Dendê é o de sempre, pequeno e quadradinho. O que cresce é o que ele faz: martela, carrega, solda, aperta, voa. E vale uma lei: **tudo o que o visitante ou o site faz tem um Dendê que reage, com conta de verdade por trás**.

Quatro coisas impedem isso hoje:

1. A página já nasce animada (`componentes/Pagina.tsx`: `pausadoManual` começa em `false`).
2. O Dendê azul só responde às três chaves de serviço. Pintar, Bagunçar, Restaurar e tocar num neurônio não chegam nele (`componentes/Rede.tsx`: só `dispararServico` chama `aoPedirOperador`).
3. A RAM é enfeite: os bits repetem "DLK" sem mudar, e o endereço conta bits em vez de bytes (`componentes/Memoria.tsx`).
4. O fundo é uma nebulosa em blocos de 10 px, sem ligação com os Dendês.

**Resultado esperado.** Quem chega pelo WhatsApp lê uma página limpa e rápida. Quem aperta o play vê o que o Lucas sabe construir: um mundo que responde a cada toque e termina no botão do WhatsApp.

---

# Parte 1: o que você vai ver

## 1.1 A história, do topo ao WhatsApp

1. **Calmo.** Fundo azul liso, nome grande, textos, botões. A única peça em pixel é a tecla, com "dê play" ao lado.
2. **Play.** O universo vermelho aparece a partir da tecla: neurônios ao fundo, uma sinapse soltando gotas douradas e o Dendê laranja voando lá atrás com o sinal na cabeça, como no seu print.
3. **Topo.** O laranja martela a última letra do nome até ela encaixar. Tocou numa letra? Ele lança o martelo nela.
4. **Serviços.** Você pinta um quadradinho; o azul vai de elevador até a linha e bate o bloco, que desliza até a coluna. É a ordem de uma RAM de verdade: primeiro a linha, depois a coluna. A rede refaz a conta e responde.
5. **Trabalhos.** O dourado prega o quadro torto até ele ficar reto.
6. **Quem faz.** O que você pintou está gravado na memória. O rosa, de máscara, solda os 8 bits no chip certo.
7. **Perguntas.** O azul desce num balancim, como quem limpa janelas, e abre a pergunta com uma chave.
8. **Contato.** O cabo da sinapse chega ao fim da página, e o creme o encaixa em "Chamar no WhatsApp".

Imagens da maquete, feitas por cima do site, em `imagens/mundo-dos-dendes/`:

| Cena                   | Imagem                                                                        |
| ---------------------- | ----------------------------------------------------------------------------- |
| Calmo                  | [0-calmo.jpg](imagens/mundo-dos-dendes/0-calmo.jpg)                           |
| Calmo, Serviços        | [0-calmo-servicos.jpg](imagens/mundo-dos-dendes/0-calmo-servicos.jpg)         |
| Calmo, Quem faz        | [0-calmo-quem.jpg](imagens/mundo-dos-dendes/0-calmo-quem.jpg)                 |
| Calmo no celular       | [0-calmo-celular.jpg](imagens/mundo-dos-dendes/0-calmo-celular.jpg)           |
| Topo                   | [1-topo.jpg](imagens/mundo-dos-dendes/1-topo.jpg)                             |
| Rede                   | [2-rede.jpg](imagens/mundo-dos-dendes/2-rede.jpg)                             |
| Trabalhos              | [3-trabalhos.jpg](imagens/mundo-dos-dendes/3-trabalhos.jpg)                   |
| Memória                | [4-memoria.jpg](imagens/mundo-dos-dendes/4-memoria.jpg)                       |
| Perguntas              | [5-perguntas.jpg](imagens/mundo-dos-dendes/5-perguntas.jpg)                   |
| Contato                | [6-contato.jpg](imagens/mundo-dos-dendes/6-contato.jpg)                       |
| As 24 ações, folha 1   | [7-acoes-1.jpg](imagens/mundo-dos-dendes/7-acoes-1.jpg)                       |
| As 24 ações, folha 2   | [8-acoes-2.jpg](imagens/mundo-dos-dendes/8-acoes-2.jpg)                       |
| Topo no celular        | [9-topo-celular.jpg](imagens/mundo-dos-dendes/9-topo-celular.jpg)             |
| Rede no celular        | [10-rede-celular.jpg](imagens/mundo-dos-dendes/10-rede-celular.jpg)           |
| Trabalhos no celular   | [11-trabalhos-celular.jpg](imagens/mundo-dos-dendes/11-trabalhos-celular.jpg) |
| Memória no celular     | [12-memoria-celular.jpg](imagens/mundo-dos-dendes/12-memoria-celular.jpg)     |
| Perguntas no celular   | [13-perguntas-celular.jpg](imagens/mundo-dos-dendes/13-perguntas-celular.jpg) |
| Contato no celular     | [14-contato-celular.jpg](imagens/mundo-dos-dendes/14-contato-celular.jpg)     |
| Cabo no botão, celular | [15-botao-celular.jpg](imagens/mundo-dos-dendes/15-botao-celular.jpg)         |

## 1.2 O que você já decidiu

| Assunto  | Decisão                                                                                                                        |
| -------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Começo   | Sem interação, sem pixel art, sem movimento. O botão de pausa vira play                                                        |
| Tema     | O site é o planeta dos Dendês. Sem planetas 3D, cenas de lado, cidade ou árvores                                               |
| Dendê    | O desenho de sempre, sem mudar um pixel. Ganha braços, ferramentas e 24 ações: martela, vai e constrói                         |
| Quem age | Todos: os sete de hoje e o laranja que voa ao fundo                                                                            |
| Fundo    | O vermelho do seu print, com as sinapses                                                                                       |
| Lei      | Toda ação do visitante ou do site tem um Dendê que reage                                                                       |
| Memória  | Binário e hexadecimal corretos, como numa RAM de verdade, com números e letras menores: 14 px no computador e 10 px no celular |
| Tom      | Profissional: a arte serve para vender o trabalho, nunca compete com o texto                                                   |

**Escolhas minhas, fáceis de trocar:**

- **Tamanho do Dendê.** No computador, o do topo e o da rede dobram (de 26×28 para 52×56 px), para o martelo e o bloco se lerem; os outros já têm esse tamanho. No celular, todos ficam como hoje. O que voa ao fundo tem 78×84 px, como no seu print (52×56 no celular). Se preferir o topo e a rede no tamanho de hoje, é só dizer.
- **O calmo continua azul liso**, como nas imagens; o vermelho aparece com o play.
- **No calmo somem até os ícones em pixel dos botões.** Fica só a tecla.
- **Desligar volta ao calmo**, em vez de congelar a arte na tela.
- **Aparelho com "menos movimento":** abre calmo; o play mostra a arte parada, cada Dendê com a sua ferramenta e a peça já no lugar.
- **Visor da RAM:** mostra os bytes reais no lugar do holograma "DLK". O "DLK" vira os três primeiros bytes da memória.

## 1.3 A lei da reação

| O que acontece                                                                | Quem reage           | O que ele faz                                                            | O que muda na memória    |
| ----------------------------------------------------------------------------- | -------------------- | ------------------------------------------------------------------------ | ------------------------ |
| Ligar                                                                         | Laranja do topo      | Acorda, pega a marreta e prega a última letra                            | `estado`                 |
| Passar o mouse ou chegar com o Tab                                            | Os que estão na tela | Acompanham com os olhos                                                  | nada                     |
| Tocar num ponto vazio                                                         | O mais perto         | Lança o martelo até o ponto, e ele volta para a mão                      | `cliques`                |
| Tocar numa letra do nome                                                      | Laranja do topo      | Lança o martelo na letra, que pula e assenta                             | `cliques`                |
| Tocar num Dendê                                                               | Ele mesmo            | Leva susto, comemora e ergue o byte dos cliques em 8 quadradinhos        | `cliques`                |
| Item do menu, ou mudar de seção ao rolar (site)                               | Dourado do menu      | Carrega um bloco aceso e arremessa no quadradinho do item                | `secao`                  |
| Chave, saída ou cartão de serviço (mouse ou Tab), e a troca automática (site) | Azul da rede         | Regrava: desce o elevador, e cada linha de blocos entra quando ele passa | os 18 bytes do `desenho` |
| Clicar num cartão de serviço                                                  | Creme do Contato     | Carimba o assunto na mensagem                                            | `contato`                |
| "Como funciona na prática"                                                    | Azul da rede         | Puxa a corda, e as etapas descem                                         | `cliques`                |
| Acender um quadradinho                                                        | Azul da rede         | Vai até a linha e bate o bloco até a coluna                              | 1 bit                    |
| Apagar um quadradinho                                                         | Azul da rede         | Vai até a linha e puxa o bloco de volta                                  | 1 bit                    |
| Arrastar no desenho                                                           | Azul da rede         | Segue o dedo pelo elevador, e os blocos entram em sequência              | 1 bit por quadradinho    |
| Bagunçar                                                                      | Azul da rede         | Arremessa um punhado de blocos                                           | os bits sorteados        |
| Restaurar                                                                     | Azul da rede         | Varre os blocos que sobraram                                             | o desenho limpo          |
| Resposta da rede pronta (site)                                                | Azul da rede         | Comemora, e a saída vencedora acende                                     | `resumo` até `trocados`  |
| Tocar num neurônio                                                            | Azul da rede         | Joga um raio até ele                                                     | lê o bit dele            |
| Chip da RAM                                                                   | Rosa                 | Anda até o chip e ergue os 8 bits dele                                   | lê o byte                |
| Coordenadas                                                                   | Rosa                 | Ergue os bits da latitude e da longitude                                 | lê 8 bytes               |
| Linha direta                                                                  | Rosa                 | Empurra o plugue até encaixar                                            | `cliques`                |
| "Bastidores técnicos"                                                         | Rosa                 | Aperta com a chave                                                       | `estado`                 |
| Filtro, detalhes ou link de um trabalho                                       | Dourado de Trabalhos | Prega o quadro tocado; se estiver em outro, lança o martelo nele         | `filtros`, `trabalhos`   |
| Pergunta ou filtro de perguntas                                               | Azul das perguntas   | Vai de balancim até ela e gira o "+"                                     | `perguntas`, `filtros`   |
| Assunto ou formato da mensagem                                                | Creme do Contato     | Carimba a mensagem nova                                                  | `contato`                |
| Chamar no WhatsApp                                                            | O mais perto         | Arremessa o sinal no botão; a conversa abre já                           | `cliques`                |
| Qualquer outro link ou botão                                                  | O mais perto         | Lança o martelo                                                          | `cliques`                |
| 60 s sem ação (site)                                                          | Todos                | Dormem; qualquer ação acorda                                             | nada                     |

**Quem age.** O da tabela, se estiver na tela. Senão, o que estiver mais perto. Se nenhum estiver na tela, comum no celular, o laranja que voa entra pela lateral oposta ao toque, lança o martelo e vai embora em até 1,2 s. O do menu só existe a partir de 1024 px; no celular, mudar de seção faz o Dendê que chega à tela começar a obra dele.

**Quando ninguém mexe.** Cada um toca a sua obra ao entrar na tela: três voltas, depois descansa com gestos pequenos.

**Prazo.** O site responde na hora: a pergunta abre, o link segue, o quadradinho tocado acende o contorno. O Dendê começa em até 100 ms e o golpe chega em até 600 ms. Na RAM, que pede caminhada, em até 1,2 s.

**Única exceção:** ao desligar, a arte some de uma vez e ninguém reage.

## 1.4 As 24 ações

Desenhadas nas folhas `7-acoes-1.jpg` e `8-acoes-2.jpg`. Os tempos de cada pose estão no código da maquete.

| Grupo          | Ações                                                                                              | Tempos que os testes conferem                                                                             |
| -------------- | -------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Bater          | Martela a letra; lança o martelo; bate o bloco                                                     | Golpe de 540 ms, com impacto aos 255. Lançado, acerta aos 400 e volta aos 660. O bloco desliza por 190 ms |
| Montar         | Assenta o bloco; empurra; pinta; puxa a corda; lê a planta; solda; aperta; encaixa o cabo; carimba | De 0,4 a 1,9 s por volta                                                                                  |
| Levar e enviar | Carrega o sinal; arremessa; joga um raio; ergue os bits; varre                                     | O sinal voa 340 ms. Raio: 150 ms de carga e 330 de luz. Um bit a cada 70 ms, 320 ms cada                  |
| Ir             | Escala; desce no balancim; voa                                                                     | Balancim em até 600 ms. Volta do voo em 7,2 s                                                             |
| Sentir         | Comemora; limpa o suor; leva susto; dorme                                                          | 640 e 900 ms. Dorme com 60 s sem ação (hoje, 7 s)                                                         |

## 1.5 A conta da memória

**O modelo é o de um pente real.** Oito chips entregam 8 bits cada um por batida: 64 bits. Oito batidas trazem 64 bytes, uma linha de cache. **A visita inteira cabe exatamente nessa linha**, de `0x4000` a `0x403F`.

De um endereço saem três números: chip = 3 bits finais, batida = 3 bits seguintes, linha = o resto. Exemplo: `0x4015` = `0100000000` `010` `101` = linha 100, batida 2, chip 5. A ordem na tela é a da memória real: primeiro a linha, depois a coluna. O visor mostra 16 bytes por vez (2 batidas), e cada chip mostra os 2 bytes dele. Os chips contam de 0 a 7, também para leitor de tela (hoje o botão do chip 5 se chama "Chip 6").

| Endereço    | Campo        | Conteúdo                                                        |
| ----------- | ------------ | --------------------------------------------------------------- |
| `4000–4003` | `assinatura` | "DLK" e um zero                                                 |
| `4004`      | `estado`     | bit 0 ligado, bit 1 bastidores técnicos                         |
| `4005`      | `secao`      | 0 topo, 1 serviços, 2 trabalhos, 3 quem, 4 perguntas, 5 contato |
| `4006–4007` | `cliques`    | cliques do visitante, 16 bits                                   |
| `4008–400B` | `acoes`      | ações do visitante e do site, 32 bits                           |
| `400C`      | `trabalhos`  | 1 bit por trabalho com detalhes abertos                         |
| `400D`      | `filtros`    | 4 bits de Trabalhos, 4 bits de Perguntas                        |
| `400E–400F` | `perguntas`  | 9 bits, um por pergunta aberta                                  |
| `4010–4021` | `desenho`    | os 144 quadradinhos, linha por linha, 1 bit cada                |
| `4022–4029` | `resumo`     | os 16 blocos, de 0 a 9 acesos, 4 bits cada                      |
| `402A–402D` | `camada1`    | 28 neurônios, 1 bit cada: aceso ou apagado                      |
| `402E–4031` | `camada2`    | idem                                                            |
| `4032–4034` | `resposta`   | certeza de Site, Sistema e Manutenção, de 0 a 100               |
| `4035`      | `vencedora`  | 0, 1 ou 2                                                       |
| `4036`      | `trocados`   | quantos quadradinhos mudaram                                    |
| `4037`      | `contato`    | 4 bits do assunto, 4 bits do formato                            |
| `4038–403B` | `latitude`   | −26,9189 vezes 10 000, com sinal: `FFFBE47B`                    |
| `403C–403F` | `longitude`  | −49,0658 vezes 10 000, com sinal: `FFF8835E`                    |

Números de mais de um byte gravam o byte menor primeiro, como num PC. Trocar um bit é ler, fazer XOR e gravar: em "Site", pintar a linha 4, coluna 6 faz `01 XOR 40 = 41` em `0x4015`.

## 1.6 Detalhes que a revisão da maquete já acertou

Conferidos em 1280×800 e 390×844; o topo, também em 532 e 1024 px. Valem como regra na etapa entre parênteses:

- **Calmo (1).** Cada peça some com o espaço dela: esconder só o desenho deixava texto de botão fora do centro e moldura vazia nos cartões. O traço do menu começa na palavra, "WhatsApp" alinha com "Fale direto comigo", e o canto em degraus de "Quem faz" fica reto.
- **Play (1).** Menu e botão do cabeçalho guardam a largura de quando ligados, para não andar. O botão grande cresce só para a direita, quando ganha o ícone.
- **Leitura (2).** Atrás de texto solto não há estrela, que parecia pontuação, e só ficam tons escuros, com transição de 6 células. Onde há moldura, nada muda.
- **Dendê que voa (3).** Fica em espaço vazio: no topo, entre o nome e a sinapse; em Trabalhos, acima dos quadros; em Perguntas, na margem esquerda; no Contato, entre o formulário e a sinapse. Nas outras seções, passa por trás das molduras. Em tela estreita, o lugar é o vão entre LUCAS e a borda direita, e ele sai de cena enquanto o balão está aberto.
- **Sinapse no celular (3).** No topo, ela pende acima da tecla e as gotas caem no play. No Contato, pende do fim de Perguntas, o receptor fica à direita do título, e o cabo desce pela margem direita, a 11 px da borda, até o botão, que não sai do lugar.
- **Números da memória (5).** Pares centrados no chip, com 5×7 células de 2 px no computador e 3×5 no celular.
- **Topo (4).** Ele fica sobre o último N de DICKMANN e bate a 83% da largura da letra, onde ela é cheia. No celular, sobre LUCAS, bate no S. Para acertar outra letra, lança o martelo: nunca anda por cima do nome. O balão vai junto com ele.
- **Menu (8).** O dourado anda só entre a marca e o primeiro item. A 1024 px o vão é curto, e com um percurso fixo ele passava por cima de "Serviços".
- **Rede (7).** A prateleira e a linha tracejada de hoje saem. O bloco tem exatamente o tamanho de um quadradinho.
- **Trabalhos (8).** No computador ele prega o segundo quadro, porque na frente das gotas douradas não se lia; no celular, o primeiro.
- **Memória (8).** Os 8 bits descem pelo vão entre os números, sem passar por cima deles. O valor muda no instante em que pousa o bit que trocou, e a legenda diz "recebendo" até o oitavo pousar.
- **Perguntas (8).** A chave é grande (13×15), porque a pequena não se lia. No celular, o balancim cabe entre 6 e 32 px da borda.

---

# Parte 2: execução

## 2.1 Regras que valem em toda etapa

- Cor só em `app/tokens.css` (G26); canvas lê com `lerPaletaPixel`. Sem WebGL, biblioteca nova, servidor ou `eval`.
- O texto de `main` é o mesmo nos quatro modos: calmo, ligado, menos movimento e sem JavaScript (X3). O que a arte escreve sai por canvas ou `content: attr(...)`.
- Hover e foco dão no mesmo estado (X2). Nada de `preventDefault` em `wheel` ou `touchmove` (G15). O quadriculado de pintar continua com `touch-action: none`, só nele.
- Um tamanho de pixel por camada, sempre inteiro. Mundo e Dendê que voa: 3 px (2 px abaixo de 768). Dendês, ferramentas e efeitos deles: 2 px (1 px abaixo de 768); o do menu, 1 px sempre. Visor da RAM: 2 px.
- Um relógio só (`componentes/pixel/relogio.ts`): 66 ms agindo, 132 ms parado, até 40 `rAF` em 2 s.
- Quadro de até 8 ms com CPU 4× mais lenta. A maquete, sem otimizar, leva 6,6 ms no fundo e até 1 ms por cena, num PC. Depois do play, nenhuma tarefa acima de 50 ms: trabalho pesado sai em fatias de até 12 ms.
- Medir a página (`getBoundingClientRect`, `offsetTop`) só ao montar, ao redimensionar e quando uma seção muda de altura, nunca por quadro.
- Peso no celular: calmo até 320 kB e nenhum script de arte antes do play (hoje são 368 kB, 87 kB deles de arte). Ligado, os limites atuais do G10.
- Clarão com mais de 21 824 px² (o limite da WCAG 2.3.1) espera pelo menos 334 ms do anterior. Martelada, solda e faísca ficam abaixo dessa área.
- Arte parada nunca cobre texto nem botão, em nenhuma largura de 320 a 1920 px: posição sai da medida das peças da página, nunca de número fixo. Só martelo, bloco, raio e bits em voo podem cruzar por cima, por até meio segundo e sem receber clique.
- Sequência automática sempre termina: três voltas por entrada na tela. Com 60 s sem ação, todos dormem e as gotas param: 0 `rAF` até a próxima ação.
- A 404 e a tela de erro ficam como estão: não têm play.
- Código segundo `.claude/rules/`; componente até 300 linhas; sem `as any`, `@ts-ignore` ou `!`; comentário só com motivo que o código não mostra.
- O telefone nunca entra em plano, teste, captura ou commit.
- Regra que muda leva `docs/especificacao.md`, o teste e `.claude/skills/verificar/reference.md` no mesmo commit.
- Critérios novos na §5 da especificação, cada um na etapa que o prova: **X10** toda ação tem um Dendê (6 e 7), **X11** nada sai do lugar (4, 7 e 8), **X12** começa calmo (1), **X13** a conta é de verdade (5), **X14** texto legível sobre o mundo (2), **X15** o desenho do Dendê não muda (4).
- Componente trocado leva junto a reserva dele (`PousoReservado` e as outras) e a lista `LUGARES_DAS_CAMADAS` do X9.

## 2.2 Como cada etapa roda

Para abrir uma etapa, cole numa sessão nova: `Leia docs/planos/2026-12-27-mundo-dos-dendes.md e execute a etapa N, seguindo a seção 2.2.`

1. **Começar conferindo.** Branch nova a partir de `develop`, `pnpm install --frozen-lockfile`, `pnpm build` e os testes de hoje. Se algo já falha, parar e avisar.
2. **Teste primeiro.** Escrever os testes da etapa e ver cada um falhar pelo motivo certo. Depois o código, em commits pequenos.
3. **Olhar.** Captura em 390×844 e 1280×800, com zoom, ao lado da imagem da maquete, e uma passada em 320, 532, 768, 1024 e 1920 px. Conferir: um tamanho de pixel por camada; luz de cima à esquerda; contorno de 1 px; a ferramenta encosta no ponto certo; nada cobre texto; a silhueta se lê em 1×; o conjunto parece trabalho profissional, não brinquedo. Corrigir até passar.
4. **Provar.** `/verificar` completo. Os testes rodam em três partes ao mesmo tempo, cada uma no seu terminal:

   ```powershell
   pnpm verificar:testes tests/pixel.spec.ts tests/rede.spec.ts tests/memoria.spec.ts --output verificacao/t1
   ```

   ```powershell
   $env:PORTA='3101'; pnpm verificar:testes tests/site.spec.ts --shard=1/2 --output verificacao/t2
   ```

   ```powershell
   $env:PORTA='3102'; pnpm verificar:testes tests/site.spec.ts --shard=2/2 --output verificacao/t3
   ```

5. **Segunda leitura.** Um subagente sem este histórico recebe o diff e o texto da etapa e aponta só falhas de correção ou requisito que faltou.
6. **Fechar.** Preencher a linha da etapa em "Andamento", commitar, entregar ao Lucas a lista de commits, o título e a descrição do PR. Push só se ele pedir.

**Quem aprova:** o Lucas, no preview do PR, no próprio celular. A etapa seguinte só começa com a anterior em `develop`. Nenhuma roda em paralelo: todas mexem em `tests/site.spec.ts` e `docs/especificacao.md`.

**O que para qualquer etapa:** um limite de teste teria de ser afrouxado; é preciso mexer fora dos arquivos listados; a imagem não chega perto da maquete depois de três tentativas. Nesses casos, parar, mostrar e perguntar. Se o plano se mostrar errado, corrigir o plano antes do código.

## 2.3 Ordem

O fundo vem logo depois do calmo: é o que o Lucas já aprovou e a parte mais pesada, então o risco aparece cedo. No fim da etapa 4, a primeira tela está pronta.

| Etapa | Entrega                                | Branch                         | Depende de                               |
| ----- | -------------------------------------- | ------------------------------ | ---------------------------------------- |
| 0     | Plano e maquete guardados              | `docs/plano-mundo-dos-dendes`  | aprovação                                |
| 1     | Começo calmo e play                    | `feat/comeco-calmo`            | `feat/imagens-dos-projetos` em `develop` |
| 2     | O fundo vermelho                       | `feat/fundo-vermelho`          | 1                                        |
| 3     | A sinapse, o Dendê que voa e a entrada | `feat/sinapse-e-voo`           | 2                                        |
| 4     | Braços, ferramentas e o topo           | `feat/dende-martela-o-nome`    | 1                                        |
| 5     | Memória de verdade                     | `feat/memoria-real`            | 1                                        |
| 6     | A lei: toda ação tem um Dendê          | `feat/lei-da-reacao`           | 3, 4 e 5                                 |
| 7     | O azul constrói a rede                 | `feat/dende-constroi-a-rede`   | 6                                        |
| 8     | As obras das outras seções             | `feat/obras-das-secoes`        | 6                                        |
| 9     | Gestos e vida própria                  | `feat/vida-dos-dendes`         | 7 e 8                                    |
| 10    | Fechamento                             | `chore/fecha-mundo-dos-dendes` | todas                                    |

## Etapa 0: guardar o plano

Feita em 27/12: este plano, as 19 imagens e o código da maquete, em `imagens/mundo-dos-dendes/codigo.txt`. O código é referência de desenho e de tempos; não roda sozinho, porque usa módulos do site publicado naquele dia.

**Mapa do código da maquete**, para as próximas etapas:

| O que                        | Onde                                                                                                                                        |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Neurônio, céu, cabo, sinapse | `N2.neuronio`, `MUNDO2`, `LONGE`, `FIO`, `SINAPSE4`                                                                                         |
| Cores do fundo, leitura, voo | primeira peça de `obra`: `RT`, `leitura`, `O.zona`, `O.voo`, `celular`                                                                      |
| Braços, ferramentas, faíscas | `O.BRACO`, `O.F`, `O.FERR`, `O.ESTALO`, `O.FAISCAS`                                                                                         |
| As 24 ações                  | `O.A` (`A.martelar`, `A.tacar`, `A.soldar`, `A.chave` e as demais)                                                                          |
| Peças de obra                | `O.PRANCHA`, `O.CORDA`, `O.ROLDANA`, `O.MASTRO`                                                                                             |
| Cenas                        | `cena('topo')`, `cena('menu')`, `cena('rede')`, `cena('trabalhos')`, `cena('perguntas')`, `cena('contato')`, `cena('visor')`, `cena('ram')` |
| Estilo do calmo              | `lab-calmo2`                                                                                                                                |
| **Recusado, não usar**       | `DENDE3D` e o mundo azul                                                                                                                    |

## Etapa 1: começo calmo e play

**Pronto quando:** em 390×844 e 1440×900 a página abre calma, igual às quatro imagens `0-calmo`; o play liga a arte de hoje; o segundo clique desliga; nada da arte baixa antes do play.

**Mexe em:**

- `componentes/Pagina.tsx`: `const [ligado, setLigado] = useState(false)`, `const arte = pronto && ligado`, `const movimento = arte && !reduzido`. No invólucro, `data-modo="calmo" | "ligado"`, e `data-motion="normal"` só com `movimento`; no calmo fica `"reduzido"`, que já para tudo no CSS. Saem `pausadoManual`, `OrigemPausa` e `data-pausado`.
- `componentes/TeclaPausa.tsx` vira `TeclaLigar.tsx` e `app/estilos/tecla-pausa.css` vira `tecla-ligar.css` (`git mv`; o import fica em `app/layout.tsx`): `TeclaLigar({ ligado, menosMovimento, aoAlternar, aoAproximar })`, `data-testid="ligar-animacoes"`, nome acessível `HERO_LIGAR = 'Ligar animações'`, convite "dê play" por `content: attr(data-convite)`. `aoAproximar` (hover, foco ou toque) já começa a baixar os scripts da primeira tela. O cadeado sai; o balão "Seu aparelho pede menos movimento" aparece quando ligado e parado.
- **Atenção na tecla:** `aria-pressed="true"` hoje quer dizer parada e passa a querer dizer ligada. Trocar os seletores do CSS (o bloco principal e o de "menos movimento") para o desenho de play aparecer com a tecla solta.
- `Hero`, `Servicos`, `Trabalhos`, `Sobre`, `Perguntas`, `Contato` e `Cabecalho`: prop `arte`. Dendês, `Rede`, `Operador`, `TrilhosEscadaJaco`, `Memoria`, `FendaPrisma`, `Trechos` e o fio de progresso só montam com ela. Quase todas já têm uma reserva do mesmo tamanho (`RedeReservada`, `PousoReservado` e as outras), que segura o lugar enquanto o script não chega ou se ele falhar. Ao ligar, as reservas entram todas de uma vez e as camadas montam em ordem: a seção que está na tela, depois as outras, uma por vez, em tempo ocioso, com o `setTimeout` que `Fundo.tsx` já usa onde não há `requestIdleCallback` (Safari).
- `PixelSprite`, `PixelSpriteAnimado` e `DitherDivider`: atributo `data-arte=""`, também na caixa que só existe para o desenho (`.sinapse-wa-icone`, `.sinapse-servico-topo`, `.sinapse-cabecalho-whatsapp-led` e as demais de `lab-calmo2`). `app/estilos/calmo.css` (novo): `[data-modo="calmo"] [data-arte]:not(.sinapse-tecla *) { display: none }`, porque o ícone da tecla também é um `PixelSprite`; e fundos lisos (`--color-sinapse-fundo`; no Contato, `--color-sinapse-marrom`). O divisor vira espaço vazio da mesma altura. No menu, o espaço do desenho fica (`visibility: hidden`).
- Rede no calmo: legenda, chaves, "Bagunçar" e frase de estado ficam; o palco não monta. Clicar numa chave ou em "Bagunçar" liga o site e executa a escolha (o estado `acao` de `Servicos` já espera a `Rede` montar). Passar o mouse nos cartões, no calmo, não mexe na demonstração. A frase padrão fala em desenhar, o que no calmo não existe; passa a valer nos dois modos: `REDE_TELEMETRIA_PADRAO = 'Toque num serviço: a rede tenta reconhecer o desenho dele.'` (o convite para desenhar aparece sobre o quadriculado, por `attr()`).
- Hover e foco no calmo: só cor e contorno. Todo efeito em pixel do hover passa a depender de `[data-modo="ligado"]`, em `pagina.css`, `pixel-ui.css`, `rede.css` e `quem-faz.css`.
- `Carregamento`: sai da carga. A cortina de 380 ms vira a passagem do play até a etapa 3, e "Rever abertura" liga o site se ele estiver calmo. Apagar `componentes/Mascote.tsx` e, com ele, `BootFallback` em `BlocosServidor.tsx` e `fallbackBoot` em `app/page.tsx` e `Pagina.tsx`.
- `scripts/screenshots.ts` e `perf-quadros.ts` (os dois modos), `lib/texto.ts`, especificação (§2, §4, §5, §7) e as três regras que ainda falam em pausa: `CLAUDE.md`, `.claude/rules/interface.md` e `.claude/rules/testes.md`.

**Testes primeiro** (`tests/site.spec.ts`; a ajuda fica em `tests/comum.ts`):

```ts
export async function ligar(page: Page): Promise<void> {
  await page.getByTestId('ligar-animacoes').click()
  await page.locator('[data-modo="ligado"]').waitFor({ state: 'attached' })
  await esperarEntrada(page)
}
```

- `X12: abre calma`: `data-modo="calmo"`, 0 `canvas` e 0 `[data-arte]` visíveis fora da tecla, 0 animações com `playState === 'running'` depois da entrada do nome, duas capturas com 3 s de intervalo idênticas, nenhum script pedido além dos que o HTML lista.
- `X12: o play liga por clique, Enter e Espaço`: `data-modo="ligado"` em até 100 ms, primeiro canvas pintado em até 1200 ms, `aria-pressed="true"`, e o desenho da tecla é o de play solta e o de pausa ligada.
- `X12: desligar volta ao calmo no quadro seguinte`: 0 canvas, 0 animações rodando, 0 `rAF` em 2 s.
- `X12: menos movimento`: abre calma; ligada, todos os Dendês aparecem parados e duas capturas diferem menos de 0,5% (o G7 de hoje).
- `X12: a chave da rede liga o site`: no calmo, clicar em "Sistema" dá `data-vencedora="sistema"` em até 5 s.
- `X12: play e desliga dez vezes seguidas`: termina no estado do último clique, com 0 `pageerror`.
- `G10` em dois modos: calmo até 320 000 B; ligado nos limites atuais. `X3` nos quatro modos.

Dos testes atuais, chamam `ligar(page)` os que olham a arte: X5, X7 (placa e RAM), X9, as "Fases" 2 a 7, Zero Mixels, orçamento de `rAF` e os 5 de `pixel.spec.ts` que abrem a página. Onde X7 e `pixel.spec.ts` testam "pausa manual", o caso vira "desligado: 0 canvas". Os contextos da 404 e sem JavaScript não têm play e ficam como estão. X1, X2, X3 e X8 rodam nos dois modos; no X8, palco da rede e balão só são medidos com o site ligado. O X4 é reescrito para a regra nova.

**Para se:** o LCP deixar de ser o `h1`, ou o texto de `main` mudar entre os modos.

## Etapa 2: o fundo vermelho

**Pronto quando:** ligado, o fundo de toda a página é o vermelho da maquete (ainda sem a sinapse), e todo texto continua fácil de ler.

**Mexe em:** `componentes/mundo/` (nova): `neuronio.ts` (gera), `ceu.ts`, `camadas.ts` (prepara em fatias), `leitura.ts`; `componentes/Mundo.tsx` no lugar de `Fundo.tsx`; `pagina.css`; `scripts/perf-quadros.ts`. Saem `pixel/nebulosa.ts` e, em `pixel/passagens.ts`, `gerarChuvaSinapsesSecao`; os testes deles em `pixel.spec.ts` dão lugar aos do mundo. O canvas mantém a classe `sinapse-fundo`, que os testes já procuram.

- **Cores.** Só os tokens `marrom`, `ferrugem`, `brasa` e `acento`, misturados com `misturarRgb`: 10 tons para os neurônios e 8 para o céu. Com o site ligado, o invólucro fica em `marrom`, e `#quem` e `#contato` ficam transparentes.
- **Gerar.** `gerarNeuronio(semente: number): Neuronio` é determinístico: corpo de 8 esferas (raio 6,5 a 2,6), tronco de 58 a 92 px que afina de 2,4 a 1,1, tufo de 4 a 6 ramos, 6 a 8 ramos na base, ângulo entre ramos de 0,32 a 0,94 rad, filho com 0,72 a 0,92 do raio do pai. São sete: sementes 63, 72, 78, 80, 71, 65 e 76, nas posições de `LONGE`, com o x proporcional à largura.
- **Preparar.** Céu e neurônios viram 8 canvas fora da tela, uma vez, em fatias de até 12 ms. São 127 ms de trabalho num PC, quase tudo do céu.
- **Rolar.** Só `drawImage` em posições inteiras: o céu anda 0,06 do que a página rola, e cada neurônio de 0,40 a 0,46, conforme a distância; quem sai por cima volta por baixo. Parado, 0 redesenho.
- **Ler.** Cada camada tem também uma versão escura, sem estrelas e com os tons limitados ao quarto. Texto sem fundo próprio leva `data-solto=""`; atrás dele, um recorte (`Path2D`) com borda Bayer de 6 células mostra a escura.
- **Celular.** O canvas tem a altura de `100lvh`: a barra do navegador que some ao rolar não refaz as camadas.

**Testes primeiro:**

- Puros: mesma semente, mesmos pontos; tudo finito; raio entre 0,3 e 6,5; a distância até o corpo cresce da base para a ponta em cada ramo; na versão escura, 0 estrelas e nenhum tom acima do quarto.
- `X14: texto legível sobre o mundo`: em 390 e 1440, a cada 200 px de rolagem pela página inteira, acha todo texto sem fundo próprio (pela árvore da página, não por `data-solto`, para um esquecido falhar) e lê os pixels do canvas atrás dele; razão com a cor do texto de pelo menos 4,5 (3 a partir de 24 px), no percentil 98 de brilho.
- `perf-quadros` passa a medir ms por quadro, envolvendo `requestAnimationFrame` com `addInitScript`: rolando do topo ao fim com CPU 4×, mediana de até 8 ms.
- Tela girada ou redimensionada com o site ligado: o fundo cobre tudo, sem erro e sem canvas sobrando.
- `Zero Mixels` e orçamento de `rAF` atuais.

**Para se:** o X14 só passar apagando o fundo da cena.

## Etapa 3: a sinapse, o Dendê que voa e a entrada

**Pronto quando:** o topo ligado é `1-topo.jpg` sem o martelo; o mundo nasce da tecla; o cabo termina no botão do Contato, como em `6-contato.jpg` e `15-botao-celular.jpg`.

**Mexe em:** `componentes/mundo/sinapse.ts`, `cabo.ts`, `voador.ts` e `entrada.ts` (novos), `Mundo.tsx`, `Contato.tsx`, `Hero.tsx`. Saem `pixel/cortina.ts` e `Carregamento.tsx`, com os testes da cortina em `pixel.spec.ts` e o trecho do teste de cabeçalho e rodapé que a espera.

- **Sinapse.** Terminal azul com vesículas, receptor laranja e cabo são desenhados uma vez. Vivos, a 66 ms, só as gotas (58; no celular, 14 no topo e 24 no Contato), os pulsos do cabo (uma volta em 2300 ms) e o voador. A leitura da etapa 2 vale também para eles: atrás de texto solto, a sinapse escurece e as gotas não aparecem.
- **Lugar.** A partir de 900 px, fixa à direita da tela; no fim da página, sobe junto com o botão para o cabo terminar nele. Abaixo disso, só no topo e no Contato (seção 1.6).
- **Cabo.** `calcularCabo(ancoras, largura)` é puro.
- **O que voa.** O desenho de sempre em células do mundo, com a bola dourada sobre a copa e um jato de faíscas. `rotaDoVoador(tMs, zona)` é pura: um oito a cada 7,2 s, dentro da zona livre da seção.
- **Entrada, 1150 ms.** Um anel sai da tecla e revela o mundo; o terminal solta as primeiras gotas; o voador chega. Vale também para "Rever abertura". Com menos movimento, o mundo aparece pronto. No fim, o invólucro ganha `data-entrada="fim"`, que `ligar()` passa a esperar nos testes.

**Testes primeiro:** o cabo não cruza texto nem botão em 320, 360, 390, 430, 768, 1024, 1280, 1440 e 1920 px e termina a até 2 px da borda do botão; em 40 instantes da volta, no topo, em Trabalhos, em Perguntas e no Contato, o voador não encosta em texto, moldura, botão nem balão, em 320, 390, 532, 768, 1024, 1280 e 1920 px; nas outras seções, o canvas dele fica atrás das molduras; entrada em até 1200 ms, sem tarefa acima de 50 ms; `X8` e `X14` continuam.

**Para se:** não houver zona livre para o voador ou para o cabo em alguma largura.

## Etapa 4: braços, ferramentas e o topo

**Pronto quando:** o laranja constrói o nome como em `1-topo.jpg` e `9-topo-celular.jpg`, e tocar numa letra faz o martelo ir até ela e voltar. Com isso, a primeira tela está pronta.

**Mexe em:**

- `componentes/mascote/dende.ts`: só as opções `semBracoD` e `semBracoE`, que pulam o braço de repouso como a pose `polir` já faz. O resto do desenho não muda.
- Novos e puros, em `componentes/mascote/`: `cores.ts` (as cores de cada um, hoje repetidas nos componentes), `bracos.ts`, `ferramentas.ts` (9 desenhos em texto; nenhum pode conter `#`, que o G26 lê como cor), `acoes-obra.ts` e `acoes-vida.ts` (as 24 ações), `obras/topo.ts`.
- `ObraDende.tsx` (novo): o canvas de uma obra, preso à própria seção, com `aria-hidden` e sem receber clique. Mede âncoras com `offsetLeft` e `offsetTop`, que a revelação das seções e a inclinação de um quadro não alteram; mede de novo quando a seção muda de altura e quando a fonte chega. Desenha num `QuadroDual` e envia só a área mexida.
- `BotaoDende.tsx` (novo): um botão transparente de pelo menos 44 px sobre cada Dendê de seção e o do menu, com nome acessível, no lugar dos botões que hoje ficam dentro de cada componente. É por ele que se toca e se chega com o Tab. O que voa é fundo: responde ao toque, sem parada de Tab.
- Os seletores que os testes já usam continuam: `.sinapse-pouso`, `.sinapse-pouso-btn`, `.sinapse-balao`, e o canvas da obra leva `sinapse-mascote` e `data-mascote` (X4 e o teste do balão em `site.spec.ts`).
- `Hero.tsx` e `Decodificar.tsx`: cada letra do nome num `<span>`, no HTML do servidor, sem mudar o texto. Só a letra batida vira `inline-block`, com margem que devolve o espaço entre letras. O clique troca a decodificação pelo martelo; no mouse e no foco, ela continua. Pelo teclado, o alvo é a letra do meio da palavra. Sai `PousoDende.tsx`; o balão vai para o lugar novo.
- `scripts/folha-contato.ts`: passa a mostrar as 24 ações, para comparar com `7-acoes-1.jpg` e `8-acoes-2.jpg`.

```ts
export type Ato = 'martelar' | 'lancar' | 'bater' /* e as outras 21 */
export type ContextoAto = { readonly x: number; readonly y: number; readonly tMs: number; readonly espelhado: boolean }
export const ATOS: Readonly<
  Record<Ato, { readonly duracaoMs: number; readonly impactoMs?: number; readonly desenhar: DesenharAto }>
>
```

**Testes primeiro:**

- `X15: o desenho do Dendê não muda`: **antes de tocar em `dende.ts`**, gravar a impressão digital do quadro nas sete cores e nos sete estados; ela tem de ser a mesma no fim desta etapa e de todas as seguintes.
- Puros, em `pixel.spec.ts`: mesma ação e mesmo instante, mesmo desenho; nada sai da caixa de 150×120; no instante do impacto, a ponta da ferramenta está a até 1 px do alvo; todo braço começa no ombro e termina na mão.
- `X11: ligar não move o nome`: cada letra fica a até 0,5 px de onde estava no calmo, em 320, 390, 768, 1280 e 1440 px.
- `X11: o martelo só mexe na letra tocada`: em 390 e 1440, clicar em cada uma das 18 letras faz só ela pular, em até 450 ms, e todas terminam no lugar.
- `X8`, balão: abaixo de 768 px, o critério de hoje; a partir daí, ele não encosta em letra, tecla nem cabeçalho.

**Para se:** alguma ação só couber mudando o desenho do Dendê.

## Etapa 5: memória de verdade

**Pronto quando:** os 64 bytes seguem a seção 1.5, a rede grava neles, e o visor, os chips e o endereço mostram o que está gravado, com os números do tamanho de `4-memoria.jpg` e `12-memoria-celular.jpg`.

**Mexe em:** `componentes/memoria/` (nova pasta, lógica pura), `componentes/Memoria.tsx` (417 linhas; termina abaixo de 300, sem `BITS_POR_CHIP`, `PAR_LETRAS_CHIP` e rajadas de enfeite), `componentes/memoria/VisorRam.tsx` (no lugar de `HologramaRam.tsx` e `holograma.ts`), `Rede.tsx` (grava), `Sobre.tsx`, `quem-faz.css`, `tests/memoria.spec.ts` (novo). Nos testes: X7, a lista `LUGARES_DAS_CAMADAS` do X9, o teste "Quem faz: holograma RAM 120×27" e os do holograma em `pixel.spec.ts`.

**Interfaces:**

```ts
// mapa.ts
export const BASE = 0x4000
export const MAPA: Readonly<Record<CampoMemoria, readonly [inicio: number, bytes: number]>>
export function decodificar(endereco: number): Endereco // { hex, binario, linha, batida, chip }; fora da faixa: RangeError
export function enderecoDoPixel(lin: number, col: number): { readonly endereco: number; readonly mascara: number }
// codificar.ts
export function codificarRede(r: ResultadoPassada): Uint8Array // 39 bytes, de 0x4010 a 0x4036
export function codificarI32(valor: number): Uint8Array
// memoria.ts
export type Escrita = {
  readonly endereco: number
  readonly antes: number
  readonly mascara: number
  readonly depois: number
}
export function criarMemoria(): Memoria // ler, lerCampo, escrever(campo, bytes), trocarBit(endereco, mascara), assinar
// visita.ts
export const memoriaDaVisita: Memoria
```

**Testes primeiro.** Valores calculados com o modelo real da rede (`componentes/rede/modelo.ts`) e o limiar que o painel já usa (`LIMIAR_ATIVACAO_CONTA`, 0,14):

```ts
const NASCIMENTO = `
44 4C 4B 00 00 00 00 00 00 00 00 00 00 00 00 00
FF FA 81 FF F8 01 BF D8 01 BD D8 01 B9 DB 9D 80
1F FF 87 67 43 34 55 45 65 56 25 A8 2C D0 D9 CE
A6 50 62 01 01 00 00 00 7B E4 FB FF 5E 83 F8 FF`
```

- `X13: a memória nasce com estes 64 bytes`.
- `X13: pintar linha 4, coluna 6 em Site`: `trocarBit(0x4015, 0x40)` devolve `{ antes: 0x01, mascara: 0x40, depois: 0x41 }`; repetir volta a `0x01`. Depois da passada, `0x4024` vai de `43` a `44`, `0x4036` de `00` a `01`, e o resto do bloco não muda.
- `X13: os outros serviços`, de `0x4010` a `0x4036`:
  - Sistema: `00 30 03 01 B0 1B 0D B0 DB 6D B6 DB 6D B0 00 FF F0 00 00 26 04 66 66 66 33 33 25 0C 2E D0 C8 C2 82 50 01 61 01 01 00`
  - Manutenção: `00 90 09 00 F0 1C 03 80 70 0E 01 C0 38 07 00 E0 0C 00 00 35 01 71 17 10 71 00 2D 80 26 D0 C0 C2 82 50 01 01 61 02 00`
- `X13: decodificar`: `0x4015` dá linha `0x100`, batida 2, chip 5; `0x403F` dá batida 7, chip 7; `0x3FFF`, `0x4040`, `NaN` e `1.5` lançam `RangeError`.
- `X13: contagem`: bits acesos de `camada1` e `camada2` = 12 e 16 em Site, iguais a `ativosPorCamada`.
- `X13: da rede à placa` (página, 390 e 1440): pintar a linha 4, coluna 6 e rolar até a RAM mostra `0x4015`, "chip 5 recebeu 41" e as 8 primeiras células do chip 5 em `01000001`.
- `X13: o visor`: números de 14 px de altura a partir de 768 px e 10 px abaixo; cada par centrado no seu chip, com folga de até 1 px; visor e endereço cabem na placa de 320 a 1440 px.
- `X7`: clicar no chip 5 lê o byte dele na janela mostrada; o segundo clique lê a outra batida; o terceiro passa à janela seguinte. Os botões se chamam "Chip 0" a "Chip 7".

**Para se:** algum número da tela não bater com a conta feita à mão.

## Etapa 6: a lei

**Pronto quando:** toda ação da página, no computador e no celular, tem um Dendê que reage no prazo.

**Mexe em:**

- `componentes/mascote/Voos.tsx` (novo): martelo, bloco e raio que vão longe ganham um canvas do tamanho do trajeto, preso à página e na escala de quem lançou. Rolar no meio do voo não desalinha nada. No máximo três ao mesmo tempo.
- `lei.ts` (puro): a tabela da seção 1.3, com o TypeScript recusando ação sem regra. `agir.ts`: grava na memória, escolhe quem reage e publica. Um ouvinte de `click` só, no invólucro (`Pagina.tsx`), lê `data-acao` do elemento; clique em ponto vazio vira `ponto` (nenhum componente barra o clique hoje, e isso continua proibido). Teclado entra de graça: Enter e Espaço geram `click`. O que não nasce de clique chama `agir` direto: mouse e Tab no cartão de serviço, troca automática, resposta da rede e mudança de seção.
- A rede é um canvas, e um toque nela não pode virar ponto vazio: canvas e quadriculado levam `data-acao="rede"`, que o ouvinte ignora, e é a `Rede` que chama `agir` com o que aconteceu (acender, apagar, arrastar, saída ou neurônio).
- `data-acao` em todo elemento interativo: "Pular para o conteúdo" (`Pagina.tsx`), `BotaoWhatsApp`, `Cabecalho`, `Hero`, `Servicos`, `Trabalhos`, `Sobre`, `LinhaDireta`, `Memoria`, `Perguntas`, `Contato`, `LinkAtivo`, `TeclaLigar` e os Dendês.
- `rede.ts` (dos mascotes): entram `'operador'` e `'voador'` em `IdDende`. `ponteiro.ts`: o olhar, que já segue o mouse, passa a seguir também o elemento em foco.
- No invólucro, para os testes: `data-reacoes` (contador), `data-quem`, `data-ato`, `data-alvo` ("x,y" na tela) e `data-golpe`, o número da última reação cujo impacto foi desenhado. Quem escreve `data-golpe` é a obra ou o voo, no quadro do impacto: assim o teste prova o golpe, e não só o contador.
- `CLAUDE.md` e `.claude/rules/interface.md`: "Toda ação tem um Dendê: elemento interativo leva `data-acao`, com regra em `componentes/mascote/lei.ts` (X10)".

```ts
export type Executor = IdDende | 'mais-perto' | 'ele-mesmo'
export type Regra = { readonly quem: Executor; readonly ato: Ato }
export const LEI = {/* uma linha por ação */} as const satisfies { readonly [T in Acao['tipo']]: Regra }
export function lerAcao(texto: string): Acao | null
export type Reacao = {
  readonly seq: number
  readonly acao: Acao
  readonly quem: IdDende
  readonly ato: Ato
  readonly escritas: readonly Escrita[]
}
export function agir(acao: Acao, alvo: Ponto): Reacao
```

**O que ainda não existe nesta etapa:** os braços do azul da rede entram na 7 e os das outras seções na 8. Até lá, eles reagem com o olhar e o aceno que já têm, e o martelo sai deles por `Voos.tsx`.

**Testes primeiro:**

- `X10: nenhum elemento interativo sem lei`: em 390 e 1440, todo `a`, `button` e `summary` da página tem `data-acao` que `lerAcao` aceita.
- `X10: cada um deles reage`: rola até o elemento, espera a rolagem assentar, aciona pelo teclado (links externos bloqueados no teste) e exige, em até 600 ms (na RAM, 1,2 s), `data-reacoes` maior, `data-quem` com um Dendê que está na tela, `data-ato` igual ao da tabela e `data-golpe` com o número dessa reação. A tecla de desligar fica de fora.
- `X10: ponto vazio`: em cada seção, clicar fora de qualquer elemento interativo lança o martelo do Dendê visível mais perto, com `data-alvo` a até 2 px do clique.
- `X10: a memória muda como a lei diz` (puro, com `criarMemoria()`): para cada tipo de ação, os bytes que mudam são só os da tabela, mais `cliques` e `acoes`.
- `X10: ninguém à vista`: em 390, com o texto de Quem faz no meio da tela, tocar num ponto vazio traz o voador pela borda, e ele some em até 1,2 s.
- `X10: o link do WhatsApp abre na hora`: a navegação sai na mesma tarefa do clique.

**Para se:** a reação atrasar um link, um botão ou a rolagem.

## Etapa 7: o azul constrói a rede

**Pronto quando:** pintar, apagar, arrastar, Bagunçar, Restaurar, escolher serviço, tocar numa saída ou num neurônio fazem o azul agir no ponto certo, e o painel mostra a soma real, como em `2-rede.jpg` e `10-rede-celular.jpg`.

**Mexe em:** `Rede.tsx` (803 linhas: o motor sai para `componentes/rede/motor.ts`), `mascote/obras/rede.ts` (novo: mastro, plataforma, pilha de blocos e o azul), `componentes/memoria/PainelConta.tsx` (novo), `Servicos.tsx`, `rede.css`. Saem `Operador.tsx` e `rede/atuacao.ts`, com os testes que os importam em `pixel.spec.ts` e o trecho de `scripts/folha-contato.ts`. Em `rede/geometria.ts`, `calcularPistaOperador` vira `calcularPostoDende`; a prateleira que `rede/base.ts` desenha com ela sai, e `rede.spec.ts` confere o posto novo. O X9 acha o script do azul por `data-rapido`; passa a achar por um atributo que só a obra da rede escreve. O canvas novo mantém `sinapse-operador-canvas` e `data-mascote`, que o teste da Fase 4 em `site.spec.ts` procura.

- **Um toque.** O contorno do quadradinho acende na hora. O elevador chega à linha em 240 ms com a marreta já no alto, bate aos 410 e o bloco encaixa aos 600.
- **Regravação.** 1560 ms, uma linha a cada 130 ms, de cima para baixo.
- **Prazo do motor.** Ele espera o golpe por até `PRAZO_GOLPE_MS = 650` (na regravação, `1700`); se não vier (script falhou, aba em segundo plano), segue sozinho. É o que mantém o X9.
- **Arrastar.** Os quadradinhos acendem e são gravados todos na hora; o azul segue a linha do dedo e bate sem parar.
- **Ação nova no meio de outra.** Ele termina o golpe em curso e vai direto para a mais recente; os blocos que ficaram para trás encaixam sozinhos.
- **"Restaurar" fica sempre no lugar**, apagado (`aria-disabled`) até haver o que restaurar. Hoje ele aparece e empurra "Bagunçar". Entra no texto de `main` igual nos quatro modos; o teste que espera 0 botões antes de pintar e depois de restaurar passa a esperar `aria-disabled="true"`.
- **Painel da conta.** Endereço, antes, troca e gravado, por `attr()`. Com bits a partir de 1100 px; só hexadecimal de 480 a 1099; no celular, uma linha embaixo da frase de estado: `0x4015: 01 vira 41` (não está na imagem).

**Testes primeiro:**

- `X10 (rede)`: 3 chaves, 3 saídas, mouse e Tab nos 3 cartões, acender, apagar, arrastar por 5 quadradinhos, Bagunçar, Restaurar e um neurônio de cada camada. Cada caso confere `data-quem="operador"`, o ato da tabela, `data-alvo` a até 2 px do ponto e `0x4010–0x4036` igual a `codificarRede` do que a rede mostra.
- `X10: vinte cliques rápidos`: a memória bate com o desenho final, e o último golpe cai no último quadradinho.
- `X11: nada sai do lugar`: em 320, 375, 390, 440, 480, 520, 560, 600, 640, 768, 1024 e 1440 px, moldura, palco, primeiro cartão e "Bagunçar" se movem no máximo 0,5 px em qualquer ação; elevador e azul não encostam no quadriculado.
- `X5` e `X9` seguem com os limites atuais.

**Para se:** a rede passar de 5 s para responder ou o arrasto engasgar no celular.

## Etapa 8: as obras das outras seções

**Pronto quando:** as cinco cenas estão iguais a `3-trabalhos.jpg`, `4-memoria.jpg`, `5-perguntas.jpg`, `6-contato.jpg` e às do celular, e o dourado do menu leva o bloco até o item.

**Mexe em:** `componentes/mascote/obras/trabalhos.ts`, `memoria.ts`, `perguntas.ts`, `contato.ts` e `menu.ts` (novos, um commit cada), `Trabalhos.tsx`, `Sobre.tsx`, `Memoria.tsx`, `Perguntas.tsx`, `Contato.tsx`, `Cabecalho.tsx` e os estilos deles. Saem `TrabalhosDende`, `LeitorDende`, `PerguntasDende`, `AcenoDende` e `PasseioDende` e, com eles, `cenas.ts` e `pouso-micro.ts`, que ficam sem uso (em `pixel.spec.ts` e `folha-contato.ts` também). A dica do menu e os balões continuam; os botões viram `BotaoDende` com as classes de hoje (`.sinapse-passeio-btn`, `.sinapse-ram-mascote-btn`, `.sinapse-aceno-btn`). Em `site.spec.ts`, acompanham a troca os trechos do Dendê do cabeçalho (que espera um canvas quadrado), da dica do menu, de Trabalhos, do leitor da RAM e do aceno.

- **Trabalhos.** Prego da esquerda firme; no da direita, três marretadas levam o quadro de 2,4° a 1,5°, 0,7° e 0°. Só o `transform` do quadro muda.
- **Memória.** Escrita: acende a linha inteira, depois a coluna; o rosa solda, e os bits descem pelo vão. Leitura: anda até o chip e ergue os 8 bits.
- **Perguntas.** A pergunta abre na hora; o balancim chega em até 600 ms, seja qual for a distância, e a chave dá a última volta no "+".
- **Contato.** Sobre uma prancha à direita do botão, o creme empurra o plugue do cabo até encaixar, e a luz passa de laranja a verde. Assunto e formato: carimba.
- **Menu.** O bloco sai da cabeça dele e pousa no quadradinho do item ativo.

**Testes primeiro:** o quadro termina em 0°, nunca passa de 2,4°, e nenhum outro sai do lugar (X11); em 20 instantes da queda, 0 px de bit sobre número (puro); em 390 e 1440, tocar em cada uma das 9 perguntas leva a boca da chave a até 2 px do centro do "+", sem o balancim encostar em texto; o plugue encosta na borda do botão com folga de até 1 px, sem cobrir o rótulo; o bloco pousa a até 2 px do quadradinho do item, `aria-current` bate com `secao` na memória, e em 1024, 1280 e 1920 px o dourado do menu não encosta na marca nem em item.

**Para se:** uma cena só couber cobrindo texto ou botão.

## Etapa 9: gestos e vida própria

**Pronto quando:** dá para brincar com qualquer Dendê por toque, mouse e teclado, e cada um tem jeito próprio.

**Mexe em:** `componentes/mascote/useGestos.ts` (novo), `acoes-vida.ts`, as obras, `Mundo.tsx`.

- **Gestos no Dendê.** Toque: reage. Dois toques em 300 ms: repete a última ação. Segurar 400 ms (ou Espaço): um bloco cresce sobre a cabeça até 1600 ms; soltar arremessa na sinapse, que solta uma chuva de gotas; Esc ou arrastar 8 px cancela. Cinco toques seguidos: os sete neurônios do fundo acendem em cadeia, um a cada 334 ms.
- **Jeito de cada um, a cada 8 a 14 s.** Laranja do topo lê a planta e confere a letra; dourado do menu conta os itens; azul da rede ajeita a pilha de blocos; dourado de Trabalhos pinta a moldura; rosa confere um chip; azul das perguntas balança no balancim; creme olha o carimbo; o que voa dá uma pirueta.
- **Entre eles.** O aviso que já existe em `rede.ts`: quando um reage, o vizinho olha e acena.
- **Ritmo.** Copa atrasa 1 quadro. Pisca por 100 a 170 ms, em intervalos irregulares de 1,5 a 11 s. Movimento parado de 1 px; de ação, 3 px ou mais.

**Testes primeiro:** cada gesto por toque, mouse e teclado; carga cancelada não dispara; com o relógio do Playwright (`page.clock`), 60 s sem ação põem todos para dormir com 0 `rAF`, e qualquer ação acorda em até 100 ms; clarões grandes com pelo menos 334 ms entre si; `X15` continua. Folha de contato (`pnpm verificar:folhas`) olhada antes do PR.

**Para se:** uma pose não se ler em 1×.

## Etapa 10: fechamento

**Pronto quando:** nota do PageSpeed no celular de pelo menos 95 no preview, código velho removido, documentos em dia, e o Lucas passou o roteiro da seção 2.6 no celular dele.

1. Medir calmo e ligado: G10, `perf-quadros`, PageSpeed no preview (o Lighthouse local costuma falhar nesta máquina).
2. Procurar código e CSS sem uso: nebulosa, cortina, holograma, operador antigo, mascote em SVG, cenas antigas.
3. Prévia social nova com o mundo (`pnpm gerar:og`, abaixo de 600 kB).
4. Reescrever a §7 da especificação pelo que ficou no ar e revisar X10 a X15 no mapa do `/verificar`.

## 2.4 Casos que podem escapar

| Situação                                                 | O que se espera                                                                                  | Etapa do teste |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | -------------- |
| Tocar no play antes de a página estar pronta             | A tecla fica apagada até `data-pronto`; sem JavaScript, não aparece (`@media (scripting: none)`) | 1              |
| Ligar e desligar rápido, ou antes de os scripts chegarem | Vale o último clique; nada fica preso na tela                                                    | 1              |
| A internet cai depois de abrir a página                  | O play não quebra o site; tudo continua legível (X9)                                             | 1              |
| A barra do navegador do celular some ao rolar            | O fundo não pisca nem é refeito                                                                  | 2              |
| Girar o celular ou mudar o tamanho da janela ligado      | Mundo, cabo e Dendês se reposicionam                                                             | 2, 3 e 4       |
| Aba em segundo plano e volta                             | Nada acumulado para rodar de uma vez                                                             | 3              |
| Tocar em outra letra com o martelo no ar                 | Ele volta à mão e sai de novo; a primeira letra assenta                                          | 4              |
| Rolar a página no meio de um voo                         | O martelo cai no alvo                                                                            | 6              |
| Muitos cliques por segundo, arrasto veloz                | Conta exata, sem fila de golpes                                                                  | 7              |
| Abrir "Detalhes" muda a altura da página                 | Cada obra continua no lugar da sua seção                                                         | 8              |

## 2.5 O que reaproveitar

- Desenho do Dendê: `desenharDende` (`componentes/mascote/dende.ts`), `DendeCanvas.tsx` (relógio, visibilidade e limpeza que `ObraDende.tsx` repete), `ponteiro.ts` (`calcularOlhar`), `useRedeDende.ts`.
- Motor de pixel: `componentes/pixel/buffer.ts` (`criarQuadro`, `porPixel`, `misturarPixel`, `somarBrilho`, `desenharLinha`, `aplicarContorno1px`, `descarregarRegiao`, `aleatorioSemente`), `paleta.ts` (`lerPaletaPixel`, `criarRampaPixel`, `misturarRgb`), `relogio.ts` (`registrarTarefaRelogio`), `tempo.ts` (`janelasDeDuracoes`, `seg`).
- Efeitos na tela: `emitirFx`, `assinarFx` e a camada `CamadaFx.tsx`, que já redesenha só a área mexida.
- Rede: `passada`, `passadaGrade`, `aplicarRuido` (`componentes/rede/modelo.ts`), `calcularGeometria`, `celulaDoSensor`, `hitTestRede` (`geometria.ts`), `prepararCachePassada` (`sinapses.ts`).
- Falha de script: `comReserva` (`componentes/tardio.ts`). Hover e foco: `useAtivo` (`componentes/ativo.ts`). Revelar na rolagem: `useRevelar` (`componentes/revelar.ts`).
- Oficina: `scripts/laboratorio.ts`, `folha-contato.ts`, `perf-quadros.ts`, `screenshots.ts`.

## 2.6 Verificação de ponta a ponta

Com `pnpm build` e `pnpm start`, em 390×844 e 1440×900:

1. Abrir: página calma e completa. Ler tudo e chegar ao WhatsApp sem ligar nada.
2. Dar play: o universo vermelho nasce da tecla, o laranja voa ao fundo e o do topo prega a última letra.
3. Tocar numa letra e num ponto vazio: o martelo vai até lá e volta.
4. Em Serviços, com "Site" escolhido, pintar a linha 4, coluna 6: o azul bate o bloco, o painel mostra `01`, `40` e `41` em `0x4015`, e a certeza fica em 98% em Site.
5. Arrastar, Bagunçar, Restaurar, tocar num neurônio: o azul age em todos.
6. Em Trabalhos, o quadro termina reto. Em Quem faz, o chip 5 mostra `41`; clicar nos chips ergue os bits.
7. Abrir três perguntas longe uma da outra: o balancim vai a cada uma. Mudar o assunto da mensagem: o creme carimba, e o byte muda.
8. Chamar no WhatsApp: a conversa abre na hora, com a mensagem escolhida.
9. Desligar: volta ao calmo de uma vez.
10. Repetir só com teclado e, depois, com "menos movimento" ligado no aparelho.

## 2.7 Referências

Só entram código e arte com licença que permite. "Lição" é ideia, sem copiar nada.

| Referência                                                                                                                                                                                                           | Licença     | O que fica                                                                |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------- |
| [patch-gg/pixelfx](https://github.com/patch-gg/pixelfx)                                                                                                                                                              | MIT         | Raio por ponto médio, carga e salto em cadeia                             |
| [pherbers/MST-Dendrites](https://github.com/pherbers/MST-Dendrites) e [Cuntz, 2010](https://journals.plos.org/ploscompbiol/article?id=10.1371/journal.pcbi.1000877)                                                  | CC0 e CC BY | Como um neurônio cresce: pouco cabo, caminho curto até o corpo            |
| [xikhar/pixelcore](https://github.com/xikhar/pixelcore)                                                                                                                                                              | MIT         | Crescimento de ramos, corrente e mola, 6 a 12 poses por ciclo             |
| [laat/pixel-grove](https://github.com/laat/pixel-grove)                                                                                                                                                              | CC0         | Profundidade em canvas 2D e tom por luz                                   |
| [drvova/dither-ui](https://github.com/drvova/dither-ui)                                                                                                                                                              | MIT         | Pulso como função do tempo; `putImageData` no lugar de `fillRect`         |
| [danielwh2/ply2d](https://github.com/danielwh2/ply2d)                                                                                                                                                                | MIT         | Cortes de tom e poses prontas                                             |
| [dylanebert/texel-splatting](https://github.com/dylanebert/texel-splatting)                                                                                                                                          | MIT         | Transição por Bayer                                                       |
| [seraseraqqq/vfxsmith-skill](https://github.com/seraseraqqq/vfxsmith-skill)                                                                                                                                          | MIT         | Efeito acaba encolhendo e esfriando                                       |
| [JacobKulberg/fish-gen](https://github.com/JacobKulberg/fish-gen)                                                                                                                                                    | MIT         | Afinamento de ramo                                                        |
| [three.js, RenderPixelatedPass](https://github.com/mrdoob/three.js)                                                                                                                                                  | MIT         | Contorno por profundidade                                                 |
| [OpenDuelyst](https://github.com/open-duelyst/duelyst)                                                                                                                                                               | CC0         | Ritmo de golpe: antecipação, impacto e volta                              |
| [NeuroMorpho.Org](https://neuromorpho.org/useterm.jsp)                                                                                                                                                               | CC BY 4.0   | Conferir a forma com neurônios reais                                      |
| [Vazza e Feletti, 2020](https://www.frontiersin.org/articles/10.3389/fphy.2020.525731/full)                                                                                                                          | CC BY       | Neurônios e teia cósmica se parecem: base da história                     |
| [SLYNYRD 62](https://www.slynyrd.com/blog/2026/5/27/pixelblog-62-landscape-backgrounds), [saint11](https://saint11.art/blog/consistency)                                                                             | protegido   | Lição: distância é menos contraste; um estilo por camada                  |
| [Obra Dinn](https://dukope.com/devlogs/obra-dinn/tig-32/), [Rain World](https://candlesign.github.io/Rain-World-Devlog/Pages/028), [David Holland](https://davidholland.netlify.app/articles/3d-pixel-art-rendering) | protegido   | Lição: pouco dithering; tom e profundidade por pixel; pixel preso à grade |
| [Oxide](https://pentagram.com/work/oxide), [mascotes do GitHub](https://brand.github.com/graphic-elements/mascots), [Stytch](https://stytch.com/blog/rebranding-stytch/)                                             | protegido   | Lição: pixel com cara profissional: poucos, pequenos, no lugar certo      |
| [Memória DDR4, Cloudflare](https://blog.cloudflare.com/ddr4-memory-organization-and-how-it-affects-memory-bandwidth) e [Drepper, 2007](https://www.akkadia.org/drepper/cpumemory.pdf)                                | protegido   | A conta: 8 chips de 8 bits, rajada de 8, linha antes da coluna            |
| [WCAG 2.3.1](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html)                                                                                                                      | W3C         | Limite de clarões por segundo e a área a partir da qual contam            |

**Vistos e deixados de fora:** jasonwebb/space-colonization (licença não comercial), KodyJKing/hello-threejs (sem licença), nxxcxx/Neural-Network e runevision/Dither3D (dependem de placa de vídeo), clawd-on-desk (AGPL), mapas FlyWire (não comercial).

**Método** (Anthropic): [boas práticas do Claude Code](https://code.claude.com/docs/en/best-practices), [apps de longa duração](https://www.anthropic.com/engineering/harness-design-long-running-apps) e [agentes de longa duração](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents). Daqui vêm: explorar antes de planejar, uma etapa por sessão, critério que o Claude confere sozinho, teste primeiro, revisor sem o histórico e nota de andamento no fim.

## Andamento

| Etapa | Situação | PR  | Desvios e números medidos                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ----- | -------- | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 0     | feita    |     | plano, 19 imagens e código da maquete                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| 1     | feita    |     | Celular (390×844): calmo 294 kB, sem script de arte; ligado 388 kB; JS inicial 182 kB. 187 testes passam. Depois do play, nenhuma tarefa acima de 50 ms no computador nem no celular sem lentidão; com CPU 4× mais lenta, a do clique ainda leva de 200 a 230 ms, quase tudo recálculo de estilo. Desvios: a prop `arte` tem três valores (`fora`, `reserva`, `viva`); os efeitos de mouse do calmo se anulam em `calmo.css`, porque a 404 e a tela de erro usam os mesmos botões sem `data-modo`; no calmo, as palavras do nome são texto, e o atalho da faixa só leva até Serviços; desligar apaga as escolhas da rede e da memória; as fotos ganharam `content-visibility: auto`, para caber em 320 kB; a cortina e a memória ficam no JS inicial até as etapas 3 e 5. Em aberto: no celular calmo, a faixa parada corta os últimos itens, como na imagem aprovada                                                                                                                                              |
| 2     | feita    |     | 198 testes passam. Celular (390×844): ligado 399 kB. Rolando do topo ao fim com CPU 4× mais lenta, 4,2 ms por quadro (limite 8). O mundo aparece 0,23 s depois do play no celular e 0,30 s no computador; com CPU 4×, em 1,1 a 1,3 s. Desvios: as contas rodam num Web Worker, não em fatias na página, o que cortou pela metade a espera num aparelho lento; o recorte de leitura é uma máscara em canvas, porque `Path2D` não faz borda Bayer; os neurônios ficam na perspectiva da primeira tela; o céu vai e volta, para não ter emenda; com menos movimento, o mundo aparece parado; as imagens prontas ficam guardadas entre um play e outro; a passagem P-04 saiu com a chuva da nebulosa; o `tsconfig.json` exclui `out/`; a frase gigante de Serviços entra mais clara (opacidade 0,75, antes 0,62), para passar no X14                                                                                                                                                                                   |
| 3     | feita    |     | 227 testes passam. Celular (390×844): calmo 289 kB, ligado 403 kB. A entrada leva 1,16 a 1,17 s do toque ao fim, por mouse, dedo ou teclado, sem tarefa acima de 50 ms; rolando com CPU 4× mais lenta, 4,4 ms por quadro. Desvios: a sinapse inteira aparece a partir de 1024 px, não de 900, porque entre os dois ela bate no nome; ela fica presa à página (`sticky` no computador, `absolute` no celular), para o cabo não tremer ao rolar; o cabo nasce do meio da raiz, que na maquete ficava solta; em vão baixo, o jato do voador encurta; com menos movimento, ele não aparece abaixo de 1024 px, porque ali o balão fica sempre aberto; a pedido do Lucas, a tecla fica para cima desligada e apertada ligada; critério novo X16, na especificação.                                                                                                                                                                                                                                                       |
| 4     | feita    |     | 252 testes passam. Celular (390×844): calmo 289 kB, ligado 415 kB; rolando com CPU 4× mais lenta, 4,4 ms por quadro; na entrada, nenhuma tarefa acima de 50 ms. Ligar não move nenhuma das 18 letras, e cada toque mexe só na letra tocada. Desvios: na maquete, a marreta parava três células acima da letra, atrás do clarão; agora encosta. O lançamento começa um passo do relógio adiantado, para acertar em até 400 ms mesmo no pior caso. Abaixo de 768 px, o balão fica ao lado da marreta; no computador, acima do pulo dele. Os testes puros do Dendê ficam em `tests/dende.spec.ts` e `tests/topo.spec.ts`, não em `pixel.spec.ts`. As sequências de repouso do Dendê antigo (espreguiçar, polir, espirrar faísca e o sono de 7 s) saíram com ele; os gestos novos chegam na etapa 9. Adiados: o `BotaoDende` nos Dendês do menu e das outras seções vem com as obras deles, na etapa 8; o toque no Dendê que voa, com a lei, na etapa 6.                                                               |
| 5     | feita    |     | 266 testes passam. Celular (390×844): calmo 288 kB, ligado 418 kB; rolando com CPU 4× mais lenta, 4,7 ms por quadro; nenhuma tarefa acima de 50 ms na entrada. Os 64 bytes, Sistema e Manutenção bateram com uma conta refeita à parte por outra pessoa leitora. Desvios: "rajada de enfeite" e holograma saíram por inteiro, e a memória só se mexe quando algo é lido ou gravado; o visor mostra a janela do byte em destaque; ao ler as coordenadas, a terceira parte do endereço diz "todos", porque "chips 0 a 7" não cabe em 320 px. Trocar "menos movimento" com o site ligado não zera mais o desenho da rede. Campos `estado` a `perguntas` e `contato` ficam em zero até a etapa 6, que os grava.                                                                                                                                                                                                                                                                                                        |
| 6     | feita    |     | 293 testes passam. Celular (390×844): calmo 288 kB, ligado 370 kB; rolando com CPU 4× mais lenta, 4,8 ms por quadro; nenhuma tarefa acima de 50 ms na entrada. Todo link, botão e resumo reage pelo teclado em até 600 ms. Desvios: quem só substitui o Dendê da tabela lança a marreta, em vez de repetir o ato dela; o que o site faz sozinho só é desenhado se o Dendê da tabela estiver na tela, e não escreve as marcas `data-*`, que são das ações da visita; a arte passou a vir em dois scripts encadeados (`arte.ts` e `arte-das-secoes.ts`), porque o empacotador copiava a lei e o desenho do Dendê em cada camada, o que tirou 48 kB do ligado; o que voa pela página usa duas telas pequenas, uma na peça e outra no alvo, porque uma do tamanho do trajeto chegava a um milhão de células; apertar num lugar e soltar em outro não conta como ação.                                                                                                                                                  |
| 7     | feita    |     | O motor saiu de `Rede.tsx` e divide uma agenda pura com o azul (`componentes/rede/obra.ts`): em vez de esperar o golpe com um prazo máximo, os dois leem a mesma conta do tempo, e sem o Dendê a rede responde igual. O posto dele fica em `rede/posto.ts`. Mouse e `Tab` nos cartões agem como a chave. No arrasto, a conta e o desenho saem uma vez por quadro; num celular simulado 4 vezes mais lento ele custa o mesmo da etapa 6 (metade dos quadros a 17 ms, os piores a 83 ms), e quase tudo é pintura do navegador. A segunda leitura achou seis falhas, corrigidas com teste antes; a grave: Restaurar logo depois de Bagunçar não restaurava. 315 testes; calmo 289 kB, ligado 374 kB; 5,2 ms por quadro rolando                                                                                                                                                                                                                                                                                        |
| 8     | feita    |     | As cinco obras usam uma base só (`componentes/mascote/obras/secao.ts`): cada seção diz as medidas, as tarefas e o desenho dela. Num quadro alto a inclinação é menor que 2,4°, para o pé não passar 24 px do lugar. O balancim atende mesmo partindo de fora da tela. Em 1024 px a margem de Perguntas é dele, e o que voa passa atrás da lista. O dourado do menu dá três voltas e descansa, em vez de andar sem parar; o salto sobre o cometa, o tropeço e o cochilo saíram. No celular, 11 dos 44 px do botão do azul de Perguntas ficam fora da tela. A segunda leitura achou doze falhas, onze corrigidas (o botão do dourado sobre 15 px do alto do quadro é proposital, para ter 44 px); a grave: o quadro podia ficar torto com o alto dele fora da tela. 356 testes; calmo 288 kB, ligado 375 kB; 5,3 ms por quadro rolando num celular simulado 4 vezes mais lento, sem tarefa acima de 50 ms na entrada, 0 `rAF` desligado.                                                                             |
| 9     | feita    |     | 394 testes passam. Celular (390×844): calmo 288 kB, ligado 380 kB; rolando com CPU 4× mais lenta, 5,3 a 5,8 ms por quadro; nenhuma tarefa acima de 50 ms na entrada em 36 aberturas. Toque, segurar e teclado são lidos num arquivo só (`componentes/mascote/ouvir-toques.ts`), no lugar de `useGestos.ts`; o sono para o relógio que todos dividem. Desvios: de um clarão ao outro são 396 ms, e não 334, porque o relógio anda de 66 em 66 ms, e um quadro atrasado empurra o próximo; dois toques repetem o ofício de cada um ou a última tarefa dele; o que voa responde ao toque, mas não se segura; sem a sinapse à vista, comum no celular, o bloco sobe e estoura acima dele, sem chuva. Defeitos antigos corrigidos: os 8 bits de quem era tocado ficavam na tela para sempre, porque uma regra geral anulava o atributo `hidden`. A segunda leitura achou onze pontos; dez corrigidos com teste antes. Fica: ligar "menos movimento" no aparelho com o dedo num Dendê faz o soltar contar como um toque. |
| 10    | a fazer  |     |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
