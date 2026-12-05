import { describe, expect, it } from "vitest";

import {
  CATEGORY_COLORS,
  CATEGORY_COLOR_VALUES,
  DEFAULT_CATEGORY_COLOR,
  isCategoryColor,
} from "./category-palette";

function channelLuminance(value: number): number {
  const normalized = value / 255;

  return normalized <= 0.03928
    ? normalized / 12.92
    : ((normalized + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((index) =>
    channelLuminance(Number.parseInt(hex.slice(index, index + 2), 16)),
  );

  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(a: string, b: string): number {
  const [lighter, darker] = [relativeLuminance(a), relativeLuminance(b)].sort(
    (x, y) => y - x,
  );

  return (lighter + 0.05) / (darker + 0.05);
}

describe("paleta de categorias", () => {
  it("usa apenas hex de seis dígitos", () => {
    for (const value of CATEGORY_COLOR_VALUES) {
      expect(value).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it("não usa violeta", () => {
    const violetHues = ["#8b5cf6", "#7c3aed", "#6d28d9", "#a855f7"];

    for (const value of CATEGORY_COLOR_VALUES) {
      expect(violetHues).not.toContain(value);
    }
  });

  it("tem contraste mínimo de 3:1 nos fundos claro e escuro", () => {
    for (const color of CATEGORY_COLORS) {
      expect(contrastRatio(color.value, "#ffffff")).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(color.value, "#0a0a0a")).toBeGreaterThanOrEqual(3);
    }
  });

  it("reconhece as cores permitidas e rejeita outras", () => {
    expect(isCategoryColor(DEFAULT_CATEGORY_COLOR)).toBe(true);
    expect(isCategoryColor(CATEGORY_COLORS[0].value.toUpperCase())).toBe(true);
    expect(isCategoryColor("#8b5cf6")).toBe(false);
  });
});
