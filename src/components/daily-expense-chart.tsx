"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { formatCentsBRL } from "@/lib/domain/money";

export type DailyExpensePoint = {
  label: string;
  expenseCents: number;
  incomeCents: number;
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

export function DailyExpenseChart({ data }: { data: DailyExpensePoint[] }) {
  return (
    <div className="text-muted-foreground h-64 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
        >
          <defs>
            <linearGradient id="expense-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#dc2626" stopOpacity={0.3} />
              <stop offset="100%" stopColor="#dc2626" stopOpacity={0} />
            </linearGradient>
          </defs>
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
            minTickGap={24}
            tick={{ fill: "currentColor", fontSize: 12 }}
          />
          <YAxis
            width={72}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "currentColor", fontSize: 12 }}
            tickFormatter={(value) => compactBRL.format(Number(value) / 100)}
          />
          <Tooltip
            formatter={(value) =>
              formatCentsBRL(typeof value === "number" ? value : Number(value))
            }
            contentStyle={tooltipStyle}
            cursor={{ stroke: "var(--border)" }}
          />
          <Area
            type="monotone"
            dataKey="expenseCents"
            name="Despesas"
            stroke="#dc2626"
            strokeWidth={2}
            fill="url(#expense-fill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
