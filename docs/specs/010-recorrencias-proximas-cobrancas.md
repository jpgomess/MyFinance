---
title: "010 — Recorrências e próximas cobranças"
labels: [ready-for-agent, spec]
priority: later
depends_on: [001]
status: published
issue: 16
---

## Problem Statement

O app registra cada lançamento isoladamente. Assinaturas, aluguel, mensalidades e contas fixas só aparecem quando a pessoa lembra de lançá-las. Não há como ver “o que vem por aí” nem reconhecer que aquele gasto de todo mês é recorrente. O README já prevê detecção de recorrências, mas ela não existe.

Sem isso, o “Previsto” da spec 001 só funciona se a pessoa criar manualmente cada lançamento futuro, o que é trabalhoso e fácil de esquecer.

## Solution

Detectar padrões recorrentes no histórico e transformá-los em séries confirmadas pela pessoa:

- Sugerir recorrências a partir de descrição, categoria, conta, intervalo e valor consistentes.
- Mostrar “Próximas cobranças” no dashboard e na visão de recorrências.
- Permitir confirmar, ignorar, pausar e encerrar uma recorrência.
- Exibir o impacto no mês e no saldo previsto.

A detecção é determinística e explicável, como os insights atuais. Nada é criado automaticamente sem confirmação.

## User Stories

1. Como pessoa que paga assinaturas, quero que o app detecte cobranças mensais recorrentes, para não precisar lembrar de cada uma.
2. Como pessoa que paga aluguel, quero ver a próxima cobrança, para me planejar.
3. Como pessoa que tem várias assinaturas, quero uma lista de recorrências, para revisar o que pago.
4. Como pessoa que recebe salário, quero detectar receitas recorrentes, para projetar o mês.
5. Como pessoa que tem uma recorrência detectada, quero confirmar que ela existe, para que o app passe a considerá-la.
6. Como pessoa que tem uma falsa recorrência detectada, quero ignorá-la, para não poluir a lista.
7. Como pessoa que cancelou uma assinatura, quero encerrar a recorrência, para que ela não apareça mais.
8. Como pessoa que pausou uma assinatura, quero pausar a recorrência, para manter o histórico sem cobrança futura.
9. Como pessoa que quer entender a sugestão, quero ver em quais lançamentos ela se baseia, para confiar no padrão.
10. Como pessoa que quer ajustar uma recorrência, quero mudar valor, dia ou categoria, para refletir a realidade.
11. Como pessoa que quer prever o mês, quero ver o total de cobranças recorrentes, para saber o compromisso fixo.
12. Como pessoa que quer prever o saldo, quero que as recorrências confirmadas entrem no “Previsto”, para não ser pega de surpresa.
13. Como pessoa que tem recorrência semanal ou anual, quero que o app reconheça mais de uma frequência, para cobrir outros casos.
14. Como pessoa que tem uma cobrança com valor variável, quero que o app aceite variação razoável, para não ignorar contas de luz.
15. Como pessoa que registra a cobrança manualmente, quero que a recorrência seja conciliada com o lançamento, para não duplicar.
16. Como pessoa que usa o app, quero ser avisada quando uma cobrança esperada não aparecer, para não esquecer de lançar.
17. Como pessoa que usa leitor de tela, quero que a lista de próximas cobranças tenha data, valor e status, para navegar sem depender de cor.
18. Como pessoa que usa o app, quero poder desligar a detecção, para não receber sugestões se não quiser.
19. Como pessoa que usa o app, quero que a detecção não crie lançamentos sozinha, para manter controle sobre o histórico.
20. Como pessoa que usa o app, quero ver o impacto de uma recorrência no orçamento, para ajustar limites.

## Implementation Decisions

- **Seam principal**: um detector puro que recebe o histórico de lançamentos e devolve candidatos com evidência (lançamentos que sustentam o padrão), frequência estimada, próximo vencimento, valor típico e confiança. A UI lista os candidatos; confirmar é uma ação explícita.
- **Agrupamento**: por descrição normalizada + conta + tipo + categoria. Não agrupar apenas por valor, para evitar falsos positivos.
- **Frequência**: começar por mensal e semanal; anual pode entrar se houver histórico suficiente. O intervalo é estimado pela mediana das diferenças entre datas, com tolerância de alguns dias.
- **Valor**: usar mediana e uma faixa de tolerância (ex.: ±20%) para aceitar contas variáveis; valores muito diferentes quebram o padrão ou geram alerta.
- **Mínimo de evidência**: pelo menos três ocorrências para sugerir; duas apenas se a pessoa confirmar manualmente. A regra é de domínio e testável.
- **Persistência**: uma tabela de recorrências confirmadas (usuário, descrição, conta, categoria, tipo, frequência, dia/intervalo, valor de referência, status, próxima data). Candidatos detectados não são persistidos até confirmação.
- **Status**: `ativa`, `pausada`, `encerrada`. Encerrar preserva o histórico; não apaga.
- **Conciliação**: ao registrar um lançamento compatível na janela esperada, marcar a ocorrência como cumprida e avançar a próxima data. Sem criação automática nesta spec.
- **Projeção**: recorrências ativas alimentam o “Previsto” da spec 001 apenas como linhas projetadas, claramente separadas dos lançamentos reais. O saldo previsto deve indicar que inclui projeções.
- **Dashboard**: card “Próximas cobranças” com os próximos itens e total do mês; link para a lista completa.
- **Alertas**: “cobrança esperada não registrada” após a data passar sem lançamento correspondente. Sem e-mail/push nesta spec.
- **Desligar**: uma preferência por usuário para não gerar sugestões; recorrências já confirmadas continuam.
- Depende da spec 001 para a separação realizado/previsto e para o saldo previsto.

## Testing Decisions

- Bons testes verificam o detector com séries sintéticas: mensal estável, mensal com variação de valor, semanal, intervalo irregular, duas ocorrências, uma ocorrência e lançamentos parecidos que não são recorrência.
- Testar falsos positivos: mesmo valor em meses diferentes com descrições diferentes; mesma descrição em contas diferentes; compras pontuais repetidas.
- Testar a escolha da próxima data com meses de 28/30/31 dias e virada de ano.
- Testar a conciliação: lançamento na janela, fora da janela, valor dentro/fora da tolerância e lançamento duplicado.
- Testar a projeção: recorrência ativa entra no previsto; pausada/encerrada não entra.
- Prior art: funções puras de `analytics`/`dates`, com datas fixas. O detector é mais uma função pura, sem banco.
- Verificação manual: criar um histórico de três meses com uma assinatura, conferir a sugestão e a evidência; confirmar, registrar a próxima cobrança e conferir a conciliação; pausar e conferir a projeção.

## Out of Scope

- Criação automática de lançamentos futuros.
- Cancelamento de assinaturas em sites externos.
- Integração com e-mail ou calendário.
- Detecção de parcelamentos.
- Alertas por push/e-mail.
- Previsão de saldo com modelos estatísticos; a projeção é baseada em recorrências confirmadas.

## Further Notes

- A detecção precisa ser explicável: “detectamos porque houve três cobranças de aproximadamente R$ X nos dias Y dos últimos três meses” é mais confiável que um score opaco.
- Não criar lançamentos automaticamente é uma decisão de confiança: o histórico financeiro deve refletir o que aconteceu, não o que o app acha que vai acontecer.
- Recorrências e orçamento se complementam: uma assinatura confirmada deve consumir o limite da categoria quando a cobrança for realizada, e aparecer como compromisso futuro antes disso.
