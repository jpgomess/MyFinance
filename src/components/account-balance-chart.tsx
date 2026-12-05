"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { AccountBalancePoint } from "@/lib/domain/account-detail";
import { formatCentsBRL } from "@/lib/domain/money";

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

export function AccountBalanceChart({ data }: { data: AccountBalancePoint[] }) {
  return (
    <div className="text-muted-foreground h-72 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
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
          />
          <Line
            type="monotone"
            dataKey="balanceCents"
            name="Saldo hoje"
            stroke="#0f766e"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
