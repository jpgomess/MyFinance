import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { AccountForm } from "../account-form";
import { createAccountAction } from "../actions";

export const metadata: Metadata = {
  title: "Nova conta",
};

export default function NewAccountPage() {
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <PageHeader
        title="Nova conta"
        description="Cadastre onde o dinheiro fica ou é movimentado."
      />

      <Card>
        <CardHeader>
          <CardTitle>Dados da conta</CardTitle>
          <CardDescription>
            O saldo inicial é opcional e serve como ponto de partida.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AccountForm action={createAccountAction} submitLabel="Criar conta" />
        </CardContent>
      </Card>
    </div>
  );
}
