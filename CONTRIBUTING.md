# Como contribuir

Vale para qualquer mudança, feita à mão ou por uma sessão do Claude Code. O porquê de cada escolha está em [docs/decisoes/0001-licenca-branches-e-versoes.md](docs/decisoes/0001-licenca-branches-e-versoes.md); as regras do site, em [docs/especificacao.md](docs/especificacao.md).

## Branches

- `develop`: integração. É a branch padrão do GitHub e tem preview com endereço fixo no Cloudflare Pages (`develop.dlk-systems.pages.dev`).
- `main`: produção. Só recebe PRs de `develop`.
- Cada mudança nasce numa branch curta a partir de `develop`, com o nome `<tipo>/<assunto>`: o tipo é o mesmo do commit, e o assunto vai em português, em minúsculas, sem acento e com hífens. Exemplos: `feat/secao-perfil`, `fix/foco-do-cabecalho`, `build/versionamento`.
- Ninguém faz commit direto em `develop` ou `main`: as duas exigem PR.

```sh
git switch develop
git pull
git switch -c fix/foco-do-cabecalho
```

Para manter a cópia local limpa depois que o GitHub apaga branches de PRs mesclados, ligue a poda automática no Git local: `git config fetch.prune true`. Branches já integradas por squash aparecem com `[gone]` em `git branch -vv` e não são listadas em `git branch --merged`; confirme que o PR foi mesclado antes de removê-las com `git branch -D`.

## Commits

