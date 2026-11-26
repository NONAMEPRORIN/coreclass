import { createClient } from "@/lib/supabase/server";
import type { SessionUser } from "@/lib/auth";
import type {
  TreasuryAlert,
  TreasuryBoardRow,
  TreasuryCollectionRow,
  TreasuryContextInfo,
  TreasuryExpense,
  TreasuryFeePayment,
  TreasuryFeeRate,
  TreasuryLedgerRow,
  TreasuryMonthSummary,
  TreasuryOfficer,
  TreasuryOfficerRequest,
  TreasuryOpenCharge,
  TreasuryOpenVote,
  TreasuryRateProposal,
  TreasuryReconciliation,
  TreasuryReconciliationPublic,
  TreasurySettings,
  TreasurySummary,
  TreasuryTransparencyData,
  TreasuryVote,
  TreasuryWeek,
} from "@/types/treasury";

const num = (value: unknown) => Number(value ?? 0);

/**
 * ห้องเรียนที่ผู้ใช้มีสิทธิ์เห็นข้อมูลการเงิน + สถานะผู้ดูแลการเงิน
 * (นักเรียน = ห้องของตนเอง, ครู = ห้องที่ปรึกษา/ห้องที่สอน, ผู้ดูแลระบบ = ทุกห้อง)
 */
export async function resolveTreasuryContext(
  user: SessionUser,
  requested?: string,
): Promise<TreasuryContextInfo> {
  const supabase = await createClient();
  const homeroom = new Set<string>();
  let classes: { id: string; name: string }[] = [];

  if (user.role === "admin") {
    const { data } = await supabase.from("classes").select("id, name").order("name");
    classes = (data ?? []) as { id: string; name: string }[];
  } else if (user.role === "teacher") {
    const [{ data: own }, { data: taught }] = await Promise.all([
      supabase.from("classes").select("id, name").eq("homeroom_teacher_id", user.id),
      supabase
        .from("subjects")
        .select("class:classes!subjects_class_id_fkey(id, name)")
        .eq("teacher_id", user.id),
    ]);
    (own ?? []).forEach((room) => homeroom.add(room.id));
    const byId = new Map<string, { id: string; name: string }>();
    [
      ...(own ?? []),
      ...((taught ?? []) as unknown as { class: { id: string; name: string } | null }[]).map((row) => row.class),
    ]
      .filter((room): room is { id: string; name: string } => Boolean(room))
      .forEach((room) => byId.set(room.id, room));
    classes = Array.from(byId.values()).sort((a, b) => a.name.localeCompare(b.name, "th"));
  } else if (user.classId) {
    const { data } = await supabase.from("classes").select("id, name").eq("id", user.classId);
    classes = (data ?? []) as { id: string; name: string }[];
  }

  let preferredClassId: string | null = null;
  if (!requested && classes.length > 1) {
    const { data: activeWeeks } = await supabase
      .from("treasury_fee_weeks")
      .select("class_id")
      .in("class_id", classes.map((room) => room.id))
      .limit(200);
    const withTreasury = new Set((activeWeeks ?? []).map((row) => row.class_id as string));
    preferredClassId = classes.find((room) => withTreasury.has(room.id))?.id ?? null;
  }

  const classId =
    requested && classes.some((room) => room.id === requested)
      ? requested
      : preferredClassId ?? classes[0]?.id ?? null;

  let isOfficer = false;
  if (classId) {
    const { count } = await supabase
      .from("treasury_officers")
      .select("id", { count: "exact", head: true })
      .eq("class_id", classId)
      .eq("user_id", user.id)
      .is("effective_to", null);
    isOfficer = (count ?? 0) > 0;
  }

  const isAuthority = user.role === "admin" || (classId ? homeroom.has(classId) : false);

  return {
    classId,
    classes,
    isOfficer,
    isAuthority,
    // สิทธิ์ปฏิบัติงานการเงิน (Collection Desk / Expense / Reconcile) เป็นของเหรัญญิกเท่านั้น
    // ครูที่ปรึกษาและผู้ดูแลระบบเป็นเพียงผู้กำกับดูแล (isAuthority) ไม่ได้เป็นเหรัญญิกโดยอัตโนมัติ
    canManage: isOfficer,
    isStaff: user.role !== "student",
  };
}

