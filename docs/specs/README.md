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

| #   | Spec                                                                                            | Issue                                                  | Prioridade | Depende de    | Status       |
| --- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------ | ---------- | ------------- | ------------ |
| 001 | [Confiança nos números: datas realizadas vs. previstas](001-confianca-numeros.md)               | [#7](https://github.com/jpgomess/MyFinance/issues/7)   | now        | —             | concluída    |
| 002 | [Contas e categorias: ciclo de vida seguro e detalhe](002-contas-categorias-ciclo-de-vida.md)   | [#8](https://github.com/jpgomess/MyFinance/issues/8)   | now        | —             | implementada |
| 003 | [Fundação mobile, acessibilidade e sistema visual](003-fundacao-mobile-acessibilidade.md)       | [#9](https://github.com/jpgomess/MyFinance/issues/9)   | now        | —             | publicada    |
| 004 | [Dashboard: primeira tela, período compacto e leitura dos KPIs](004-dashboard-primeira-tela.md) | [#10](https://github.com/jpgomess/MyFinance/issues/10) | now        | 001, 003      | publicada    |
| 005 | [Lançamentos: entrada rápida e lista mobile](005-lancamentos-entrada-rapida-lista.md)           | [#11](https://github.com/jpgomess/MyFinance/issues/11) | next       | 003           | publicada    |
| 006 | [Importação OFX assistida](006-importacao-ofx-assistida.md)                                     | [#12](https://github.com/jpgomess/MyFinance/issues/12) | next       | 005           | publicada    |
| 007 | [Gráficos: paleta única e leitura acessível](007-graficos-paleta-acessivel.md)                  | [#13](https://github.com/jpgomess/MyFinance/issues/13) | next       | 001, 003      | publicada    |
| 008 | [Autenticação, onboarding e confiança](008-auth-onboarding-confianca.md)                        | [#14](https://github.com/jpgomess/MyFinance/issues/14) | next       | 003           | publicada    |
| 009 | [Orçamento por categoria](009-orcamento-por-categoria.md)                                       | [#15](https://github.com/jpgomess/MyFinance/issues/15) | later      | 001, 007      | publicada    |
| 010 | [Recorrências e próximas cobranças](010-recorrencias-proximas-cobrancas.md)                     | [#16](https://github.com/jpgomess/MyFinance/issues/16) | later      | 001           | publicada    |
| 011 | [Configurações, portabilidade e descoberta](011-configuracoes-portabilidade-descoberta.md)      | [#17](https://github.com/jpgomess/MyFinance/issues/17) | later      | 002, 003, 008 | publicada    |
| 012 | [Performance e escala do dashboard](012-performance-escala-dashboard.md)                        | [#18](https://github.com/jpgomess/MyFinance/issues/18) | later      | 001, 004      | publicada    |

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

## Specs publicadas

As 12 specs estão publicadas como GitHub Issues no repositório `jpgomess/MyFinance`, com o label `ready-for-agent` e dependências nativas (`blocked by`) configuradas. O corpo de cada issue é o conteúdo do arquivo correspondente; o arquivo versionado continua sendo a fonte de contexto para sessões futuras.

| Onda                           | Issues                                                                                                                                                                                                                                                                                 |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 — confiança e fundação       | [#7](https://github.com/jpgomess/MyFinance/issues/7), [#8](https://github.com/jpgomess/MyFinance/issues/8), [#9](https://github.com/jpgomess/MyFinance/issues/9)                                                                                                                       |
| 2 — primeira tela e uso diário | [#10](https://github.com/jpgomess/MyFinance/issues/10), [#11](https://github.com/jpgomess/MyFinance/issues/11), [#12](https://github.com/jpgomess/MyFinance/issues/12), [#13](https://github.com/jpgomess/MyFinance/issues/13), [#14](https://github.com/jpgomess/MyFinance/issues/14) |
| 3 — produto novo               | [#15](https://github.com/jpgomess/MyFinance/issues/15), [#16](https://github.com/jpgomess/MyFinance/issues/16), [#17](https://github.com/jpgomess/MyFinance/issues/17), [#18](https://github.com/jpgomess/MyFinance/issues/18)                                                         |

Para publicar uma spec nova:

```bash
gh issue create \
  --title "013 — Título da spec" \
  --body-file docs/specs/013-nome-da-spec.md \
  --label ready-for-agent
```

Para dependências nativas:

```bash
gh issue edit <filha> --add-blocked-by <bloqueadora>
```

O label `ready-for-agent` é o único necessário; o `/to-spec` não pede triagem adicional. Cada arquivo tem frontmatter com `priority`, `depends_on`, `status` e `issue` para manter a rastreabilidade com a issue publicada.

## Manutenção

- Ao implementar uma spec, mover o status para `em andamento`/`concluída` no frontmatter e no índice.
- Se uma decisão mudar durante a implementação, atualizar a spec antes de fechar a issue; o arquivo é a fonte de contexto para sessões futuras.
- Se uma spec crescer demais, dividir pelo critério “um resultado observável”, não por camada técnica.
- A auditoria original não deve ser editada; correções e novas descobertas entram em uma auditoria nova com data.
