import type { Transaction } from "./types";

type SummaryTransaction = Pick<
  Transaction,
  "type" | "amountCents" | "categoryId"
>;

export type CategoryExpense = {
  categoryId: string;
  totalCents: number;
};

export type PeriodSummary = {
  incomeCents: number;
  expenseCents: number;
  balanceCents: number;
  transactionCount: number;
  expensesByCategory: CategoryExpense[];
};

/**
 * Resume receitas e despesas de um período. Transferências são movimentações
 * entre contas próprias e por isso não entram em nenhum total.
 */
export function summarizeTransactions(
  transactions: readonly SummaryTransaction[],
): PeriodSummary {
  let incomeCents = 0;
  let expenseCents = 0;
  let transactionCount = 0;
  const expenses = new Map<string, number>();

  for (const transaction of transactions) {
    if (transaction.type === "transfer") {
      continue;
    }

    transactionCount += 1;

    if (transaction.type === "income") {
      incomeCents += transaction.amountCents;
      continue;
    }

    expenseCents += transaction.amountCents;

    if (transaction.categoryId) {
      expenses.set(
        transaction.categoryId,
        (expenses.get(transaction.categoryId) ?? 0) + transaction.amountCents,
      );
    }
  }

  const expensesByCategory = [...expenses.entries()]
    .map(([categoryId, totalCents]) => ({ categoryId, totalCents }))
    .sort((a, b) => b.totalCents - a.totalCents);

  return {
    incomeCents,
    expenseCents,
    balanceCents: incomeCents - expenseCents,
    transactionCount,
    expensesByCategory,
  };
}
