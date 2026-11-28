"use client";

import { useState } from "react";
import { BadgePlus, Scale, SlidersHorizontal, Undo2, UserCog } from "lucide-react";
import { ActionModal } from "@/components/treasury/action-form";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { APP_TIMEZONE, cn } from "@/lib/utils";
import { baht } from "@/lib/treasury-ui";
import {
  postLedgerAdjustment,
  proposeFeeRate,
  recordReconciliation,
  requestOfficerChange,
  reverseLedgerEntry,
} from "@/lib/actions/treasury";

function todayInput() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: APP_TIMEZONE }).format(new Date());
}

function nextMonday() {
  const now = new Date(new Intl.DateTimeFormat("en-CA", { timeZone: APP_TIMEZONE }).format(new Date()));
  const day = now.getDay();
  const delta = (8 - day) % 7 || 7;
  now.setDate(now.getDate() + delta);
  return now.toISOString().slice(0, 10);
}

export function OfficerChangeForm({
  classId,
  students,
  officers,
  trigger = "เสนอเปลี่ยนผู้ดูแล",
}: {
  classId: string;
  students: { id: string; full_name: string }[];
  officers: { user_id: string; user: { full_name: string } | null }[];
  trigger?: string;
}) {
  const [kind, setKind] = useState<"appoint" | "remove">("appoint");
  const officerIds = new Set(officers.map((officer) => officer.user_id));
  const candidates = students.filter((student) => !officerIds.has(student.id));

  return (
    <ActionModal
      action={requestOfficerChange}
      title="เสนอเปลี่ยนผู้ดูแลการเงิน"
      description="ผู้ดูแลมีได้สูงสุด 3 คน ไม่มีลำดับชั้น และห้ามแต่งตั้งตัวเอง — ต้องได้รับอนุมัติก่อนมีผล"
      trigger={trigger}
      triggerVariant="primary"
      triggerSize="sm"
      triggerIcon={<UserCog className="size-4" />}
      submitLabel="ส่งคำขอ"
      size="md"
    >
      <input type="hidden" name="class_id" value={classId} />
      <div className="grid gap-2 sm:grid-cols-2">
        {(["appoint", "remove"] as const).map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setKind(value)}
            className={cn(
              "rounded border-2 px-3 py-2 text-[12px] font-semibold transition",
              kind === value
                ? "border-ink bg-brand text-ink"
                : "border-line bg-white text-ink-soft hover:border-ink",
            )}
          >
            {value === "appoint" ? "แต่งตั้งผู้ดูแล" : "เปลี่ยนตัวผู้ดูแล"}
          </button>
        ))}
      </div>
      <input type="hidden" name="kind" value={kind} />
      <Field
        label={kind === "appoint" ? "นักเรียนที่ต้องการแต่งตั้ง" : "ผู้ดูแลที่ต้องการเปลี่ยนออก"}
        htmlFor="officer_target"
        required
      >
        <Select id="officer_target" name="target_user_id" required defaultValue="">
          <option value="">เลือกนักเรียน</option>
          {(kind === "appoint" ? candidates : students.filter((student) => officerIds.has(student.id))).map(
            (student) => (
              <option key={student.id} value={student.id}>
                {student.full_name}
              </option>
            ),
          )}
        </Select>
      </Field>
      <Field label="วันที่มีผล" htmlFor="officer_effective" required>
        <Input
          id="officer_effective"
          name="effective_from"
          type="date"
          defaultValue={todayInput()}
          min={todayInput()}
          required
        />
      </Field>
      <Field label="เหตุผล" htmlFor="officer_reason" required>
        <Textarea
          id="officer_reason"
          name="reason"
          rows={2}
          required
          minLength={5}
          placeholder="เช่น นักเรียนย้ายห้อง / ต้องการกระจายงาน"
        />
      </Field>
      <p className="border border-line bg-surface-muted p-3 text-xs leading-5 text-muted">
        ผู้เสนอคำขอไม่สามารถอนุมัติคำขอของตนเองได้ และระบบจะปฏิเสธการแต่งตั้งผู้ดูแลคนที่ 4
      </p>
    </ActionModal>
  );
}

export function RateProposalForm({
  classId,
  currentRate,
  trigger = "เสนออัตราใหม่",
}: {
  classId: string;
  currentRate: number;
  trigger?: string;
}) {
  return (
    <ActionModal
      action={proposeFeeRate}
      title="เสนอเปลี่ยนอัตราค่าใช้จ่ายรายสัปดาห์"
      description="ต้องได้คะแนนเห็นชอบอย่างน้อย 2 ใน 3 ของผู้ดูแลการเงิน และมีผลตามวันที่กำหนด"
      trigger={trigger}
      triggerVariant="primary"
      triggerSize="sm"
      triggerIcon={<SlidersHorizontal className="size-4" />}
      submitLabel="ส่งข้อเสนอ"
      size="sm"
    >
      <input type="hidden" name="class_id" value={classId} />
      <div className="grid grid-cols-2 gap-3">
        <div className="border border-line bg-surface-muted p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">อัตราปัจจุบัน</p>
          <p className="mt-1 text-lg font-bold text-ink">{baht(currentRate)}</p>
        </div>
        <Field label="อัตราใหม่ (บาท)" htmlFor="rate_amount" required>
          <Input id="rate_amount" name="amount" type="number" min="0" step="0.01" required />
        </Field>
      </div>
      <Field label="วันที่มีผล" htmlFor="rate_effective" required hint="ต้องไม่ย้อนหลัง และใช้กับรอบในอนาคต">
        <Input
          id="rate_effective"
          name="effective_from"
          type="date"
          defaultValue={nextMonday()}
          min={todayInput()}
          required
        />
      </Field>
      <Field label="เหตุผล" htmlFor="rate_reason" required>
        <Textarea id="rate_reason" name="reason" rows={3} required minLength={5} />
      </Field>
    </ActionModal>
  );
}

