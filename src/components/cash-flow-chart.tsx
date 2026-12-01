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
  useYAxisScale,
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

function topRoundedRect(
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  if (height <= 0 || width <= 0) return "";
  const r = Math.min(radius, height / 2, width / 2);
  return [
    `M ${x} ${y + height}`,
    `L ${x} ${y + r}`,
    `Q ${x} ${y} ${x + r} ${y}`,
    `L ${x + width - r} ${y}`,
    `Q ${x + width} ${y} ${x + width} ${y + r}`,
    `L ${x + width} ${y + height}`,
    "Z",
  ].join(" ");
}

function bottomRoundedRect(
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  if (height <= 0 || width <= 0) return "";
  const r = Math.min(radius, height / 2, width / 2);
  return [
    `M ${x} ${y}`,
    `L ${x + width} ${y}`,
    `L ${x + width} ${y + height - r}`,
    `Q ${x + width} ${y + height} ${x + width - r} ${y + height}`,
    `L ${x + r} ${y + height}`,
    `Q ${x} ${y + height} ${x} ${y + height - r}`,
    "Z",
  ].join(" ");
}
function roundedRect(
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  if (height <= 0 || width <= 0) return "";
  const r = Math.min(radius, height / 2, width / 2);
  return [
    `M ${x + r} ${y}`,
    `Q ${x} ${y} ${x} ${y + r}`,
    `L ${x} ${y + height - r}`,
    `Q ${x} ${y + height} ${x + r} ${y + height}`,
    `L ${x + width - r} ${y + height}`,
    `Q ${x + width} ${y + height} ${x + width} ${y + height - r}`,
    `L ${x + width} ${y + r}`,
    `Q ${x + width} ${y} ${x + width - r} ${y}`,
    "Z",
  ].join(" ");
}
type BarShapeProps = {
  x: number;
  y: number;
  width: number;
  height: number;
  payload?: CashFlowPoint;
};

export function CashFlowChart({ data }: { data: CashFlowPoint[] }) {
  function makeBarShape(series: "income" | "expense") {
    return function Shape(props: BarShapeProps) {
      const { x, y, width, height, payload } = props;
      const scale = useYAxisScale("left");

      if (!payload || width <= 0) return null;

      const income = Number(payload.incomeCents ?? 0);
      const expense = Number(payload.expenseCents ?? 0);
      const value = series === "income" ? income : expense;
      const other = series === "income" ? expense : income;
      const fill = series === "income" ? "#0f766e" : "#64748b";

      const elements: React.ReactNode[] = [];

      if (height > 0 && value >= 0) {
        elements.push(
          <path key="bar" d={topRoundedRect(x, y, width, height, 4)} fill={fill} />,
        );
      }

      const isSmaller = value < other;
      if (isSmaller && other > 0) {
        let capY = 0;
        let capHeight = 0;
        if (scale) {
          const smallerY = Number(scale(value));
          const largerY = Number(scale(other));
          if (Number.isFinite(smallerY) && Number.isFinite(largerY)) {
            capHeight = smallerY - largerY;
            capY = largerY;
          }
        } else if (value > 0) {
          const ratio = other / value;
          capHeight = height * (ratio - 1);
          capY = y - capHeight;
        }

        if (capHeight > 0) {
          elements.push(
            <path
              key="cap"
              d={roundedRect(x, capY, width, capHeight, 4)}
              fill="url(#result-stripe)"
              opacity={0.5}
            />,
          );
        }
      }

      if (elements.length === 0) return null;
      return <g>{elements}</g>;
    };
  }

  const IncomeBarShape = makeBarShape("income");
  const ExpenseBarShape = makeBarShape("expense");
  return (
    <div className="text-muted-foreground w-full min-w-0">
      <div className="mb-3 flex flex-wrap items-center gap-4 text-xs">
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-teal-700" />
          Receitas
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-slate-500" />
          Despesas
        </span>
        <span className="flex items-center gap-1.5">
          <span
            className="size-2.5 rounded-sm"
            style={{
              background:
                "repeating-linear-gradient(45deg, #ea580c, #ea580c 2px, #fdba74 2px, #fdba74 4px)",
            }}
          />
          Resultado
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-indigo-500" />
          Saldo acumulado
        </span>
      </div>

      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={data}
            margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
          >
            <defs>
              <pattern
                id="result-stripe"
                patternUnits="userSpaceOnUse"
                width={8}
                height={8}
                patternTransform="rotate(45)"
              >
                <rect width={8} height={8} fill="#ea580c" />
                <line
                  x1={0}
                  y1={0}
                  x2={0}
                  y2={8}
                  stroke="#fdba74"
                  strokeWidth={3}
                />
              </pattern>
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
              tick={{ fill: "currentColor", fontSize: 12 }}
            />
            <YAxis
              yAxisId="left"
              width={72}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "currentColor", fontSize: 12 }}
              tickFormatter={(value) => compactBRL.format(Number(value) / 100)}
              domain={[0, "auto"]}
              label={{ value: "Valor (R$)", angle: -90, position: "insideLeft", fill: "currentColor", fontSize: 12 }}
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
              fill="#0f766e"
              shape={IncomeBarShape}
              maxBarSize={48}
              yAxisId="left"
            />
            <Bar
              dataKey="expenseCents"
              name="Despesas"
              fill="#64748b"
              shape={ExpenseBarShape}
              maxBarSize={48}
              yAxisId="left"
            />
            <Line
              dataKey="balanceCents"
              name="Resultado"
              stroke="#f97316"
              strokeWidth={0}
              dot={false}
              activeDot={false}
              yAxisId="left"
              legendType="none"
            />
            <Line
              type="monotone"
              dataKey="accumulatedCents"
              name="Saldo acumulado"
              stroke="#6366f1"
              strokeWidth={2}
              dot={false}
              yAxisId="right"
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <p className="text-muted-foreground mt-1 text-center text-xs">Período</p>
    </div>
  );
}
