"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { CheckSquare, FileUp, Square, Upload } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/submit-button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDateBR } from "@/lib/domain/dates";
import { formatCentsBRL } from "@/lib/domain/money";
import type { CategoryType } from "@/lib/domain/types";
import {
  initialImportActionState,
  type ImportPreview,
  type ImportPreviewRow,
} from "@/lib/domain/import";

import { analyzeImportAction, confirmImportAction } from "./actions";

type AccountOption = { id: string; name: string };
type CategoryOption = {
  id: string;
  name: string;
  type: CategoryType;
  color: string;
};

type ReviewRow = ImportPreviewRow & { include: boolean; categoryId: string };

const selectClassName =
  "border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 h-9 w-full rounded-lg border px-3 text-sm outline-none focus-visible:ring-3";

const typeLabels: Record<"income" | "expense", string> = {
  income: "Receita",
  expense: "Despesa",
};

export function ImportForm({
  accounts,
  categories,
}: {
  accounts: AccountOption[];
  categories: CategoryOption[];
}) {
  const [state, formAction] = useActionState(
    analyzeImportAction,
    initialImportActionState,
  );
  const [choosingFile, setChoosingFile] = useState(false);
  const [fileName, setFileName] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const preview = choosingFile ? undefined : state.preview;

  if (preview) {
    return (
      <ReviewStep
        key={preview.token}
        preview={preview}
        categories={categories}
        onChangeFile={() => setChoosingFile(true)}
      />
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Arquivo OFX</CardTitle>
        <CardDescription>
          Exporte o extrato no formato OFX no site ou app do seu banco. Apenas
          arquivos em reais (BRL) são aceitos nesta versão.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          action={formAction}
          onSubmit={() => setChoosingFile(false)}
          className="space-y-5"
        >
          <div className="space-y-2">
            <Label htmlFor="accountId">Conta de destino</Label>
            <select
              id="accountId"
              name="accountId"
              defaultValue={accounts[0]?.id ?? ""}
              className={selectClassName}
              required
            >
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="file">Arquivo OFX</Label>
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                id="file"
                name="file"
                type="file"
                accept=".ofx,.qfx,application/x-ofx,text/plain"
                required
                className="sr-only"
                onChange={(event) =>
                  setFileName(event.target.files?.[0]?.name ?? "")
                }
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload />
                Escolher arquivo
              </Button>
              <span className="text-muted-foreground min-w-0 truncate text-sm">
                {fileName || "Nenhum arquivo escolhido"}
              </span>
            </div>
            <p className="text-muted-foreground text-xs">
              Tamanho máximo de 5 MB.
            </p>
          </div>

          {state.status === "error" && state.message ? (
            <p
              className="bg-destructive/10 text-destructive rounded-lg px-3 py-2 text-sm"
              role="alert"
            >
              {state.message}
            </p>
          ) : null}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              render={<Link href="/transactions/new" />}
            >
              Cancelar
            </Button>
            <SubmitButton pendingLabel="Analisando...">
              <Upload />
              Analisar extrato
            </SubmitButton>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function ReviewStep({
  preview,
  categories,
  onChangeFile,
}: {
  preview: ImportPreview;
  categories: CategoryOption[];
  onChangeFile: () => void;
}) {
  const [rows, setRows] = useState<ReviewRow[]>(() =>
    preview.rows.map((row) => ({
      ...row,
      include: !row.duplicate,
      categoryId: "",
    })),
  );
  const [confirmState, formAction] = useActionState(
    confirmImportAction,
    initialImportActionState,
  );

  const dragModeRef = useRef<"select" | "deselect" | null>(null);
  const isDraggingRef = useRef(false);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  function applyDragMode(index: number, mode: "select" | "deselect") {
    setRows((current) =>
      current.map((row) =>
        row.index === index && !row.duplicate
          ? { ...row, include: mode === "select" }
          : row,
      ),
    );
  }

  function handleCheckboxMouseDown(row: ReviewRow, event: React.MouseEvent) {
    if (row.duplicate) {
      return;
    }

    isDraggingRef.current = true;
    const mode: "select" | "deselect" = row.include ? "deselect" : "select";
    dragModeRef.current = mode;
    dragStartRef.current = { x: event.clientX, y: event.clientY };
    setIsDragging(true);
    applyDragMode(row.index, mode);
  }

  function handleRowMouseEnter(row: ReviewRow, event: React.MouseEvent) {
    if (!isDraggingRef.current || row.duplicate) {
      return;
    }

    const start = dragStartRef.current;

    if (start) {
      const distance = Math.hypot(
        event.clientX - start.x,
        event.clientY - start.y,
      );

      // Um clique simples não deve arrastar para as linhas vizinhas.
      if (distance < 6) {
        return;
      }
    }

    const mode = dragModeRef.current;

    if (!mode) {
      return;
    }

    applyDragMode(row.index, mode);
  }

  function stopDragging() {
    isDraggingRef.current = false;
    dragModeRef.current = null;
    dragStartRef.current = null;
    setIsDragging(false);
  }

  const allSelectableRows = rows.filter((row) => !row.duplicate);
  const allSelected =
    allSelectableRows.length > 0 &&
    allSelectableRows.every((row) => row.include);

  function toggleAll() {
    const shouldSelect = allSelectableRows.some((row) => !row.include);

    setRows((current) =>
      current.map((row) =>
        row.duplicate ? row : { ...row, include: shouldSelect },
      ),
    );
  }

  const includedRows = rows.filter((row) => row.include);
  const missingCategory = includedRows.some((row) => !row.categoryId);
  const incomeTotal = includedRows
    .filter((row) => row.type === "income")
    .reduce((sum, row) => sum + row.amountCents, 0);
  const expenseTotal = includedRows
    .filter((row) => row.type === "expense")
    .reduce((sum, row) => sum + row.amountCents, 0);

  const missingIncomeCategory = categories.every(
    (category) => category.type !== "income",
  );
  const missingExpenseCategory = categories.every(
    (category) => category.type !== "expense",
  );

  const payload = JSON.stringify({
    accountId: preview.accountId,
    rows: includedRows.map((row) => ({
      externalId: row.externalId,
      date: row.date,
      description: row.description,
      type: row.type,
      amountCents: row.amountCents,
      categoryId: row.categoryId,
    })),
  });

  function setCategory(index: number, categoryId: string) {
    setRows((current) =>
      current.map((row) =>
        row.index === index ? { ...row, categoryId } : row,
      ),
    );
  }

  useEffect(() => {
    window.addEventListener("mouseup", stopDragging);

    return () => {
      window.removeEventListener("mouseup", stopDragging);
    };
  }, []);

  const periodLabel =
    preview.periodFrom && preview.periodTo
      ? `${formatDateBR(preview.periodFrom)} a ${formatDateBR(preview.periodTo)}`
      : preview.periodFrom
        ? `a partir de ${formatDateBR(preview.periodFrom)}`
        : "Período não informado";

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Revisão da importação</CardTitle>
          <CardDescription>
            {preview.fileName} · {preview.accountName} · {periodLabel}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2 text-sm">
            <Badge variant="outline">
              {preview.rows.length} transação
              {preview.rows.length === 1 ? "" : "s"}
            </Badge>
            <Badge variant="secondary">
              {includedRows.length} selecionada
              {includedRows.length === 1 ? "" : "s"}
            </Badge>
            {preview.ignoredCount > 0 ? (
              <Badge variant="destructive">
                {preview.ignoredCount} ignorada
                {preview.ignoredCount === 1 ? "" : "s"} por dados inválidos
              </Badge>
            ) : null}
            {preview.transferCount > 0 ? (
              <Badge variant="outline">
                {preview.transferCount} transferência
                {preview.transferCount === 1 ? "" : "s"} deixada
                {preview.transferCount === 1 ? "" : "s"} de fora
              </Badge>
            ) : null}
            {preview.ledgerBalanceCents !== null ? (
              <Badge variant="outline">
                Saldo do extrato: {formatCentsBRL(preview.ledgerBalanceCents)}
              </Badge>
            ) : null}
          </div>

          {missingIncomeCategory || missingExpenseCategory ? (
            <p
              className="bg-destructive/10 text-destructive rounded-lg px-3 py-2 text-sm"
              role="alert"
            >
              Falta categoria de{" "}
              {[
                missingIncomeCategory ? "receita" : null,
                missingExpenseCategory ? "despesa" : null,
              ]
                .filter(Boolean)
                .join(" e ")}
              .{" "}
              <Link href="/categories" className="underline">
                Criar categoria
              </Link>
              .
            </p>
          ) : null}

          <div
            className={
              isDragging ? "overflow-x-auto select-none" : "overflow-x-auto"
            }
          >
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        type="button"
                        onClick={toggleAll}
                        className="text-muted-foreground hover:text-foreground rounded p-0.5 transition-colors"
                        title={
                          allSelected
                            ? "Desselecionar todas as linhas"
                            : "Selecionar todas as linhas"
                        }
                        aria-label={
                          allSelected
                            ? "Desselecionar todas as linhas"
                            : "Selecionar todas as linhas"
                        }
                      >
                        {allSelected ? (
                          <CheckSquare className="size-4" />
                        ) : (
                          <Square className="size-4" />
                        )}
                      </button>
                      <span>Importar</span>
                    </div>
                  </TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead>Descrição</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead className="text-right">Valor</TableHead>
                  <TableHead className="min-w-[12rem]">Categoria</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow
                    key={row.index}
                    onMouseEnter={(event) => handleRowMouseEnter(row, event)}
                    className="select-none"
                  >
                    <TableCell>
                      <input
                        type="checkbox"
                        checked={row.include}
                        disabled={row.duplicate}
                        onChange={() => {}}
                        onMouseDown={(event) =>
                          handleCheckboxMouseDown(row, event)
                        }
                        aria-label={`Importar ${row.description}`}
                        className="cursor-pointer"
                      />
                    </TableCell>
                    <TableCell className="whitespace-nowrap tabular-nums">
                      {formatDateBR(row.date)}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <span className="font-medium">{row.description}</span>
                        {row.duplicate ? (
                          <span className="text-muted-foreground text-xs">
                            Já importada
                          </span>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          row.type === "income"
                            ? "border-emerald-600/30 bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
                            : "border-red-600/30 bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-200"
                        }
                      >
                        {typeLabels[row.type]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-medium whitespace-nowrap tabular-nums">
                      {row.type === "income" ? "+" : "-"}{" "}
                      {formatCentsBRL(row.amountCents)}
                    </TableCell>
                    <TableCell>
                      {row.duplicate ? (
                        <span className="text-muted-foreground text-sm">—</span>
                      ) : (
                        <select
                          value={row.categoryId}
                          onChange={(event) =>
                            setCategory(row.index, event.target.value)
                          }
                          disabled={!row.include}
                          className={selectClassName}
                          aria-label={`Categoria para ${row.description}`}
                        >
                          <option value="" disabled>
                            Selecione
                          </option>
                          {categories
                            .filter((category) => category.type === row.type)
                            .map((category) => (
                              <option key={category.id} value={category.id}>
                                {category.name}
                              </option>
                            ))}
                        </select>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="text-muted-foreground text-sm">
            Receitas selecionadas: {formatCentsBRL(incomeTotal)} · Despesas
            selecionadas: {formatCentsBRL(expenseTotal)}
          </div>

          {confirmState.status === "error" && confirmState.message ? (
            <p
              className="bg-destructive/10 text-destructive rounded-lg px-3 py-2 text-sm"
              role="alert"
            >
              {confirmState.message}
            </p>
          ) : null}

          <form action={formAction} className="contents">
            <input type="hidden" name="payload" value={payload} />
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
              <Button type="button" variant="outline" onClick={onChangeFile}>
                <FileUp />
                Escolher outro arquivo
              </Button>
              <SubmitButton
                pendingLabel="Importando..."
                disabled={
                  includedRows.length === 0 ||
                  missingCategory ||
                  missingIncomeCategory ||
                  missingExpenseCategory
                }
              >
                Importar {includedRows.length} lançamento
                {includedRows.length === 1 ? "" : "s"}
              </SubmitButton>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
