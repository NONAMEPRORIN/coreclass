import { createClient } from "@/lib/supabase/server";
import { APP_TIMEZONE } from "@/lib/utils";
import {
  getLedgerData,
  getStudentFeeBoard,
  getTreasurySettings,
  getTreasurySummary,
  listFeeRates,
} from "@/lib/queries/treasury";
import type {
  ClassFeeBoard,
  ClassFeeBoardRow,
  FinanceExpense,
  FinanceExpenseStats,
  FinanceExpenseView,
  FinanceReconciliationSummary,
  FinanceTrendMonth,
  FinanceVoteBoard,
  StudentPaymentHistory,
  StudentPaymentRecord,
  TreasuryOpenVote,
  TreasuryReconciliationPublic,
  TreasuryVote,
} from "@/types/treasury";

const num = (value: unknown) => Number(value ?? 0);
const FINANCE_LEDGER_LIMIT = 2000;
const PUBLIC_EXPENSE_SELECT =
  "id, title, purpose, category, amount, status, requires_student_vote, membership_snapshot, treasurer_approved, treasurer_rejected, student_approved, student_rejected, student_abstained, treasurer_deadline, student_vote_deadline, approved_at, decided_at, created_at, requester:profiles!treasury_expense_requests_requested_by_fkey(full_name)";

function currentMonthKey() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIMEZONE,
    year: "numeric",
    month: "2-digit",
  }).format(new Date());
}

function monthKeys(count: number) {
  const [year, month] = currentMonthKey().split("-").map(Number);
  const keys: string[] = [];
  for (let index = count - 1; index >= 0; index -= 1) {
    const date = new Date(Date.UTC(year, month - 1 - index, 1));
    keys.push(date.toISOString().slice(0, 7));
  }
  return keys;
}

type RawEntry = { entry_type: string; amount: number; entry_date: string; created_at: string };

/**
 * กราฟการเงินรายเดือน: รายรับ–รายจ่ายจากรายการที่ post แล้ว และยอดคงเหลือสะสม
 * คำนวณจาก Opening Balance + Posted Income − Posted Expenses + Posted Adjustments (รวม Reversal)
 */
export async function getFinanceTrend(classId: string, months = 6): Promise<FinanceTrendMonth[]> {
  const supabase = await createClient();
  const [summary, entriesResult] = await Promise.all([
    getTreasurySummary(classId),
    supabase
      .from("treasury_ledger_public")
      .select("entry_type, amount, entry_date, created_at")
      .eq("class_id", classId)
      .order("entry_date", { ascending: true })
      .limit(FINANCE_LEDGER_LIMIT),
  ]);

  const entries = (entriesResult.data ?? []) as RawEntry[];
  if (entries.length === 0) return [];

  const keys = monthKeys(months);
  const firstKey = keys[0];
  const buckets = new Map<string, { income: number; expense: number; adjustment: number; reversal: number }>();
  keys.forEach((key) => buckets.set(key, { income: 0, expense: 0, adjustment: 0, reversal: 0 }));

  let opening = num(summary?.opening_balance);
  let inRange = false;

  entries.forEach((entry) => {
    const month = entry.entry_date.slice(0, 7);
    const amount = num(entry.amount);
    let signed = 0;
    if (entry.entry_type === "income") signed = amount;
    else if (entry.entry_type === "expense") signed = -amount;
    else if (entry.entry_type === "adjustment") signed = amount;
    else if (entry.entry_type === "reversal") signed = amount;

    if (month < firstKey) {
      opening += signed;
      return;
    }

    const bucket = buckets.get(month);
    if (!bucket) return;
    inRange = true;
    if (entry.entry_type === "income") bucket.income += amount;
    else if (entry.entry_type === "expense") bucket.expense += amount;
    else if (entry.entry_type === "adjustment") bucket.adjustment += amount;
    else if (entry.entry_type === "reversal") bucket.reversal += amount;
  });

  if (!inRange) return [];

  let running = opening;
  return keys.map((month) => {
    const bucket = buckets.get(month)!;
    const net = bucket.income - bucket.expense + bucket.adjustment + bucket.reversal;
    running += net;
    return { month, ...bucket, net, balance: running };
  });
}

