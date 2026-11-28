export type ImportRowType = "income" | "expense";

/** Linha pronta para revisão, já normalizada a partir do extrato. */
export type ImportPreviewRow = {
  index: number;
  externalId: string;
  date: string;
  description: string;
  type: ImportRowType;
  amountCents: number;
  /** Já existe na conta ou aparece repetida no próprio arquivo. */
  duplicate: boolean;
};

export type ImportPreview = {
  token: string;
  fileName: string;
  accountId: string;
  accountName: string;
  currency: string | null;
  periodFrom: string | null;
  periodTo: string | null;
  ledgerBalanceCents: number | null;
  ignoredCount: number;
  transferCount: number;
  rows: ImportPreviewRow[];
};

export type ImportActionState = {
  status: "idle" | "error" | "success";
  message?: string;
  preview?: ImportPreview;
};

export const initialImportActionState: ImportActionState = { status: "idle" };

/** Corpo enviado pelo navegador na confirmação da importação. */
export type ImportPayloadRow = {
  externalId: string;
  date: string;
  description: string;
  type: ImportRowType;
  amountCents: number;
  categoryId: string;
};

export type ImportPayload = {
  accountId: string;
  rows: ImportPayloadRow[];
};
