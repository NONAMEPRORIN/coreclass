"use client";

import { useMemo, useState } from "react";
import { CalendarPlus, HandCoins, PencilLine, Settings2, ShieldOff } from "lucide-react";
import { ActionModal, CheckboxField } from "@/components/treasury/action-form";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { baht, formatTHB } from "@/lib/treasury-ui";
import { APP_TIMEZONE } from "@/lib/utils";
import {
  adjustCharge,
  generateTreasuryWeeks,
  recordFeePayment,
  saveTreasurySettings,
  waiveCharge,
} from "@/lib/actions/treasury";
import type { TreasuryOpenCharge, TreasurySettings } from "@/types/treasury";

function todayInput() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: APP_TIMEZONE }).format(new Date());
}

export function TreasurySettingsForm({
  classId,
  settings,
}: {
  classId: string;
  settings: TreasurySettings | null;
}) {
  return (
    <ActionModal
      action={saveTreasurySettings}
      title="ตั้งค่ากองทุนห้องเรียน"
      description="ยอดยกมา อัตราค่าใช้จ่ายเริ่มต้น และนโยบายการจ่ายบางส่วน"
      trigger="ตั้งค่ากองทุน"
      triggerVariant="secondary"
      triggerSize="sm"
      triggerIcon={<Settings2 className="size-4" />}
      submitLabel="บันทึกการตั้งค่า"
    >
      <input type="hidden" name="class_id" value={classId} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="ยอดยกมา (บาท)" htmlFor="opening_balance" required>
          <Input
            id="opening_balance"
            name="opening_balance"
            type="number"
            min="0"
            step="0.01"
            defaultValue={settings?.opening_balance ?? 0}
            required
          />
        </Field>
        <Field
          label="อัตราค่าใช้จ่ายเริ่มต้น / สัปดาห์"
          htmlFor="default_fee_amount"
          required
          hint="ใช้เมื่อยังไม่มีอัตราที่อนุมัติ"
        >
          <Input
            id="default_fee_amount"
            name="default_fee_amount"
            type="number"
            min="0"
            step="0.01"
            defaultValue={settings?.default_fee_amount ?? 10}
            required
          />
        </Field>
      </div>
      <Field
        label="วันเริ่มรอบสัปดาห์ที่ 1"
        htmlFor="first_week_start"
        hint="รอบละ 7 วัน และวันครบกำหนดคือวันสุดท้ายของรอบ"
      >
        <Input
          id="first_week_start"
          name="first_week_start"
          type="date"
          defaultValue={settings?.first_week_start ?? todayInput()}
        />
      </Field>
      <CheckboxField
        name="allow_partial_payment"
        label="เปิดให้ชำระบางส่วน"
        hint="หากปิด ระบบจะบังคับให้ชำระเต็มจำนวนทุกสัปดาห์ที่เลือก"
        defaultChecked={settings?.allow_partial_payment ?? false}
      />
    </ActionModal>
  );
}

export function GenerateWeeksForm({ classId }: { classId: string }) {
  return (
    <ActionModal
      action={generateTreasuryWeeks}
      title="สร้างรอบสัปดาห์ค่าบำรุง"
      description="ระบบจะสร้างภาระการชำระเงินให้สมาชิกที่มีสิทธิ์ทุกคน ณ เวลาที่สร้าง (Membership Snapshot)"
      trigger="สร้างรอบสัปดาห์"
      triggerVariant="secondary"
      triggerSize="sm"
      triggerIcon={<CalendarPlus className="size-4" />}
      submitLabel="สร้างรอบ"
    >
      <input type="hidden" name="class_id" value={classId} />
      <Field label="จำนวนรอบที่ต้องการสร้าง" htmlFor="week_count" required hint="สร้างต่อจากรอบล่าสุด สูงสุด 12 รอบต่อครั้ง">
        <Select id="week_count" name="count" defaultValue="4">
          {[1, 2, 3, 4, 6, 8, 12].map((count) => (
            <option key={count} value={count}>
              {count} รอบ
            </option>
          ))}
        </Select>
      </Field>
      <p className="border border-line bg-surface-muted p-3 text-xs leading-5 text-muted">
        อัตราที่ใช้คืออัตราที่อนุมัติและมีผล ณ วันเริ่มรอบนั้น ๆ หากไม่มีจะใช้อัตราเริ่มต้นจากการตั้งค่ากองทุน
      </p>
    </ActionModal>
  );
}

