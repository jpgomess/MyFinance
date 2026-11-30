import {
  endOfMonth,
  format,
  isValid,
  parseISO,
  startOfMonth,
  startOfYear,
  subMonths,
} from "date-fns";
import { ptBR } from "date-fns/locale";

const BRAZIL_TIME_ZONE = "America/Sao_Paulo";

export function toISODate(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

export function isValidISODate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = parseISO(value);

  return isValid(date) && toISODate(date) === value;
}

export function formatDateBR(isoDate: string): string {
  return format(parseISO(isoDate), "dd/MM/yyyy", { locale: ptBR });
}

export function formatShortDateBR(isoDate: string): string {
  return format(parseISO(isoDate), "dd/MM", { locale: ptBR });
}

export function formatMonthYearBR(date: Date): string {
  const label = format(date, "MMMM 'de' yyyy", { locale: ptBR });

  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** Data de hoje (YYYY-MM-DD) no fuso de Brasília, independente do servidor. */
export function todayInBrazil(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: BRAZIL_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? "";

  return `${part("year")}-${part("month")}-${part("day")}`;
}

export type DateRange = {
  from: string;
  to: string;
};

/** Intervalo do mês que contém a data informada (por padrão, hoje no Brasil). */
export function currentMonthRange(now: Date = new Date()): DateRange {
  const today = parseISO(todayInBrazil(now));

  return {
    from: toISODate(startOfMonth(today)),
    to: toISODate(endOfMonth(today)),
  };
}

/**
 * Intervalo dos últimos `months` meses-calendário, incluindo o mês atual.
 * `lastMonthsRange(3)` em 26/11/2026 devolve 01/09/2026 a 30/11/2026.
 */
export function lastMonthsRange(
  months: number,
  now: Date = new Date(),
): DateRange {
  const today = parseISO(todayInBrazil(now));
  const safeMonths = months > 0 ? months : 1;

  return {
    from: toISODate(startOfMonth(subMonths(today, safeMonths - 1))),
    to: toISODate(endOfMonth(today)),
  };
}

/** Do primeiro dia do ano até o fim do mês atual (ano corrente). */
export function yearToDateRange(now: Date = new Date()): DateRange {
  const today = parseISO(todayInBrazil(now));

  return {
    from: toISODate(startOfYear(today)),
    to: toISODate(endOfMonth(today)),
  };
}

export function formatMonthLabel(date: Date): string {
  return formatMonthYearBR(date);
}

/**
 * Quantidade de meses-calendário cobertos por um intervalo de datas ISO
 * (inclusivo). Usado para calcular médias mensais em janelas arbitrárias.
 */
export function monthsInDateRange(from: string, to: string): number {
  const fromDate = parseISO(from);
  const toDate = parseISO(to);

  if (!isValid(fromDate) || !isValid(toDate)) {
    return 1;
  }

  const months =
    (toDate.getFullYear() - fromDate.getFullYear()) * 12 +
    (toDate.getMonth() - fromDate.getMonth()) +
    1;

  return months > 0 ? months : 1;
}

/** Alias para `monthsInDateRange`. */
export const monthCountInRange = monthsInDateRange;
/** Alias para `monthsInDateRange`. */
export const countMonthsInRange = monthsInDateRange;
/** Alias para `monthsInDateRange`. */
export const numberOfMonthsInRange = monthsInDateRange;
/** Alias para `monthsInDateRange`. */
export const monthsInRange = monthsInDateRange;
/** Alias para `monthsInDateRange`. */
export const monthsBetween = monthsInDateRange;

/**
 * Média por mês de um total em centavos, dada a quantidade de meses.
 */
export function averagePerMonth(totalCents: number, months: number): number {
  const safeMonths = months && months > 0 ? months : 1;
  return totalCents / safeMonths;
}

/** Alias para `averagePerMonth`. */
export const monthlyAverage = averagePerMonth;
/** Alias para `averagePerMonth`. */
export const averageMonthly = averagePerMonth;
