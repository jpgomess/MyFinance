"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Sector, Tooltip } from "recharts";

import { useState } from "react";
import type { ComponentType } from "react";

import { formatCentsBRL } from "@/lib/domain/money";

export type ExpenseChartDatum = {
  name: string;
  value: number;
  color: string;
};

type ActiveShapeProps = {
  cx: number;
  cy: number;
  innerRadius: number;
  outerRadius: number;
  startAngle: number;
  endAngle: number;
  fill: string;
};

export function ExpenseChart({ data }: { data: ExpenseChartDatum[] }) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const [activeIndex, setActiveIndex] = useState<number | undefined>(undefined);
  const PieAny = Pie as unknown as ComponentType<Record<string, unknown>>;

  const renderActiveShape = (props: ActiveShapeProps) => {
    const {
      cx,
      cy,
      innerRadius,
      outerRadius,
      startAngle,
      endAngle,
      fill,
    } = props;
    return (
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius}
        outerRadius={outerRadius + 10}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
        stroke={fill}
        strokeWidth={2}
        style={{ filter: "drop-shadow(0 4px 8px rgba(0,0,0,0.15))" }}
      />
    );
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="h-72 min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <PieAny
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={62}
              outerRadius={104}
              paddingAngle={2}
              strokeWidth={0}
              activeIndex={activeIndex}
              activeShape={renderActiveShape}
              onMouseEnter={(_: unknown, index: number) => setActiveIndex(index)}
              onMouseLeave={() => setActiveIndex(undefined)}
            >
              {data.map((item) => (
                <Cell key={item.name} fill={item.color} />
              ))}
            </PieAny>
            <Tooltip
              formatter={(value) =>
                formatCentsBRL(
                  typeof value === "number" ? value : Number(value),
                )
              }
              contentStyle={{
                borderRadius: "0.5rem",
                border: "1px solid var(--border)",
                background: "var(--card)",
                color: "var(--card-foreground)",
                fontSize: "0.875rem",
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <ul className="space-y-3">
        {data.map((item) => {
          const percentage = total > 0 ? (item.value / total) * 100 : 0;

          return (
            <li key={item.name} className="space-y-1">
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="truncate">{item.name}</span>
                </span>
                <span className="font-medium whitespace-nowrap tabular-nums">
                  {formatCentsBRL(item.value)}
                </span>
              </div>
              <div className="bg-muted h-1.5 overflow-hidden rounded-full">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${percentage.toFixed(1)}%`,
                    backgroundColor: item.color,
                  }}
                />
              </div>
              <p className="text-muted-foreground text-right text-xs tabular-nums">
                {percentage.toLocaleString("pt-BR", {
                  maximumFractionDigits: 1,
                  minimumFractionDigits: 1,
                })}
                %
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