[Conventional Commits 1.0.0](https://www.conventionalcommits.org/pt-br/v1.0.0/), com o tipo em inglês e a descrição em português:

```text
<tipo>(<escopo>): <descrição>

<corpo opcional: o porquê da mudança>

<rodapé opcional>
```

| Tipo       | Quando                                                           | Versão  |
| ---------- | ---------------------------------------------------------------- | ------- |
| `feat`     | algo novo para quem visita o site                                | MINOR   |
| `fix`      | correção de algo que quem visita vê ou usa                       | PATCH   |
| `perf`     | o site fica mais rápido ou mais leve, sem mudar o que faz        | PATCH   |
| `refactor` | mudança de código sem mudar comportamento                        | nenhuma |
| `style`    | só formatação                                                    | nenhuma |
| `test`     | testes, capturas e scripts de verificação                        | nenhuma |
| `docs`     | documentação e comentários                                       | nenhuma |
| `build`    | dependências, pnpm, Next, TypeScript e ferramentas               | nenhuma |
| `ci`       | workflows do GitHub Actions e Dependabot                         | nenhuma |
| `chore`    | o que não cabe nos outros (configuração do repositório, versões) | nenhuma |
| `revert`   | desfaz um commit anterior                                        | PATCH   |

- **Escopo**, opcional: `hero`, `rede`, `mascote`, `fundo`, `trabalhos`, `sobre`, `contato`, `conteudo`, `testes`, `deps`, `claude` ou `release`. Outro escopo só gera aviso.
- **Descrição**: no presente, começando por verbo em minúscula e sem ponto final, como em `fix(contato): corrige o foco do botão grande`. O título tem até 100 caracteres.
- **Corpo**: depois de uma linha em branco, com linhas de até 100 caracteres.
- **Quebra**: `!` antes dos dois-pontos, como em `feat(trabalhos)!: troca as âncoras das seções`. O rodapé `BREAKING CHANGE: <o que quebra>` explica, se precisar.

O hook `commit-msg` (Husky e commitlint, em `commitlint.config.mjs`) barra a mensagem fora do padrão. O `pnpm install` liga o hook. Não use `--no-verify`.

## Pull requests

- Para `develop`, com o [modelo de PR](.github/pull_request_template.md).
- O título segue o padrão de commits, porque vira a mensagem do squash e entra no CHANGELOG. A quebra vai no título, com `!`.
- Dois checks precisam passar:
  - `titulo` confere o título do PR com o mesmo commitlint dos commits;
  - `ci` roda install com o lockfile, auditoria das dependências de produção, lint, formatação, padrões, typecheck, build e os testes do Playwright no Chromium.
- O merge para `develop` é com squash. No diálogo do merge, o título precisa ser o do PR, com o `(#N)` que o GitHub põe no fim, e o corpo fica vazio: não edite nenhum dos dois. O release-please lê esse título, e o `(#N)` liga a entrada do CHANGELOG ao PR.
- Antes de abrir, rode `pnpm formatar` e a verificação do [README](README.md#verificação).

### Configuração do GitHub

O fluxo depende destas opções, em Settings, General, Pull Requests:

- **Squash ligado** (`Allow squash merging`), com o título do PR como título do commit e o corpo vazio: na mensagem padrão do squash, a opção que usa só o título do PR.
- **Rebase desligado** (`Allow rebase merging`).
- **Merge commit ligado** (`Allow merge commits`), mas usado só no PR de `develop` para `main`, que precisa dele (ver [Versões](#versões)). Os outros PRs entram com squash.
- **Branch apagada depois do merge** (`Automatically delete head branches`).

Com **Rulesets** (Settings, Rules, Rulesets):

- **`develop`:** exigir PR, checks obrigatórios (`ci` e `titulo`), permitir apenas **squash**, exigir histórico linear e bloquear force push e deleção.
- **`main`:** exigir PR, checks obrigatórios, permitir apenas **merge commit**, bloquear force push e deleção e **não** ligar histórico linear (exigir histórico linear bloqueia o merge commit `--no-ff` de `develop` para `main`).
- **Tags `v*`:** bloquear deleção e atualização.

## Versões

[SemVer 2.0.0](https://semver.org/lang/pt-BR/), com tags `vX.Y.Z`:

- **MAJOR**: quebra pública, como endereço ou âncora que muda, seção removida ou direção visual nova;
- **MINOR**: `feat`;
- **PATCH**: `fix`, `perf` e `revert`.

A partir da `1.0.0`, que oficializou `https://dlk-systems.pages.dev`, quebras públicas sobem o MAJOR.

Quem calcula a versão é o [release-please](https://github.com/googleapis/release-please), só na hora de publicar:

1. No GitHub, em Actions, rode o workflow `release-please` na branch `develop` (_Run workflow_). Ele abre o PR `chore(release): versão X.Y.Z`, com o `package.json` e o `CHANGELOG.md` atualizados, se houver `feat`, `fix`, `perf`, `revert` ou quebra desde a última versão. Se algo entrar em `develop` com esse PR aberto, rode de novo antes do merge: ele não se atualiza sozinho.
2. O merge desse PR em `develop` cria a tag e a release no GitHub.
3. Logo depois, sem nada entrar em `develop` no meio, um PR de `develop` para `main`, com merge commit, leva a versão para produção.

Não edite à mão o `CHANGELOG.md`, o `.release-please-manifest.json` nem o campo `version` do `package.json`. A configuração fica em `release-please-config.json`. Nunca deixe `"release-as"` fixo em `release-please-config.json` após o merge da versão correspondente (isso trava o bot repetindo a mesma versão); quando precisar forçar uma versão pontual, prefira o rodapé `Release-As: X.Y.Z` em um commit.

## Dependências

- Versão exata, sem `^`: o `pnpm-workspace.yaml` tem `saveExact`.
- O Dependabot abre PRs para `develop` com o prefixo `build(deps)`, uma vez por mês e só com versões publicadas há alguns dias: um com as versões minor e patch do npm e um com as Actions. Cada major do npm vem num PR próprio, menos os do TypeScript e do `@types/node`, que a configuração ignora.
- O PR do mês entra antes da tarefa seguinte, com o `ci` verde e as notas de versão lidas. Aberto, ele se refaz a cada conflito com `develop`, e os checks rodam de novo.
- A auditoria do CI só acusa aviso alto ou crítico, e só depois que ele chega à base do GitHub, o que já levou mais de duas semanas no Next. A correção de segurança aparece antes nas notas de versão.
- Pacote novo só com o motivo no corpo do commit (ver [docs/especificacao.md](docs/especificacao.md) §3).

## Formatação

O Prettier (`.prettierrc.json`) formata o código no estilo dele: sem ponto e vírgula, aspas simples (duplas no CSS) e linhas de até 120 caracteres. `pnpm formatar` aplica, e `pnpm formatar:checar` confere, como no CI.

Mudança só de formatação vai num PR próprio, sem nenhuma outra mudança junto: o squash junta o PR inteiro num commit, e o `git blame` vai pular esse commit todo. Depois do merge, o SHA desse commit em `develop` entra no `.git-blame-ignore-revs` num PR seguinte, como foi feito com o PR do Prettier (#4). No terminal, ligue com `git config blame.ignoreRevsFile .git-blame-ignore-revs`.
