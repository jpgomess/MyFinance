import { isValidISODate } from "@/lib/domain/dates";

export type OfxTransactionType = "income" | "expense";

export type OfxTransaction = {
  fitId: string;
  type: OfxTransactionType;
  /** Valor sempre positivo, em centavos. O sinal está em `type`. */
  amountCents: number;
  /** Data de lançamento no formato YYYY-MM-DD. */
  date: string;
  description: string;
  name: string | null;
  memo: string | null;
  checkNum: string | null;
  trnType: string;
};

export type OfxAccount = {
  bankId: string | null;
  branchId: string | null;
  accountId: string | null;
  accountType: string | null;
};

export type OfxStatement = {
  currency: string | null;
  account: OfxAccount | null;
  periodFrom: string | null;
  periodTo: string | null;
  ledgerBalanceCents: number | null;
  transactions: OfxTransaction[];
  /** Linhas encontradas no arquivo, mas descartadas por dados inválidos. */
  ignoredCount: number;
  /** Transferências encontradas e deixadas de fora nesta versão. */
  transferCount: number;
};

export class OfxParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "OfxParseError";
  }
}

const HEADER_SCAN_BYTES = 2048;

/** Tipos OFX que representam transferência entre contas. */
const TRANSFER_TRN_TYPES = new Set(["XFER", "TRANSFER"]);

/**
 * Decodifica o arquivo OFX respeitando o charset declarado no cabeçalho.
 * O Banco do Brasil usa `ENCODING:USASCII` + `CHARSET:1252`, ou seja, os
 * acentos vêm em Windows-1252.
 */
export function decodeOfx(input: Uint8Array | string): string {
  if (typeof input === "string") {
    return input;
  }

  if (input[0] === 0xef && input[1] === 0xbb && input[2] === 0xbf) {
    return new TextDecoder("utf-8").decode(input.subarray(3));
  }

  const head = new TextDecoder("latin1").decode(
    input.subarray(0, HEADER_SCAN_BYTES),
  );
  const charset = head.match(/CHARSET:\s*([^\s\r\n]+)/i)?.[1]?.toUpperCase();
  const encoding = head.match(/ENCODING:\s*([^\s\r\n]+)/i)?.[1]?.toUpperCase();

  if (charset === "1252") {
    return new TextDecoder("windows-1252").decode(input);
  }

  if (
    charset === "8859-1" ||
    charset === "ISO-8859-1" ||
    charset === "LATIN1"
  ) {
    return new TextDecoder("windows-1252").decode(input);
  }

  if (charset === "UTF-8" || encoding === "UTF-8") {
    return new TextDecoder("utf-8").decode(input);
  }

  // Sem charset declarado: tenta UTF-8 estrito e cai para Windows-1252.
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(input);
  } catch {
    return new TextDecoder("windows-1252").decode(input);
  }
}

/** Converte o valor monetário do OFX (ex.: "-117.15") para centavos. */
export function parseOfxAmountToCents(value: string): number | null {
  const match = /^([+-]?)(\d+)(?:\.(\d{1,2}))?$/.exec(value.trim());

  if (!match) {
    return null;
  }

  const integerPart = match[2];
  const fractionPart = (match[3] ?? "").padEnd(2, "0");
  const cents = Number(integerPart) * 100 + Number(fractionPart);

  if (!Number.isSafeInteger(cents)) {
    return null;
  }

  return match[1] === "-" ? -cents : cents;
}

/** Converte uma data OFX (YYYYMMDDHHMMSS[-3:BRT]) para YYYY-MM-DD. */
export function ofxDateToISODate(value: string): string | null {
  const match = /^(\d{4})(\d{2})(\d{2})/.exec(value.trim());

  if (!match) {
    return null;
  }

  const isoDate = `${match[1]}-${match[2]}-${match[3]}`;

  return isValidISODate(isoDate) ? isoDate : null;
}

function getTag(source: string, tag: string): string | null {
  const value = new RegExp(`<${tag}>([^<\\r\\n]*)`, "i")
    .exec(source)?.[1]
    ?.trim();

  return value || null;
}

function decodeEntities(value: string): string {
  return value
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) =>
      String.fromCodePoint(Number.parseInt(hex, 16)),
    )
    .replace(/&#(\d+);/g, (_, decimal: string) =>
      String.fromCodePoint(Number.parseInt(decimal, 10)),
    )
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

function cleanOfxText(value: string | null): string | null {
  if (!value) {
    return null;
  }

  const cleaned = decodeEntities(value)
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return cleaned || null;
}

