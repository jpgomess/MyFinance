"use client";

import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { formatCentsBRL } from "@/lib/domain/money";

export type CashFlowPoint = {
  label: string;
  incomeCents: number;
  expenseCents: number;
  balanceCents: number;
  accumulatedCents: number;
};

const compactBRL = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  notation: "compact",
  maximumFractionDigits: 1,
});

const tooltipStyle = {
  borderRadius: "0.5rem",
  border: "1px solid var(--border)",
  background: "var(--card)",
  color: "var(--card-foreground)",
  fontSize: "0.875rem",
};

export function CashFlowChart({ data }: { data: CashFlowPoint[] }) {
  return (
    <div className="text-muted-foreground h-80 w-full min-w-0">
      <div className="mb-3 flex flex-wrap items-center gap-4 text-xs">
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-emerald-600" />
          Receitas
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-red-600" />
          Despesas
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-blue-600" />
          Resultado
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-violet-600" />
          Saldo acumulado
        </span>
      </div>

      <div className="h-[calc(100%-1.75rem)]">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={data}
            margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="#94a3b8"
              strokeOpacity={0.25}
            />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tick={{ fill: "currentColor", fontSize: 12 }}
            />
            <YAxis
              yAxisId="left"
              width={72}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "currentColor", fontSize: 12 }}
              tickFormatter={(value) => compactBRL.format(Number(value) / 100)}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              width={72}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "currentColor", fontSize: 12 }}
              tickFormatter={(value) => compactBRL.format(Number(value) / 100)}
            />
            <Tooltip
              formatter={(value) =>
                formatCentsBRL(
                  typeof value === "number" ? value : Number(value),
                )
              }
              contentStyle={tooltipStyle}
              cursor={{ fill: "var(--muted)", opacity: 0.4 }}
            />
            <Bar
              dataKey="incomeCents"
              name="Receitas"
              fill="#059669"
              radius={[4, 4, 0, 0]}
              maxBarSize={48}
              yAxisId="left"
            />
            <Bar
              dataKey="expenseCents"
              name="Despesas"
              fill="#dc2626"
              radius={[4, 4, 0, 0]}
              maxBarSize={48}
              yAxisId="left"
            />
            <Line
              type="monotone"
              dataKey="balanceCents"
              name="Resultado"
              stroke="#2563eb"
              strokeWidth={2}
              dot={false}
              yAxisId="left"
            />
            <Line
              type="monotone"
              dataKey="accumulatedCents"
              name="Saldo acumulado"
              stroke="#7c3aed"
              strokeWidth={2}
              dot={false}
              yAxisId="right"
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