export async function getExpenseTransparency(classId: string): Promise<FinanceExpenseView> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("treasury_expense_requests")
    .select(PUBLIC_EXPENSE_SELECT)
    .eq("class_id", classId)
    .order("created_at", { ascending: false })
    .limit(60);

  const rows = ((data ?? []) as unknown as FinanceExpense[]).map((row) => ({
    ...row,
    amount: num(row.amount),
    membership_snapshot: num(row.membership_snapshot),
    treasurer_approved: num(row.treasurer_approved),
    treasurer_rejected: num(row.treasurer_rejected),
    student_approved: num(row.student_approved),
    student_rejected: num(row.student_rejected),
    student_abstained: num(row.student_abstained),
  }));

  const stats: FinanceExpenseStats = {
    total: rows.length,
    requested_amount: rows.reduce((sum, row) => sum + row.amount, 0),
    pending_approval: rows.filter((row) => row.status === "pending_approval").length,
    pending_vote: rows.filter((row) => row.status === "pending_student_vote").length,
    approved_unpaid: rows.filter((row) => row.status === "approved").length,
    approved_unpaid_amount: rows
      .filter((row) => row.status === "approved")
      .reduce((sum, row) => sum + row.amount, 0),
    paid: rows.filter((row) => row.status === "paid").length,
    paid_amount: rows.filter((row) => row.status === "paid").reduce((sum, row) => sum + row.amount, 0),
    rejected: rows.filter((row) => row.status === "rejected").length,
    cancelled: rows.filter((row) => row.status === "cancelled").length,
  };

  return { rows, stats };
}

type RawVoteRow = {
  id: string;
  title: string;
  amount: number;
  status: TreasuryOpenVote["status"];
  membership_snapshot: number;
  treasurer_approved: number;
  treasurer_rejected: number;
  student_approved: number;
  student_rejected: number;
  student_abstained: number;
  student_vote_deadline: string | null;
  created_at: string;
};

export async function getVotingBoard(classId: string, viewerId: string): Promise<FinanceVoteBoard> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("treasury_expense_requests")
    .select(
      "id, title, amount, status, membership_snapshot, treasurer_approved, treasurer_rejected, student_approved, student_rejected, student_abstained, student_vote_deadline, created_at",
    )
    .eq("class_id", classId)
    .eq("requires_student_vote", true)
    .order("created_at", { ascending: false })
    .limit(40);

  const rows = (data ?? []) as RawVoteRow[];
  if (rows.length === 0) return { open: [], closed: [] };

  const myVotes = new Map<string, TreasuryVote>();
  const { data: votes } = await supabase
    .from("treasury_expense_student_votes")
    .select("request_id, vote")
    .eq("voter_id", viewerId)
    .in(
      "request_id",
      rows.map((row) => row.id),
    );
  ((votes ?? []) as { request_id: string; vote: TreasuryVote }[]).forEach((row) => {
    myVotes.set(row.request_id, row.vote);
  });

  const open: TreasuryOpenVote[] = [];
  const closed: TreasuryOpenVote[] = [];
  rows.forEach((row) => {
    const item: TreasuryOpenVote = {
      ...row,
      amount: num(row.amount),
      membership_snapshot: num(row.membership_snapshot),
      treasurer_approved: num(row.treasurer_approved),
      treasurer_rejected: num(row.treasurer_rejected),
      student_approved: num(row.student_approved),
      student_rejected: num(row.student_rejected),
      student_abstained: num(row.student_abstained),
      my_vote: myVotes.get(row.id) ?? null,
    };
    const isOpen =
      row.status === "pending_student_vote" &&
      (!row.student_vote_deadline || new Date(row.student_vote_deadline).getTime() > Date.now());
    if (isOpen) open.push(item);
    else closed.push(item);
  });

  return { open, closed };
}

export async function getReconciliationSummary(classId: string): Promise<FinanceReconciliationSummary> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("treasury_reconciliation_public")
    .select("id, class_id, checked_on, system_balance, cash_counted, difference, notes, resolved, resolved_at")
    .eq("class_id", classId)
    .order("checked_on", { ascending: false })
    .limit(20);

  const rows = ((data ?? []) as unknown as TreasuryReconciliationPublic[]).map((row) => ({
    ...row,
    system_balance: num(row.system_balance),
    cash_counted: num(row.cash_counted),
    difference: num(row.difference),
  }));

  return {
    rows,
    latest: rows[0] ?? null,
    unresolved: rows.filter((row) => row.difference !== 0 && !row.resolved).length,
  };
}

type RawAllocation = { payment_id: string; charge_id: string; amount: number };
type RawChargeWeek = {
  id: string;
  week: { week_no: number; starts_on: string; due_on: string } | null;
};

