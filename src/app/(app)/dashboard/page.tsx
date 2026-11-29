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
  formatDateBR,
  formatMonthYearBR,
  monthsInDateRange,
} from "@/lib/domain/dates";
import { formatCentsBRL } from "@/lib/domain/money";
import { summarizeTransactions } from "@/lib/domain/summaries";
import { listCategories } from "@/lib/repositories/categories";
import { listAllTransactions } from "@/lib/repositories/transactions";
import {
  firstQueryParam,
  transactionFilterSchema,
} from "@/lib/validation/filters";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const rawFilters = {
    from: firstQueryParam(params.from),
    to: firstQueryParam(params.to),
  };
  const parsedFilters = transactionFilterSchema.safeParse(rawFilters);
  const filters = parsedFilters.success
    ? parsedFilters.data
    : ({} as { from?: string; to?: string });

  const defaultRange = currentMonthRange();
  const from = filters.from ?? (filters.to ? filters.to : defaultRange.from);
  const to = filters.to ?? (filters.from ? filters.from : defaultRange.to);
  const range = from <= to ? { from, to } : defaultRange;

  const [categories, periodTransactions] = await Promise.all([
    listCategories(user.id),
    listAllTransactions(user.id, range),
  ]);

  const monthCount = monthsInDateRange(range.from, range.to);
  const summary = summarizeTransactions(periodTransactions, {
    from: range.from,
    to: range.to,
    months: monthCount,
  });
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

  const rangeLabel = `${formatDateBR(range.from)} a ${formatDateBR(range.to)}`;
  const monthLabel =
    monthCount === 1
      ? formatMonthYearBR(parseISO(range.from))
      : `${monthCount} meses`;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description={`Resumo de ${rangeLabel} (${monthCount} ${
          monthCount === 1 ? "mês" : "meses"
        }). Médias por mês. Transferências não entram nos totais.`}
        action={
          <Button render={<Link href="/transactions/new" />}>
            <Plus />
            Novo lançamento
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Período</CardTitle>
          <CardDescription>
            Escolha a janela de datas para o resumo. Por padrão, o mês atual.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            method="get"
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
          >
            <div className="space-y-1">
              <label htmlFor="from" className="text-sm font-medium">
                De
              </label>
              <input
                id="from"
                name="from"
                type="date"
                defaultValue={range.from}
                className="border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 h-9 w-full rounded-lg border px-3 text-sm outline-none focus-visible:ring-3"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="to" className="text-sm font-medium">
                Até
              </label>
              <input
                id="to"
                name="to"
                type="date"
                defaultValue={range.to}
                className="border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 h-9 w-full rounded-lg border px-3 text-sm outline-none focus-visible:ring-3"
              />
            </div>

            <div className="flex items-end gap-2">
              <Button type="submit" className="flex-1">
                Aplicar
              </Button>
              <Button
                type="button"
                variant="outline"
                render={<Link href="/dashboard" />}
              >
                Mês atual
              </Button>
            </div>
          </form>
          {parsedFilters.success === false ? (
            <p className="text-destructive mt-3 text-sm">
              Filtros inválidos. Ajuste as datas.
            </p>
          ) : null}
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <ArrowDownLeft className="size-4 text-emerald-600" />
              Receitas (média por mês)
            </CardDescription>
            <CardTitle className="text-2xl text-emerald-700 tabular-nums dark:text-emerald-400">
              {formatCentsBRL(summary.averageIncomeCents)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground pt-0 text-xs">
            Total no período: {formatCentsBRL(summary.incomeCents)}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <ArrowUpRight className="text-destructive size-4" />
              Despesas (média por mês)
            </CardDescription>
            <CardTitle className="text-destructive text-2xl tabular-nums">
              {formatCentsBRL(summary.averageExpenseCents)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground pt-0 text-xs">
            Total no período: {formatCentsBRL(summary.expenseCents)}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <Wallet className="size-4" />
              Saldo (média por mês)
            </CardDescription>
            <CardTitle
              className={`text-2xl tabular-nums ${
                summary.averageBalanceCents < 0 ? "text-destructive" : ""
              }`}
            >
              {formatCentsBRL(summary.averageBalanceCents)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground pt-0 text-xs">
            Total no período: {formatCentsBRL(summary.balanceCents)}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Despesas por categoria</CardTitle>
          <CardDescription>
            {monthLabel} · {summary.transactionCount} lançamento
            {summary.transactionCount === 1 ? "" : "s"} de receita ou despesa
            {monthCount > 1 ? " (totais do período)" : ""}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {chartData.length === 0 ? (
            <EmptyState
              title="Sem despesas neste período"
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
