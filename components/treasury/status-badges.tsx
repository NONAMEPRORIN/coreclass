import { Badge } from "@/components/ui/badge";
import {
  CHANGE_STATUS_META,
  CHARGE_STATUS_META,
  EXPENSE_STATUS_META,
  LEDGER_TYPE_META,
  PROPOSAL_STATUS_META,
  VOTE_META,
  baht,
} from "@/lib/treasury-ui";
import type {
  TreasuryChargeStatus,
  TreasuryExpenseStatus,
  TreasuryLedgerType,
  TreasuryVote,
} from "@/types/treasury";

export function ChargeBadge({ status }: { status: TreasuryChargeStatus }) {
  const meta = CHARGE_STATUS_META[status] ?? CHARGE_STATUS_META.unpaid;
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

export function ExpenseBadge({ status }: { status: TreasuryExpenseStatus }) {
  const meta = EXPENSE_STATUS_META[status] ?? EXPENSE_STATUS_META.pending_approval;
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

export function VoteBadge({ vote }: { vote: TreasuryVote }) {
  const meta = VOTE_META[vote];
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

export function LedgerBadge({ type }: { type: TreasuryLedgerType }) {
  const meta = LEDGER_TYPE_META[type];
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

export function ChangeStatusBadge({ status }: { status: "pending" | "approved" | "rejected" }) {
  const meta = CHANGE_STATUS_META[status];
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

export function ProposalStatusBadge({ status }: { status: "pending" | "approved" | "rejected" }) {
  const meta = PROPOSAL_STATUS_META[status];
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

export function Money({
  value,
  className,
  signed,
}: {
  value: number | string | null | undefined;
  className?: string;
  signed?: boolean;
}) {
  const amount = Number(value ?? 0);
  return (
    <span className={className}>
      {signed && amount > 0 ? "+" : amount < 0 ? "−" : ""}
      {baht(Math.abs(amount))}
    </span>
  );
}
