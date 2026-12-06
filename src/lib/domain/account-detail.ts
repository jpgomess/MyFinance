import {
  eachMonthOfInterval,
  endOfMonth,
  parseISO,
  startOfMonth,
  subMonths,
} from "date-fns";

import type { AnalyticsTransaction } from "./analytics";
import { calculateAccountBalance } from "./balances";
import { formatMonthYearBR, toISODate, type DateRange } from "./dates";
import type { Account, Transaction } from "./types";

type AccountRef = Pick<Account, "id" | "initialBalanceCents">;

type TransactionRef = Pick<
  Transaction,
  "type" | "accountId" | "transferAccountId" | "amountCents" | "date"
>;

export type AccountBalancePoint = {
  /** Primeiro dia do mês no formato YYYY-MM-DD. */
  month: string;
  label: string;
  balanceCents: number;
};

/**
 * Evolução mensal do saldo realizado de uma conta, terminando no mês de hoje.
 * O saldo de cada ponto inclui tudo o que aconteceu até o fim daquele mês
 * (ou até hoje, no mês corrente) e ignora lançamentos previstos.
 */
export function buildAccountBalanceEvolution(
  account: AccountRef,
  transactions: readonly TransactionRef[],
  today: string,
  months = 12,
): AccountBalancePoint[] {
  const todayDate = parseISO(today);
  const safeMonths = months > 0 ? months : 1;
  const start = startOfMonth(subMonths(todayDate, safeMonths - 1));
  const end = endOfMonth(todayDate);
  const realized = transactions.filter(
    (transaction) => transaction.date <= today,
  );

  return eachMonthOfInterval({ start, end }).map((month) => {
    const monthEnd = toISODate(endOfMonth(month));
    const cutoff = monthEnd > today ? today : monthEnd;

    return {
      month: toISODate(startOfMonth(month)),
      label: formatMonthYearBR(month),
      balanceCents: calculateAccountBalance(
        account,
        realized.filter((transaction) => transaction.date <= cutoff),
      ),
    };
  });
}

/**
 * Participação de uma conta no patrimônio realizado. Devolve `null` quando o
 * patrimônio total é zero e a participação não teria significado.
 */
export function shareOfNetWorth(
  balanceCents: number,
  totalCents: number,
): number | null {
  if (totalCents === 0) {
    return null;
  }

  return balanceCents / totalCents;
}

export type CreditCardInvoice<T extends TransactionRef> = {
  range: DateRange;
  totalCents: number;
  count: number;
  transactions: T[];
};

/**
 * Fatura atual do cartão: despesas realizadas da conta no mês corrente.
 * Transferências e lançamentos previstos ficam de fora.
 */
export function buildCreditCardInvoice<T extends TransactionRef>(
  transactions: readonly T[],
  accountId: string,
  range: DateRange,
  today: string,
): CreditCardInvoice<T> {
  const purchases = transactions
    .filter(
      (transaction) =>
        transaction.type === "expense" &&
        transaction.accountId === accountId &&
        transaction.date >= range.from &&
        transaction.date <= range.to &&
        transaction.date <= today,
    )
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

  return {
    range,
    totalCents: purchases.reduce(
      (total, transaction) => total + transaction.amountCents,
      0,
    ),
    count: purchases.length,
    transactions: purchases,
  };
}

export type CategoryUsage = {
  count: number;
  totalCents: number;
};

/**
 * Uso e total realizado por categoria. Transferências e previstos não entram,
 * para que a contagem corresponda ao que já aconteceu.
 */
export function buildCategoryUsage(
  transactions: readonly AnalyticsTransaction[],
  today: string,
): Map<string, CategoryUsage> {
  const usage = new Map<string, CategoryUsage>();

  for (const transaction of transactions) {
    if (
      transaction.date > today ||
      transaction.type === "transfer" ||
      !transaction.categoryId
    ) {
      continue;
    }

    const current = usage.get(transaction.categoryId) ?? {
      count: 0,
      totalCents: 0,
    };

    usage.set(transaction.categoryId, {
      count: current.count + 1,
      totalCents: current.totalCents + transaction.amountCents,
    });
  }

  return usage;
}
