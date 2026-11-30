import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Lightbulb,
} from "lucide-react";

import type { Insight } from "@/lib/domain/analytics";
import { cn } from "@/lib/utils";

const TONE_STYLES = {
  positive: {
    icon: CheckCircle2,
    wrapper:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
  },
  neutral: {
    icon: Lightbulb,
    wrapper: "bg-muted text-muted-foreground",
  },
  attention: {
    icon: AlertTriangle,
    wrapper: "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  },
} as const;

export function InsightList({ insights }: { insights: Insight[] }) {
  return (
    <ul className="divide-border divide-y">
      {insights.map((insight) => {
        const { icon: Icon, wrapper } = TONE_STYLES[insight.tone];

        return (
          <li
            key={insight.id}
            className="flex items-start gap-3 py-3 first:pt-0 last:pb-0"
          >
            <span
              className={cn(
                "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full",
                wrapper,
              )}
            >
              <Icon className="size-4" />
            </span>

            <div className="min-w-0 flex-1 space-y-0.5">
              <p className="text-sm font-medium">{insight.title}</p>
              <p className="text-muted-foreground text-sm">
                {insight.description}
              </p>
            </div>

            {insight.href ? (
              <Link
                href={insight.href}
                className="text-muted-foreground hover:text-foreground mt-1 inline-flex shrink-0 items-center gap-1 text-xs"
              >
                Ver
                <ArrowRight className="size-3" />
              </Link>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
