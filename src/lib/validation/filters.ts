import { z } from "zod";

import { isValidISODate } from "@/lib/domain/dates";

const optionalDate = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value ? value : undefined))
  .refine((value) => !value || isValidISODate(value), {
    error: "Data inválida.",
  });

const optionalUuid = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value ? value : undefined))
  .refine((value) => !value || z.uuid().safeParse(value).success, {
    error: "Identificador inválido.",
  });

export const transactionFilterSchema = z
  .object({
    from: optionalDate,
    to: optionalDate,
    accountId: optionalUuid,
    categoryId: optionalUuid,
  })
  .refine((value) => !value.from || !value.to || value.from <= value.to, {
    error: "A data inicial deve ser anterior à final.",
    path: ["from"],
  });

export type TransactionFilters = z.infer<typeof transactionFilterSchema>;

export function firstQueryParam(
  value: string | string[] | undefined,
): string | undefined {
  const first = Array.isArray(value) ? value[0] : value;

  return first?.trim() || undefined;
}
