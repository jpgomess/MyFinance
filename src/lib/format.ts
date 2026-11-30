const percentFormatters = new Map<number, Intl.NumberFormat>();

function percentFormatter(digits: number): Intl.NumberFormat {
  const cached = percentFormatters.get(digits);

  if (cached) {
    return cached;
  }

  const formatter = new Intl.NumberFormat("pt-BR", {
    style: "percent",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });

  percentFormatters.set(digits, formatter);

  return formatter;
}

/**
 * Formata uma razão (0.124) como percentual em pt-BR ("12,4%").
 *
 * `signed` acrescenta "+" para valores positivos, útil em variações.
 */
export function formatPercent(
  value: number,
  options: { digits?: number; signed?: boolean } = {},
): string {
  const formatted = percentFormatter(options.digits ?? 1).format(value);

  return options.signed && value > 0 ? `+${formatted}` : formatted;
}
