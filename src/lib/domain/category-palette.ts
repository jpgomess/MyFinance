/**
 * Paleta curada de categorias.
 *
 * As cores identificam categorias em tabelas e gráficos. O violeta fica
 * reservado ao saldo acumulado no sistema visual; receita e despesa também
 * mantêm seus papéis semânticos (verde e vermelho) fora da paleta livre.
 */
export const CATEGORY_COLORS = [
  { value: "#0d9488", label: "Teal" },
  { value: "#16a34a", label: "Verde" },
  { value: "#0891b2", label: "Ciano" },
  { value: "#2563eb", label: "Azul" },
  { value: "#d97706", label: "Âmbar" },
  { value: "#ea580c", label: "Laranja" },
  { value: "#dc2626", label: "Vermelho" },
  { value: "#db2777", label: "Rosa" },
  { value: "#b45309", label: "Marrom" },
  { value: "#64748b", label: "Cinza" },
] as const;

export const DEFAULT_CATEGORY_COLOR = "#64748b";

export const CATEGORY_COLOR_VALUES = CATEGORY_COLORS.map(
  (color) => color.value,
) as [string, ...string[]];

export function isCategoryColor(value: string): boolean {
  return CATEGORY_COLORS.some((color) => color.value === value.toLowerCase());
}
