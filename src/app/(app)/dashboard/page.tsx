import type { Metadata } from "next";
import Link from "next/link";
import { parseISO } from "date-fns";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  Landmark,
  PiggyBank,
  Plus,
  Receipt,
  Wallet,
} from "lucide-react";

import { CashFlowChart } from "@/components/cash-flow-chart";
import {
  CategoryBreakdownTable,
  type CategoryBreakdownRow,
  type ChangeTone,
} from "@/components/category-breakdown-table";
import { DailyExpenseChart } from "@/components/daily-expense-chart";
import { DashboardTabs } from "@/components/dashboard-tabs";
import { EmptyState } from "@/components/empty-state";
import {
  ExpenseChart,
  type ExpenseChartDatum,
} from "@/components/expense-chart";
import { InsightList } from "@/components/insight-list";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { WeekdayChart } from "@/components/weekday-chart";
import { calculateAccountBalances } from "@/lib/domain/balances";
import { requireUser } from "@/lib/auth";
import {
  buildInsights,
  comparePeriods,
  previousPeriodRange,
  savingsRate,
  type CategoryBreakdownItem,
  type PeriodComparison,
} from "@/lib/domain/analytics";
import {
  currentMonthRange,
  formatDateBR,
  formatMonthYearBR,
  lastMonthsRange,
  monthsInDateRange,
  todayInBrazil,
  yearToDateRange,
  type DateRange,
} from "@/lib/domain/dates";
import { formatCentsBRL } from "@/lib/domain/money";
import { analyzePeriod, totalBalance } from "@/lib/domain/period";
import type { Category } from "@/lib/domain/types";
import { formatPercent } from "@/lib/format";
import { buildTransactionsHref } from "@/lib/links";
import { listAccounts } from "@/lib/repositories/accounts";
import { listCategories } from "@/lib/repositories/categories";
import {
  listAllTransactions,
  listTransactionsForAnalytics,
} from "@/lib/repositories/transactions";
import {
  firstQueryParam,
  transactionFilterSchema,
} from "@/lib/validation/filters";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Dashboard",
};

const DASHBOARD_VIEWS = ["visao-geral", "categorias", "padroes"] as const;

type DashboardView = (typeof DASHBOARD_VIEWS)[number];

const VIEW_LABELS: Record<DashboardView, string> = {
  "visao-geral": "Visão geral",
  categorias: "Categorias",
  padroes: "Padrões",
};

const selectClassName =
  "border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 h-9 w-full rounded-lg border px-3 text-sm outline-none focus-visible:ring-3";

function resolveView(value: string | undefined): DashboardView {
  return DASHBOARD_VIEWS.find((view) => view === value) ?? "visao-geral";
}

function buildDashboardHref({
  from,
  to,
  accountId,
  view,
}: {
  from?: string;
  to?: string;
  accountId?: string;
  view?: DashboardView;
}): string {
  const params = new URLSearchParams();

  if (from) {
    params.set("from", from);
  }

  if (to) {
    params.set("to", to);
  }

  if (accountId) {
    params.set("accountId", accountId);
  }

  if (view && view !== "visao-geral") {
    params.set("view", view);
  }

  const search = params.toString();

  return search ? `/dashboard?${search}` : "/dashboard";
}

function buildCategoryRows(
  items: readonly CategoryBreakdownItem[],
  previousItems: readonly CategoryBreakdownItem[],
  categoryMap: Map<string, Category>,
  type: "income" | "expense",
  range: DateRange,
  accountId?: string,
): CategoryBreakdownRow[] {
  const previousTotals = new Map(
    previousItems.map((item) => [item.categoryId, item.totalCents]),
  );

  return items.map((item) => {
    const category = item.categoryId
      ? categoryMap.get(item.categoryId)
      : undefined;
    const comparison = comparePeriods(
      item.totalCents,
      previousTotals.get(item.categoryId) ?? 0,
    );
    const increased = comparison.deltaCents > 0;
    const favorable = type === "expense" ? !increased : increased;
    const changeTone: ChangeTone =
      comparison.changePct === null || comparison.deltaCents === 0
        ? "neutral"
        : favorable
          ? "positive"
          : "negative";

    return {
      key: item.categoryId ?? "sem-categoria",
      name: category?.name ?? "Sem categoria",
      color: category?.color ?? "#64748b",
      totalCents: item.totalCents,
      share: item.share,
      transactionCount: item.transactionCount,
      averageCents: item.averageCents,
      changePct: comparison.changePct,
      changeTone,
      href: buildTransactionsHref({
        from: range.from,
        to: range.to,
        accountId,
        type,
        categoryId: item.categoryId ?? undefined,
      }),
    };
  });
}

