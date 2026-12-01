"use client";

import Link from "next/link";
import { useEffect, useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/submit-button";
import { initialActionState, type ActionState } from "@/lib/action-state";
import { ACCOUNT_TYPES } from "@/lib/domain/types";
import { ACCOUNT_TYPE_LABELS } from "@/lib/validation/account";

const selectClassName =
  "border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 h-9 w-full rounded-lg border px-3 text-sm outline-none focus-visible:ring-3";

export function AccountForm({
  action,
  defaultValues,
  submitLabel,
  modal = false,
  onCancel,
  onSuccess,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  defaultValues?: {
    id: string;
    name: string;
    type: string;
    initialBalance: string;
  };
  submitLabel: string;
  modal?: boolean;
  onCancel?: () => void;
  onSuccess?: () => void;
}) {
  const [state, formAction] = useActionState(action, initialActionState);

  useEffect(() => {
    if (state.status === "success" && onSuccess) {
      onSuccess();
    }
  }, [state.status, onSuccess]);

  return (
    <form action={formAction} className="space-y-5">
      {defaultValues ? (
        <input type="hidden" name="id" value={defaultValues.id} />
      ) : null}
      {modal ? <input type="hidden" name="modal" value="1" /> : null}

      <div className="space-y-2">
        <Label htmlFor="name">Nome da conta</Label>
        <Input
          id="name"
          name="name"
          defaultValue={defaultValues?.name}
          placeholder="Conta corrente, cartão, carteira..."
          maxLength={80}
          required
          aria-invalid={Boolean(state.fieldErrors?.name)}
        />
        {state.fieldErrors?.name?.map((message) => (
          <p key={message} className="text-destructive text-sm" role="alert">
            {message}
          </p>
        ))}
      </div>

      <div className="space-y-2">
        <Label htmlFor="type">Tipo</Label>
        <select
          id="type"
          name="type"
          defaultValue={defaultValues?.type ?? "checking"}
          className={selectClassName}
          aria-invalid={Boolean(state.fieldErrors?.type)}
        >
          {ACCOUNT_TYPES.map((type) => (
            <option key={type} value={type}>
              {ACCOUNT_TYPE_LABELS[type]}
            </option>
          ))}
        </select>
        {state.fieldErrors?.type?.map((message) => (
          <p key={message} className="text-destructive text-sm" role="alert">
            {message}
          </p>
        ))}
      </div>

      <div className="space-y-2">
        <Label htmlFor="initialBalance">Saldo inicial (R$)</Label>
        <Input
          id="initialBalance"
          name="initialBalance"
          defaultValue={defaultValues?.initialBalance ?? "0,00"}
          inputMode="decimal"
          placeholder="0,00"
          required
          aria-invalid={Boolean(state.fieldErrors?.initialBalance)}
        />
        <p className="text-muted-foreground text-xs">
          Pode ser negativo, como no caso de cartão de crédito.
        </p>
        {state.fieldErrors?.initialBalance?.map((message) => (
          <p key={message} className="text-destructive text-sm" role="alert">
            {message}
          </p>
        ))}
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
          onClick={onCancel}
          render={onCancel ? undefined : <Link href="/accounts" />}
        >
          Cancelar
        </Button>
        <SubmitButton pendingLabel="Salvando...">{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
