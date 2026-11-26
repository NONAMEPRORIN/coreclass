export type TreasuryVote = "approve" | "reject" | "abstain";
export type TreasuryChangeKind = "appoint" | "remove";
export type TreasuryChangeStatus = "pending" | "approved" | "rejected";
export type TreasuryProposalStatus = "pending" | "approved" | "rejected";
export type TreasuryExpenseStatus =
  | "pending_approval"
  | "pending_student_vote"
  | "approved"
  | "rejected"
  | "paid"
  | "cancelled";
export type TreasuryChargeStatus = "unpaid" | "partial" | "paid" | "waived" | "adjusted" | "overdue";
export type TreasuryLedgerType = "income" | "expense" | "adjustment" | "reversal";

export type TreasurySettings = {
  class_id: string;
  opening_balance: number;
  default_fee_amount: number;
  allow_partial_payment: boolean;
  first_week_start: string;
  due_offset_days: number;
  student_vote_days: number;
  updated_at: string;
};

export type TreasurySummary = {
  opening_balance: number;
  balance: number;
  total_income: number;
  total_expense: number;
  approved_unpaid: number;
  pending_amount: number;
  charges_total: number;
  charges_paid: number;
  collection_rate: number;
  week_count: number;
  paid_charges: number;
  open_charges: number;
  officer_count: number;
  membership: number;
};

export type TreasuryOfficer = {
  id: string;
  class_id: string;
  user_id: string;
  effective_from: string;
  effective_to: string | null;
  created_at: string;
  user: { id: string; full_name: string; avatar_url: string | null } | null;
  appointed: { full_name: string } | null;
  approved: { full_name: string } | null;
};

export type TreasuryOfficerRequest = {
  id: string;
  class_id: string;
  kind: TreasuryChangeKind;
  target_user_id: string;
  requested_by: string;
  reason: string;
  effective_from: string;
  status: TreasuryChangeStatus;
  decided_at: string | null;
  decision_note: string | null;
  created_at: string;
  target: { id: string; full_name: string; avatar_url: string | null } | null;
  requester: { full_name: string } | null;
  decider: { full_name: string } | null;
};

export type TreasuryRateProposal = {
  id: string;
  class_id: string;
  amount: number;
  previous_amount: number | null;
  reason: string;
  effective_from: string;
  proposed_by: string;
  status: TreasuryProposalStatus;
  approve_count: number;
  reject_count: number;
  decided_at: string | null;
  created_at: string;
  proposer: { full_name: string; avatar_url: string | null } | null;
  votes: { voter_id: string; vote: TreasuryVote; voter: { full_name: string } | null }[];
};

export type TreasuryFeeRate = {
  id: string;
  class_id: string;
  amount: number;
  effective_from: string;
  created_at: string;
  proposal_id: string | null;
};

export type TreasuryWeek = {
  id: string;
  class_id: string;
  week_no: number;
  starts_on: string;
  due_on: string;
  rate_amount: number;
  membership_snapshot: number;
  created_at: string;
};

export type TreasuryBoardRow = {
  week_id: string;
  week_no: number;
  starts_on: string;
  due_on: string;
  amount_due: number;
  amount_paid: number;
  balance: number;
  status: TreasuryChargeStatus;
  paid_on: string | null;
  recorded_by: string | null;
  note: string | null;
  waiver_reason: string | null;
};

export type TreasuryCollectionRow = {
  charge_id: string;
  student_id: string;
  full_name: string;
  avatar_url: string | null;
  week_no: number;
  starts_on: string;
  due_on: string;
  amount_due: number;
  amount_paid: number;
  balance: number;
  status: TreasuryChargeStatus;
  paid_on: string | null;
  recorded_by: string | null;
  note: string | null;
};

export type TreasuryOpenCharge = {
  id: string;
  student_id: string;
  amount_due: number;
  amount_paid: number;
  status: TreasuryChargeStatus;
  week_no: number;
  starts_on: string;
  due_on: string;
};

export type TreasuryFeePayment = {
  id: string;
  class_id: string;
  student_id: string;
  amount: number;
  paid_on: string;
  note: string | null;
  created_at: string;
  student: { full_name: string } | null;
  receiver: { full_name: string } | null;
};

export type TreasuryExpenseVote = {
  voter_id: string;
  vote: TreasuryVote;
  comment?: string | null;
  created_at: string;
  voter: { full_name: string; avatar_url: string | null } | null;
};

export type TreasuryExpense = {
  id: string;
  class_id: string;
  requested_by: string;
  title: string;
  purpose: string;
  category: string;
  amount: number;
  status: TreasuryExpenseStatus;
  requires_student_vote: boolean;
  membership_snapshot: number;
  treasurer_approved: number;
  treasurer_rejected: number;
  student_approved: number;
  student_rejected: number;
  student_abstained: number;
  treasurer_deadline: string;
  student_vote_deadline: string | null;
  approved_at: string | null;
  decided_at: string | null;
  decision_note: string | null;
  created_at: string;
  requester: { id: string; full_name: string; avatar_url: string | null } | null;
  votes: TreasuryExpenseVote[];
};

export type TreasuryExpensePayment = {
  id: string;
  request_id: string;
  amount_paid: number;
  paid_on: string;
  proof_url: string | null;
  proof_note: string | null;
  note: string | null;
  created_at: string;
  payer: { full_name: string } | null;
};