export function LedgerAdjustmentForm({ classId }: { classId: string }) {
  return (
    <ActionModal
      action={postLedgerAdjustment}
      title="บันทึกรายการปรับปรุงบัญชี"
      description="ใช้สำหรับปรับยอดที่ไม่ได้มาจากการรับเงินหรือจ่ายเงิน เช่น เงินบริจาคหรือแก้ยอดยกมา"
      trigger="ปรับปรุงบัญชี"
      triggerVariant="secondary"
      triggerSize="sm"
      triggerIcon={<Scale className="size-4" />}
      submitLabel="บันทึกปรับปรุง"
      size="sm"
    >
      <input type="hidden" name="class_id" value={classId} />
      <Field label="จำนวนเงิน (บาท)" htmlFor="adjustment_amount" required hint="ใส่ค่าติดลบได้หากต้องการลดยอด">
        <Input id="adjustment_amount" name="amount" type="number" step="0.01" required />
      </Field>
      <Field label="เหตุผล" htmlFor="adjustment_reason" required>
        <Textarea id="adjustment_reason" name="reason" rows={3} required minLength={5} />
      </Field>
      <p className="border border-line bg-surface-muted p-3 text-xs text-muted">
        รายการที่บันทึกแล้วจะลบไม่ได้ ต้องใช้รายการกลับรายการ (REVERSAL) เท่านั้น
      </p>
    </ActionModal>
  );
}

export function ReverseLedgerForm({ entry }: { entry: { id: string; description: string; amount: number } }) {
  return (
    <ActionModal
      action={reverseLedgerEntry}
      title="กลับรายการบัญชี"
      description={entry.description}
      trigger="กลับรายการ"
      triggerVariant="ghost"
      triggerSize="sm"
      triggerIcon={<Undo2 className="size-4" />}
      submitLabel="ยืนยันกลับรายการ"
      size="sm"
    >
      <input type="hidden" name="entry_id" value={entry.id} />
      <p className="border-2 border-ink/20 bg-brand-soft p-3 text-xs leading-5 text-amber-800">
        ระบบจะสร้างรายการ REVERSAL จำนวน {baht(entry.amount)} และคงรายการเดิมไว้เพื่อการตรวจสอบย้อนหลัง
      </p>
      <Field label="เหตุผลการกลับรายการ" htmlFor={`reverse-${entry.id}`} required>
        <Textarea id={`reverse-${entry.id}`} name="reason" rows={3} required minLength={5} />
      </Field>
    </ActionModal>
  );
}

export function ReconcileForm({ classId, systemBalance }: { classId: string; systemBalance: number }) {
  return (
    <ActionModal
      action={recordReconciliation}
      title="บันทึกการตรวจนับเงินสด"
      description="เปรียบเทียบเงินสดจริงในกล่องกองทุนกับยอดตามระบบ"
      trigger="ตรวจเงินสด"
      triggerVariant="primary"
      triggerSize="sm"
      triggerIcon={<BadgePlus className="size-4" />}
      submitLabel="บันทึกผลการตรวจ"
      size="sm"
    >
      <input type="hidden" name="class_id" value={classId} />
      <div className="border border-line bg-surface-muted p-3">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">ยอดตามระบบ ณ ขณะนี้</p>
        <p className="mt-1 text-lg font-bold text-ink">{baht(systemBalance)}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="วันที่ตรวจสอบ" htmlFor="checked_on" required>
          <Input id="checked_on" name="checked_on" type="date" defaultValue={todayInput()} max={todayInput()} required />
        </Field>
        <Field label="ยอดเงินสดจริง (บาท)" htmlFor="cash_counted" required>
          <Input id="cash_counted" name="cash_counted" type="number" min="0" step="0.01" required />
        </Field>
      </div>
      <Field label="บันทึกการตรวจ" htmlFor="recon_notes" hint="ระบุผู้ร่วมนับ เอกสารประกอบ หรือข้อสังเกต">
        <Textarea id="recon_notes" name="notes" rows={2} />
      </Field>
      <Field label="การดำเนินการแก้ไข (ถ้ามีส่วนต่าง)" htmlFor="recon_resolution">
        <Textarea id="recon_resolution" name="resolution" rows={2} />
      </Field>
    </ActionModal>
  );
}
