---
paths:
  - 'app/**'
  - 'componentes/**'
---

# Interface

Vale para `app/` e `componentes/`. Cada item aponta o critério de `docs/especificacao.md` §5 e o que o prova.

- **Cor (G26).** Literal de cor (hex, `rgb()`, `hsl()`) só em `app/tokens.css`, com o prefixo `--color-sinapse-`. No CSS, use `var(--color-sinapse-…)`; no canvas, leia o token com `getComputedStyle(raiz).getPropertyValue('--color-sinapse-…')`, como `Rede.tsx` e `componentes/pixel/paleta.ts`. Prova: `pnpm verificar:padroes`.
- **Contraste.** Texto corrido com pelo menos 4,5:1 sobre o fundo; texto de 24 px ou mais e elementos de interface com 3:1. Cor nova entra em `tokens.css` com a razão anotada no comentário, como as que já estão lá. Prova: auditoria `color-contrast` do Lighthouse (G11).
- **Foco (G12).** Todo elemento interativo mostra contorno de pelo menos 3 px no `:focus-visible`. A regra geral está no começo de `app/pagina.css`; não a anule com `outline: none` sem pôr outro contorno de 3 px.
- **Hover e foco (X2).** Elemento com efeito leva `data-efeito`, `data-ativo={ativo ? 'true' : 'false'}` e os `props` de `useAtivo()` (`componentes/ativo.ts`), como em `BotaoWhatsApp.tsx`. O CSS do efeito usa `[data-ativo="true"]`, não `:hover` sozinho.
- **Paridade de texto (X3).** O texto de `main` fora dos nós `aria-hidden` é o mesmo no site calmo, com a arte ligada, com menos movimento e sem JavaScript, e há um único `h1`. O HTML do servidor já traz o texto inteiro; efeito por JavaScript não acrescenta nem tira palavra. Texto decorativo vai em nó `aria-hidden` ou em `content: attr(...)`, e cada palavra dele também existe fora da camada.
- **Começo calmo (X12).** A página abre em `data-modo="calmo"`, sem arte e sem movimento, e a tecla `"Ligar animações"` liga tudo. Elemento que só existe para o desenho leva `data-arte=""` e some com o espaço dele (`app/estilos/calmo.css`); se isso mudar o lugar de um texto, o acerto vai no mesmo arquivo. Camada com script que ocupa lugar na página monta dentro de `<Camada arte={…} reserva={…}>` (`componentes/Camada.tsx`), com a prop `arte` que vem de `Pagina.tsx`; a de efeitos, que não ocupa, só monta com `movimento`; o mundo do fundo monta sempre e, sem `movimento`, fica parado. No calmo, hover e foco só mudam cor e contorno.
- **Texto sobre o mundo (X14).** Com a arte ligada, o fundo da página é o mundo vermelho. Texto fora de moldura leva `data-solto=""`: atrás dele, `componentes/mundo/recortes.ts` mostra a versão escura do mundo e da sinapse, sem estrelas, gotas nem voador. Texto novo ou ganha moldura opaca, ou ganha o atributo. Prova: `tests/mundo.spec.ts`.
- **Sinapse e voador (X16).** O lugar da sinapse, do cabo e do Dendê que voa sai da medida das peças da página, nunca de número fixo (`componentes/mundo/montagem.ts` e `lugares.ts`). Peça nova que aparece e some por cima da página, como um balão, entra em `NAO_CONTA`, de `lugares.ts`. Prova: `tests/sinapse.spec.ts`.
- **Dendê que trabalha (X11, X15).** O desenho dele (`componentes/mascote/dende.ts`) não muda: braço, ferramenta e efeito entram por cima, com o `Pincel`, numa das 24 ações de `componentes/mascote/atos.ts`. Cada obra é conta pura em `componentes/mascote/obras/`, desenhada por `ObraDende.tsx` num canvas que não recebe clique; o toque é do `BotaoDende.tsx`, com pelo menos 44 px. O lugar sai da medida da peça, e só ela se mexe. Prova: `tests/topo.spec.ts` e `tests/dende.spec.ts`.
- **Memória (X13).** Tudo o que a placa mostra está gravado em `memoriaDaVisita` (`componentes/memoria/visita.ts`): byte novo entra no mapa (`mapa.ts`), com o teste da conta, e nunca é enfeite. Prova: `tests/memoria.spec.ts`.
- **Movimento (X4 / WCAG 2.2.2).** `data-motion` só é `"normal"` com a arte ligada num aparelho que aceita movimento. Com `"reduzido"`, a página fica 100% estática e completa: toda `section` visível sem rolar, sem sequência automática, sem inércia e com os mascotes, se a arte estiver ligada, em quadro estático (D-05 Opção A). O que para fica no bloco "Sem movimento" do fim de `app/pagina.css`. Componente novo recebe `movimento` de `Pagina.tsx` e só anima com ele `true`; `useRevelar()` já começa visível.
- **Sequências orquestradas finitas.** Além da entrada do mundo, sequências automáticas novas só são disparadas pela passagem da rolagem (`IntersectionObserver`) ou por interação do visitante, em ciclos finitos — sem laços infinitos no canvas da rede nem no pente de memória RAM (`docs/especificacao.md` §2).
- **Rolagem nativa (G15).** Nada de `preventDefault` em `wheel` ou `touchmove`, nem `overflow: hidden` no `body`.
- **Padrões proibidos (G22).** Inter, Roboto ou Arial; monoespaçada ou `font-mono` em rótulos; "→" em botões e links (nem em comentário, nestas pastas); rótulo em caixa alta com espaçamento de letras; numeração 01/02/03 sem sequência real; ponto médio entre metadados; uma palavra do título em itálico ou em outra cor; cards idênticos com a mesma sombra; layout de jornal com filetes. Fontes só por `next/font` em `app/layout.tsx`.
- **Celular primeiro.** Projete em 390×844 e confira 375×667, 768 e 1440. A primeira tela mostra monograma, `h1` e o botão de WhatsApp sem rolar, sem rolagem horizontal (X1).

Mudou a interface: rode `pnpm verificar:screenshots` com `pnpm start` rodando e olhe cada captura de `verificacao/screenshots/`.