export function FeePaymentForm({
  classId,
  students,
  openCharges,
  allowPartial,
  defaultStudentId,
  defaultChargeId,
  triggerLabel = "บันทึกการรับเงิน",
  triggerVariant = "primary",
  triggerSize = "sm",
}: {
  classId: string;
  students: { id: string; full_name: string }[];
  openCharges: TreasuryOpenCharge[];
  allowPartial: boolean;
  defaultStudentId?: string;
  defaultChargeId?: string;
  triggerLabel?: string;
  triggerVariant?: "primary" | "secondary" | "soft" | "dark";
  triggerSize?: "sm" | "md";
}) {
  const defaultCharge = openCharges.find((charge) => charge.id === defaultChargeId);
  const [studentId, setStudentId] = useState(defaultStudentId ?? defaultCharge?.student_id ?? "");
  const [selected, setSelected] = useState<string[]>(defaultChargeId ? [defaultChargeId] : []);

  const charges = useMemo(
    () => openCharges.filter((charge) => charge.student_id === studentId),
    [openCharges, studentId],
  );
  const due = charges
    .filter((charge) => selected.includes(charge.id))
    .reduce((sum, charge) => sum + Math.max(0, charge.amount_due - charge.amount_paid), 0);

  return (
    <ActionModal
      action={recordFeePayment}
      title="บันทึกการรับเงินสด"
      description="นักเรียนจ่ายเงินสดให้ผู้ดูแลการเงินในห้อง ระบบจะบันทึกผู้รับเงินและเวลาอัตโนมัติ"
      trigger={triggerLabel}
      triggerVariant={triggerVariant}
      triggerSize={triggerSize}
      triggerIcon={<HandCoins className="size-4" />}
      submitLabel="ยืนยันการรับเงิน"
      size="md"
    >
      <input type="hidden" name="class_id" value={classId} />
      <Field label="นักเรียนผู้ชำระ" htmlFor="pay_student" required>
        <Select
          id="pay_student"
          name="student_id"
          value={studentId}
          onChange={(event) => {
            setStudentId(event.target.value);
            setSelected([]);
          }}
          required
        >
          <option value="">เลือกนักเรียน</option>
          {students.map((student) => (
            <option key={student.id} value={student.id}>
              {student.full_name}
            </option>
          ))}
        </Select>
      </Field>

      <div className="space-y-2">
        <p className="text-[13px] font-semibold text-ink-soft">เลือกรอบสัปดาห์ที่ชำระ</p>
        {charges.length === 0 ? (
          <p className="border border-line bg-surface-muted p-3 text-xs text-muted">
            {studentId ? "ไม่มีรอบที่ค้างชำระสำหรับนักเรียนคนนี้" : "กรุณาเลือกนักเรียนก่อน"}
          </p>
        ) : (
          <div className="grid max-h-52 gap-2 overflow-y-auto pr-1">
            {charges.map((charge) => {
              const remaining = Math.max(0, charge.amount_due - charge.amount_paid);
              return (
                <label
                  key={charge.id}
                  className="flex items-center gap-3 border border-line bg-surface-muted px-3 py-2 text-sm"
                >
                  <input
                    type="checkbox"
                    name="week_ids"
                    value={charge.id}
                    checked={selected.includes(charge.id)}
                    onChange={(event) =>
                      setSelected((current) =>
                        event.target.checked
                          ? [...current, charge.id]
                          : current.filter((id) => id !== charge.id),
                      )
                    }
                    className="size-4 rounded border-slate-300 text-brand focus:ring-brand/30"
                  />
                  <span className="font-medium text-ink">สัปดาห์ที่ {charge.week_no}</span>
                  <span className="text-xs text-muted">
                    ครบกำหนด {charge.due_on} · ค้าง {formatTHB(remaining)} บาท
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="จำนวนเงินที่รับจริง (บาท)" htmlFor="pay_amount" required hint={`ยอดที่เลือก ${baht(due)}`}>
          <Input
            id="pay_amount"
            name="amount"
            type="number"
            min="0.01"
            step="0.01"
            key={`${studentId}-${selected.join(",")}`}
            defaultValue={due || ""}
            required
          />
        </Field>
        <Field label="วันที่รับเงินจริง" htmlFor="pay_date" required>
          <Input id="pay_date" name="paid_on" type="date" defaultValue={todayInput()} max={todayInput()} required />
        </Field>
      </div>
      {!allowPartial ? (
        <p className="border border-ink/20 bg-brand-soft p-3 text-xs text-amber-700">
          ห้องนี้ยังไม่เปิดให้จ่ายบางส่วน ต้องชำระเต็มจำนวนของทุกสัปดาห์ที่เลือก
        </p>
      ) : null}
      <Field label="หมายเหตุ" htmlFor="pay_note" hint="ไม่บังคับ">
        <Textarea id="pay_note" name="note" rows={2} placeholder="เช่น รับเงินหลังเลิกเรียน" />
      </Field>
    </ActionModal>
  );
}

export function ChargeAdjustForm({
  mode,
  charge,
  triggerLabel,
}: {
  mode: "waive" | "adjust";
  charge: { id: string; studentName: string; weekNo: number; amountDue: number; amountPaid: number };
  triggerLabel?: string;
}) {
  if (mode === "waive") {
    return (
      <ActionModal
        action={waiveCharge}
        title="ยกเว้นค่าบำรุง"
        description={`${charge.studentName} · สัปดาห์ที่ ${charge.weekNo}`}
        trigger={triggerLabel ?? "ยกเว้น"}
        triggerVariant="ghost"
        triggerSize="sm"
        triggerIcon={<ShieldOff className="size-4" />}
        submitLabel="ยืนยันการยกเว้น"
        size="sm"
      >
        <input type="hidden" name="charge_id" value={charge.id} />
        <p className="border border-line bg-surface-muted p-3 text-xs leading-5 text-muted">
          ยอดคงค้าง {baht(charge.amountDue - charge.amountPaid)} จะถูกยกเว้นพร้อมบันทึกผู้อนุมัติและเหตุผลไว้ตรวจสอบ
        </p>
        <Field label="เหตุผลการยกเว้น" htmlFor={`waive-${charge.id}`} required>
          <Textarea id={`waive-${charge.id}`} name="reason" rows={3} required minLength={5} />
        </Field>
      </ActionModal>
    );
  }

  return (
    <ActionModal
      action={adjustCharge}
      title="ปรับยอดค่าบำรุง"
      description={`${charge.studentName} · สัปดาห์ที่ ${charge.weekNo}`}
      trigger={triggerLabel ?? "ปรับยอด"}
      triggerVariant="ghost"
      triggerSize="sm"
      triggerIcon={<PencilLine className="size-4" />}
      submitLabel="บันทึกการปรับยอด"
      size="sm"
    >
      <input type="hidden" name="charge_id" value={charge.id} />
      <Field label="ยอดใหม่ (บาท)" htmlFor={`adjust-${charge.id}`} required hint={`ชำระแล้ว ${baht(charge.amountPaid)}`}>
        <Input
          id={`adjust-${charge.id}`}
          name="new_amount"
          type="number"
          min={charge.amountPaid}
          step="0.01"
          defaultValue={charge.amountDue}
          required
        />
      </Field>
      <Field label="เหตุผลการปรับยอด" htmlFor={`adjust-reason-${charge.id}`} required>
        <Textarea id={`adjust-reason-${charge.id}`} name="reason" rows={3} required minLength={5} />
      </Field>
      <p className="border border-line bg-surface-muted p-3 text-xs text-muted">
        การแก้ไขจะถูกบันทึกในประวัติ (Audit) และต้องมีผู้อนุมัติทุกครั้ง
      </p>
    </ActionModal>
  );
}
