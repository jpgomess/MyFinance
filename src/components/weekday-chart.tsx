"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { formatCentsBRL } from "@/lib/domain/money";

export type WeekdayChartPoint = {
  label: string;
  shortLabel: string;
  averageCents: number;
  totalCents: number;
  transactionCount: number;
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

export function WeekdayChart({ data }: { data: WeekdayChartPoint[] }) {
  return (
    <div className="text-muted-foreground w-full min-w-0">
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 24, left: 0 }}>
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="#94a3b8"
            strokeOpacity={0.25}
          />
          <XAxis
            dataKey="shortLabel"
            tickLine={false}
            axisLine={false}
            tick={{ fill: "currentColor", fontSize: 12 }}
          />
          <YAxis
            width={72}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "currentColor", fontSize: 12 }}
            tickFormatter={(value) => compactBRL.format(Number(value) / 100)}
            label={{ value: "Média (R$)", angle: -90, position: "insideLeft", fill: "currentColor", fontSize: 12 }}
          />
          <Tooltip
            formatter={(value) =>
              formatCentsBRL(typeof value === "number" ? value : Number(value))
            }
            contentStyle={tooltipStyle}
            cursor={{ fill: "var(--muted)", opacity: 0.4 }}
          />
          <Bar
            dataKey="averageCents"
            name="Média por dia"
            fill="#2563eb"
            radius={[4, 4, 0, 0]}
            maxBarSize={48}
          />
        </BarChart>
      </ResponsiveContainer>
      </div>
      <p className="text-muted-foreground mt-1 text-center text-xs">Dia da semana</p>
    </div>
  );
}
