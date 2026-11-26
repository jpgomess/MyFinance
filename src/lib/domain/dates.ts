import { endOfMonth, format, parseISO, startOfMonth, isValid } from "date-fns";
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

export function formatMonthLabel(date: Date): string {
  return formatMonthYearBR(date);
}
