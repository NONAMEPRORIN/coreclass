import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CalendarClock, CheckCheck, Lock, ReceiptText, ShieldCheck, Users, X } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, SectionCard } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageSkeleton } from "@/components/ui/skeleton";
import { Avatar } from "@/components/ui/avatar";
import { ActionButton } from "@/components/ui/action-button";
import { ExpenseBadge, VoteBadge } from "@/components/treasury/status-badges";
import { ExpensePaymentForm } from "@/components/treasury/expense-forms";
import { requireUser } from "@/lib/auth";
import { getExpenseDetail, resolveTreasuryContext } from "@/lib/queries/treasury";
import { settleExpense, voteExpenseStudent, voteExpenseTreasurer } from "@/lib/actions/treasury";
import { baht } from "@/lib/treasury-ui";
import { formatDate, formatDateTime, percent } from "@/lib/utils";

type Params = Promise<{ id: string }>;
type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export const metadata: Metadata = { title: "Expense Detail" };

export default function ExpenseDetailPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ExpenseDetail params={params} searchParams={searchParams} />
    </Suspense>
  );
}

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

async function ExpenseDetail({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const user = await requireUser();
  const { id } = await params;
  const query = await searchParams;
  const context = await resolveTreasuryContext(user, first(query.class));
  if (!context.classId) notFound();

  const detail = await getExpenseDetail(context.classId, id, user.id);
  if (!detail) notFound();

  const {
    request,
    payment,
    myStudentVote,
    myTreasurerVote,
    iAmEligible,
    studentVoteCount,
    studentVoteOpen: studentPhaseOpen,
  } = detail;
  const requiredStudentVotes = Math.floor(request.membership_snapshot / 2) + 1;
  const treasurerThreshold = request.amount > 500 ? 3 : 2;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Expense Transparency"
        title={request.title}
        description={request.purpose}
        breadcrumbs={[
          { label: "Financial Ledger", href: "/financial-ledger" },
          { label: "Expense Transparency", href: "/financial-ledger/expenses" },
          { label: request.title },
        ]}
        actions={
          <>
            <ExpenseBadge status={request.status} />
            <span className="text-xl font-bold text-ink">{baht(request.amount)}</span>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <div className="grid gap-4 border-b border-line p-5 sm:grid-cols-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">ผู้ขอเบิก</p>
                <div className="mt-1.5 flex items-center gap-2">
                  <Avatar name={request.requester?.full_name ?? "?"} src={request.requester?.avatar_url} size="xs" />
                  <span className="text-sm font-semibold text-ink">{request.requester?.full_name ?? "—"}</span>
                </div>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">หมวดหมู่ / วันที่สร้าง</p>
                <p className="mt-1.5 text-sm text-ink-soft">
                  {request.category} · {formatDateTime(request.created_at)}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">เกณฑ์ที่ใช้</p>
                <p className="mt-1.5 text-sm text-ink-soft">
                  {request.amount > 500
                    ? "ผู้ดูแล 3/3 + นักเรียนมากกว่า 50%"
                    : "ผู้ดูแลอย่างน้อย 2/3 (ไม่ต้องโหวตนักเรียน)"}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                  สมาชิกที่มีสิทธิ์ ณ เปิดโหวต
                </p>
                <p className="mt-1.5 text-sm text-ink-soft">{request.membership_snapshot} คน</p>
              </div>
            </div>
            <div className="p-5">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="border border-line bg-surface-muted p-3">
                  <p className="text-[11px] text-muted">เห็นชอบ (ผู้ดูแล)</p>
                  <p className="text-lg font-bold text-emerald-700">
                    {request.treasurer_approved}/{treasurerThreshold}
                  </p>
                </div>
                <div className="border border-line bg-surface-muted p-3">
                  <p className="text-[11px] text-muted">ไม่เห็นชอบ</p>
                  <p className="text-lg font-bold text-rose-600">{request.treasurer_rejected}</p>
                </div>
                <div className="border border-line bg-surface-muted p-3">
                  <p className="text-[11px] text-muted">นักเรียนเห็นชอบ</p>
                  <p className="text-lg font-bold text-ink">
                    {request.student_approved}
                    {request.requires_student_vote ? (
                      <span className="ml-1 text-xs font-medium text-muted">
                        / ต้อง {requiredStudentVotes} ({percent(request.student_approved, request.membership_snapshot)}%)
                      </span>
                    ) : null}
                  </p>
                </div>
              </div>
              {request.decision_note ? (
                <p className="mt-4 border border-line bg-surface-muted p-3 text-xs leading-5 text-ink-soft">
                  {request.decision_note}
                </p>
              ) : null}
            </div>
          </Card>

          <SectionCard
            title="คะแนนของผู้ดูแลการเงิน"
            description="บันทึกชื่อ เวลา และผลการลงคะแนนทุกครั้ง — ลงคะแนนได้คนละหนึ่งครั้ง"
            action={<Badge tone="neutral">{request.votes.length} คนลงคะแนน</Badge>}
          >
            {request.votes.length === 0 ? (
              <p className="border border-line bg-surface-muted p-3 text-sm text-muted">ยังไม่มีการลงคะแนน</p>
            ) : (
              <ul className="space-y-2">
                {request.votes.map((vote) => (
                  <li
                    key={vote.voter_id}
                    className="flex flex-wrap items-center justify-between gap-2 border border-line px-3 py-2"
                  >
                    <span className="flex items-center gap-2 text-sm text-ink">
                      <Avatar name={vote.voter?.full_name ?? "?"} src={vote.voter?.avatar_url} size="xs" />
                      {vote.voter?.full_name ?? "—"}
                      {vote.voter_id === request.requested_by ? <Badge tone="info">ผู้ขอเบิก</Badge> : null}
                    </span>
                    <span className="flex items-center gap-2 text-[11px] text-muted">
                      {formatDateTime(vote.created_at)}
                      <VoteBadge vote={vote.vote} />
                    </span>
                  </li>
                ))}
              </ul>
            )}

            {request.status === "pending_approval" && context.isOfficer ? (
              myTreasurerVote ? (
                <p className="mt-3 flex items-center gap-1.5 border border-line bg-surface-muted p-3 text-xs text-muted">
                  <CheckCheck className="size-4 text-emerald-600" /> คุณลงคะแนนแล้ว (
                  {myTreasurerVote === "approve" ? "เห็นชอบ" : "ไม่เห็นชอบ"})
                </p>
              ) : (
                <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                  <ActionButton
                    action={voteExpenseTreasurer}
                    payload={{ request_id: request.id, vote: "approve" }}
                    variant="primary"
                    confirmTitle="ยืนยันการลงคะแนนเห็นชอบ"
                    confirmDescription="เมื่อลงคะแนนแล้วจะเปลี่ยนหรือเพิกถอนไม่ได้"
                    confirmLabel="เห็นชอบ"
                    icon={<CheckCheck className="size-4" />}
                  >
                    เห็นชอบ
                  </ActionButton>
                  <ActionButton
                    action={voteExpenseTreasurer}
                    payload={{ request_id: request.id, vote: "reject" }}
                    variant="danger"
                    confirmTitle="ยืนยันการลงคะแนนไม่เห็นชอบ"
                    confirmDescription="เมื่อลงคะแนนแล้วจะเปลี่ยนหรือเพิกถอนไม่ได้"
                    confirmLabel="ไม่เห็นชอบ"
                    icon={<X className="size-4" />}
                  >
                    ไม่เห็นชอบ
                  </ActionButton>
                </div>
              )
            ) : null}
          </SectionCard>
        </div>

        <div className="space-y-6">
          <SectionCard title="สถานะขั้นตอน" description="อนุมัติแล้วยังไม่ใช่การจ่ายเงิน">
            <ol className="space-y-3 text-sm">
              {[
                {
                  label: "ผู้ดูแลการเงินลงคะแนน",
                  done: ["approved", "paid", "pending_student_vote"].includes(request.status),
                },
                {
                  label: "เสียงนักเรียนมากกว่า 50%",
                  done: ["approved", "paid"].includes(request.status) || !request.requires_student_vote,
                  skip: !request.requires_student_vote,
                },
                { label: "ยืนยันการจ่ายเงินจริง", done: request.status === "paid" },
              ].map((step, index) => (
                <li key={step.label} className="flex gap-2">
                  <span
                    className={
                      step.done
                        ? "mt-0.5 flex size-5 shrink-0 items-center justify-center border border-ink/20 bg-brand-soft text-emerald-700"
                        : "mt-0.5 flex size-5 shrink-0 items-center justify-center border border-ink/20 bg-surface-muted text-[10px] font-bold text-slate-500"
                    }
                  >
                    {step.done ? <CheckCheck className="size-3.5" /> : index + 1}
                  </span>
                  <span className={step.done ? "text-ink" : "text-muted"}>
                    {step.label}
                    {step.skip ? <span className="ml-1 text-[11px] text-muted">(ไม่ต้องใช้)</span> : null}
                  </span>
                </li>
              ))}
            </ol>
            <div className="mt-4 space-y-2 border border-line bg-surface-muted p-3 text-xs text-muted">
              <p className="flex items-center gap-1.5">
                <CalendarClock className="size-3.5" /> หมดเขตผู้ดูแล {formatDateTime(request.treasurer_deadline)}
              </p>
              {request.student_vote_deadline ? (
                <p className="flex items-center gap-1.5">
                  <Users className="size-3.5" /> หมดเขตโหวตนักเรียน {formatDateTime(request.student_vote_deadline)}
                </p>
              ) : null}
            </div>
            {context.canManage && ["pending_approval", "pending_student_vote"].includes(request.status) ? (
              <div className="mt-3">
                <ActionButton
                  action={settleExpense}
                  payload={{ request_id: request.id }}
                  variant="secondary"
                  size="sm"
                  confirmTitle="ประเมินผลตามเงื่อนไขและเวลา"
                  confirmDescription="หากหมดเวลาและคะแนนไม่ถึงเกณฑ์ ระบบจะปฏิเสธคำขอโดยอัตโนมัติ"
                  className="w-full"
                >
                  ประเมินผล / ปิดรอบโหวต
                </ActionButton>
              </div>
            ) : null}
          </SectionCard>

          <Card>
            <div className="border-b border-line p-4">
              <h2 className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                <Lock className="size-4 text-slate-400" /> โหวตของนักเรียน
              </h2>
              <p className="mt-1 text-xs text-muted">ผลรายบุคคลเป็นความลับ แสดงเฉพาะผลรวม</p>
            </div>
            {!request.requires_student_vote ? (
              <p className="p-4 text-xs text-muted">รายจ่ายไม่เกิน 500 บาท ไม่ต้องใช้เสียงนักเรียน</p>
            ) : (
              <div className="space-y-3 p-4">
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="border border-line bg-surface-muted p-2">
                    <p className="text-[10px] text-emerald-700">เห็นชอบ</p>
                    <p className="text-base font-bold text-emerald-700">{request.student_approved}</p>
                  </div>
                  <div className="border border-coral/30 bg-coral-soft p-2">
                    <p className="text-[10px] text-rose-700">ไม่เห็นชอบ</p>
                    <p className="text-base font-bold text-rose-700">{request.student_rejected}</p>
                  </div>
                  <div className="border border-line bg-surface-muted p-2">
                    <p className="text-[10px] text-slate-600">งดออกเสียง</p>
                    <p className="text-base font-bold text-slate-600">{request.student_abstained}</p>
                  </div>
                </div>
                <p className="text-[11px] text-muted">
                  ลงคะแนนแล้ว {studentVoteCount}/{request.membership_snapshot} คน · ต้องเห็นชอบอย่างน้อย{" "}
                  {requiredStudentVotes} คน
                </p>

                {myStudentVote ? (
                  <p className="flex items-center gap-2 border border-line bg-surface-muted p-3 text-xs text-muted">
                    คุณลงคะแนนแล้ว: <VoteBadge vote={myStudentVote} />
                  </p>
                ) : user.role === "student" && request.status === "pending_student_vote" && iAmEligible ? (
                  studentPhaseOpen ? (
                    <div className="grid gap-2">
                      <ActionButton
                        action={voteExpenseStudent}
                        payload={{ request_id: request.id, vote: "approve" }}
                        variant="primary"
                        confirmTitle="ยืนยันการลงคะแนนเห็นชอบ"
                        confirmDescription="ลงคะแนนได้เพียงครั้งเดียวและแก้ไขไม่ได้"
                        className="w-full"
                      >
                        เห็นชอบ
                      </ActionButton>
                      <ActionButton
                        action={voteExpenseStudent}
                        payload={{ request_id: request.id, vote: "reject" }}
                        variant="secondary"
                        confirmTitle="ยืนยันการลงคะแนนไม่เห็นชอบ"
                        confirmDescription="ลงคะแนนได้เพียงครั้งเดียวและแก้ไขไม่ได้"
                        className="w-full"
                      >
                        ไม่เห็นชอบ
                      </ActionButton>
                      <ActionButton
                        action={voteExpenseStudent}
                        payload={{ request_id: request.id, vote: "abstain" }}
                        variant="ghost"
                        size="sm"
                        className="w-full"
                      >
                        งดออกเสียง
                      </ActionButton>
                    </div>
                  ) : (
                    <p className="border border-ink/20 bg-brand-soft p-3 text-xs text-amber-700">หมดเวลาลงคะแนนแล้ว</p>
                  )
                ) : (
                  <p className="border border-line bg-surface-muted p-3 text-xs text-muted">
                    {request.status === "pending_student_vote"
                      ? "คุณไม่มีสิทธิ์ลงคะแนนในคำขอนี้"
                      : "ยังไม่เปิดให้ลงคะแนน"}
                  </p>
                )}
              </div>
            )}
          </Card>

          <Card>
            <div className="border-b border-line p-4">
              <h2 className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                <ReceiptText className="size-4 text-slate-400" /> การจ่ายเงินจริง
              </h2>
            </div>
            <div className="space-y-3 p-4">
              {payment ? (
                <>
                  <p className="text-sm text-ink">
                    จ่ายจริง <span className="font-bold">{baht(payment.amount_paid)}</span> เมื่อ{" "}
                    {formatDate(payment.paid_on)}
                  </p>
                  <p className="text-xs text-muted">ผู้ดำเนินการ: {payment.payer?.full_name ?? "—"}</p>
                  <p className="border border-line bg-surface-muted p-3 text-xs leading-5 text-ink-soft">
                    หลักฐาน: {payment.proof_note ?? "—"}
                    {payment.proof_url ? (
                      <a
                        href={payment.proof_url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 block font-semibold text-brand hover:underline"
                      >
                        เปิดหลักฐาน
                      </a>
                    ) : null}
                  </p>
                  {payment.note ? <p className="text-xs text-muted">หมายเหตุ: {payment.note}</p> : null}
                </>
              ) : request.status === "approved" ? (
                context.canManage ? (
                  <>
                    <p className="border border-ink/20 bg-brand-soft p-3 text-xs text-amber-800">
                      อนุมัติแล้วแต่ยังไม่ได้จ่ายเงิน กรุณายืนยันการจ่ายจริงพร้อมหลักฐาน
                    </p>
                    <ExpensePaymentForm requestId={request.id} approvedAmount={request.amount} />
                  </>
                ) : (
                  <p className="border border-line bg-surface-muted p-3 text-xs text-muted">รอเหรัญญิกยืนยันการจ่ายเงิน</p>
                )
              ) : (
                <p className="border border-line bg-surface-muted p-3 text-xs text-muted">
                  ต้องผ่านการอนุมัติครบทุกขั้นตอนก่อนจึงจะบันทึกการจ่ายเงินได้
                </p>
              )}
            </div>
          </Card>

          <div className="flex items-start gap-2 border border-line bg-white p-3 text-[11px] leading-5 text-muted">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" />
            ระบบตรวจสิทธิ์ทุกคำสั่งที่ฐานข้อมูล ไม่สามารถข้ามขั้นตอนอนุมัติ ลงคะแนนซ้ำ หรือยืนยันการจ่ายเงินก่อนอนุมัติได้
          </div>
        </div>
      </div>
    </div>
  );
}
