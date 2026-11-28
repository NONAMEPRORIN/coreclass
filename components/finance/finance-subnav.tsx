"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/financial-ledger", label: "ภาพรวม" },
  { href: "/financial-ledger/transactions", label: "รายการบัญชี" },
  { href: "/financial-ledger/expenses", label: "คำขอใช้เงิน" },
  { href: "/financial-ledger/voting", label: "การโหวต" },
  { href: "/financial-ledger/reconciliation", label: "การตรวจสอบ" },
];

export function FinanceSubnav({ showPayments }: { showPayments: boolean }) {
  const pathname = usePathname();
  const items = showPayments ? [...ITEMS, { href: "/financial-ledger/my-payments", label: "การชำระของฉัน" }] : ITEMS;

  return (
    <nav aria-label="เมนูย่อยการเงิน" className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto border-b-2 border-ink/15 px-1">
      {items.map((item) => {
        const active = item.href === "/financial-ledger" ? pathname === item.href : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "shrink-0 border-b-[3px] px-3 py-2.5 text-[11.5px] font-semibold transition",
              active
                ? "border-ink bg-brand/45 text-ink"
                : "border-transparent text-muted hover:border-ink/25 hover:text-ink",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
