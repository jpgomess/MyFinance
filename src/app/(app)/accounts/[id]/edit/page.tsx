import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/page-header";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireUser } from "@/lib/auth";
import { centsToInputValue } from "@/lib/domain/money";
import { getAccount } from "@/lib/repositories/accounts";
import { accountIdSchema } from "@/lib/validation/account";

import { AccountForm } from "../../account-form";
import { updateAccountAction } from "../../actions";

export const metadata: Metadata = {
  title: "Editar conta",
};

export default async function EditAccountPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const parsedId = accountIdSchema.safeParse(id);

  if (!parsedId.success) {
    notFound();
  }

  const user = await requireUser();
  const account = await getAccount(user.id, id);

  if (!account) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <PageHeader
        title="Editar conta"
        description="Alterações no saldo inicial recalculam o saldo atual."
      />

      <Card>
        <CardHeader>
          <CardTitle>{account.name}</CardTitle>
          <CardDescription>Atualize os dados da conta.</CardDescription>
        </CardHeader>
        <CardContent>
          <AccountForm
            action={updateAccountAction}
            submitLabel="Salvar alterações"
            defaultValues={{
              id: account.id,
              name: account.name,
              type: account.type,
              initialBalance: centsToInputValue(account.initialBalanceCents),
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