function DeltaBadge({
  comparison,
  favorableWhen,
}: {
  comparison: PeriodComparison;
  favorableWhen: "up" | "down";
}) {
  const increased = comparison.deltaCents > 0;
  const favorable =
    comparison.deltaCents === 0
      ? null
      : increased
        ? favorableWhen === "up"
        : favorableWhen === "down";

  if (comparison.deltaCents === 0) {
    return (
      <p className="text-muted-foreground text-xs">
        Sem variação vs. anterior.
      </p>
    );
  }

  const signedDelta = `${
    comparison.deltaCents > 0 ? "+" : "−"
  }${formatCentsBRL(Math.abs(comparison.deltaCents))}`;

  if (comparison.changePct === null) {
    return (
      <p className="text-muted-foreground text-xs">
        {signedDelta} vs. anterior (sem base percentual).
      </p>
    );
  }

  const changeLabel =
    Math.abs(comparison.changePct) <= 2
      ? `${formatPercent(Math.abs(comparison.changePct))} (${signedDelta})`
      : signedDelta;

  return (
    <p
      className={cn(
        "flex items-center gap-1 text-xs font-medium tabular-nums",
        favorable === null
          ? "text-muted-foreground"
          : favorable
            ? "text-emerald-700 dark:text-emerald-400"
            : "text-destructive",
      )}
    >
      {increased ? (
        <ArrowUpRight className="size-3" />
      ) : (
        <ArrowDownLeft className="size-3" />
      )}
      {changeLabel} vs. anterior
    </p>
  );
}

