# Política de segurança

## Versões suportadas

Este repositório mantém um site estático publicado a partir da branch `main` (última tag `v1.x`). Apenas a versão atual em produção e a branch de integração `develop` recebem correções de segurança.

| Versão / Branch             | Suportada |
| --------------------------- | --------- |
| `main` (última `v1.x`)      | Sim       |
| `develop`                   | Sim       |
| Tags anteriores (`< 1.0.0`) | Não       |

## Como reportar uma vulnerabilidade

Não abra issue pública para relatar vulnerabilidades de segurança.

Use o canal privado do GitHub na aba **Security → Advisories → Report a vulnerability** deste repositório. Inclua:

- descrição clara do problema e do impacto esperado;
- passos para reproduzir (URL, cabeçalhos, arquivo ou workflow afetado);
- se possível, sugestão de mitigação.

## Escopo

O site é uma exportação estática em Next.js (`output: 'export'`) publicada no Cloudflare Pages, sem backend, banco de dados ou autenticação de usuários. Estão no escopo:

- conteúdo e scripts do cliente (`app/`, `componentes/`, `lib/`);
- cabeçalhos HTTP e CSP em `public/_headers`;
- scripts locais (`scripts/`) e automações de CI/CD em `.github/workflows/`;
- cadeia de suprimentos de dependências (`package.json`, `pnpm-lock.yaml`).

## Licença

Todos os direitos reservados. O código está aberto apenas para leitura, sem licença de uso, cópia ou redistribuição (ver [README.md](README.md)).
