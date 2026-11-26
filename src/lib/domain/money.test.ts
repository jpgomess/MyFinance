import { describe, expect, it } from "vitest";

import { centsToInputValue, formatCentsBRL, parseBRLToCents } from "./money";

describe("parseBRLToCents", () => {
  it.each([
    ["0", 0],
    ["0,00", 0],
    ["0,01", 1],
    ["0,10", 10],
    ["1,5", 150],
    ["12,34", 1234],
    ["1.234,56", 123456],
    ["1234,56", 123456],
    ["1234.56", 123456],
    ["1.234", 123400],
    ["1.234.567", 123456700],
    ["1.234.567,89", 123456789],
    ["R$ 1.234,56", 123456],
    ["R$\u00a010,00", 1000],
    [" 42 ", 4200],
    ["-50,00", -5000],
    ["-1.234,56", -123456],
  ])("converte %s para %i centavos", (input, expected) => {
    expect(parseBRLToCents(input)).toBe(expected);
  });

  it.each([
    "",
    "   ",
    "abc",
    "1,234",
    "1,234.56",
    ",50",
    "1,",
    "-",
    "R$",
    "1.23.4",
    "12.34.56",
    "1..234",
  ])("rejeita entrada inválida %s", (input) => {
    expect(parseBRLToCents(input)).toBeNull();
  });
});

describe("formatação de dinheiro", () => {
  it("formata centavos em reais", () => {
    const formatted = formatCentsBRL(123456).replace(/\u00a0/g, " ");

    expect(formatted).toBe("R$ 1.234,56");
  });

  it("formata valores negativos", () => {
    const formatted = formatCentsBRL(-5000).replace(/\u00a0/g, " ");

    expect(formatted).toBe("-R$ 50,00");
  });

  it("gera valor de input sem separador de milhar", () => {
    expect(centsToInputValue(123456)).toBe("1234,56");
    expect(centsToInputValue(1)).toBe("0,01");
    expect(centsToInputValue(-5000)).toBe("-50,00");
  });
});
