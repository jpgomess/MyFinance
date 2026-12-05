import {
  differenceInCalendarDays,
  eachDayOfInterval,
  eachMonthOfInterval,
  endOfMonth,
  format,
  getDay,
  isSameDay,
  parseISO,
  startOfMonth,
  subDays,
  subMonths,
} from "date-fns";
import { ptBR } from "date-fns/locale";

import { formatPercent } from "@/lib/format";
import { buildTransactionsHref } from "@/lib/links";

import {
  formatDateBR,
  monthsInDateRange,
  toISODate,
  type DateRange,
} from "./dates";
import { formatCentsBRL } from "./money";
import type { Transaction } from "./types";

/** Projeção mínima de lançamento usada pelas análises do dashboard. */
export type AnalyticsTransaction = Pick<
  Transaction,
  | "id"
  | "date"
  | "type"
  | "amountCents"
  | "categoryId"
  | "accountId"
  | "description"
>;

export type MonthlyPoint = {
  month: string;
  label: string;
  incomeCents: number;
  expenseCents: number;
  balanceCents: number;
};

export type DailyPoint = {
  date: string;
  label: string;
  incomeCents: number;
  expenseCents: number;
  balanceCents: number;
};

export type CategoryBreakdownItem = {
  categoryId: string | null;
  totalCents: number;
  transactionCount: number;
  averageCents: number;
  /** Participação no total do tipo analisado, entre 0 e 1. */
  share: number;
};

export type WeekdayPoint = {
  weekday: number;
  label: string;
  shortLabel: string;
  totalCents: number;
  transactionCount: number;
  /** Média gasta por ocorrência daquele dia da semana no período. */
  averageCents: number;
};

export type TopTransaction = {
  id: string;
  date: string;
  description: string;
  amountCents: number;
  categoryId: string | null;
};

export type PeriodComparison = {
  currentCents: number;
  previousCents: number;
  deltaCents: number;
  /** `null` quando não há base de comparação (período anterior zerado). */
  changePct: number | null;
};

export type InsightTone = "positive" | "neutral" | "attention";

export type Insight = {
  id: string;
  tone: InsightTone;
  title: string;
  description: string;
  href?: string;
};

const WEEKDAY_LABELS = [
  "Domingo",
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
] as const;

function isWholeMonthRange(range: DateRange): boolean {
  const from = parseISO(range.from);
  const to = parseISO(range.to);

  return isSameDay(from, startOfMonth(from)) && isSameDay(to, endOfMonth(to));
}

/**
 * Período anterior comparável. Quando o intervalo cobre meses inteiros, usa o
 * mesmo número de meses-calendário imediatamente antes. Nos demais casos, usa
 * uma janela de mesma duração terminando no dia anterior ao início.
 */
export function previousPeriodRange(range: DateRange): DateRange {
  const from = parseISO(range.from);
  const to = parseISO(range.to);

  if (isWholeMonthRange(range)) {
    const months = monthsInDateRange(range.from, range.to);

    return {
      from: toISODate(startOfMonth(subMonths(from, months))),
      to: toISODate(endOfMonth(subMonths(to, months))),
    };
  }

  const dayCount = differenceInCalendarDays(to, from) + 1;
  const previousTo = subDays(from, 1);
  const previousFrom = subDays(previousTo, dayCount - 1);

  return {
    from: toISODate(previousFrom),
    to: toISODate(previousTo),
  };
}

/** Série mensal com todos os meses do intervalo, inclusive os sem movimento. */
export function buildMonthlySeries(
  transactions: readonly AnalyticsTransaction[],
  range: DateRange,
): MonthlyPoint[] {
  const months = eachMonthOfInterval({
    start: startOfMonth(parseISO(range.from)),
    end: startOfMonth(parseISO(range.to)),
  });
  const points = new Map<string, MonthlyPoint>();

  for (const month of months) {
    const key = format(month, "yyyy-MM");
    points.set(key, {
      month: key,
      label: format(month, "MMM/yy", { locale: ptBR }).replace(/\./g, ""),
      incomeCents: 0,
      expenseCents: 0,
      balanceCents: 0,
    });
  }

  for (const transaction of transactions) {
    if (transaction.type === "transfer") {
      continue;
    }

    const point = points.get(transaction.date.slice(0, 7));

    if (!point) {
      continue;
    }

    if (transaction.type === "income") {
      point.incomeCents += transaction.amountCents;
    } else {
      point.expenseCents += transaction.amountCents;
    }
  }

  for (const point of points.values()) {
    point.balanceCents = point.incomeCents - point.expenseCents;
  }

  return [...points.values()];
}

