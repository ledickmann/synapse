# 0001. Licença, branches e versões

- Data: 2026-11-14
- Situação: aceita
- Atualizada pela [0002](0002-hospedagem-no-cloudflare-pages.md): a hospedagem passou da Vercel para o Cloudflare Pages.
- Atualizada em 2026-12-27: o PR de versão passou a ser aberto só na hora de publicar (decisão 3).

## Contexto

Este repositório guarda a Sinapse, o site profissional e o portfólio do Lucas: uma página estática publicada pelo Cloudflare Pages, com o código público no GitHub. O site precisa de uma regra para o uso do código, de um caminho de cada mudança até a produção e de versões com CHANGELOG.

## Decisão 1: sem licença

O código fica aberto para leitura, sem licença de uso, cópia ou redistribuição: todos os direitos reservados, como diz o README.

## Decisão 2: manter `develop` ao lado de `main`

O fluxo é o GitHub Flow com uma branch de integração:

- cada mudança nasce numa branch curta `<tipo>/<assunto>` a partir de `develop` e volta por PR com squash, com o título do PR como mensagem;
- a produção é um PR de `develop` para `main`, com merge commit;
- `develop` é a branch padrão do GitHub; `main` é a branch de produção da hospedagem.

**Por quê.**

- `develop` tem um preview com endereço fixo (`develop.dlk-systems.pages.dev`), que mostra o estado integrado e pode ser compartilhado antes de ir para produção. Os PRs continuam com preview próprio.
- O Lucas escolhe quando publicar, juntando várias mudanças numa versão. Isso pesa enquanto o site está em `0.x` e o endereço novo ainda não é o oficial.
- O squash deixa `develop` linear, com um commit por PR, e o título do PR (no padrão de commits) é o que o release-please lê.
- O merge commit de `develop` para `main` leva os mesmos commits, com os mesmos SHAs. Uma tag criada em `develop` fica no histórico de `main`, e as duas branches não divergem. Com squash nesse passo, `main` ganharia commits que `develop` não tem, e cada publicação pediria um merge de volta.

**Alternativa descartada.** Só `main`, com cada PR indo direto para produção. Sem `develop`, não há preview fixo do estado integrado, e cada merge vira deploy de produção.

## Decisão 3: o release-please roda em `develop`

Na hora de publicar, o Lucas roda o workflow do `release-please` à mão. Ele abre um PR de versão, com o próximo número (SemVer, calculado pelos commits) no `package.json` e o trecho novo do `CHANGELOG.md`. Quando esse PR entra em `develop`, o push roda o workflow de novo, que cria a tag `vX.Y.Z` e publica a release no GitHub. Logo depois, sem nada entrar em `develop` no meio, o PR de `develop` para `main` leva essa versão para produção.

**Por quê.**

- Os commits que o release-please lê, um por PR e no padrão, nascem em `develop`.
- O PR de versão passa pelo mesmo caminho de qualquer PR: CI, título conferido e squash em `develop`.
- O commit de versão nasce em `develop` e chega a `main` pelo merge commit. Rodando em `main`, o PR de versão criaria em `main` um commit que `develop` não tem, e cada versão pediria um merge de `main` de volta para `develop`.
- O que vai para produção é sempre uma versão com tag.
- O PR de versão existe só enquanto há uma versão para publicar. Aberto o tempo todo, ele se refaz a cada merge que muda as notas da versão e roda os checks de novo.

**Consequências.**

- A tag e a release no GitHub saem antes do deploy de produção. Entre o merge do PR de versão e o PR para `main`, a versão existe e ainda não está no ar.
- O release-please usa o segredo `RELEASE_PLEASE_TOKEN`, um token fine-grained só deste repositório. Um PR aberto com o `GITHUB_TOKEN` não dispara workflows, então o CI não rodaria no PR de versão e o check obrigatório travaria o merge.
- O workflow só abre o PR de versão se `develop` recebeu, desde a última versão, um commit que entra no CHANGELOG (`feat`, `fix`, `perf` ou `revert`, ou uma quebra marcada com `!`).
- Aberto, o PR de versão não se atualiza sozinho. O que entrar em `develop` antes do merge dele vai na versão e fica fora do CHANGELOG, a não ser que o workflow rode de novo.
- O botão _Create a merge commit_ do GitHub usa `--no-ff`, criando um merge commit em `main` que preserva todos os SHAs e tags de `develop` sem divergir em conteúdo (embora `main` fique com esse commit de merge à frente no grafo). Por isso, `main` não pode ter a regra _Require linear history_ ligada.
- O campo `"release-as"` em `release-please-config.json` não deve permanecer fixo após o merge da versão; caso contrário, execuções seguintes continuam propondo a mesma versão já lançada. Para forçar uma versão pontual, usar o rodapé `Release-As: X.Y.Z` no commit.
