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
    <nav aria-label="เมนูย่อยการเงิน" className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto rounded-2xl border border-line bg-white p-1.5 shadow-sm">
      {items.map((item) => {
        const active = item.href === "/financial-ledger" ? pathname === item.href : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold transition",
              active ? "bg-brand text-white shadow-brand" : "text-ink-soft hover:bg-canvas hover:text-brand",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