async function listStudentPayments(studentId: string): Promise<StudentPaymentRecord[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("treasury_fee_payments")
    .select(
      `id, amount, paid_on, note, created_at,
       receiver:profiles!treasury_fee_payments_received_by_fkey(full_name)`,
    )
    .eq("student_id", studentId)
    .order("paid_on", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(40);

  const payments = (data ?? []) as unknown as Omit<StudentPaymentRecord, "allocations">[];
  if (payments.length === 0) return [];

  const paymentIds = payments.map((row) => row.id);
  const { data: allocationRows } = await supabase
    .from("treasury_fee_payment_allocations")
    .select("payment_id, charge_id, amount")
    .in("payment_id", paymentIds);

  const allocations = (allocationRows ?? []) as RawAllocation[];
  const chargeIds = Array.from(new Set(allocations.map((row) => row.charge_id)));
  const weekByCharge = new Map<string, RawChargeWeek["week"]>();

  if (chargeIds.length > 0) {
    const { data: charges } = await supabase
      .from("treasury_fee_charges")
      .select("id, week:treasury_fee_weeks!treasury_fee_charges_week_id_fkey(week_no, starts_on, due_on)")
      .in("id", chargeIds);
    ((charges ?? []) as unknown as RawChargeWeek[]).forEach((row) => {
      weekByCharge.set(row.id, row.week);
    });
  }

  return payments
    .map((payment) => ({
      ...payment,
      amount: num(payment.amount),
      allocations: allocations
        .filter((row) => row.payment_id === payment.id)
        .map((row) => {
          const week = weekByCharge.get(row.charge_id);
          return {
            charge_id: row.charge_id,
            amount: num(row.amount),
            week_no: week?.week_no ?? 0,
            starts_on: week?.starts_on ?? "",
            due_on: week?.due_on ?? "",
          };
        })
        .sort((a, b) => a.week_no - b.week_no),
    }))
    .sort((a, b) => b.paid_on.localeCompare(a.paid_on));
}

/** ประวัติการชำระเงินส่วนตัว (RLS อนุญาตเฉพาะเจ้าของบัญชีและเหรัญญิกของห้อง) */
export async function getPaymentHistory(studentId: string): Promise<StudentPaymentHistory> {
  const [board, payments] = await Promise.all([getStudentFeeBoard(studentId), listStudentPayments(studentId)]);
  return {
    board: {
      rows: board.rows,
      totalDue: board.totalDue,
      totalPaid: board.totalPaid,
      outstanding: board.outstanding,
      paidWeeks: board.paidWeeks,
      openWeeks: board.openWeeks,
      waivedWeeks: board.waivedWeeks,
    },
    payments,
  };
}

type RawCharge = {
  week_id: string;
  student_id: string;
  amount_due: number;
  amount_paid: number;
  status: string;
  paid_on: string | null;
  week: { week_no: number; starts_on: string; due_on: string } | null;
};

/**
 * บอร์ดค่าห้องของทั้งห้อง (Weekly Fee Board) — ใช้เฉพาะผู้ดำรงตำแหน่ง Treasurer
 * RLS ของ treasury_fee_charges อนุญาตเฉพาะเจ้าของข้อมูลและเหรัญญิกเท่านั้น
 */
export async function getClassFeeBoard(classId: string, weekId?: string): Promise<ClassFeeBoard> {
  const supabase = await createClient();
  const [studentsResult, chargesResult] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, avatar_url")
      .eq("class_id", classId)
      .eq("role", "student")
      .eq("status", "active")
      .order("full_name"),
    (() => {
      let query = supabase
        .from("treasury_fee_charges")
        .select(
          `week_id, student_id, amount_due, amount_paid, status, paid_on,
           week:treasury_fee_weeks!treasury_fee_charges_week_id_fkey(week_no, starts_on, due_on)`,
        )
        .eq("class_id", classId);
      if (weekId) query = query.eq("week_id", weekId);
      return query;
    })(),
  ]);

  const students = (studentsResult.data ?? []) as { id: string; full_name: string; avatar_url: string | null }[];
  const charges = ((chargesResult.data ?? []) as unknown as RawCharge[]).filter((row) => row.week);

  const today = new Date().toISOString().slice(0, 10);
  const byStudent = new Map<string, RawCharge[]>();
  charges.forEach((charge) => {
    const list = byStudent.get(charge.student_id) ?? [];
    list.push(charge);
    byStudent.set(charge.student_id, list);
  });

  const rows: ClassFeeBoardRow[] = students.map((student) => {
    const list = byStudent.get(student.id) ?? [];
    const amountDue = list.reduce((sum, charge) => sum + num(charge.amount_due), 0);
    const amountPaid = list.reduce((sum, charge) => sum + num(charge.amount_paid), 0);
    const outstanding = Math.max(0, amountDue - amountPaid);
    const weeksPaid = list.filter((charge) => charge.status === "paid" || charge.status === "waived").length;
    const weeksOpen = list.filter((charge) => ["unpaid", "partial", "adjusted"].includes(charge.status)).length;
    const overdue = list.some(
      (charge) => ["unpaid", "partial", "adjusted"].includes(charge.status) && charge.week!.due_on < today,
    );
    const allWaived = list.length > 0 && list.every((charge) => charge.status === "waived");
    const paidOn =
      list
        .map((charge) => charge.paid_on)
        .filter((value): value is string => Boolean(value))
        .sort()
        .at(-1) ?? null;

    const status: ClassFeeBoardRow["status"] = allWaived
      ? "waived"
      : list.length === 0
        ? "unpaid"
        : outstanding === 0
          ? "paid"
          : amountPaid > 0
            ? "partial"
            : overdue
              ? "overdue"
              : "unpaid";

    return {
      student_id: student.id,
      full_name: student.full_name,
      avatar_url: student.avatar_url,
      weeks_total: list.length,
      weeks_paid: weeksPaid,
      weeks_open: weeksOpen,
      amount_due: amountDue,
      amount_paid: amountPaid,
      outstanding,
      last_paid_on: paidOn,
      status,
    };
  });

  const weekIds = new Set(charges.map((charge) => charge.week_id));
  return {
    rows,
    summary: {
      total_expected: rows.reduce((sum, row) => sum + row.amount_due, 0),
      total_collected: rows.reduce((sum, row) => sum + row.amount_paid, 0),
      total_outstanding: rows.reduce((sum, row) => sum + row.outstanding, 0),
      paid_students: rows.filter((row) => row.status === "paid" || row.status === "waived").length,
      unpaid_students: rows.filter((row) => row.outstanding > 0).length,
      weeks: weekIds.size,
    },
  };
}

