import { addDays, parseISO } from "date-fns";

import {
  buildCategoryBreakdown,
  buildDailySeries,
  buildMonthlySeries,
  buildWeekdayBreakdown,
  topTransactions,
  type AnalyticsTransaction,
  type CategoryBreakdownItem,
  type DailyPoint,
  type MonthlyPoint,
  type TopTransaction,
  type WeekdayPoint,
} from "./analytics";
import { monthsInDateRange, toISODate, type DateRange } from "./dates";
import { summarizeTransactions, type PeriodSummary } from "./summaries";

/**
 * Separa lançamentos pelo critério único de data: realizado até hoje,
 * previsto depois de hoje. A comparação é por data civil (YYYY-MM-DD).
 */
export function splitTransactionsByRealized<T extends { date: string }>(
  transactions: readonly T[],
  today: string,
): { realized: T[]; projected: T[] } {
  const realized: T[] = [];
  const projected: T[] = [];

  for (const transaction of transactions) {
    if (transaction.date <= today) {
      realized.push(transaction);
    } else {
      projected.push(transaction);
    }
  }

  return { realized, projected };
}

export function isProjectedTransaction(
  transaction: { date: string },
  today: string,
): boolean {
  return transaction.date > today;
}

export type PeriodPatterns = {
  /** Dias já decorridos do intervalo, usados nas médias diárias. */
  dayCount: number;
  averageDailyExpenseCents: number;
  daysWithoutExpense: number;
  biggestExpenseDay: DailyPoint | null;
};

export type PeriodAnalysis = {
  range: DateRange;
  today: string;
  /** Recorte realizado do intervalo; `null` quando o período ainda não começou. */
  realizedRange: DateRange | null;
  /** Recorte previsto do intervalo; `null` quando não há datas futuras no período. */
  projectedRange: DateRange | null;
  hasStarted: boolean;
  hasProjected: boolean;
  realized: PeriodSummary;
  projected: PeriodSummary;
  dailySeries: DailyPoint[];
  monthlySeries: MonthlyPoint[];
  weekdays: WeekdayPoint[];
  expensesByCategory: CategoryBreakdownItem[];
  incomeByCategory: CategoryBreakdownItem[];
  topExpenses: TopTransaction[];
  patterns: PeriodPatterns;
};

function inRange(transaction: { date: string }, range: DateRange): boolean {
  return transaction.date >= range.from && transaction.date <= range.to;
}

function sumValues(values: Iterable<number>): number {
  let total = 0;

  for (const value of values) {
    total += value;
  }

  return total;
}

/**
 * Resumo único de um período, compartilhado por dashboard, Contas e insights.
 *
 * Todo total realizado considera apenas datas até `today`. Os lançamentos
 * previstos ficam em um resumo separado e nunca são somados aos realizados.
 * As séries e os indicadores de padrões usam somente o recorte realizado.
 */
export function analyzePeriod(
  transactions: readonly AnalyticsTransaction[],
  range: DateRange,
  today: string,
): PeriodAnalysis {
  const periodTransactions = transactions.filter((transaction) =>
    inRange(transaction, range),
  );
  const { realized, projected } = splitTransactionsByRealized(
    periodTransactions,
    today,
  );
  const monthCount = monthsInDateRange(range.from, range.to);
  const hasStarted = range.from <= today;
  const realizedRange: DateRange | null = hasStarted
    ? { from: range.from, to: range.to <= today ? range.to : today }
    : null;
  const projectedFrom =
    range.from > today ? range.from : toISODate(addDays(parseISO(today), 1));
  const projectedRange: DateRange | null =
    range.to >= projectedFrom ? { from: projectedFrom, to: range.to } : null;

  const realizedSummary = summarizeTransactions(realized, {
    months: realizedRange
      ? monthsInDateRange(realizedRange.from, realizedRange.to)
      : monthCount,
  });
  const projectedSummary = summarizeTransactions(projected, {
    months: projectedRange
      ? monthsInDateRange(projectedRange.from, projectedRange.to)
      : monthCount,
  });
  const dailySeries = realizedRange
    ? buildDailySeries(realized, realizedRange)
    : [];
  const monthlySeries = realizedRange
    ? buildMonthlySeries(realized, realizedRange)
    : [];
  const weekdays = realizedRange
    ? buildWeekdayBreakdown(realized, realizedRange)
    : buildWeekdayBreakdown([], range);
  const dayCount = dailySeries.length;
  const averageDailyExpenseCents =
    dayCount > 0 ? Math.round(realizedSummary.expenseCents / dayCount) : 0;
  const daysWithoutExpense = dailySeries.filter(
    (day) => day.expenseCents === 0,
  ).length;
  const biggestExpenseDay =
    dailySeries.length > 0
      ? dailySeries.reduce((biggest, day) =>
          day.expenseCents > biggest.expenseCents ? day : biggest,
        )
      : null;

  return {
    range,
    today,
    realizedRange,
    projectedRange,
    hasStarted,
    hasProjected: projected.length > 0,
    realized: realizedSummary,
    projected: projectedSummary,
    dailySeries,
    monthlySeries,
    weekdays,
    expensesByCategory: buildCategoryBreakdown(realized, "expense"),
    incomeByCategory: buildCategoryBreakdown(realized, "income"),
    topExpenses: topTransactions(realized, { type: "expense", limit: 5 }),
    patterns: {
      dayCount,
      averageDailyExpenseCents,
      daysWithoutExpense,
      biggestExpenseDay,
    },
  };
}

/** Saldo total de um conjunto de saldos por conta. */
export function totalBalance(balances: ReadonlyMap<string, number>): number {
  return sumValues(balances.values());
}
