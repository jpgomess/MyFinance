## Fluxo de git (obrigatório)

- Nunca modifique arquivos nem faça commit na branch `master`.
- Antes de qualquer alteração, rode `git branch --show-current`.
- Se estiver na `main`, crie uma branch (`feat/...` ou `fix/...`) e só então trabalhe.
- Faça commits pequenos, um por passo que funciona.
- Nunca faça push, merge, rebase nem `git reset --hard` sem eu pedir.

## Agent skills

### Issue tracker

Issues e specs vivem nas GitHub Issues de `jpgomess/MyFinance`, operadas pelo `gh` CLI. Ver `docs/agents/issue-tracker.md`.

### Domain docs

Contexto único: `GLOSSARY.md` na raiz e ADRs em `docs/adr/`. Ver `docs/agents/domain.md`.

### Auditorias e specs

Antes de propor mudanças de produto ou interface, leia a auditoria mais recente em `docs/audits/` e o índice de specs em `docs/specs/README.md`. As specs trazem prioridade, dependências e decisões de teste; não duplique uma recomendação já especificada.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
