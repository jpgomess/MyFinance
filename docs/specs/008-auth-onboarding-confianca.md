---
title: "008 — Autenticação, onboarding e confiança"
labels: [ready-for-agent, spec]
priority: next
depends_on: [003]
status: published
issue: 14
---

## Problem Statement

O login não fecha o ciclo de confiança de um app de finanças. Não há “Esqueci minha senha”, não há como mostrar a senha digitada, não há links de termos ou privacidade e o cadastro não explica o que acontece depois. O painel esquerdo do login usa fatos de engenharia (“valores em centavos”, “dados isolados por usuário”) em vez de mostrar o produto e um benefício por linha.

O primeiro acesso é um beco sem saída: a pessoa cai em um dashboard com cinco zeros, filtros e gráficos vazios, e o CTA leva a “Crie uma conta primeiro”. Não há um caminho guiado para criar a primeira conta, registrar o primeiro lançamento ou importar um extrato. Depois do cadastro, a pessoa é mandada para o login mesmo quando a confirmação de e-mail está desativada no projeto.

## Solution

- Fluxo completo de recuperação de senha (solicitar e redefinir).
- Mostrar/ocultar senha nos formulários.
- Páginas de privacidade e termos, com links no login, no cadastro e no app.
- Onboarding de três passos no primeiro acesso: criar conta → registrar ou importar → ver o painel, com checklist derivado do estado real.
- Cadastro autentica direto quando a sessão é retornada; caso contrário, explica a confirmação de e-mail.
- Painel do login mostra um recorte do produto com números de exemplo e um benefício por linha.

## User Stories

1. Como pessoa que esqueceu a senha, quero solicitar um link de redefinição pelo e-mail, para recuperar o acesso.
2. Como pessoa que esqueceu a senha, quero uma mensagem neutra (“se o e-mail existir, enviaremos um link”), para não expor quem tem conta.
3. Como pessoa que recebeu o link, quero definir uma nova senha, para voltar a entrar.
4. Como pessoa que define uma nova senha, quero confirmação e requisitos claros, para não errar.
5. Como pessoa que define uma nova senha, quero ser levada ao login ou ao app com a nova senha, para concluir o fluxo.
6. Como pessoa que digita a senha, quero mostrar/ocultar, para conferir antes de entrar.
7. Como pessoa que se cadastra, quero saber se preciso confirmar o e-mail, para não ficar presa na tela de login.
8. Como pessoa que se cadastra com confirmação desativada, quero entrar direto no app, para começar sem atrito.
9. Como pessoa que se cadastra, quero ver o que fazer depois, para não encarar um dashboard vazio.
10. Como pessoa no primeiro acesso, quero um checklist de três passos, para saber por onde começar.
11. Como pessoa no primeiro acesso, quero criar uma “Conta corrente” sugerida, para não inventar um nome.
12. Como pessoa no primeiro acesso, quero registrar meu primeiro lançamento ou importar um extrato, para ver o app funcionando.
13. Como pessoa no primeiro acesso, quero que o checklist marque o que já fiz, para acompanhar o progresso.
14. Como pessoa no primeiro acesso, quero poder dispensar o onboarding, para não ser bloqueada.
15. Como pessoa que usa o app, quero acessar a política de privacidade, para saber como meus dados são tratados.
16. Como pessoa que usa o app, quero acessar os termos de uso, para conhecer as regras do serviço.
17. Como pessoa que se cadastra, quero um link para privacidade e termos antes de criar a conta, para consentir com informação.
18. Como pessoa que usa o app, quero ver uma frase clara sobre quem vê meus dados, para confiar no produto.
19. Como pessoa que visita o login, quero ver um recorte real do produto, para entender o que vou receber.
20. Como pessoa que visita o login, quero um benefício por linha em vez de detalhes técnicos, para decidir se vale criar conta.
21. Como pessoa que usa leitor de tela, quero que o checklist e os erros sejam anunciados, para navegar sem depender de cor.
22. Como pessoa que usa o app, quero encontrar “Privacidade”, “Termos” e “Sair” em um lugar previsível, para não procurar.

