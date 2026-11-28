"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Banknote, HandCoins, ReceiptText, Scale, SlidersHorizontal, UserCog } from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/treasury", label: "ภาพรวม", icon: UserCog },
  { href: "/treasury/fees", label: "Weekly Fee Board", icon: HandCoins },
  { href: "/treasury/collections", label: "Collection Desk", icon: Banknote },
  { href: "/treasury/expenses", label: "Expense Management", icon: ReceiptText },
  { href: "/treasury/rates", label: "Weekly Fee Rate", icon: SlidersHorizontal },
  { href: "/treasury/reconcile", label: "Reconciliation", icon: Scale },
];

export function TreasurySubnav() {
  const pathname = usePathname();

  return (
    <nav aria-label="เมนู Class Treasury" className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto border-b-2 border-ink/15 px-1">
      {ITEMS.map((item) => {
        const active = item.href === "/treasury" ? pathname === item.href : pathname.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex shrink-0 items-center gap-1.5 border-b-[3px] px-3 py-2.5 text-[11px] font-semibold transition",
              active
                ? "border-ink bg-brand/45 text-ink"
                : "border-transparent text-muted hover:border-ink/25 hover:text-ink",
            )}
          >
            <Icon className="size-3.5" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
