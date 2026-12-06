"use client";

import Link from "next/link";
import { useEffect, useActionState, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/submit-button";
import { initialActionState, type ActionState } from "@/lib/action-state";
import {
  TRANSACTION_TYPES,
  type CategoryType,
  type TransactionType,
} from "@/lib/domain/types";
import { TRANSACTION_TYPE_LABELS } from "@/lib/validation/transaction";

const selectClassName =
  "border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 h-9 w-full rounded-lg border px-3 text-sm outline-none focus-visible:ring-3";

type AccountOption = {
  id: string;
  name: string;
  archivedAt?: string | null;
};

type CategoryOption = {
  id: string;
  name: string;
  type: CategoryType;
  color: string;
  archivedAt?: string | null;
};

function archivedSuffix(archivedAt?: string | null): string {
  return archivedAt ? " (arquivada)" : "";
}

export type TransactionFormDefaults = {
  id?: string;
  description?: string;
  amount?: string;
  date: string;
  type?: TransactionType;
  accountId?: string;
  categoryId?: string | null;
  transferAccountId?: string | null;
  projected?: boolean;
};

export function TransactionForm({
  action,
  accounts,
  categories,
  defaultValues,
  submitLabel,
  cancelHref = "/transactions",
  returnTo,
  modal = false,
  onCancel,
  onSuccess,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  accounts: AccountOption[];
  categories: CategoryOption[];
  defaultValues: TransactionFormDefaults;
  submitLabel: string;
  cancelHref?: string;
  returnTo?: string;
  modal?: boolean;
  onCancel?: () => void;
  onSuccess?: () => void;
}) {
  const [state, formAction] = useActionState(action, initialActionState);
  const [type, setType] = useState<TransactionType>(
    defaultValues.type ?? "expense",
  );

  useEffect(() => {
    if (state.status === "success" && onSuccess) {
      onSuccess();
    }
  }, [state.status, onSuccess]);

  const isTransfer = type === "transfer";
  const categoryOptions = categories.filter(
    (category) => category.type === type,
  );

  return (
    <form action={formAction} className="space-y-5">
      {defaultValues.id ? (
        <input type="hidden" name="id" value={defaultValues.id} />
      ) : null}
      {returnTo ? (
        <input type="hidden" name="returnTo" value={returnTo} />
      ) : null}
      {modal ? <input type="hidden" name="modal" value="1" /> : null}

      {defaultValues.projected ? (
        <p
          className="rounded-lg border border-amber-600/30 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200"
          role="status"
        >
          Este lançamento está <strong>previsto</strong>: a data é posterior a
          hoje e ele não entra no saldo hoje até a data chegar.
        </p>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="type">Tipo</Label>
        <select
          id="type"
          name="type"
          value={type}
          onChange={(event) => setType(event.target.value as TransactionType)}
          className={selectClassName}
          aria-invalid={Boolean(state.fieldErrors?.type)}
        >
          {TRANSACTION_TYPES.map((option) => (
            <option key={option} value={option}>
              {TRANSACTION_TYPE_LABELS[option]}
            </option>
          ))}
        </select>
        {type === "transfer" ? (
          <p className="text-muted-foreground text-xs">
            Transferências movem dinheiro entre suas contas e não entram nos
            totais de receita ou despesa.
          </p>
        ) : null}
        {state.fieldErrors?.type?.map((message) => (
          <p key={message} className="text-destructive text-sm" role="alert">
            {message}
          </p>
        ))}
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Descrição</Label>
        <Input
          id="description"
          name="description"
          defaultValue={defaultValues.description}
          placeholder="Mercado, salário, pagamento da fatura..."
          maxLength={200}
          required
          aria-invalid={Boolean(state.fieldErrors?.description)}
        />
        {state.fieldErrors?.description?.map((message) => (
          <p key={message} className="text-destructive text-sm" role="alert">
            {message}
          </p>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="amount">Valor (R$)</Label>
          <Input
            id="amount"
            name="amount"
            defaultValue={defaultValues.amount}
            inputMode="decimal"
            placeholder="0,00"
            required
            aria-invalid={Boolean(state.fieldErrors?.amount)}
          />
          {state.fieldErrors?.amount?.map((message) => (
            <p key={message} className="text-destructive text-sm" role="alert">
              {message}
            </p>
          ))}
        </div>

        <div className="space-y-2">
          <Label htmlFor="date">Data</Label>
          <Input
            id="date"
            name="date"
            type="date"
            defaultValue={defaultValues.date}
            required
            aria-invalid={Boolean(state.fieldErrors?.date)}
          />
          {state.fieldErrors?.date?.map((message) => (
            <p key={message} className="text-destructive text-sm" role="alert">
              {message}
            </p>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="accountId">
          {isTransfer ? "Conta de origem" : "Conta"}
        </Label>
        <select
          id="accountId"
          name="accountId"
          defaultValue={defaultValues.accountId ?? ""}
          className={selectClassName}
          required
          aria-invalid={Boolean(state.fieldErrors?.accountId)}
        >
          <option value="" disabled>
            Selecione uma conta
          </option>
          {accounts.map((account) => (
            <option
              key={account.id}
              value={account.id}
              disabled={
                Boolean(account.archivedAt) &&
                account.id !== defaultValues.accountId
              }
            >
              {account.name}
              {archivedSuffix(account.archivedAt)}
            </option>
          ))}
        </select>
        {state.fieldErrors?.accountId?.map((message) => (
          <p key={message} className="text-destructive text-sm" role="alert">
            {message}
          </p>
        ))}
      </div>

      {isTransfer ? (
        <div className="space-y-2">
          <Label htmlFor="transferAccountId">Conta de destino</Label>
          <select
            id="transferAccountId"
            name="transferAccountId"
            defaultValue={defaultValues.transferAccountId ?? ""}
            className={selectClassName}
            required
            aria-invalid={Boolean(state.fieldErrors?.transferAccountId)}
          >
            <option value="" disabled>
              Selecione a conta de destino
            </option>
            {accounts.map((account) => (
              <option
                key={account.id}
                value={account.id}
                disabled={
                  Boolean(account.archivedAt) &&
                  account.id !== defaultValues.transferAccountId
                }
              >
                {account.name}
                {archivedSuffix(account.archivedAt)}
              </option>
            ))}
          </select>
          {state.fieldErrors?.transferAccountId?.map((message) => (
            <p key={message} className="text-destructive text-sm" role="alert">
              {message}
            </p>
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          <Label htmlFor="categoryId">Categoria</Label>
          <select
            key={type}
            id="categoryId"
            name="categoryId"
            defaultValue={defaultValues.categoryId ?? ""}
            className={selectClassName}
            required
            aria-invalid={Boolean(state.fieldErrors?.categoryId)}
          >
            <option value="" disabled>
              Selecione uma categoria
            </option>
            {categoryOptions.map((category) => (
              <option
                key={category.id}
                value={category.id}
                disabled={
                  Boolean(category.archivedAt) &&
                  category.id !== defaultValues.categoryId
                }
              >
                {category.name}
                {archivedSuffix(category.archivedAt)}
              </option>
            ))}
          </select>
          {categoryOptions.length === 0 ? (
            <p className="text-muted-foreground text-xs">
              Nenhuma categoria deste tipo.{" "}
              <Link href="/categories/new" className="underline">
                Criar categoria
              </Link>
              .
            </p>
          ) : null}
          {state.fieldErrors?.categoryId?.map((message) => (
            <p key={message} className="text-destructive text-sm" role="alert">
              {message}
            </p>
          ))}
        </div>
      )}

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
          onClick={onCancel}
          render={onCancel ? undefined : <Link href={cancelHref} />}
        >
          Cancelar
        </Button>
        <SubmitButton pendingLabel="Salvando...">{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
