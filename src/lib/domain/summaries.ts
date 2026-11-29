import type { Transaction } from "./types";
import { monthsInDateRange } from "./dates";

export { averagePerMonth, monthlyAverage, averageMonthly } from "./dates";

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
  monthCount: number;
  months: number;
  averageIncomeCents: number;
  averageExpenseCents: number;
  averageBalanceCents: number;
  incomePerMonthCents: number;
  expensePerMonthCents: number;
  balancePerMonthCents: number;
  monthlyIncomeCents: number;
  monthlyExpenseCents: number;
  monthlyBalanceCents: number;
  averageMonthlyIncomeCents: number;
  averageMonthlyExpenseCents: number;
  averageMonthlyBalanceCents: number;
};

type DateRangeLike = { from?: string; to?: string; months?: number };

function resolveMonthCount(
  rangeOrMonths?:
    number | string | { from?: string; to?: string; months?: number },
  toArg?: string,
): number {
  if (typeof rangeOrMonths === "number") {
    return rangeOrMonths > 0 ? rangeOrMonths : 1;
  }

  if (typeof rangeOrMonths === "string") {
    if (typeof toArg === "string") {
      return monthsInDateRange(rangeOrMonths, toArg);
    }
    return 1;
  }

  if (rangeOrMonths && typeof rangeOrMonths === "object") {
    const value = rangeOrMonths as DateRangeLike;
    if (typeof value.months === "number" && value.months > 0) {
      return value.months;
    }
    if (typeof value.from === "string" && typeof value.to === "string") {
      return monthsInDateRange(value.from, value.to);
    }
    if (typeof value.from === "string" && typeof value.to === "undefined") {
      return 1;
    }
  }

  return 1;
}

/**
 * Resume receitas e despesas de um período. Transferências são movimentações
 * entre contas próprias e por isso não entram em nenhum total.
 *
 * O segundo argumento pode ser a quantidade de meses do período, um intervalo
 * `{ from, to }` ou as datas `from` e `to` posicionais, usados para calcular
 * as médias mensais. Quando omitido, assume-se um único mês.
 */
export function summarizeTransactions(
  transactions: readonly SummaryTransaction[],
  rangeOrMonths?:
    number | string | { from?: string; to?: string; months?: number },
  toArg?: string,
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

  const balanceCents = incomeCents - expenseCents;
  const months = resolveMonthCount(rangeOrMonths, toArg);
  const safeMonths = months > 0 ? months : 1;
  const averageIncomeCents = incomeCents / safeMonths;
  const averageExpenseCents = expenseCents / safeMonths;
  const averageBalanceCents = balanceCents / safeMonths;

  return {
    incomeCents,
    expenseCents,
    balanceCents,
    transactionCount,
    expensesByCategory,
    monthCount: safeMonths,
    months: safeMonths,
    averageIncomeCents,
    averageExpenseCents,
    averageBalanceCents,
    incomePerMonthCents: averageIncomeCents,
    expensePerMonthCents: averageExpenseCents,
    balancePerMonthCents: averageBalanceCents,
    monthlyIncomeCents: averageIncomeCents,
    monthlyExpenseCents: averageExpenseCents,
    monthlyBalanceCents: averageBalanceCents,
    averageMonthlyIncomeCents: averageIncomeCents,
    averageMonthlyExpenseCents: averageExpenseCents,
    averageMonthlyBalanceCents: averageBalanceCents,
  };
}