export async function isTreasuryOfficer(user: SessionUser) {
  if (!user.classId || user.role !== "student") return false;
  const supabase = await createClient();
  const { count } = await supabase
    .from("treasury_officers")
    .select("id", { count: "exact", head: true })
    .eq("class_id", user.classId)
    .eq("user_id", user.id)
    .is("effective_to", null);
  return (count ?? 0) > 0;
}

export async function getTreasurySettings(classId: string): Promise<TreasurySettings | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("treasury_settings")
    .select(
      "class_id, opening_balance, default_fee_amount, allow_partial_payment, first_week_start, due_offset_days, student_vote_days, updated_at",
    )
    .eq("class_id", classId)
    .maybeSingle();
  if (!data) return null;
  return {
    ...(data as TreasurySettings),
    opening_balance: num(data.opening_balance),
    default_fee_amount: num(data.default_fee_amount),
  };
}

export async function getTreasurySummary(classId: string): Promise<TreasurySummary | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("treasury_class_summary", { p_class: classId });
  if (error) throw new Error(error.message);
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return null;
  return {
    opening_balance: num(row.opening_balance),
    balance: num(row.balance),
    total_income: num(row.total_income),
    total_expense: num(row.total_expense),
    approved_unpaid: num(row.approved_unpaid),
    pending_amount: num(row.pending_amount),
    charges_total: num(row.charges_total),
    charges_paid: num(row.charges_paid),
    collection_rate: num(row.collection_rate),
    week_count: num(row.week_count),
    paid_charges: num(row.paid_charges),
    open_charges: num(row.open_charges),
    officer_count: num(row.officer_count),
    membership: num(row.membership),
  };
}

export async function listTreasuryWeeks(classId: string): Promise<TreasuryWeek[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("treasury_fee_weeks")
    .select("id, class_id, week_no, starts_on, due_on, rate_amount, membership_snapshot, created_at")
    .eq("class_id", classId)
    .order("week_no", { ascending: true });
  return ((data ?? []) as TreasuryWeek[]).map((week) => ({
    ...week,
    rate_amount: num(week.rate_amount),
    membership_snapshot: num(week.membership_snapshot),
  }));
}

export async function listTreasuryOfficers(classId: string): Promise<TreasuryOfficer[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("treasury_officers")
    .select(
      `id, class_id, user_id, effective_from, effective_to, created_at,
       user:profiles!treasury_officers_user_id_fkey(id, full_name, avatar_url),
       appointed:profiles!treasury_officers_appointed_by_fkey(full_name),
       approved:profiles!treasury_officers_approved_by_fkey(full_name)`,
    )
    .eq("class_id", classId)
    .order("effective_from", { ascending: false });
  return (data ?? []) as unknown as TreasuryOfficer[];
}

export async function listFeeRates(classId: string): Promise<TreasuryFeeRate[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("treasury_fee_rates")
    .select("id, class_id, amount, effective_from, created_at, proposal_id")
    .eq("class_id", classId)
    .order("effective_from", { ascending: false });
  return ((data ?? []) as TreasuryFeeRate[]).map((rate) => ({ ...rate, amount: num(rate.amount) }));
}

