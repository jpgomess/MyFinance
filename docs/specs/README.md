# Specs — MyFinance

Specs derivadas da [auditoria de produto e interface de 2026-12-03](../audits/2026-12-03-auditoria-produto-ux.md).

Cada arquivo segue o template do fluxo `/to-spec`: problema → solução → histórias de usuário → decisões de implementação → decisões de teste → fora de escopo → notas. Os specs são escritos para serem implementados por um agente com contexto do repositório, sem entrevista adicional.

## Por que 12 specs

A auditoria rendeu 18 problemas e 10 áreas de recomendação. Agrupar tudo em uma spec produziria um documento impossível de revisar e de entregar em partes; separar cada recomendação produziria dezenas de tickets interdependentes. O corte abaixo segue três critérios:

1. **Uma spec = um resultado observável para a pessoa usuária.** Não é uma camada técnica nem um arquivo.
2. **Seams compartilhados ficam juntos.** Tudo que depende da mesma regra de datas, do mesmo shell ou do mesmo motor de sugestão entra na mesma spec, para não duplicar lógica.
3. **Dependências explícitas.** Uma spec só começa quando as bloqueadoras estão fechadas; o grafo abaixo mostra a ordem.

As specs de prioridade `later` (orçamento, recorrências, configurações, performance) são produto novo, não correção. Elas ficam separadas para não competir com a fundação.

## Índice

| #   | Spec                                                                                            | Prioridade | Depende de    | Status   |
| --- | ----------------------------------------------------------------------------------------------- | ---------- | ------------- | -------- |
| 001 | [Confiança nos números: datas realizadas vs. previstas](001-confianca-numeros.md)               | now        | —             | rascunho |
| 002 | [Contas e categorias: ciclo de vida seguro e detalhe](002-contas-categorias-ciclo-de-vida.md)   | now        | —             | rascunho |
| 003 | [Fundação mobile, acessibilidade e sistema visual](003-fundacao-mobile-acessibilidade.md)       | now        | —             | rascunho |
| 004 | [Dashboard: primeira tela, período compacto e leitura dos KPIs](004-dashboard-primeira-tela.md) | now        | 001, 003      | rascunho |
| 005 | [Lançamentos: entrada rápida e lista mobile](005-lancamentos-entrada-rapida-lista.md)           | next       | 003           | rascunho |
| 006 | [Importação OFX assistida](006-importacao-ofx-assistida.md)                                     | next       | 005           | rascunho |
| 007 | [Gráficos: paleta única e leitura acessível](007-graficos-paleta-acessivel.md)                  | next       | 001, 003      | rascunho |
| 008 | [Autenticação, onboarding e confiança](008-auth-onboarding-confianca.md)                        | next       | 003           | rascunho |
| 009 | [Orçamento por categoria](009-orcamento-por-categoria.md)                                       | later      | 001, 007      | rascunho |
| 010 | [Recorrências e próximas cobranças](010-recorrencias-proximas-cobrancas.md)                     | later      | 001           | rascunho |
| 011 | [Configurações, portabilidade e descoberta](011-configuracoes-portabilidade-descoberta.md)      | later      | 002, 003, 008 | rascunho |
| 012 | [Performance e escala do dashboard](012-performance-escala-dashboard.md)                        | later      | 001, 004      | rascunho |

## Ordem de execução sugerida

### Onda 1 — confiança e fundação

- **001** e **002** podem correr em paralelo: uma corrige a semântica de datas, a outra o ciclo de vida de contas/categorias.
- **003** é pré-requisito visual de quase tudo; pode começar junto, mas deve ser concluída antes de 004, 005 e 007.

### Onda 2 — primeira tela e uso diário

- **004** depois de 001 e 003.
- **005** depois de 003.
- **007** depois de 001 e 003.
- **006** depois de 005 (só pelo ponto de entrada).
- **008** depois de 003.

### Onda 3 — produto novo

- **009** depois de 001 e 007.
- **010** depois de 001.
- **011** depois de 002, 003 e 008.
- **012** depois de 001 e 004.

## O que ficou de fora das specs

Itens da auditoria que já estão bons e não precisam de spec: formatação pt-BR, uso de centavos, estados vazios existentes, abas do dashboard via URL, drill-down, componentes shadcn, contraste básico e os insights determinísticos. O objetivo é não reescrever o que funciona.

Também não há spec para “contratar design” ou “revisar textos legais”: a spec 008 cria a estrutura das páginas, mas a revisão jurídica é humana.

## Publicação no issue tracker

O repositório usa GitHub Issues (`docs/agents/issue-tracker.md`). O `gh` CLI **não está instalado** nesta máquina e não há `GH_TOKEN`, então os specs ficaram como arquivos versionados em vez de issues.

Quando o `gh` estiver disponível:

```bash
# conferir o alvo antes do primeiro create
gh repo view --json nameWithOwner

# publicar cada spec
gh issue create \
  --title "001 — Confiança nos números: datas realizadas vs. previstas" \
  --body-file docs/specs/001-confianca-numeros.md \
  --label ready-for-agent
```

Para dependências nativas:

```bash
gh issue edit <filha> --add-blocked-by <bloqueadora>
```

Alternativa sem sub-issues/dependências: incluir `Part of #<pai>` e `Blocked by: #<n>` no topo do corpo.

O label `ready-for-agent` é o único necessário; o `/to-spec` não pede triagem adicional. Cada arquivo tem frontmatter com `priority`, `depends_on` e `status` para facilitar a publicação automatizada.

## Manutenção

- Ao implementar uma spec, mover o status para `em andamento`/`concluída` no frontmatter e no índice.
- Se uma decisão mudar durante a implementação, atualizar a spec antes de fechar a issue; o arquivo é a fonte de contexto para sessões futuras.
- Se uma spec crescer demais, dividir pelo critério “um resultado observável”, não por camada técnica.
- A auditoria original não deve ser editada; correções e novas descobertas entram em uma auditoria nova com data.
