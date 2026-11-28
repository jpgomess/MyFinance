import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import {
  OfxParseError,
  decodeOfx,
  ofxDateToISODate,
  parseOfx,
  parseOfxAmountToCents,
} from "./parse";

const fixture = readFileSync(
  new URL("./__fixtures__/bb-sample.ofx", import.meta.url),
  "utf8",
);

function minimalOfx(transactions: string): string {
  return `OFXHEADER:100
DATA:OFXSGML
VERSION:102
SECURITY:NONE
ENCODING:USASCII
CHARSET:1252
COMPRESSION:NONE
OLDFILEUID:NONE
NEWFILEUID:NONE

<OFX>
<BANKMSGSRSV1>
<STMTTRNRS>
<STMTRS>
<CURDEF>BRL
<BANKACCTFROM>
<BANKID>1
<BRANCHID>1234-5
<ACCTID>12345678
<ACCTTYPE>CHECKING
</BANKACCTFROM>
<BANKTRANLIST>
<DTSTART>20260301000000[-3:BRT]
<DTEND>20260331000000[-3:BRT]
${transactions}
</BANKTRANLIST>
</STMTRS>
</STMTTRNRS>
</BANKMSGSRSV1>
</OFX>`;
}

describe("parseOfxAmountToCents", () => {
  it("converte valores OFX com ponto decimal", () => {
    expect(parseOfxAmountToCents("-117.15")).toBe(-11715);
    expect(parseOfxAmountToCents("2500.00")).toBe(250000);
    expect(parseOfxAmountToCents("0.50")).toBe(50);
    expect(parseOfxAmountToCents("12")).toBe(1200);
    expect(parseOfxAmountToCents("+3.1")).toBe(310);
  });

  it("rejeita formatos inválidos", () => {
    expect(parseOfxAmountToCents("")).toBeNull();
    expect(parseOfxAmountToCents("1.234,56")).toBeNull();
    expect(parseOfxAmountToCents("12.345")).toBeNull();
    expect(parseOfxAmountToCents("abc")).toBeNull();
  });
});

describe("ofxDateToISODate", () => {
  it("lê a data com hora e fuso do BB", () => {
    expect(ofxDateToISODate("20260302000000[-3:BRT]")).toBe("2026-03-02");
    expect(ofxDateToISODate("20260302")).toBe("2026-03-02");
  });

  it("rejeita datas inválidas", () => {
    expect(ofxDateToISODate("20260231")).toBeNull();
    expect(ofxDateToISODate("")).toBeNull();
  });
});

describe("decodeOfx", () => {
  it("decodifica Windows-1252 declarado no cabeçalho", () => {
    const bytes = Buffer.from(fixture, "latin1");

    expect(decodeOfx(bytes)).toContain("Farmácia São João");
  });
});

