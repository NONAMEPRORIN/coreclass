import type {
  TreasuryChargeStatus,
  TreasuryChangeKind,
  TreasuryExpenseStatus,
  TreasuryLedgerType,
  TreasuryVote,
} from "@/types/treasury";
import type { BadgeTone } from "@/components/ui/badge";

export function formatTHB(value: number | string | null | undefined) {
  const amount = Number(value ?? 0);
  return new Intl.NumberFormat("th-TH", {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function baht(value: number | string | null | undefined) {
  return `${formatTHB(value)} บาท`;
}

export const CHARGE_STATUS_META: Record<TreasuryChargeStatus, { label: string; tone: BadgeTone; dot: string }> = {
  paid: { label: "ชำระแล้ว", tone: "success", dot: "bg-emerald-500" },
  partial: { label: "ชำระบางส่วน", tone: "warning", dot: "bg-amber-500" },
  unpaid: { label: "ยังไม่ชำระ", tone: "neutral", dot: "bg-slate-400" },
  overdue: { label: "ค้างชำระ", tone: "danger", dot: "bg-rose-500" },
  waived: { label: "ยกเว้น", tone: "info", dot: "bg-sky-500" },
  adjusted: { label: "ปรับยอดแล้ว", tone: "brand", dot: "bg-indigo-500" },
};

export const EXPENSE_STATUS_META: Record<TreasuryExpenseStatus, { label: string; tone: BadgeTone }> = {
  pending_approval: { label: "รอผู้ดูแลอนุมัติ", tone: "warning" },
  pending_student_vote: { label: "รอโหวตนักเรียน", tone: "info" },
  approved: { label: "อนุมัติแล้ว", tone: "success" },
  rejected: { label: "ไม่อนุมัติ", tone: "danger" },
  paid: { label: "จ่ายเงินแล้ว", tone: "brand" },
  cancelled: { label: "ยกเลิก", tone: "neutral" },
};

export const VOTE_META: Record<TreasuryVote, { label: string; tone: BadgeTone }> = {
  approve: { label: "เห็นชอบ", tone: "success" },
  reject: { label: "ไม่เห็นชอบ", tone: "danger" },
  abstain: { label: "งดออกเสียง", tone: "neutral" },
};

export const LEDGER_TYPE_META: Record<TreasuryLedgerType, { label: string; tone: BadgeTone; sign: string }> = {
  income: { label: "รายรับ", tone: "success", sign: "+" },
  expense: { label: "รายจ่าย", tone: "danger", sign: "−" },
  adjustment: { label: "ปรับปรุง", tone: "info", sign: "" },
  reversal: { label: "กลับรายการ", tone: "warning", sign: "" },
};

export const CHANGE_KIND_META: Record<TreasuryChangeKind, string> = {
  appoint: "แต่งตั้งผู้ดูแล",
  remove: "เปลี่ยนตัวผู้ดูแล",
};

export const CHANGE_STATUS_META = {
  pending: { label: "รออนุมัติ", tone: "warning" as BadgeTone },
  approved: { label: "อนุมัติแล้ว", tone: "success" as BadgeTone },
  rejected: { label: "ไม่อนุมัติ", tone: "danger" as BadgeTone },
};

export const PROPOSAL_STATUS_META = {
  pending: { label: "รอลงคะแนน", tone: "warning" as BadgeTone },
  approved: { label: "มีผลบังคับใช้", tone: "success" as BadgeTone },
  rejected: { label: "ไม่ผ่าน", tone: "danger" as BadgeTone },
};

export function voteThresholdLabel(amount: number) {
  return amount > 500 ? "ต้องได้ 3/3 และเสียงนักเรียนมากกว่า 50%" : "ต้องได้อย่างน้อย 2/3";
}