export async function getStudentAccount(classId: string, studentId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("id, full_name, avatar_url, class_id, status")
    .eq("id", studentId)
    .maybeSingle();

  const student = data as {
    id: string;
    full_name: string;
    avatar_url: string | null;
    class_id: string | null;
    status: string;
  } | null;
  if (!student || student.class_id !== classId) return null;

  const history = await getPaymentHistory(studentId);
  return { student, ...history };
}

export type FinancialLedgerView = {
  summary: Awaited<ReturnType<typeof getTreasurySummary>>;
  settings: Awaited<ReturnType<typeof getTreasurySettings>>;
  currentRate: number;
  upcomingRate: { amount: number; effective_from: string } | null;
  trend: FinanceTrendMonth[];
  expenses: FinanceExpenseView;
  votes: FinanceVoteBoard;
  reconciliation: FinanceReconciliationSummary;
  entries: Awaited<ReturnType<typeof getLedgerData>>;
  myBoard: Awaited<ReturnType<typeof getStudentFeeBoard>> | null;
  lastUpdated: string | null;
};

export async function getFinancialLedgerView(
  classId: string,
  viewerId: string,
  months: number,
  isStudent: boolean,
): Promise<FinancialLedgerView> {
  const [summary, settings, rates, trend, expenses, votes, reconciliation, entries, myBoard] = await Promise.all([
    getTreasurySummary(classId),
    getTreasurySettings(classId),
    listFeeRates(classId),
    getFinanceTrend(classId, months),
    getExpenseTransparency(classId),
    getVotingBoard(classId, viewerId),
    getReconciliationSummary(classId),
    getLedgerData(classId, { canManage: false }),
    isStudent ? getStudentFeeBoard(viewerId) : Promise.resolve(null),
  ]);

  const today = new Date().toISOString().slice(0, 10);
  const current = rates.find((rate) => rate.effective_from <= today) ?? rates[rates.length - 1] ?? null;
  const upcoming =
    rates
      .filter((rate) => rate.effective_from > today)
      .sort((a, b) => a.effective_from.localeCompare(b.effective_from))[0] ?? null;
  const currentRate = current?.amount ?? settings?.default_fee_amount ?? 0;

  const stamps = [
    ...entries.map((entry) => entry.created_at),
    reconciliation.latest?.checked_on,
    expenses.rows[0]?.created_at,
  ].filter((value): value is string => Boolean(value));
  const lastUpdated =
    stamps.length > 0
      ? new Date(
          stamps
            .map((value) => new Date(value).getTime())
            .sort((a, b) => b - a)[0],
        ).toISOString()
      : null;

  return {
    summary,
    settings,
    currentRate,
    upcomingRate: upcoming ? { amount: upcoming.amount, effective_from: upcoming.effective_from } : null,
    trend,
    expenses,
    votes,
    reconciliation,
    entries,
    myBoard,
    lastUpdated,
  };
}