describe("parseOfx", () => {
  it("lê o extrato do Banco do Brasil", () => {
    const statement = parseOfx(fixture);

    expect(statement.currency).toBe("BRL");
    expect(statement.account).toEqual({
      bankId: "1",
      branchId: "1234-5",
      accountId: "12345678",
      accountType: "CHECKING",
    });
    expect(statement.periodFrom).toBe("2026-03-01");
    expect(statement.periodTo).toBe("2026-03-31");
    expect(statement.ledgerBalanceCents).toBe(123456);
    expect(statement.transactions).toHaveLength(5);
    expect(statement.ignoredCount).toBe(1);
    expect(statement.transferCount).toBe(0);
  });

  it("interpreta débitos, créditos e descrições", () => {
    const [mercado, pix, padaria, tarifa, farmacia] =
      parseOfx(fixture).transactions;

    expect(mercado).toMatchObject({
      type: "expense",
      amountCents: 11715,
      date: "2026-03-02",
      description: "MERCADO EXEMPLO",
      trnType: "DEBIT",
    });
    expect(mercado.fitId).toBe("202603020000001");

    expect(pix).toMatchObject({
      type: "income",
      amountCents: 250000,
      date: "2026-03-05",
      description: "JOAO DA SILVA",
    });

    expect(padaria.description).toBe("PADARIA & CIA");
    expect(tarifa.description).toBe("Tarifa");
    expect(farmacia.description).toBe("Farmácia São João");
  });

  it("lê o mesmo conteúdo quando recebe bytes em Windows-1252", () => {
    const fromString = parseOfx(fixture);
    const fromBytes = parseOfx(Buffer.from(fixture, "latin1"));

    expect(fromBytes.transactions.map((item) => item.description)).toEqual(
      fromString.transactions.map((item) => item.description),
    );
  });

  it("aceita OFX 2.x no formato XML", () => {
    const xml = minimalOfx(`
<STMTTRN>
<TRNTYPE>CREDIT</TRNTYPE>
<DTPOSTED>20260305000000[-3:BRT]</DTPOSTED>
<TRNAMT>99.90</TRNAMT>
<FITID>abc-123</FITID>
<NAME>Recebimento</NAME>
<MEMO>05/03 10:00 CLIENTE</MEMO>
</STMTTRN>`);

    const statement = parseOfx(xml);

    expect(statement.transactions).toHaveLength(1);
    expect(statement.transactions[0]).toMatchObject({
      type: "income",
      amountCents: 9990,
      description: "CLIENTE",
      fitId: "abc-123",
    });
  });

  it("gera FITID estável quando o banco não envia o campo", () => {
    const xml = minimalOfx(`
<STMTTRN>
<TRNTYPE>DEBIT</TRNTYPE>
<DTPOSTED>20260302000000[-3:BRT]</DTPOSTED>
<TRNAMT>-10.00</TRNAMT>
<NAME>Sem identificador</NAME>
</STMTTRN>`);

    const first = parseOfx(xml).transactions[0];
    const second = parseOfx(xml).transactions[0];

    expect(first.fitId).toMatch(/^fallback-[0-9a-f]{8}$/);
    expect(second.fitId).toBe(first.fitId);
  });

  it("deixa transferências de fora e informa a quantidade", () => {
    const xml = minimalOfx(`
<STMTTRN>
<TRNTYPE>XFER</TRNTYPE>
<DTPOSTED>20260304000000[-3:BRT]</DTPOSTED>
<TRNAMT>-500.00</TRNAMT>
<FITID>xfer-1</FITID>
<NAME>Transferência entre contas</NAME>
</STMTTRN>
<STMTTRN>
<TRNTYPE>CREDIT</TRNTYPE>
<DTPOSTED>20260305000000[-3:BRT]</DTPOSTED>
<TRNAMT>99.90</TRNAMT>
<FITID>credit-1</FITID>
<NAME>Recebimento</NAME>
</STMTTRN>`);

    const statement = parseOfx(xml);

    expect(statement.transferCount).toBe(1);
    expect(statement.transactions).toHaveLength(1);
    expect(statement.transactions[0]?.fitId).toBe("credit-1");
  });

  it("rejeita arquivo que só tem transferências", () => {
    const xml = minimalOfx(`
<STMTTRN>
<TRNTYPE>XFER</TRNTYPE>
<DTPOSTED>20260304000000[-3:BRT]</DTPOSTED>
<TRNAMT>-500.00</TRNAMT>
<FITID>xfer-1</FITID>
<NAME>Transferência entre contas</NAME>
</STMTTRN>`);

    expect(() => parseOfx(xml)).toThrow(/transferências/);
  });

  it("rejeita arquivo que não é OFX", () => {
    expect(() => parseOfx("isto não é um extrato")).toThrow(OfxParseError);
  });

  it("rejeita OFX sem transações válidas", () => {
    const empty = minimalOfx(`
<STMTTRN>
<TRNTYPE>DEBIT</TRNTYPE>
<DTPOSTED>data-invalida</DTPOSTED>
<TRNAMT>-10.00</TRNAMT>
<FITID>x</FITID>
</STMTTRN>`);

    expect(() => parseOfx(empty)).toThrow(OfxParseError);
  });
});