export async function getTreasuryOverview(user: SessionUser, context: TreasuryContextInfo) {
  if (!context.classId) return null;
  const classId = context.classId;
  const supabase = await createClient();

  const [summary, weeks, settings, officers, rates, pending, ledger] = await Promise.all([
    getTreasurySummary(classId),
    listTreasuryWeeks(classId),
    getTreasurySettings(classId),
    listTreasuryOfficers(classId),
    listFeeRates(classId),
    supabase
      .from("treasury_expense_requests")
      .select("id, title, amount, status, requires_student_vote, created_at")
      .eq("class_id", classId)
      .in("status", ["pending_approval", "pending_student_vote"])
      .order("created_at", { ascending: false })
      .limit(6),
    context.canManage
      ? supabase
          .from("treasury_ledger_entries")
          .select(
            `id, entry_type, amount, category, description, entry_date, status, related_type, related_id,
             proof_url, proof_note, reverses_entry_id, created_at,
             creator:profiles!treasury_ledger_entries_created_by_fkey(full_name)`,
          )
          .eq("class_id", classId)
          .order("entry_date", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(8)
      : supabase
          .from("treasury_ledger_public")
          .select("id, entry_type, amount, category, description, entry_date, status, related_type, related_id, created_at")
          .eq("class_id", classId)
          .order("entry_date", { ascending: false })
          .limit(8),
  ]);

  return {
    summary,
    weeks,
    settings,
    officers,
    rates,
    pending: (pending.data ?? []) as unknown as {
      id: string;
      title: string;
      amount: number;
      status: string;
      requires_student_vote: boolean;
      created_at: string;
    }[],
    ledger: (ledger.data ?? []) as unknown as TreasuryLedgerRow[],
    className: context.classes.find((room) => room.id === classId)?.name ?? "",
    isOfficer: context.isOfficer,
    canManage: context.canManage,
    isAuthority: context.isAuthority,
    viewer: user,
  };
}

export async function getStudentFeeBoard(studentId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("treasury_student_board", { p_student: studentId });
  if (error) throw new Error(error.message);
  const rows = ((data ?? []) as TreasuryBoardRow[]).map((row) => ({
    ...row,
    amount_due: num(row.amount_due),
    amount_paid: num(row.amount_paid),
    balance: num(row.balance),
  }));

  const totalDue = rows
    .filter((row) => row.status !== "waived")
    .reduce((sum, row) => sum + row.amount_due, 0);
  const totalPaid = rows.reduce((sum, row) => sum + row.amount_paid, 0);

  return {
    rows,
    totalDue,
    totalPaid,
    outstanding: Math.max(0, totalDue - totalPaid),
    paidWeeks: rows.filter((row) => row.status === "paid").length,
    openWeeks: rows.filter((row) => ["unpaid", "partial", "overdue", "adjusted"].includes(row.status)).length,
    waivedWeeks: rows.filter((row) => row.status === "waived").length,
  };
}

export async function getCollectionData(classId: string, weekId?: string) {
  const supabase = await createClient();
  const weeks = await listTreasuryWeeks(classId);
  const selected = weeks.find((week) => week.id === weekId) ?? weeks[weeks.length - 1] ?? null;

  const [board, students, openCharges, payments] = await Promise.all([
    selected
      ? supabase.rpc("treasury_collection_board", { p_class: classId, p_week_id: selected.id })
      : Promise.resolve({ data: [] as TreasuryCollectionRow[], error: null }),
    supabase
      .from("profiles")
      .select("id, full_name, avatar_url")
      .eq("class_id", classId)
      .eq("role", "student")
      .eq("status", "active")
      .order("full_name"),
    supabase
      .from("treasury_fee_charges")
      .select(
        `id, student_id, amount_due, amount_paid, status,
         week:treasury_fee_weeks!treasury_fee_charges_week_id_fkey(week_no, starts_on, due_on)`,
      )
      .eq("class_id", classId)
      .in("status", ["unpaid", "partial", "adjusted"]),
    supabase
      .from("treasury_fee_payments")
      .select(
        `id, class_id, student_id, amount, paid_on, note, created_at,
         student:profiles!treasury_fee_payments_student_id_fkey(full_name),
         receiver:profiles!treasury_fee_payments_received_by_fkey(full_name)`,
      )
      .eq("class_id", classId)
      .order("paid_on", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(12),
  ]);

  if (board.error) throw new Error(board.error.message);

  const rows = ((board.data ?? []) as TreasuryCollectionRow[]).map((row) => ({
    ...row,
    amount_due: num(row.amount_due),
    amount_paid: num(row.amount_paid),
    balance: num(row.balance),
  }));

  const openRows = ((openCharges.data ?? []) as unknown as {
    id: string;
    student_id: string;
    amount_due: number;
    amount_paid: number;
    status: TreasuryOpenCharge["status"];
    week: { week_no: number; starts_on: string; due_on: string } | null;
  }[])
    .filter((row) => row.week)
    .map<TreasuryOpenCharge>((row) => ({
      id: row.id,
      student_id: row.student_id,
      amount_due: num(row.amount_due),
      amount_paid: num(row.amount_paid),
      status: row.status,
      week_no: row.week!.week_no,
      starts_on: row.week!.starts_on,
      due_on: row.week!.due_on,
    }))
    .sort((a, b) => a.week_no - b.week_no);

  return {
    weeks,
    selected,
    rows,
    students: (students.data ?? []) as { id: string; full_name: string; avatar_url: string | null }[],
    openCharges: openRows,
    payments: ((payments.data ?? []) as unknown as TreasuryFeePayment[]).map((payment) => ({
      ...payment,
      amount: num(payment.amount),
    })),
  };
}

const EXPENSE_SELECT = `id, class_id, requested_by, title, purpose, category, amount, status,
  requires_student_vote, membership_snapshot, treasurer_approved, treasurer_rejected,
  student_approved, student_rejected, student_abstained, treasurer_deadline, student_vote_deadline,
  approved_at, decided_at, decision_note, created_at,
  requester:profiles!treasury_expense_requests_requested_by_fkey(id, full_name, avatar_url),
  votes:treasury_expense_treasurer_votes(voter_id, vote, comment, created_at,
    voter:profiles!treasury_expense_treasurer_votes_voter_id_fkey(full_name, avatar_url))`;

function normalizeExpense<T extends TreasuryExpense>(row: T): T {
  return {
    ...row,
    amount: num(row.amount),
    membership_snapshot: num(row.membership_snapshot),
    treasurer_approved: num(row.treasurer_approved),
    treasurer_rejected: num(row.treasurer_rejected),
    student_approved: num(row.student_approved),
    student_rejected: num(row.student_rejected),
    student_abstained: num(row.student_abstained),
  };
}

export async function listExpenses(classId: string): Promise<TreasuryExpense[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("treasury_expense_requests")
    .select(EXPENSE_SELECT)
    .eq("class_id", classId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return ((data ?? []) as unknown as TreasuryExpense[]).map(normalizeExpense);
}

export async function getExpenseDetail(classId: string, requestId: string, viewerId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("treasury_expense_requests")
    .select(EXPENSE_SELECT)
    .eq("class_id", classId)
    .eq("id", requestId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;

  const [payment, myStudentVote, myTreasurerVote, eligible, studentVoteCount] = await Promise.all([
    supabase
      .from("treasury_expense_payments")
      .select(
        `id, request_id, amount_paid, paid_on, proof_url, proof_note, note, created_at,
         payer:profiles!treasury_expense_payments_paid_by_fkey(full_name)`,
      )
      .eq("request_id", requestId)
      .maybeSingle(),
    supabase
      .from("treasury_expense_student_votes")
      .select("vote")
      .eq("request_id", requestId)
      .eq("voter_id", viewerId)
      .maybeSingle(),
    supabase
      .from("treasury_expense_treasurer_votes")
      .select("vote")
      .eq("request_id", requestId)
      .eq("voter_id", viewerId)
      .maybeSingle(),
    supabase
      .from("treasury_expense_eligible_voters")
      .select("user_id")
      .eq("request_id", requestId)
      .eq("user_id", viewerId)
      .maybeSingle(),
    supabase
      .from("treasury_expense_student_votes")
      .select("id", { count: "exact", head: true })
      .eq("request_id", requestId),
  ]);

  const request = normalizeExpense(data as unknown as TreasuryExpense);

  return {
    request,
    payment: payment.data
      ? {
          ...(payment.data as unknown as {
            id: string;
            request_id: string;
            amount_paid: number;
            paid_on: string;
            proof_url: string | null;
            proof_note: string | null;
            note: string | null;
            created_at: string;
            payer: { full_name: string } | null;
          }),
          amount_paid: num(payment.data.amount_paid),
        }
      : null,
    myStudentVote: (myStudentVote.data?.vote ?? null) as "approve" | "reject" | "abstain" | null,
    myTreasurerVote: (myTreasurerVote.data?.vote ?? null) as "approve" | "reject" | null,
    iAmEligible: Boolean(eligible.data),
    studentVoteCount: studentVoteCount.count ?? 0,
    studentVoteOpen:
      request.status === "pending_student_vote" &&
      request.student_vote_deadline !== null &&
      new Date(request.student_vote_deadline).getTime() > Date.now(),
  };
}

export async function listRateProposals(classId: string): Promise<TreasuryRateProposal[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("treasury_fee_rate_proposals")
    .select(
      `id, class_id, amount, previous_amount, reason, effective_from, proposed_by, status,
       approve_count, reject_count, decided_at, created_at,
       proposer:profiles!treasury_fee_rate_proposals_proposed_by_fkey(full_name, avatar_url),
       votes:treasury_fee_rate_votes(voter_id, vote, voter:profiles!treasury_fee_rate_votes_voter_id_fkey(full_name))`,
    )
    .eq("class_id", classId)
    .order("created_at", { ascending: false });
  return ((data ?? []) as unknown as TreasuryRateProposal[]).map((row) => ({
    ...row,
    amount: num(row.amount),
    previous_amount: row.previous_amount === null ? null : num(row.previous_amount),
    approve_count: num(row.approve_count),
    reject_count: num(row.reject_count),
  }));
}

export async function listOfficerRequests(classId: string): Promise<TreasuryOfficerRequest[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("treasury_officer_requests")
    .select(
      `id, class_id, kind, target_user_id, requested_by, reason, effective_from, status,
       decided_at, decision_note, created_at,
       target:profiles!treasury_officer_requests_target_user_id_fkey(id, full_name, avatar_url),
       requester:profiles!treasury_officer_requests_requested_by_fkey(full_name),
       decider:profiles!treasury_officer_requests_decided_by_fkey(full_name)`,
    )
    .eq("class_id", classId)
    .order("created_at", { ascending: false });
  return (data ?? []) as unknown as TreasuryOfficerRequest[];
}

export async function listClassStudents(classId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("id, full_name, avatar_url")
    .eq("class_id", classId)
    .eq("role", "student")
    .eq("status", "active")
    .order("full_name");
  return (data ?? []) as { id: string; full_name: string; avatar_url: string | null }[];
}

export async function getOfficerPageData(classId: string) {
  const [officers, requests, students] = await Promise.all([
    listTreasuryOfficers(classId),
    listOfficerRequests(classId),
    listClassStudents(classId),
  ]);
  return {
    active: officers.filter((officer) => !officer.effective_to),
    history: officers.filter((officer) => officer.effective_to),
    requests,
    students,
  };
}

type LedgerQuery = {
  eq(column: string, value: string): LedgerQuery;
  gte(column: string, value: string): LedgerQuery;
  lte(column: string, value: string): LedgerQuery;
  order(column: string, options: { ascending: boolean }): LedgerQuery;
  limit(count: number): PromiseLike<{ data: unknown[] | null }>;
};

export async function getLedgerData(
  classId: string,
  options: { canManage: boolean; type?: string; from?: string; to?: string } = { canManage: false },
) {
  const supabase = await createClient();
  const select = options.canManage
    ? `id, entry_type, amount, category, description, entry_date, status, related_type, related_id,
       proof_url, proof_note, reverses_entry_id, created_at,
       creator:profiles!treasury_ledger_entries_created_by_fkey(full_name)`
    : "id, entry_type, amount, category, description, entry_date, status, related_type, related_id, created_at";

  let query = (
    supabase
      .from(options.canManage ? "treasury_ledger_entries" : "treasury_ledger_public")
      .select(select) as unknown as LedgerQuery
  ).eq("class_id", classId);

  if (options.type) query = query.eq("entry_type", options.type);
  if (options.from) query = query.gte("entry_date", options.from);
  if (options.to) query = query.lte("entry_date", options.to);

  const { data } = await query
    .order("entry_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(200);
  return ((data ?? []) as unknown as TreasuryLedgerRow[]).map((row) => ({ ...row, amount: num(row.amount) }));
}

export async function getReconciliationData(classId: string) {
  const supabase = await createClient();
  const [rows, alerts] = await Promise.all([
    supabase
      .from("treasury_reconciliations")
      .select(
        `id, class_id, checked_on, system_balance, cash_counted, difference, notes,
         resolution_note, resolved_at, created_at,
         checker:profiles!treasury_reconciliations_checked_by_fkey(full_name)`,
      )
      .eq("class_id", classId)
      .order("checked_on", { ascending: false })
      .limit(20),
    supabase.rpc("treasury_expense_alerts", { p_class: classId }),
  ]);

  return {
    rows: ((rows.data ?? []) as unknown as TreasuryReconciliation[]).map((row) => ({
      ...row,
      system_balance: num(row.system_balance),
      cash_counted: num(row.cash_counted),
      difference: num(row.difference),
    })),
    alerts: (alerts.data ?? []) as TreasuryAlert[],
  };
}

/**
 * ข้อมูลความโปร่งใสสำหรับสมาชิกทุกคน: สรุปการกระทบยอด, รายการที่อาจเกี่ยวข้อง,
 * โหวตที่เปิดอยู่ (ผลรวมเท่านั้น + คะแนนของตัวเอง) และสรุปรายรับ–รายจ่ายรายเดือน
 */
export async function getTransparencyData(
  classId: string,
  viewerId: string,
): Promise<TreasuryTransparencyData> {
  const supabase = await createClient();
  const today = new Date();
  const to = today.toISOString().slice(0, 10);
  const from = new Date(today.getTime() - 182 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const firstOfMonth = new Date(today.getFullYear(), today.getMonth() - 5, 1).toISOString().slice(0, 10);

  const [reconciliations, alerts, votes, entries] = await Promise.all([
    supabase
      .from("treasury_reconciliation_public")
      .select("id, class_id, checked_on, system_balance, cash_counted, difference, notes, resolved, resolved_at")
      .eq("class_id", classId)
      .order("checked_on", { ascending: false })
      .limit(6),
    supabase.rpc("treasury_expense_alerts", { p_class: classId, p_from: from, p_to: to }),
    supabase
      .from("treasury_expense_requests")
      .select(
        `id, title, amount, status, membership_snapshot, treasurer_approved, treasurer_rejected,
         student_approved, student_rejected, student_abstained, student_vote_deadline`,
      )
      .eq("class_id", classId)
      .eq("status", "pending_student_vote")
      .order("created_at", { ascending: false })
      .limit(6),
    supabase
      .from("treasury_ledger_public")
      .select("entry_type, amount, entry_date")
      .eq("class_id", classId)
      .gte("entry_date", firstOfMonth)
      .order("entry_date", { ascending: true })
      .limit(500),
  ]);

  const voteRows = (votes.data ?? []) as unknown as {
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
  }[];

  const myVotes = new Map<string, TreasuryVote>();
  if (voteRows.length > 0) {
    const { data } = await supabase
      .from("treasury_expense_student_votes")
      .select("request_id, vote")
      .eq("voter_id", viewerId)
      .in(
        "request_id",
        voteRows.map((row) => row.id),
      );
    ((data ?? []) as { request_id: string; vote: TreasuryVote }[]).forEach((row) => {
      myVotes.set(row.request_id, row.vote);
    });
  }

  const buckets = new Map<string, TreasuryMonthSummary>();
  ((entries.data ?? []) as { entry_type: string; amount: number; entry_date: string }[]).forEach((entry) => {
    const month = entry.entry_date.slice(0, 7);
    const bucket =
      buckets.get(month) ?? { month, income: 0, expense: 0, adjustment: 0, reversal: 0, net: 0 };
    const amount = num(entry.amount);
    if (entry.entry_type === "income") bucket.income += amount;
    else if (entry.entry_type === "expense") bucket.expense += amount;
    else if (entry.entry_type === "adjustment") bucket.adjustment += amount;
    else if (entry.entry_type === "reversal") bucket.reversal += amount;
    buckets.set(month, bucket);
  });

  const months = Array.from(buckets.values())
    .map((bucket) => ({ ...bucket, net: bucket.income - bucket.expense + bucket.adjustment + bucket.reversal }))
    .sort((a, b) => a.month.localeCompare(b.month));

  return {
    reconciliations: ((reconciliations.data ?? []) as unknown as TreasuryReconciliationPublic[]).map((row) => ({
      ...row,
      system_balance: num(row.system_balance),
      cash_counted: num(row.cash_counted),
      difference: num(row.difference),
    })),
    alerts: (alerts.data ?? []) as TreasuryAlert[],
    openVotes: voteRows.map((row) => ({
      ...row,
      amount: num(row.amount),
      membership_snapshot: num(row.membership_snapshot),
      treasurer_approved: num(row.treasurer_approved),
      treasurer_rejected: num(row.treasurer_rejected),
      student_approved: num(row.student_approved),
      student_rejected: num(row.student_rejected),
      student_abstained: num(row.student_abstained),
      my_vote: myVotes.get(row.id) ?? null,
    })),
    months,
  };
}