export type TreasuryLedgerRow = {
  id: string;
  entry_type: TreasuryLedgerType;
  amount: number;
  category: string;
  description: string;
  entry_date: string;
  status: string;
  related_type: string | null;
  related_id: string | null;
  proof_url?: string | null;
  proof_note?: string | null;
  reverses_entry_id?: string | null;
  created_at: string;
  creator?: { full_name: string } | null;
};

export type TreasuryReconciliation = {
  id: string;
  class_id: string;
  checked_on: string;
  system_balance: number;
  cash_counted: number;
  difference: number;
  notes: string | null;
  resolution_note: string | null;
  resolved_at: string | null;
  created_at: string;
  checker: { full_name: string } | null;
};

/** สรุปการกระทบยอดที่เปิดเผยให้นักเรียนในห้องเห็น (ไม่มีบันทึกภายใน) */
export type TreasuryReconciliationPublic = {
  id: string;
  class_id: string;
  checked_on: string;
  system_balance: number;
  cash_counted: number;
  difference: number;
  notes: string | null;
  resolved: boolean;
  resolved_at: string | null;
};

export type TreasuryOpenVote = {
  id: string;
  title: string;
  amount: number;
  status: TreasuryExpenseStatus;
  membership_snapshot: number;
  treasurer_approved: number;
  treasurer_rejected: number;
  student_approved: number;
  student_rejected: number;
  student_abstained: number;
  student_vote_deadline: string | null;
  /** วันยื่นคำขอ (ใช้เป็นจุดเริ่มต้นของไทม์ไลน์การโหวต) */
  created_at?: string;
  my_vote: TreasuryVote | null;
};

export type TreasuryMonthSummary = {
  month: string;
  income: number;
  expense: number;
  adjustment: number;
  reversal: number;
  net: number;
};

export type TreasuryTransparencyData = {
  reconciliations: TreasuryReconciliationPublic[];
  alerts: TreasuryAlert[];
  openVotes: TreasuryOpenVote[];
  months: TreasuryMonthSummary[];
};

export type TreasuryAlert = {
  request_a: string;
  request_b: string;
  title_a: string;
  title_b: string;
  amount_a: number;
  amount_b: number;
  request_day: string;
  reasons: string[];
};

/** สรุปคำขอใช้เงินสำหรับหน้าความโปร่งใส (ไม่รวมคะแนนรายบุคคล) */
export type FinanceExpense = {
  id: string;
  title: string;
  purpose: string;
  category: string;
  amount: number;
  status: TreasuryExpenseStatus;
  requires_student_vote: boolean;
  membership_snapshot: number;
  treasurer_approved: number;
  treasurer_rejected: number;
  student_approved: number;
  student_rejected: number;
  student_abstained: number;
  treasurer_deadline: string;
  student_vote_deadline: string | null;
  approved_at: string | null;
  decided_at: string | null;
  created_at: string;
  requester: { full_name: string } | null;
};

export type FinanceExpenseStats = {
  total: number;
  requested_amount: number;
  pending_approval: number;
  pending_vote: number;
  approved_unpaid: number;
  approved_unpaid_amount: number;
  paid: number;
  paid_amount: number;
  rejected: number;
  cancelled: number;
};

export type FinanceExpenseView = {
  rows: FinanceExpense[];
  stats: FinanceExpenseStats;
};

/** ข้อมูลรายเดือนสำหรับกราฟการเงิน (ยอดคงเหลือคำนวณจากรายการที่ post แล้วเท่านั้น) */
export type FinanceTrendMonth = {
  month: string;
  income: number;
  expense: number;
  adjustment: number;
  reversal: number;
  net: number;
  balance: number;
};

export type FinanceReconciliationSummary = {
  rows: TreasuryReconciliationPublic[];
  latest: TreasuryReconciliationPublic | null;
  unresolved: number;
};

export type FinanceVoteBoard = {
  open: TreasuryOpenVote[];
  closed: TreasuryOpenVote[];
};

export type StudentPaymentAllocation = {
  charge_id: string;
  amount: number;
  week_no: number;
  starts_on: string;
  due_on: string;
};

export type StudentPaymentRecord = {
  id: string;
  amount: number;
  paid_on: string;
  note: string | null;
  created_at: string;
  receiver: { full_name: string } | null;
  allocations: StudentPaymentAllocation[];
};

export type StudentPaymentHistory = {
  board: {
    rows: TreasuryBoardRow[];
    totalDue: number;
    totalPaid: number;
    outstanding: number;
    paidWeeks: number;
    openWeeks: number;
    waivedWeeks: number;
  };
  payments: StudentPaymentRecord[];
};

/** แถวบอร์ดค่าห้องรายสัปดาห์สำหรับเหรัญญิก (รวมทั้งห้อง) */
export type ClassFeeBoardRow = {
  student_id: string;
  full_name: string;
  avatar_url: string | null;
  weeks_total: number;
  weeks_paid: number;
  weeks_open: number;
  amount_due: number;
  amount_paid: number;
  outstanding: number;
  last_paid_on: string | null;
  status: "paid" | "partial" | "unpaid" | "overdue" | "waived";
};

export type ClassFeeBoard = {
  rows: ClassFeeBoardRow[];
  summary: {
    total_expected: number;
    total_collected: number;
    total_outstanding: number;
    paid_students: number;
    unpaid_students: number;
    weeks: number;
  };
};

export type TreasuryContextInfo = {
  classId: string | null;
  classes: { id: string; name: string }[];
  isOfficer: boolean;
  isAuthority: boolean;
  canManage: boolean;
  isStaff: boolean;
};
