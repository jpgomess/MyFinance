# Issue tracker: GitHub

Issues e specs deste repositório vivem como GitHub Issues. Use o CLI `gh` para todas as operações.

## Convenções

- **Criar uma issue**: `gh issue create --title "..." --body "..."`. Use heredoc para corpos multilinha.
- **Ler uma issue**: `gh issue view <número> --json number,title,body,labels,comments`.
- **Listar issues**: `gh issue list --state open --json number,title,body,labels,comments --jq '[.[] | {number, title, body, labels: [.labels[].name], comments: [.comments[].body]}]'` com os filtros `--label` e `--state` adequados.
- **Tornar uma issue sub-issue de outra**: `gh issue create --parent <pai> ...`, ou `gh issue edit <pai> --add-sub-issue <filha>` (`gh` 2.94+). Em `gh` mais antigo: `gh api --method POST repos/<owner>/<repo>/issues/<pai>/sub_issues -F sub_issue_id=<id-do-banco>` (id numérico do banco, como em **Bloqueio** abaixo). Sem sub-issues, ponha `Part of #<pai>` no topo do corpo da filha.
- **Bloqueio**: as **dependências nativas** do GitHub são a representação canônica, visível na UI. Adicione a aresta com `gh issue create --blocked-by <n>,<n> ...` ou `gh issue edit <filha> --add-blocked-by <bloqueadora>` (`gh` 2.94+). Em `gh` mais antigo: `gh api --method POST repos/<owner>/<repo>/issues/<filha>/dependencies/blocked_by -F issue_id=<id-do-banco-da-bloqueadora>`, onde `<id-do-banco>` é o **id numérico do banco** da bloqueadora (`gh api repos/<owner>/<repo>/issues/<n> --jq .id`, _não_ o `#número` nem o `node_id`). Onde dependências não existirem, use uma linha `Blocked by: #<n>, #<n>` no topo do corpo da filha. Uma ticket está desbloqueada quando todas as bloqueadoras estão fechadas.
- **Contar bloqueadoras abertas**: `gh api repos/<owner>/<repo>/issues/<n> --jq .issue_dependencies_summary.blocked_by` (só bloqueadoras abertas; 0 significa que dá para começar). `gh issue view <n> --json blockedBy` também lista bloqueadoras fechadas, então filtre: `--jq '[.blockedBy.nodes[] | select(.state == "OPEN")] | length'`.
- **Comentar numa issue**: `gh issue comment <número> --body "..."`
- **Aplicar / remover labels**: `gh issue edit <número> --add-label "..."` / `--remove-label "..."`
- **Fechar**: poste a explicação com `gh issue comment <número> --body "..."`, depois `gh issue close <número>`. Numa issue já fechada, `gh issue close --comment` descarta o comentário e ainda assim sai com código 0.

O repositório é inferido de `git remote -v`; o `gh` faz isso automaticamente quando rodado dentro do clone.

Abra issues apenas no repositório do próprio usuário. Nunca abra issues em `mattpocock/skills` (o repo de origem destas skills) a menos que o usuário seja dono dele. Em um fork, o `gh` pode assumir o repositório pai (upstream), então antes do primeiro `gh issue create` da sessão, confira o alvo com `gh repo view --json nameWithOwner` e confirme com o usuário se não for o repositório dele.

## Pull requests como superfície de triagem

**PRs como superfície de pedidos: não.** _(Mude para `yes` se este repositório trata PRs externos como pedidos de feature; o `/triage` lê esta flag.)_

Quando estiver em `yes`, PRs passam pelos mesmos labels e estados das issues, usando os equivalentes `gh pr`:

- **Ler um PR**: `gh pr view <número>`, depois `gh pr view <número> --comments` (fora de um TTY, `--comments` imprime apenas os comentários, não o corpo) e `gh pr diff <número>` para o diff.
- **Listar PRs externos para triagem**: `gh api --paginate 'repos/{owner}/{repo}/pulls?state=open' --jq '.[] | select(.author_association | IN("OWNER","MEMBER","COLLABORATOR") | not) | {number, title, author: .user.login, author_association, labels: [.labels[].name]}'`.
- **Comentar / rotular / fechar**: `gh pr comment`, `gh pr edit --add-label`/`--remove-label`, `gh pr close`.

O GitHub compartilha um único espaço de numeração entre issues e PRs, então um `#42` isolado pode ser qualquer um dos dois: resolva com `gh pr view 42` e caia para `gh issue view 42`.

## Quando uma skill diz "publique no issue tracker"

Crie uma GitHub Issue.

## Quando uma skill diz "busque a ticket relevante"

Leia como em **Ler uma issue** acima.

## Operações de wayfinding

Usado por `/wayfinder`. O **mapa** é uma única issue com **issues filhas** como tickets.

- **Mapa**: uma única issue com o label `wayfinder:map`, contendo o corpo com Notas / Decisões até agora / Névoa. `gh issue create --label wayfinder:map`.
- **Ticket filho**: uma issue ligada ao mapa como sub-issue do GitHub (ver **Tornar uma issue sub-issue de outra**). Onde sub-issues não estiverem habilitadas, adicione a filha a uma task list no corpo do mapa e ponha `Part of #<mapa>` no topo do corpo da filha. Labels: `wayfinder:<tipo>` (`research`/`prototype`/`grilling`/`task`). Uma vez assumida, a ticket fica atribuída ao dev que a conduz.
- **Bloqueio**: ver **Bloqueio** em Convenções.
- **Consulta de fronteira**: liste as sub-issues abertas do mapa sem assignee e sem bloqueadora aberta, na ordem do mapa; a primeira vence. `gh api --paginate repos/{owner}/{repo}/issues/<mapa>/sub_issues --jq '.[] | select(.state == "open" and (.assignees | length) == 0 and .issue_dependencies_summary.blocked_by == 0) | "#\(.number) \(.title)"'`. Sem sub-issues, leia as filhas da task list do mapa e descarte as que tiverem assignee ou uma issue aberta na linha `Blocked by`.
- **Assumir**: `gh issue edit <n> --add-assignee @me`, a primeira escrita da sessão.
- **Resolver**: `gh issue comment <n> --body "<resposta>"`, depois `gh issue close <n>`, depois acrescente um ponteiro de contexto (resumo + link) em Decisões até agora do mapa.
