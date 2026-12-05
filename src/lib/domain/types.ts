export const ACCOUNT_TYPES = [
  "checking",
  "savings",
  "cash",
  "credit_card",
  "investment",
  "other",
] as const;

export type AccountType = (typeof ACCOUNT_TYPES)[number];

export const CATEGORY_TYPES = ["income", "expense"] as const;

export type CategoryType = (typeof CATEGORY_TYPES)[number];

export const TRANSACTION_TYPES = ["income", "expense", "transfer"] as const;

export type TransactionType = (typeof TRANSACTION_TYPES)[number];

export const TRANSACTION_SOURCES = ["manual", "import"] as const;

export type TransactionSource = (typeof TRANSACTION_SOURCES)[number];

export type Account = {
  id: string;
  userId: string;
  name: string;
  type: AccountType;
  initialBalanceCents: number;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Category = {
  id: string;
  userId: string;
  name: string;
  type: CategoryType;
  color: string;
  isDefault: boolean;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Transaction = {
  id: string;
  userId: string;
  accountId: string;
  transferAccountId: string | null;
  categoryId: string | null;
  type: TransactionType;
  amountCents: number;
  description: string;
  date: string;
  source: TransactionSource;
  externalId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type TransactionWithRelations = Transaction & {
  account: Pick<Account, "id" | "name">;
  transferAccount: Pick<Account, "id" | "name"> | null;
  category: Pick<Category, "id" | "name" | "color" | "type"> | null;
};