/**
 * O BB coloca o detalhe da transação no MEMO, precedido de "DD/MM HH:MM".
 * Quando o detalhe existe, ele é mais útil do que o NAME genérico.
 */
function buildDescription(
  name: string | null,
  memo: string | null,
  payee: string | null,
): string {
  const memoDetail = memo?.replace(/^\d{2}\/\d{2}\s+\d{2}:\d{2}\s*/, "").trim();

  const description = memoDetail || name || payee || "Lançamento importado";

  return description.slice(0, 200).trim() || "Lançamento importado";
}

/** Hash estável para bancos que não enviam FITID. */
function fallbackFitId(value: string): string {
  let hash = 0x811c9dc5;

  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }

  return `fallback-${(hash >>> 0).toString(16).padStart(8, "0")}`;
}

function extractTransactionBlocks(text: string): string[] {
  return [
    ...text.matchAll(
      /<STMTTRN>([\s\S]*?)(?=<\/STMTTRN>|<STMTTRN>|<\/BANKTRANLIST>|$)/gi,
    ),
  ].map((match) => match[1]);
}

function extractLedgerBalance(text: string): number | null {
  const ledgerBlock =
    /<LEDGERBAL>([\s\S]*?)(?=<\/LEDGERBAL>|<AVAILBAL>|$)/i.exec(text)?.[1];

  if (!ledgerBlock) {
    return null;
  }

  const amount = getTag(ledgerBlock, "BALAMT");

  return amount ? parseOfxAmountToCents(amount) : null;
}

/**
 * Lê um extrato OFX 1.x (SGML) ou 2.x (XML). Retorna somente transações com
 * data e valor válidos; linhas inválidas são contabilizadas em `ignoredCount`.
 */
export function parseOfx(input: Uint8Array | string): OfxStatement {
  const text = decodeOfx(input);

  if (!/<OFX[\s>]/i.test(text)) {
    throw new OfxParseError(
      "O arquivo não parece ser um extrato OFX. Verifique o formato exportado pelo banco.",
    );
  }

  const accountId = getTag(text, "ACCTID");
  const account = accountId
    ? {
        bankId: getTag(text, "BANKID"),
        branchId: getTag(text, "BRANCHID"),
        accountId,
        accountType: getTag(text, "ACCTTYPE"),
      }
    : null;

  let ignoredCount = 0;
  let transferCount = 0;
  const transactions: OfxTransaction[] = [];

  for (const block of extractTransactionBlocks(text)) {
    const amountCents = parseOfxAmountToCents(getTag(block, "TRNAMT") ?? "");
    const date = ofxDateToISODate(getTag(block, "DTPOSTED") ?? "");
    const trnType = (getTag(block, "TRNTYPE") ?? "").toUpperCase();

    if (TRANSFER_TRN_TYPES.has(trnType)) {
      transferCount += 1;
      continue;
    }

    if (amountCents === null || amountCents === 0 || !date) {
      ignoredCount += 1;
      continue;
    }

    const name = cleanOfxText(getTag(block, "NAME"));
    const memo = cleanOfxText(getTag(block, "MEMO"));
    const payee = cleanOfxText(getTag(block, "PAYEE"));
    const checkNum = cleanOfxText(getTag(block, "CHECKNUM"));
    const refNum = cleanOfxText(getTag(block, "REFNUM"));
    const rawFitId = cleanOfxText(getTag(block, "FITID"));

    const fitId =
      rawFitId ??
      fallbackFitId(
        [date, amountCents, name, memo, checkNum, refNum].join("|"),
      );

    transactions.push({
      fitId,
      type: amountCents < 0 ? "expense" : "income",
      amountCents: Math.abs(amountCents),
      date,
      description: buildDescription(name, memo, payee),
      name,
      memo,
      checkNum,
      trnType,
    });
  }

  if (transactions.length === 0) {
    throw new OfxParseError(
      transferCount > 0
        ? "O arquivo contém apenas transferências, que ainda não são suportadas na importação."
        : "Nenhuma transação válida foi encontrada no arquivo OFX.",
    );
  }

  return {
    currency: getTag(text, "CURDEF"),
    account,
    periodFrom: ofxDateToISODate(getTag(text, "DTSTART") ?? ""),
    periodTo: ofxDateToISODate(getTag(text, "DTEND") ?? ""),
    ledgerBalanceCents: extractLedgerBalance(text),
    transactions,
    ignoredCount,
    transferCount,
  };
}
