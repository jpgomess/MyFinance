# Glossário — MyFinance

Termos de domínio usados na interface, nos testes e nos documentos. A data de referência é sempre “hoje” no fuso `America/Sao_Paulo`, comparada por data civil (`YYYY-MM-DD`).

## Dinheiro e tempo

### Realizado

Lançamento com data menor ou igual a hoje. Entra em todo saldo, total, média, gráfico e insight apresentado como realizado.

### Previsto

Lançamento com data posterior a hoje. É um lançamento normal com data futura, não um status separado. Nunca é somado aos totais realizados; aparece em bloco, coluna ou selo próprio.

### Saldo hoje

Saldo inicial das contas mais receitas, menos despesas e o efeito das transferências realizadas até hoje. Exclui lançamentos previstos e é o mesmo número em qualquer tela.

### Previsto para <data>

Projeção do saldo das contas depois de aplicar os lançamentos previstos até a data informada. É exibido separado do saldo hoje, nunca no mesmo total.

### Resultado

Receitas menos despesas realizadas em um período. Transferências não entram no resultado.

### Patrimônio líquido

Soma dos saldos hoje de todas as contas ativas. Contas arquivadas ficam fora do patrimônio atual e aparecem apenas no histórico. Transferências entre contas próprias não alteram o total.

### Fatura atual

Soma das despesas realizadas de uma conta do tipo cartão de crédito no mês corrente. É uma leitura derivada, separada do saldo da conta; transferências e lançamentos previstos não entram.

## Ciclo de vida

### Arquivar / Arquivada

Tirar uma conta ou categoria das listas, seletores e do patrimônio atual sem apagar lançamentos. O histórico continua visível e os nomes continuam aparecendo em relatórios antigos. Reativar devolve a entidade ao uso normal.

### Exclusão definitiva

Remoção permanente de uma conta ou categoria **sem lançamentos**. Nunca é oferecida quando existe histórico; nesse caso, o caminho é arquivar.

### Mesclar categorias

Mover todos os lançamentos de uma categoria para outra do mesmo tipo e arquivar a origem na mesma operação. Consolida duplicidades sem perder o histórico.

## Lançamentos

### Lançamento

Receita, despesa ou transferência registrada em uma conta. Valores são armazenados em centavos e o tipo define o efeito no saldo.

### Transferência

Movimentação entre duas contas próprias. Não é receita nem despesa e não altera o resultado ou o patrimônio líquido total.

### Selo “Previsto”

Marcação textual e acessível aplicada a lançamentos com data posterior a hoje, na lista e na edição.
