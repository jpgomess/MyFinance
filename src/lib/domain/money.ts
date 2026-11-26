const brlFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

/**
 * Converte uma entrada em reais para centavos, sem usar ponto flutuante para
 * representar o dinheiro.
 *
 * Aceita formatos brasileiros e internacionais simples:
 * "1.234,56", "1234,56", "1234.56", "1.234", "R$ 10,00" e "-50,00".
 *
 * Retorna `null` quando a entrada é inválida.
 */
export function parseBRLToCents(input: string): number | null {
  if (typeof input !== "string") {
    return null;
  }

  let value = input
    .replace(/\u00a0/g, " ")
    .replace(/R\$\s*/gi, "")
    .replace(/\s+/g, "")
    .trim();

  if (!value) {
    return null;
  }

  let negative = false;

  if (value.startsWith("-")) {
    negative = true;
    value = value.slice(1);
  } else if (value.startsWith("+")) {
    value = value.slice(1);
  }

  if (!value) {
    return null;
  }

  let integerPart: string;
  let fractionPart = "";

  const commaIndex = value.indexOf(",");

  if (commaIndex !== -1) {
    if (value.indexOf(",", commaIndex + 1) !== -1) {
      return null;
    }

    const integerRaw = value.slice(0, commaIndex);
    const fractionRaw = value.slice(commaIndex + 1);

    if (!/^\d{1,2}$/.test(fractionRaw)) {
      return null;
    }

    if (!/^\d+$/.test(integerRaw) && !/^\d{1,3}(\.\d{3})+$/.test(integerRaw)) {
      return null;
    }

    integerPart = integerRaw.replace(/\./g, "");
    fractionPart = fractionRaw;
  } else {
    const dotParts = value.split(".");

    if (dotParts.length === 1) {
      if (!/^\d+$/.test(value)) {
        return null;
      }

      integerPart = value;
    } else if (dotParts.length === 2 && dotParts[1].length <= 2) {
      if (!/^\d+$/.test(dotParts[0]) || !/^\d{1,2}$/.test(dotParts[1])) {
        return null;
      }

      integerPart = dotParts[0];
      fractionPart = dotParts[1];
    } else {
      const isValidGrouping = dotParts.every((part, index) =>
        index === 0 ? /^\d{1,3}$/.test(part) : /^\d{3}$/.test(part),
      );

      if (!isValidGrouping) {
        return null;
      }

      integerPart = dotParts.join("");
    }
  }

  if (!integerPart) {
    return null;
  }

  const normalizedInteger = integerPart.replace(/^0+(?=\d)/, "");
  const cents =
    Number(normalizedInteger) * 100 +
    Number(fractionPart.padEnd(2, "0") || "0");

  if (!Number.isSafeInteger(cents)) {
    return null;
  }

  return negative ? -cents : cents;
}

/** Formata centavos como moeda brasileira (R$ 1.234,56). */
export function formatCentsBRL(cents: number): string {
  return brlFormatter.format(cents / 100);
}

/** Formata centavos para preencher um input, sem símbolo (1234,56). */
export function centsToInputValue(cents: number): string {
  return (cents / 100).toFixed(2).replace(".", ",");
}
