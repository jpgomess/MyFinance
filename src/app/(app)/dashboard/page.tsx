import type { Metadata } from "next";
import Link from "next/link";
import { parseISO } from "date-fns";
import { ArrowDownLeft, ArrowUpRight, Plus, Wallet } from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import {
  ExpenseChart,
  type ExpenseChartDatum,
} from "@/components/expense-chart";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireUser } from "@/lib/auth";
import {
  currentMonthRange,
  formatMonthLabel,
  formatMonthYearBR,
} from "@/lib/domain/dates";
import { formatCentsBRL } from "@/lib/domain/money";
import { summarizeTransactions } from "@/lib/domain/summaries";
import { listCategories } from "@/lib/repositories/categories";
import { listAllTransactions } from "@/lib/repositories/transactions";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default async function DashboardPage() {
  const user = await requireUser();
  const range = currentMonthRange();
  const [categories, monthTransactions] = await Promise.all([
    listCategories(user.id),
    listAllTransactions(user.id, range),
  ]);

  const summary = summarizeTransactions(monthTransactions);
  const categoryMap = new Map(
    categories.map((category) => [category.id, category]),
  );
  const chartData: ExpenseChartDatum[] = summary.expensesByCategory
    .map((item) => {
      const category = categoryMap.get(item.categoryId);

      return {
        name: category?.name ?? "Sem categoria",
        value: item.totalCents,
        color: category?.color ?? "#64748b",
      };
    })
    .filter((item) => item.value > 0);

  const monthLabel = formatMonthLabel(parseISO(range.from));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description={`Resumo de ${formatMonthYearBR(parseISO(range.from))}. Transferências não entram nos totais.`}
        action={
          <Button render={<Link href="/transactions/new" />}>
            <Plus />
            Novo lançamento
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <ArrowDownLeft className="size-4 text-emerald-600" />
              Receitas do mês
            </CardDescription>
            <CardTitle className="text-2xl text-emerald-700 tabular-nums dark:text-emerald-400">
              {formatCentsBRL(summary.incomeCents)}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <ArrowUpRight className="text-destructive size-4" />
              Despesas do mês
            </CardDescription>
            <CardTitle className="text-destructive text-2xl tabular-nums">
              {formatCentsBRL(summary.expenseCents)}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <Wallet className="size-4" />
              Saldo do mês
            </CardDescription>
            <CardTitle
              className={`text-2xl tabular-nums ${
                summary.balanceCents < 0 ? "text-destructive" : ""
              }`}
            >
              {formatCentsBRL(summary.balanceCents)}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Despesas por categoria</CardTitle>
          <CardDescription>
            {monthLabel} · {summary.transactionCount} lançamento
            {summary.transactionCount === 1 ? "" : "s"} de receita ou despesa
          </CardDescription>
        </CardHeader>
        <CardContent>
          {chartData.length === 0 ? (
            <EmptyState
              title="Sem despesas neste mês"
              description="Quando você registrar despesas, a distribuição por categoria aparece aqui."
              action={
                <Button render={<Link href="/transactions/new" />}>
                  <Plus />
                  Registrar despesa
                </Button>
              }
            />
          ) : (
            <ExpenseChart data={chartData} />
          )}
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-3">
        <Button variant="outline" render={<Link href="/transactions" />}>
          Ver todos os lançamentos
        </Button>
        <Button variant="outline" render={<Link href="/accounts" />}>
          Ver saldo das contas
        </Button>
      </div>
    </div>
  );
}
