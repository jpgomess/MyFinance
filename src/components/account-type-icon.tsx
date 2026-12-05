import {
  CircleDollarSign,
  CreditCard,
  Landmark,
  PiggyBank,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import type { AccountType } from "@/lib/domain/types";
import { cn } from "@/lib/utils";

const ACCOUNT_TYPE_ICONS: Record<AccountType, LucideIcon> = {
  checking: Landmark,
  savings: PiggyBank,
  cash: Wallet,
  credit_card: CreditCard,
  investment: TrendingUp,
  other: CircleDollarSign,
};

export function AccountTypeIcon({
  type,
  className,
}: {
  type: AccountType;
  className?: string;
}) {
  const Icon = ACCOUNT_TYPE_ICONS[type];

  return <Icon aria-hidden="true" className={cn("size-4", className)} />;
}