## Implementation Decisions

- **Seam principal**: um resolvedor puro de estado de onboarding que recebe contas e lançamentos e devolve os passos concluídos/pendentes. A UI só renderiza. O estado não é persistido em banco; é derivado dos dados reais, então nunca fica dessincronizado.
- **Recuperação**: usar o fluxo de e-mail do Supabase. A solicitação não revela se o e-mail existe. O link retorna para uma rota de redefinição com sessão temporária; validar a nova senha com o schema existente e tratar link expirado com mensagem clara.
- **Mostrar senha**: botão com rótulo acessível dentro do campo, presente em login, cadastro e redefinição. Não altera o valor.
- **Cadastro**: se a resposta do Supabase trouxer sessão, redirecionar para o dashboard; se não, mostrar a mensagem de confirmação de e-mail existente. A decisão é da ação de servidor, não da UI.
- **Onboarding**: no dashboard sem contas, mostrar um cartão de primeiros passos com três itens e links diretos. O passo 1 sugere criar uma conta do tipo corrente com nome padrão editável; o passo 2 oferece “Registrar lançamento” e “Importar extrato”; o passo 3 aparece quando existe pelo menos um lançamento realizado. Um botão “Dispensar” esconde o cartão localmente.
- **Páginas legais**: criar páginas estáticas de privacidade e termos com conteúdo inicial em pt-BR, deixando explícito que o texto deve passar por revisão jurídica antes de produção. Links no rodapé do login/cadastro e na folha “Mais”/menu de conta.
- **Painel do login**: substituir os três bullets técnicos por um mini recorte do dashboard (valores estáticos de exemplo, sem dados reais) e três benefícios em linguagem de produto: “Veja para onde seu dinheiro foi”, “Registre um gasto em segundos”, “Só você vê seus lançamentos”.
- **LGPD**: a página de privacidade descreve quais dados são coletados (e-mail, lançamentos, contas, categorias), onde ficam (Supabase), para que servem e como solicitar exclusão/exportação, apontando para o fluxo da spec 011 quando existir.
- **Navegação**: “Privacidade” e “Termos” entram na folha “Mais” (mobile) e no menu de conta (desktop) definidos na spec 003.
- Depende da spec 003 para a folha “Mais”, o menu de conta e os toasts.

## Testing Decisions

- Bons testes verificam o resolvedor de onboarding: sem contas, com conta e sem lançamento, com lançamento, com conta arquivada e com lançamento previsto.
- Testar a validação de redefinição: e-mail inválido, senha curta, confirmação divergente, link expirado (estado de erro).
- Testar que a solicitação de redefinição retorna a mesma mensagem para e-mail existente e inexistente.
- Testar que o cadastro decide entre redirecionar e mostrar confirmação conforme a presença de sessão.
- Prior art: `validation/auth` já cobre e-mail/senha no cadastro; estender para redefinição. O resolvedor de onboarding é uma função pura testável.
- Verificação manual: solicitar redefinição, abrir o link, definir senha e entrar; cadastrar uma conta nova e percorrer o checklist; conferir leitura por teclado e leitor de tela nos formulários e no checklist.

## Out of Scope

- MFA, login social e passkeys.
- Templates de e-mail personalizados no Supabase.
- Revisão jurídica final dos textos de privacidade/termos.
- Exclusão de conta e exportação de dados (spec 011).
- Onboarding com dados de demonstração persistidos.

## Further Notes

- A recuperação de senha é obrigatória para um app de finanças; sem ela, um usuário que esquece a senha perde o acesso ao próprio histórico.
- O onboarding deve ser derivado do estado, não um “tour” com passos artificiais. Se a pessoa já tem conta e lançamento, o cartão não aparece.
- O painel do login é a primeira impressão do produto; mostrar um dashboard de exemplo comunica mais do que explicar centavos e RLS.
- Os textos legais precisam de revisão humana antes de produção; a spec entrega a estrutura e o lugar, não substitui aconselhamento jurídico.
