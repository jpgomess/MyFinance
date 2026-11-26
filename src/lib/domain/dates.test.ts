import { describe, expect, it } from "vitest";

import {
  currentMonthRange,
  formatDateBR,
  isValidISODate,
  todayInBrazil,
} from "./dates";

describe("datas", () => {
  it("valida datas ISO reais", () => {
    expect(isValidISODate("2026-11-26")).toBe(true);
    expect(isValidISODate("2026-02-30")).toBe(false);
    expect(isValidISODate("26/11/2026")).toBe(false);
    expect(isValidISODate("")).toBe(false);
  });

  it("formata data em pt-BR", () => {
    expect(formatDateBR("2026-11-01")).toBe("01/11/2026");
  });

  it("usa o fuso de Brasília para a data de hoje", () => {
    expect(todayInBrazil(new Date("2026-11-27T01:30:00Z"))).toBe("2026-11-26");
    expect(todayInBrazil(new Date("2026-11-26T15:00:00Z"))).toBe("2026-11-26");
  });

  it("calcula o intervalo do mês atual", () => {
    expect(currentMonthRange(new Date("2026-11-26T15:00:00Z"))).toEqual({
      from: "2026-11-01",
      to: "2026-11-30",
    });
  });
});
