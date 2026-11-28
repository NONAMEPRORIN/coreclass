"use client";

import { FilePlus2, ReceiptText } from "lucide-react";
import { ActionModal } from "@/components/treasury/action-form";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { APP_TIMEZONE } from "@/lib/utils";
import { createExpense, confirmExpensePayment } from "@/lib/actions/treasury";

const CATEGORIES = ["ของใช้ห้องเรียน", "กิจกรรม", "การศึกษา", "ซ่อมแซม", "สวัสดิการ", "อื่น ๆ"];

function todayInput() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: APP_TIMEZONE }).format(new Date());
}

export function CreateExpenseForm({
  classId,
  triggerVariant = "primary",
}: {
  classId: string;
  triggerVariant?: "primary" | "secondary";
}) {
  return (
    <ActionModal
      action={createExpense}
      title="สร้างคำขอเบิกเงิน"
      description="รายจ่ายไม่เกิน 500 บาท ต้องได้อนุมัติ 2 ใน 3 · เกิน 500 บาท ต้องได้ 3 ใน 3 และเสียงนักเรียนมากกว่า 50%"
      trigger="สร้างคำขอเบิก"
      triggerVariant={triggerVariant}
      triggerIcon={<FilePlus2 className="size-4" />}
      submitLabel="ส่งคำขอเบิก"
      size="md"
    >
      <input type="hidden" name="class_id" value={classId} />
      <Field label="ชื่อรายการ" htmlFor="expense_title" required>
        <Input id="expense_title" name="title" placeholder="เช่น น้ำยาทำความสะอาดห้อง" required minLength={3} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="หมวดหมู่" htmlFor="expense_category" required>
          <Select id="expense_category" name="category" defaultValue={CATEGORIES[0]}>
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="จำนวนเงิน (บาท)" htmlFor="expense_amount" required hint="เกิน 500 บาท ต้องโหวตนักเรียน">
          <Input
            id="expense_amount"
            name="amount"
            type="number"
            min="0.01"
            step="0.01"
            placeholder="0.00"
            required
          />
        </Field>
      </div>
      <Field label="วัตถุประสงค์" htmlFor="expense_purpose" required>
        <Textarea
          id="expense_purpose"
          name="purpose"
          rows={3}
          placeholder="อธิบายว่าจะใช้เงินเพื่ออะไร และจำเป็นต่อห้องอย่างไร"
          required
          minLength={5}
        />
      </Field>
      <p className="border border-line bg-surface-muted p-3 text-xs leading-5 text-muted">
        การอนุมัติคำขอไม่เท่ากับการจ่ายเงินจริง ผู้ดูแลการเงินต้องยืนยันการจ่ายเงินแยกอีกขั้นตอนพร้อมหลักฐาน
      </p>
    </ActionModal>
  );
}

export function ExpensePaymentForm({
  requestId,
  approvedAmount,
  triggerLabel = "ยืนยันการจ่ายเงิน",
}: {
  requestId: string;
  approvedAmount: number;
  triggerLabel?: string;
}) {
  return (
    <ActionModal
      action={confirmExpensePayment}
      title="ยืนยันการจ่ายเงินจริง"
      description="บันทึกจำนวนเงินที่จ่ายจริง วันที่ ผู้ดำเนินการ และหลักฐาน — ระบบจะสร้างรายการ EXPENSE ในบัญชี"
      trigger={triggerLabel}
      triggerVariant="primary"
      triggerIcon={<ReceiptText className="size-4" />}
      submitLabel="ยืนยันการจ่ายเงิน"
      size="md"
    >
      <input type="hidden" name="request_id" value={requestId} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="จำนวนเงินที่จ่ายจริง (บาท)" htmlFor="paid_amount" required hint={`อนุมัติไว้ ${approvedAmount} บาท`}>
          <Input
            id="paid_amount"
            name="amount"
            type="number"
            min="0.01"
            step="0.01"
            defaultValue={approvedAmount}
            required
          />
        </Field>
        <Field label="วันที่จ่ายจริง" htmlFor="paid_on" required>
          <Input id="paid_on" name="paid_on" type="date" defaultValue={todayInput()} max={todayInput()} required />
        </Field>
      </div>
      <Field label="ลิงก์หลักฐาน" htmlFor="proof_url" hint="เช่น ลิงก์รูปใบเสร็จใน Google Drive">
        <Input id="proof_url" name="proof_url" type="url" placeholder="https://…" />
      </Field>
      <Field label="รายละเอียดหลักฐาน" htmlFor="proof_note" required hint="ระบุเลขที่ใบเสร็จ/ผู้รับเงิน เพื่อให้ตรวจสอบย้อนหลังได้">
        <Textarea id="proof_note" name="proof_note" rows={2} placeholder="เช่น ใบเสร็จเลขที่ 0042 จากร้านสหกรณ์" required />
      </Field>
      <Field label="หมายเหตุเพิ่มเติม" htmlFor="payment_note" hint="ไม่บังคับ">
        <Textarea id="payment_note" name="note" rows={2} />
      </Field>
    </ActionModal>
  );
}