/** Série diária com todos os dias do intervalo, inclusive os sem movimento. */
export function buildDailySeries(
  transactions: readonly AnalyticsTransaction[],
  range: DateRange,
): DailyPoint[] {
  const days = eachDayOfInterval({
    start: parseISO(range.from),
    end: parseISO(range.to),
  });
  const points = new Map<string, DailyPoint>();

  for (const day of days) {
    const key = toISODate(day);
    points.set(key, {
      date: key,
      label: format(day, "dd/MM", { locale: ptBR }),
      incomeCents: 0,
      expenseCents: 0,
      balanceCents: 0,
    });
  }

  for (const transaction of transactions) {
    if (transaction.type === "transfer") {
      continue;
    }

    const point = points.get(transaction.date);

    if (!point) {
      continue;
    }

    if (transaction.type === "income") {
      point.incomeCents += transaction.amountCents;
    } else {
      point.expenseCents += transaction.amountCents;
    }
  }

  for (const point of points.values()) {
    point.balanceCents = point.incomeCents - point.expenseCents;
  }

  return [...points.values()];
}

/** Total, participação e ticket médio por categoria para um tipo. */
export function buildCategoryBreakdown(
  transactions: readonly AnalyticsTransaction[],
  type: "income" | "expense",
): CategoryBreakdownItem[] {
  const totals = new Map<
    string | null,
    { totalCents: number; transactionCount: number }
  >();
  let grandTotal = 0;

  for (const transaction of transactions) {
    if (transaction.type !== type) {
      continue;
    }

    const current = totals.get(transaction.categoryId) ?? {
      totalCents: 0,
      transactionCount: 0,
    };

    current.totalCents += transaction.amountCents;
    current.transactionCount += 1;
    totals.set(transaction.categoryId, current);
    grandTotal += transaction.amountCents;
  }

  return [...totals.entries()]
    .map(([categoryId, value]) => ({
      categoryId,
      totalCents: value.totalCents,
      transactionCount: value.transactionCount,
      averageCents: Math.round(value.totalCents / value.transactionCount),
      share: grandTotal > 0 ? value.totalCents / grandTotal : 0,
    }))
    .sort((left, right) => right.totalCents - left.totalCents);
}

/**
 * Despesas por dia da semana. `averageCents` divide o total pelo número de
 * ocorrências daquele dia no período, para comparar semanas de forma justa.
 */
export function buildWeekdayBreakdown(
  transactions: readonly AnalyticsTransaction[],
  range: DateRange,
): WeekdayPoint[] {
  const points: WeekdayPoint[] = WEEKDAY_LABELS.map((label, weekday) => ({
    weekday,
    label,
    shortLabel: label.slice(0, 3),
    totalCents: 0,
    transactionCount: 0,
    averageCents: 0,
  }));
  const occurrences = new Array<number>(7).fill(0);

  for (const day of eachDayOfInterval({
    start: parseISO(range.from),
    end: parseISO(range.to),
  })) {
    occurrences[getDay(day)] += 1;
  }

  for (const transaction of transactions) {
    if (transaction.type !== "expense") {
      continue;
    }

    // Defensivo: só conta lançamentos dentro do intervalo recebido, mesmo que
    // o chamador passe um conjunto maior.
    if (transaction.date < range.from || transaction.date > range.to) {
      continue;
    }

    const point = points[getDay(parseISO(transaction.date))];

    point.totalCents += transaction.amountCents;
    point.transactionCount += 1;
  }

  for (const point of points) {
    point.averageCents =
      occurrences[point.weekday] > 0
        ? Math.round(point.totalCents / occurrences[point.weekday])
        : 0;
  }

  return points;
}

/** Maiores lançamentos de um tipo, em ordem decrescente de valor. */
export function topTransactions(
  transactions: readonly AnalyticsTransaction[],
  options: { type: "income" | "expense"; limit: number },
): TopTransaction[] {
  return transactions
    .filter((transaction) => transaction.type === options.type)
    .sort((left, right) => right.amountCents - left.amountCents)
    .slice(0, Math.max(0, options.limit))
    .map((transaction) => ({
      id: transaction.id,
      date: transaction.date,
      description: transaction.description,
      amountCents: transaction.amountCents,
      categoryId: transaction.categoryId,
    }));
}

/** Compara dois totais em centavos, com percentual sobre a base anterior. */
export function comparePeriods(
  currentCents: number,
  previousCents: number,
): PeriodComparison {
  const deltaCents = currentCents - previousCents;

  return {
    currentCents,
    previousCents,
    deltaCents,
    changePct:
      previousCents !== 0 ? deltaCents / Math.abs(previousCents) : null,
  };
}

/** Resultado sobre a receita do período; `null` quando não houve receita. */
export function savingsRate(
  incomeCents: number,
  expenseCents: number,
): number | null {
  if (incomeCents <= 0) {
    return null;
  }

  return (incomeCents - expenseCents) / incomeCents;
}

