import Link from "next/link";
import { ArrowDownLeft, ArrowRight, ArrowUpRight } from "lucide-react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCentsBRL } from "@/lib/domain/money";
import { formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";

export type ChangeTone = "positive" | "negative" | "neutral";

export type CategoryBreakdownRow = {
  key: string;
  name: string;
  color: string;
  totalCents: number;
  share: number;
  transactionCount: number;
  averageCents: number;
  changePct: number | null;
  changeTone: ChangeTone;
  href: string;
};

const TONE_CLASSES: Record<ChangeTone, string> = {
  positive: "text-emerald-700 dark:text-emerald-400",
  negative: "text-destructive",
  neutral: "text-muted-foreground",
};

export function CategoryBreakdownTable({
  rows,
}: {
  rows: CategoryBreakdownRow[];
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Categoria</TableHead>
          <TableHead className="text-right">Total</TableHead>
          <TableHead>Participação</TableHead>
          <TableHead className="text-right">Lançamentos</TableHead>
          <TableHead className="text-right">Ticket médio</TableHead>
          <TableHead className="text-right">Variação</TableHead>
          <TableHead className="w-16" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.key}>
            <TableCell>
              <span className="flex items-center gap-2 font-medium">
                <span
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: row.color }}
                />
                {row.name}
              </span>
            </TableCell>
            <TableCell className="text-right font-medium tabular-nums">
              {formatCentsBRL(row.totalCents)}
            </TableCell>
            <TableCell>
              <div className="flex items-center gap-2">
                <div className="bg-muted h-1.5 w-20 overflow-hidden rounded-full">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.min(100, row.share * 100).toFixed(1)}%`,
                      backgroundColor: row.color,
                    }}
                  />
                </div>
                <span className="text-muted-foreground text-xs tabular-nums">
                  {formatPercent(row.share)}
                </span>
              </div>
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {row.transactionCount}
            </TableCell>
            <TableCell className="text-muted-foreground text-right tabular-nums">
              {formatCentsBRL(row.averageCents)}
            </TableCell>
            <TableCell className="text-right">
              {row.changePct === null ? (
                <span className="text-muted-foreground text-xs">sem base</span>
              ) : (
                <span
                  className={cn(
                    "inline-flex items-center gap-1 text-xs font-medium tabular-nums",
                    TONE_CLASSES[row.changeTone],
                  )}
                >
                  {row.changePct > 0 ? (
                    <ArrowUpRight className="size-3" />
                  ) : row.changePct < 0 ? (
                    <ArrowDownLeft className="size-3" />
                  ) : null}
                  {formatPercent(Math.abs(row.changePct))}
                </span>
              )}
            </TableCell>
            <TableCell>
              <Link
                href={row.href}
                className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs"
              >
                Ver
                <ArrowRight className="size-3" />
              </Link>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