function KpiCard({
  label,
  value,
  hint,
  icon,
  delta,
  secondary,
  valueClassName,
}: {
  label: string;
  value: string;
  hint: React.ReactNode;
  icon: React.ReactNode;
  delta?: React.ReactNode;
  secondary?: React.ReactNode;
  valueClassName?: string;
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardDescription className="flex items-center gap-2">
          {icon}
          {label}
        </CardDescription>
        <CardTitle className={cn("text-2xl tabular-nums", valueClassName)}>
          {value}
        </CardTitle>
      </CardHeader>
      <CardContent className="text-muted-foreground space-y-1 pt-0 text-xs">
        {secondary}
        <p>{hint}</p>
        {delta}
      </CardContent>
    </Card>
  );
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const view = resolveView(firstQueryParam(params.view));
  const rawFilters = {
    from: firstQueryParam(params.from),
    to: firstQueryParam(params.to),
    accountId: firstQueryParam(params.accountId),
  };
  const parsedFilters = transactionFilterSchema.safeParse(rawFilters);
  const filters = (parsedFilters.success ? parsedFilters.data : {}) as {
    from?: string;
    to?: string;
    accountId?: string;
  };

  const defaultRange = currentMonthRange();
  const from = filters.from ?? (filters.to ? filters.to : defaultRange.from);
  const to = filters.to ?? (filters.from ? filters.from : defaultRange.to);
  const range: DateRange = from <= to ? { from, to } : defaultRange;
  const previousRange = previousPeriodRange(range);

  const accounts = await listAccounts(user.id);
  const activeAccountId =
    filters.accountId &&
    accounts.some((account) => account.id === filters.accountId)
      ? filters.accountId
      : undefined;
  const activeAccount = accounts.find(
    (account) => account.id === activeAccountId,
  );
  const accountNotFound = Boolean(filters.accountId && !activeAccountId);

  const [
    categories,
    periodTransactions,
    previousTransactions,
    allTransactions,
  ] = await Promise.all([
    // Categorias arquivadas continuam nomeando lançamentos históricos.
    listCategories(user.id, { archived: "all" }),
    listTransactionsForAnalytics(user.id, {
      from: range.from,
      to: range.to,
      accountId: activeAccountId,
    }),
    listTransactionsForAnalytics(user.id, {
      from: previousRange.from,
      to: previousRange.to,
      accountId: activeAccountId,
    }),
    listAllTransactions(user.id),
  ]);

  const monthCount = monthsInDateRange(range.from, range.to);
  const today = todayInBrazil();
  const analysis = analyzePeriod(periodTransactions, range, today);
  const previousAnalysis = analyzePeriod(
    previousTransactions,
    previousRange,
    today,
  );
  const summary = analysis.realized;
  const previousSummary = previousAnalysis.realized;
  const effectiveRange = analysis.realizedRange ?? range;

  const categoryMap = new Map(
    categories.map((category) => [category.id, category]),
  );
  const categoryNames = new Map(
    categories.map((category) => [category.id, category.name]),
  );

  const monthlySeries = analysis.monthlySeries;
  const dailySeries = analysis.dailySeries;
  const dayCount = analysis.patterns.dayCount;
  const weekdays = analysis.weekdays;
  const topExpenses = analysis.topExpenses;
  const expensesByCategory = analysis.expensesByCategory;
  const incomeByCategory = analysis.incomeByCategory;
  const previousExpensesByCategory = previousAnalysis.expensesByCategory;
  const previousIncomeByCategory = previousAnalysis.incomeByCategory;

  const relevantAccounts = activeAccountId
    ? accounts.filter((account) => account.id === activeAccountId)
    : accounts;
  const relevantAccountIds = new Set(
    relevantAccounts.map((account) => account.id),
  );
  const transactionsUpToToday = allTransactions.filter(
    (transaction) => transaction.date <= today,
  );
  const transactionsBeforePeriod = allTransactions.filter(
    (transaction) => transaction.date < range.from && transaction.date <= today,
  );
  const accumulatedBalanceCents = calculateAccountBalances(
    relevantAccounts,
    transactionsUpToToday,
  );
  const accumulatedBalanceTotalCents = totalBalance(accumulatedBalanceCents);
  const accumulatedBeforeCents = calculateAccountBalances(
    relevantAccounts,
    transactionsBeforePeriod,
  );
  const accumulatedBeforeTotalCents = totalBalance(accumulatedBeforeCents);
  const accumulatedVariationCents =
    accumulatedBalanceTotalCents - accumulatedBeforeTotalCents;

  const projectedTransactions = allTransactions.filter(
    (transaction) =>
      transaction.date > today &&
      (relevantAccountIds.has(transaction.accountId) ||
        (transaction.transferAccountId
          ? relevantAccountIds.has(transaction.transferAccountId)
          : false)),
  );
  const projectedBalanceTotalCents = totalBalance(
    calculateAccountBalances(relevantAccounts, allTransactions),
  );
  const lastProjectedDate = projectedTransactions.reduce(
    (latest, transaction) =>
      transaction.date > latest ? transaction.date : latest,
    "",
  );
  const showProjectedBalance = projectedTransactions.length > 0;

  // Evolução do saldo acumulado ao longo do período (eixo secundário).
  const cashFlowWithAccumulated = monthlySeries.reduce<
    Array<(typeof monthlySeries)[number] & { accumulatedCents: number }>
  >((accumulator, point) => {
    const previous =
      accumulator.length > 0
        ? accumulator[accumulator.length - 1].accumulatedCents
        : accumulatedBeforeTotalCents;
    return accumulator.concat({
      ...point,
      accumulatedCents: previous + point.balanceCents,
    });
  }, []);

  const chartData: ExpenseChartDatum[] = expensesByCategory
    .map((item) => {
      const category = item.categoryId
        ? categoryMap.get(item.categoryId)
        : undefined;

      return {
        name: category?.name ?? "Sem categoria",
        value: item.totalCents,
        color: category?.color ?? "#64748b",
      };
    })
    .filter((item) => item.value > 0);

  const expenseRows = buildCategoryRows(
    expensesByCategory,
    previousExpensesByCategory,
    categoryMap,
    "expense",
    effectiveRange,
    activeAccountId,
  );
  const incomeRows = buildCategoryRows(
    incomeByCategory,
    previousIncomeByCategory,
    categoryMap,
    "income",
    effectiveRange,
    activeAccountId,
  );

  const currentSavingsRate = savingsRate(
    summary.incomeCents,
    summary.expenseCents,
  );
  const previousSavingsRate = savingsRate(
    previousSummary.incomeCents,
    previousSummary.expenseCents,
  );

  const insights = analysis.hasStarted
    ? buildInsights({
        range: effectiveRange,
        current: summary,
        previous: previousSummary,
        expensesByCategory,
        categoryNames,
        topExpenses,
        weekdays,
        dayCount,
      })
    : [];

  const averageDailyExpenseCents = analysis.patterns.averageDailyExpenseCents;
  const daysWithoutExpense = analysis.patterns.daysWithoutExpense;
  const biggestExpenseDay = analysis.patterns.biggestExpenseDay;

  const presets = [
    { id: "mes-atual", label: "Mês atual", range: defaultRange },
    { id: "3m", label: "3 meses", range: lastMonthsRange(3) },
    { id: "6m", label: "6 meses", range: lastMonthsRange(6) },
    { id: "12m", label: "12 meses", range: lastMonthsRange(12) },
    { id: "ano", label: "Ano até agora", range: yearToDateRange() },
  ];
  const activePresetId = presets.find(
    (preset) =>
      preset.range.from === range.from && preset.range.to === range.to,
  )?.id;

  const rangeLabel =
    monthCount === 1
      ? formatMonthYearBR(parseISO(range.from))
      : `${formatDateBR(range.from)} a ${formatDateBR(range.to)}`;
  const periodHint = (averageCents: number) =>
    monthCount === 1
      ? range.to > today
        ? "Realizado até hoje."
        : "Total realizado do mês."
      : `Média realizada de ${formatCentsBRL(averageCents)} por mês${
          range.to > today ? " até hoje" : ""
        }.`;
  const tabs = DASHBOARD_VIEWS.map((tabView) => ({
    id: tabView,
    label: VIEW_LABELS[tabView],
    href: buildDashboardHref({
      from: range.from,
      to: range.to,
      accountId: activeAccountId,
      view: tabView,
    }),
    active: view === tabView,
  }));

  const projectedPeriodBlock =
    analysis.hasProjected && analysis.projectedRange ? (
      <Card className="border-dashed">
        <CardHeader>
          <CardTitle>Previsto no período</CardTitle>
          <CardDescription>
            {analysis.projected.transactionCount} lançamento
            {analysis.projected.transactionCount === 1 ? "" : "s"} com data
            depois de hoje. Estes valores não entram nos totais realizados
            acima.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <dl className="grid gap-3 sm:grid-cols-3">
            <div>
              <dt className="text-muted-foreground text-xs">
                Receitas previstas
              </dt>
              <dd className="font-medium tabular-nums">
                {formatCentsBRL(analysis.projected.incomeCents)}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground text-xs">
                Despesas previstas
              </dt>
              <dd className="font-medium tabular-nums">
                {formatCentsBRL(analysis.projected.expenseCents)}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground text-xs">
                Resultado previsto
              </dt>
              <dd
                className={cn(
                  "font-medium tabular-nums",
                  analysis.projected.balanceCents < 0 && "text-destructive",
                )}
              >
                {formatCentsBRL(analysis.projected.balanceCents)}
              </dd>
            </div>
          </dl>
          <Button
            variant="outline"
            size="sm"
            render={
              <Link
                href={buildTransactionsHref({
                  from: analysis.projectedRange.from,
                  to: analysis.projectedRange.to,
                  accountId: activeAccountId,
                })}
              />
            }
          >
            Ver lançamentos previstos
          </Button>
        </CardContent>
      </Card>
    ) : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description={`Análises de ${rangeLabel}${
          monthCount === 1 ? "" : ` (${monthCount} meses)`
        }. ${
          range.to > today
            ? "Totais realizados até hoje; lançamentos futuros aparecem como previstos. "
            : ""
        }Transferências não entram nos totais.${
          activeAccount ? ` Conta: ${activeAccount.name}.` : ""
        }`}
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
            Escolha um intervalo rápido ou defina datas personalizadas. As
            comparações usam {formatDateBR(previousRange.from)} a{" "}
            {formatDateBR(previousRange.to)}.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {presets.map((preset) => (
              <Button
                key={preset.id}
                size="sm"
                variant={activePresetId === preset.id ? "default" : "outline"}
                render={
                  <Link
                    href={buildDashboardHref({
                      from: preset.range.from,
                      to: preset.range.to,
                      accountId: activeAccountId,
                      view,
                    })}
                  />
                }
              >
                {preset.label}
              </Button>
            ))}
          </div>

          <form
            method="get"
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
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
                className={selectClassName}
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
                className={selectClassName}
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="accountId" className="text-sm font-medium">
                Conta
              </label>
              <select
                id="accountId"
                name="accountId"
                defaultValue={activeAccountId ?? ""}
                className={selectClassName}
              >
                <option value="">Todas as contas</option>
                {accounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name}
                  </option>
                ))}
              </select>
            </div>

            {view !== "visao-geral" ? (
              <input type="hidden" name="view" value={view} />
            ) : null}

            <div className="flex items-end">
              <Button type="submit" className="w-full">
                Aplicar
              </Button>
            </div>
          </form>

          {parsedFilters.success === false ? (
            <p className="text-destructive text-sm" role="alert">
              Filtros inválidos. Ajuste as datas.
            </p>
          ) : null}

          {accountNotFound ? (
            <p className="text-destructive text-sm" role="alert">
              A conta informada não foi encontrada. O filtro de conta foi
              ignorado.
            </p>
          ) : null}
        </CardContent>
      </Card>

      <DashboardTabs tabs={tabs} />

      {!analysis.hasStarted ? (
        <Card>
          <CardContent className="pt-6">
            <EmptyState
              title="Período ainda não começou"
              description="Não há lançamentos realizados neste intervalo. Escolha o mês atual ou uma data que já tenha começado para ver as análises."
              action={
                <Button
                  render={
                    <Link
                      href={buildDashboardHref({
                        from: defaultRange.from,
                        to: defaultRange.to,
                        accountId: activeAccountId,
                        view,
                      })}
                    />
                  }
                >
                  Ver mês atual
                </Button>
              }
            />
          </CardContent>
        </Card>
      ) : null}

      {projectedPeriodBlock}

      {analysis.hasStarted && view === "visao-geral" ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <KpiCard
              label="Receitas"
              value={formatCentsBRL(summary.incomeCents)}
              hint={periodHint(summary.averageIncomeCents)}
              icon={<ArrowDownLeft className="size-4 text-emerald-600" />}
              valueClassName="text-emerald-700 dark:text-emerald-400"
              delta={
                <DeltaBadge
                  comparison={comparePeriods(
                    summary.incomeCents,
                    previousSummary.incomeCents,
                  )}
                  favorableWhen="up"
                />
              }
            />

            <KpiCard
              label="Despesas"
              value={formatCentsBRL(summary.expenseCents)}
              hint={periodHint(summary.averageExpenseCents)}
              icon={<ArrowUpRight className="text-destructive size-4" />}
              valueClassName="text-destructive"
              delta={
                <DeltaBadge
                  comparison={comparePeriods(
                    summary.expenseCents,
                    previousSummary.expenseCents,
                  )}
                  favorableWhen="down"
                />
              }
            />

            <KpiCard
              label="Resultado"
              value={formatCentsBRL(summary.balanceCents)}
              hint={periodHint(summary.averageBalanceCents)}
              icon={<Wallet className="size-4" />}
              valueClassName={
                summary.balanceCents < 0 ? "text-destructive" : ""
              }
              delta={
                <DeltaBadge
                  comparison={comparePeriods(
                    summary.balanceCents,
                    previousSummary.balanceCents,
                  )}
                  favorableWhen="up"
                />
              }
            />

            <KpiCard
              label="Taxa de poupança"
              value={
                currentSavingsRate === null
                  ? "—"
                  : formatPercent(currentSavingsRate)
              }
              hint={
                previousSavingsRate === null
                  ? "Sem receitas no período anterior para comparar."
                  : `No período anterior: ${formatPercent(
                      previousSavingsRate,
                    )}.`
              }
              icon={<PiggyBank className="size-4" />}
              valueClassName={
                currentSavingsRate !== null && currentSavingsRate < 0
                  ? "text-destructive"
                  : ""
              }
            />

            <KpiCard
              label="Saldo hoje"
              value={formatCentsBRL(accumulatedBalanceTotalCents)}
              hint={
                accumulatedVariationCents === 0
                  ? range.to > today
                    ? "Sem variação até hoje."
                    : "Sem variação no período."
                  : `${accumulatedVariationCents > 0 ? "+" : "−"}${formatCentsBRL(
                      Math.abs(accumulatedVariationCents),
                    )} no período${range.to > today ? " (até hoje)" : ""}.`
              }
              secondary={
                showProjectedBalance ? (
                  <p className="text-foreground text-xs font-medium">
                    Previsto para {formatDateBR(lastProjectedDate)}:{" "}
                    {formatCentsBRL(projectedBalanceTotalCents)}
                  </p>
                ) : undefined
              }
              icon={<Landmark className="size-4" />}
              valueClassName={
                accumulatedBalanceTotalCents < 0 ? "text-destructive" : ""
              }
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Evolução do período</CardTitle>
              <CardDescription>
                Receitas, despesas e resultado por mês.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {summary.transactionCount === 0 ? (
                <EmptyState
                  title="Sem movimentações realizadas neste período"
                  description="Registre receitas e despesas para acompanhar a evolução mês a mês."
                  action={
                    <Button render={<Link href="/transactions/new" />}>
                      <Plus />
                      Novo lançamento
                    </Button>
                  }
                />
              ) : (
                <CashFlowChart data={cashFlowWithAccumulated} />
              )}
            </CardContent>
          </Card>

          {insights.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>Insights do período</CardTitle>
                <CardDescription>
                  Leituras automáticas a partir dos lançamentos. Use os links
                  para conferir os números na lista.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <InsightList insights={insights} />
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle>Despesas por categoria</CardTitle>
              <CardDescription>
                {summary.transactionCount} lançamento
                {summary.transactionCount === 1 ? "" : "s"} no período.
                Transferências ficam de fora.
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

              <div className="mt-4">
                <Button
                  variant="outline"
                  size="sm"
                  render={
                    <Link
                      href={buildDashboardHref({
                        from: range.from,
                        to: range.to,
                        accountId: activeAccountId,
                        view: "categorias",
                      })}
                    />
                  }
                >
                  Ver análise por categoria
                </Button>
              </div>
            </CardContent>
          </Card>
        </>
      ) : null}

      {analysis.hasStarted && view === "categorias" ? (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Despesas por categoria</CardTitle>
              <CardDescription>
                {formatCentsBRL(summary.expenseCents)} em despesas realizadas{" "}
                {range.to > today ? "até hoje" : "no período"} · comparado com{" "}
                {formatDateBR(previousRange.from)} a{" "}
                {formatDateBR(previousRange.to)}.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {expenseRows.length === 0 ? (
                <EmptyState
                  title="Sem despesas neste período"
                  description="Quando você registrar despesas, o detalhamento por categoria aparece aqui."
                  action={
                    <Button render={<Link href="/transactions/new" />}>
                      <Plus />
                      Registrar despesa
                    </Button>
                  }
                />
              ) : (
                <CategoryBreakdownTable rows={expenseRows} />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Receitas por categoria</CardTitle>
              <CardDescription>
                {formatCentsBRL(summary.incomeCents)} em receitas realizadas{" "}
                {range.to > today ? "até hoje" : "no período"} · comparado com{" "}
                {formatDateBR(previousRange.from)} a{" "}
                {formatDateBR(previousRange.to)}.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {incomeRows.length === 0 ? (
                <EmptyState
                  title="Sem receitas neste período"
                  description="Quando você registrar receitas, o detalhamento por categoria aparece aqui."
                  action={
                    <Button render={<Link href="/transactions/new" />}>
                      <Plus />
                      Registrar receita
                    </Button>
                  }
                />
              ) : (
                <CategoryBreakdownTable rows={incomeRows} />
              )}
            </CardContent>
          </Card>
        </>
      ) : null}

      {analysis.hasStarted && view === "padroes" ? (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <KpiCard
              label="Gasto médio por dia"
              value={formatCentsBRL(averageDailyExpenseCents)}
              hint={`${summary.expenseCents > 0 ? "Despesas realizadas" : "Sem despesas realizadas"} divididas por ${dayCount} dia${
                dayCount === 1 ? "" : "s"
              } decorrido${dayCount === 1 ? "" : "s"}.`}
              icon={<CalendarDays className="size-4" />}
            />

            <KpiCard
              label="Dias sem gasto"
              value={`${daysWithoutExpense}`}
              hint={`De ${dayCount} dia${dayCount === 1 ? "" : "s"} decorrido${
                dayCount === 1 ? "" : "s"
              } no período.`}
              icon={<Receipt className="size-4" />}
            />

            <KpiCard
              label="Maior dia de gasto"
              value={formatCentsBRL(biggestExpenseDay?.expenseCents ?? 0)}
              hint={
                biggestExpenseDay && biggestExpenseDay.expenseCents > 0
                  ? formatDateBR(biggestExpenseDay.date)
                  : "Nenhuma despesa realizada até hoje."
              }
              icon={<ArrowUpRight className="text-destructive size-4" />}
              valueClassName="text-destructive"
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Gastos por dia</CardTitle>
              <CardDescription>
                {dayCount <= 62
                  ? `Despesas realizadas ${
                      range.to > today ? "até hoje" : "no período"
                    }.`
                  : "Períodos longos ficam mais legíveis na evolução mensal realizada."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {summary.expenseCents === 0 ? (
                <EmptyState
                  title={
                    range.to >= today
                      ? "Sem despesas até hoje"
                      : "Sem despesas no período"
                  }
                  description="Registre despesas para ver o comportamento diário."
                  action={
                    <Button render={<Link href="/transactions/new" />}>
                      <Plus />
                      Registrar despesa
                    </Button>
                  }
                />
              ) : dayCount <= 62 ? (
                <DailyExpenseChart data={dailySeries} />
              ) : (
                <p className="text-muted-foreground text-sm">
                  Este período tem {dayCount} dias. Volte à visão geral para ver
                  a evolução mês a mês.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Gasto por dia da semana</CardTitle>
              <CardDescription>
                Média realizada por ocorrência de cada dia da semana{" "}
                {range.to > today ? "até hoje" : "no período"}.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {summary.expenseCents === 0 ? (
                <EmptyState
                  title={
                    range.to >= today
                      ? "Sem despesas até hoje"
                      : "Sem despesas no período"
                  }
                  description="Registre despesas para comparar os dias da semana."
                  action={
                    <Button render={<Link href="/transactions/new" />}>
                      <Plus />
                      Registrar despesa
                    </Button>
                  }
                />
              ) : (
                <WeekdayChart data={weekdays} />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Maiores despesas</CardTitle>
              <CardDescription>
                Os cinco maiores lançamentos de despesa realizados{" "}
                {range.to > today ? "até hoje" : "no período"}.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {topExpenses.length === 0 ? (
                <EmptyState
                  title="Sem despesas neste período"
                  description="Quando você registrar despesas, as maiores aparecem aqui."
                  action={
                    <Button render={<Link href="/transactions/new" />}>
                      <Plus />
                      Registrar despesa
                    </Button>
                  }
                />
              ) : (
                <>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Data</TableHead>
                        <TableHead>Descrição</TableHead>
                        <TableHead>Categoria</TableHead>
                        <TableHead className="text-right">Valor</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {topExpenses.map((expense) => {
                        const category = expense.categoryId
                          ? categoryMap.get(expense.categoryId)
                          : undefined;

                        return (
                          <TableRow key={expense.id}>
                            <TableCell className="tabular-nums">
                              {formatDateBR(expense.date)}
                            </TableCell>
                            <TableCell>
                              <Link
                                href={`/transactions/${expense.id}/edit`}
                                className="font-medium hover:underline"
                              >
                                {expense.description}
                              </Link>
                            </TableCell>
                            <TableCell>
                              {category ? (
                                <span className="flex items-center gap-2">
                                  <span
                                    className="size-2.5 rounded-full"
                                    style={{
                                      backgroundColor: category.color,
                                    }}
                                  />
                                  {category.name}
                                </span>
                              ) : (
                                <span className="text-muted-foreground">—</span>
                              )}
                            </TableCell>
                            <TableCell className="text-destructive text-right font-medium tabular-nums">
                              {formatCentsBRL(expense.amountCents)}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>

                  <div className="mt-4">
                    <Button
                      variant="outline"
                      size="sm"
                      render={
                        <Link
                          href={buildTransactionsHref({
                            from: effectiveRange.from,
                            to: effectiveRange.to,
                            accountId: activeAccountId,
                            type: "expense",
                            sortBy: "amount",
                            sortDir: "desc",
                          })}
                        />
                      }
                    >
                      Ver todas as despesas por valor
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </>
      ) : null}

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