type BuildInsightsInput = {
  range: DateRange;
  current: {
    incomeCents: number;
    expenseCents: number;
    balanceCents: number;
  };
  previous: {
    incomeCents: number;
    expenseCents: number;
    balanceCents: number;
  } | null;
  expensesByCategory: readonly CategoryBreakdownItem[];
  categoryNames: ReadonlyMap<string, string>;
  topExpenses: readonly TopTransaction[];
  weekdays: readonly WeekdayPoint[];
  dayCount: number;
};

function categoryName(
  categoryId: string | null,
  categoryNames: ReadonlyMap<string, string>,
): string {
  return categoryId
    ? (categoryNames.get(categoryId) ?? "Sem categoria")
    : "Sem categoria";
}

/**
 * Insights determinísticos sobre o período. Cada regra só entra quando há base
 * suficiente, e a lista é limitada para não virar ruído.
 */
export function buildInsights(input: BuildInsightsInput): Insight[] {
  const insights: Insight[] = [];
  const baseFilters = { from: input.range.from, to: input.range.to };
  const rate = savingsRate(
    input.current.incomeCents,
    input.current.expenseCents,
  );

  if (rate !== null) {
    const percentage = formatPercent(rate);

    if (rate < 0) {
      insights.push({
        id: "savings-rate",
        tone: "attention",
        title: "Despesas acima das receitas",
        description: `O período fechou com ${formatCentsBRL(input.current.balanceCents)} de resultado sobre ${formatCentsBRL(input.current.incomeCents)} em receitas.`,
        href: buildTransactionsHref(baseFilters),
      });
    } else {
      insights.push({
        id: "savings-rate",
        tone: rate >= 0.2 ? "positive" : "neutral",
        title: `Taxa de poupança de ${percentage}`,
        description: `Você manteve ${formatCentsBRL(input.current.balanceCents)} do que recebeu no período.`,
        href: buildTransactionsHref(baseFilters),
      });
    }
  }

  if (input.previous && input.previous.expenseCents > 0) {
    const comparison = comparePeriods(
      input.current.expenseCents,
      input.previous.expenseCents,
    );

    if (
      comparison.changePct !== null &&
      Math.abs(comparison.changePct) >= 0.1
    ) {
      const increased = comparison.deltaCents > 0;

      insights.push({
        id: "expense-change",
        tone: increased ? "attention" : "positive",
        title: `Despesas ${formatPercent(Math.abs(comparison.changePct))} ${
          increased ? "maiores" : "menores"
        }`,
        description: `Foram ${formatCentsBRL(input.current.expenseCents)} contra ${formatCentsBRL(
          input.previous.expenseCents,
        )} no período anterior.`,
        href: buildTransactionsHref({ ...baseFilters, type: "expense" }),
      });
    }
  }

  const topCategory = input.expensesByCategory[0];

  if (topCategory && topCategory.totalCents > 0 && topCategory.share >= 0.25) {
    insights.push({
      id: "category-concentration",
      tone: topCategory.share >= 0.4 ? "attention" : "neutral",
      title: `${categoryName(topCategory.categoryId, input.categoryNames)} concentra ${formatPercent(topCategory.share)} das despesas`,
      description: `${formatCentsBRL(topCategory.totalCents)} em ${topCategory.transactionCount} lançamento${
        topCategory.transactionCount === 1 ? "" : "s"
      }.`,
      href: buildTransactionsHref({
        ...baseFilters,
        type: "expense",
        categoryId: topCategory.categoryId ?? undefined,
      }),
    });
  }

  const largestExpense = input.topExpenses[0];

  if (largestExpense) {
    insights.push({
      id: "largest-expense",
      tone: "neutral",
      title: `Maior despesa: ${largestExpense.description}`,
      description: `${formatDateBR(largestExpense.date)} · ${formatCentsBRL(largestExpense.amountCents)} · ${categoryName(
        largestExpense.categoryId,
        input.categoryNames,
      )}`,
      href: buildTransactionsHref({
        ...baseFilters,
        type: "expense",
        sortBy: "amount",
        sortDir: "desc",
      }),
    });
  }

  if (input.dayCount >= 14) {
    const totalExpenses = input.weekdays.reduce(
      (sum, point) => sum + point.totalCents,
      0,
    );
    const busiestWeekday = [...input.weekdays].sort(
      (left, right) => right.totalCents - left.totalCents,
    )[0];

    if (
      busiestWeekday &&
      totalExpenses > 0 &&
      busiestWeekday.totalCents / totalExpenses >= 0.2
    ) {
      insights.push({
        id: "weekday-pattern",
        tone: "neutral",
        title: `${busiestWeekday.label} concentra ${formatPercent(
          busiestWeekday.totalCents / totalExpenses,
        )} dos gastos`,
        description: `Média de ${formatCentsBRL(busiestWeekday.averageCents)} por ${busiestWeekday.label.toLowerCase()}.`,
      });
    }
  }

  return insights.slice(0, 5);
}
