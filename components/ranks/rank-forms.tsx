"use client";

import { useState } from "react";
import { Award, Ban, Medal, Replace, ShieldPlus, UserCog } from "lucide-react";
import { ActionModal } from "@/components/treasury/action-form";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { APP_TIMEZONE, cn } from "@/lib/utils";
import { appointRank, changeSystemRole, replaceRank, revokeRank, saveRankDefinition } from "@/lib/actions/ranks";
import type { RankAssignment, RankMember, SpecialRankDefinition } from "@/types/ranks";

const ROLE_LABEL: Record<"admin" | "teacher" | "student", string> = {
  admin: "Admin · ผู้ดูแลระบบ",
  teacher: "Teacher · ครูผู้สอน",
  student: "Student · นักเรียน",
};

type RoleSubject = {
  id: string;
  full_name: string;
  role: "admin" | "teacher" | "student";
  status: string;
  ranks: { name: string; rank_level: number }[];
};

/**
 * เปลี่ยน System Role — แสดงเฉพาะ Admin
 * ถ้าเป็นบัญชีของตัวเองหรือ Admin คนสุดท้าย ระบบจะปิดปุ่มไว้ (ฐานข้อมูลกันซ้ำอีกชั้น)
 */
export function SystemRoleForm({ member, disabledReason }: { member: RoleSubject; disabledReason?: string }) {
  if (disabledReason) {
    return (
      <Button type="button" variant="ghost" size="sm" disabled title={disabledReason}>
        <UserCog className="size-3.5" />
        {disabledReason}
      </Button>
    );
  }

  return (
    <ActionModal
      action={changeSystemRole}
      title="เปลี่ยน System Role"
      description="เปลี่ยนบทบาทหลักของบัญชี — ไม่เกี่ยวกับ Special Rank และมีผลกับการเข้าถึงทันที"
      trigger="เปลี่ยน Role"
      triggerVariant="ghost"
      triggerSize="sm"
      triggerIcon={<UserCog className="size-3.5" />}
      submitLabel="ยืนยันการเปลี่ยน Role"
      size="sm"
    >
      <input type="hidden" name="user_id" value={member.id} />
      <div className="rounded-xl border border-line bg-canvas/60 p-3 text-xs leading-5 text-ink-soft">
        <p className="text-sm font-semibold text-ink">{member.full_name}</p>
        <p>บทบาทปัจจุบัน: {ROLE_LABEL[member.role]}</p>
        <p>
          ตำแหน่งพิเศษ:{" "}
          {member.ranks.length
            ? member.ranks.map((rank) => `${rank.name} (ระดับ ${rank.rank_level})`).join(", ")
            : "ไม่มี"}
        </p>
      </div>
      <Field label="System Role ใหม่" htmlFor={`role-${member.id}`} required>
        <Select id={`role-${member.id}`} name="role" defaultValue={member.role} required>
          <option value="student">Student · นักเรียน</option>
          <option value="teacher">Teacher · ครูผู้สอน</option>
          <option value="admin">Admin · ผู้ดูแลระบบ</option>
        </Select>
      </Field>
      <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-800">
        การเปลี่ยน Role มีผลทันทีเมื่อผู้ใช้รีเฟรช/ล็อกอินใหม่ และไม่เปลี่ยน Special Rank ที่ถืออยู่
        ระบบจะบันทึกผู้ดำเนินการ บทบาทเดิม บทบาทใหม่ และเหตุผลไว้ในประวัติ
      </p>
      <Field label="เหตุผลการเปลี่ยนบทบาท" htmlFor={`role-reason-${member.id}`} required>
        <Textarea
          id={`role-reason-${member.id}`}
          name="reason"
          rows={3}
          required
          minLength={5}
          placeholder="เช่น แต่งตั้งเป็นผู้ดูแลระบบคนที่สองตามมติที่ประชุม"
        />
      </Field>
    </ActionModal>
  );
}


function todayInput() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: APP_TIMEZONE }).format(new Date());
}

export function AppointRankForm({
  classId,
  members,
  ranks,
  trigger = "แต่งตั้งตำแหน่ง",
}: {
  classId: string;
  members: RankMember[];
  ranks: SpecialRankDefinition[];
  trigger?: string;
}) {
  const [rankId, setRankId] = useState("");
  const selected = ranks.find((rank) => rank.id === rankId);

  const candidates = members.filter((member) => {
    if (member.role !== "student" || member.status !== "active") return false;
    if (!selected) return true;
    return !member.ranks.some((rank) => rank.id === selected.id);
  });

  return (
    <ActionModal
      action={appointRank}
      title="แต่งตั้งตำแหน่งพิเศษ"
      description="ระบบตรวจ Rank Hierarchy ที่ฐานข้อมูล: แต่งตั้งได้เฉพาะตำแหน่งที่ระดับอำนาจต่ำกว่าผู้แต่งตั้ง และห้ามแต่งตั้งตัวเอง"
      trigger={trigger}
      triggerVariant="primary"
      triggerSize="sm"
      triggerIcon={<ShieldPlus className="size-4" />}
      submitLabel="ยืนยันการแต่งตั้ง"
      size="md"
    >
      <input type="hidden" name="class_id" value={classId} />
      <Field label="ตำแหน่งที่ต้องการแต่งตั้ง" htmlFor="rank_select" required>
        <Select
          id="rank_select"
          name="rank_id"
          required
          value={rankId}
          onChange={(event) => setRankId(event.target.value)}
        >
          <option value="">เลือกตำแหน่ง</option>
          {ranks.map((rank) => (
            <option key={rank.id} value={rank.id}>
              {rank.name} · ระดับ {rank.rank_level}
              {rank.max_holders ? ` · ว่าง ${Math.max(rank.max_holders - rank.holders, 0)}/${rank.max_holders}` : " · ไม่จำกัด"}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="สมาชิกที่จะได้รับตำแหน่ง" htmlFor="rank_member" required hint="ต้องเป็นนักเรียนที่ใช้งานอยู่ในห้องนี้ — System Role ไม่เปลี่ยน">
        <Select id="rank_member" name="user_id" required defaultValue="">
          <option value="">เลือกสมาชิก</option>
          {candidates.map((member) => (
            <option key={member.id} value={member.id}>
              {member.full_name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="วันที่มีผล" htmlFor="rank_effective" required>
        <Input
          id="rank_effective"
          name="effective_from"
          type="date"
          defaultValue={todayInput()}
          min={todayInput()}
          required
        />
      </Field>
      <Field label="เหตุผลการแต่งตั้ง" htmlFor="rank_reason" required>
        <Textarea
          id="rank_reason"
          name="reason"
          rows={3}
          required
          minLength={5}
          placeholder="เช่น ห้องเรียนเลือกตั้งหัวหน้าห้องประจำภาคเรียน"
        />
      </Field>
      {selected ? (
        <p className="rounded-xl bg-canvas p-3 text-xs leading-5 text-muted">
          {selected.description ?? "ไม่มีคำอธิบายตำแหน่ง"}
          <br />
          ระดับอำนาจ {selected.rank_level} · ผู้ดำรงตำแหน่ง {selected.holders}
          {selected.max_holders ? `/${selected.max_holders}` : " (ไม่จำกัด)"}
        </p>
      ) : null}
    </ActionModal>
  );
}

export function RevokeRankForm({ assignment }: { assignment: RankAssignment }) {
  return (
    <ActionModal
      action={revokeRank}
      title="ถอดถอนตำแหน่ง"
      description={`${assignment.user?.full_name ?? "สมาชิก"} · ${assignment.rank?.name ?? "ตำแหน่ง"}`}
      trigger="ถอดถอน"
      triggerVariant="ghost"
      triggerSize="sm"
      triggerIcon={<Ban className="size-3.5" />}
      submitLabel="ยืนยันการถอดถอน"
      size="sm"
    >
      <input type="hidden" name="assignment_id" value={assignment.id} />
      <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-800">
        สิทธิ์ที่ผูกกับตำแหน่งจะถูกตัดทันที (รวมถึงสิทธิ์เข้าถึง Class Treasury หากเป็นเหรัญญิก) และประวัติเดิมจะถูกเก็บไว้
      </p>
      <Field label="เหตุผลการถอดถอน" htmlFor={`revoke-${assignment.id}`} required>
        <Textarea id={`revoke-${assignment.id}`} name="reason" rows={3} required minLength={5} />
      </Field>
    </ActionModal>
  );
}

export function ReplaceRankForm({
  assignment,
  members,
}: {
  assignment: RankAssignment;
  members: RankMember[];
}) {
  const candidates = members.filter(
    (member) =>
      member.role === "student" &&
      member.status === "active" &&
      member.id !== assignment.user_id &&
      !member.ranks.some((rank) => rank.id === assignment.rank_id),
  );

  return (
    <ActionModal
      action={replaceRank}
      title="เปลี่ยนผู้ดำรงตำแหน่ง"
      description={`${assignment.rank?.name ?? "ตำแหน่ง"} · จาก ${assignment.user?.full_name ?? "—"}`}
      trigger="เปลี่ยนตัว"
      triggerVariant="secondary"
      triggerSize="sm"
      triggerIcon={<Replace className="size-3.5" />}
      submitLabel="ยืนยันการเปลี่ยนตัว"
      size="sm"
    >
      <input type="hidden" name="assignment_id" value={assignment.id} />
      <Field label="ผู้ดำรงตำแหน่งใหม่" htmlFor={`replace-${assignment.id}`} required>
        <Select id={`replace-${assignment.id}`} name="new_user_id" required defaultValue="">
          <option value="">เลือกสมาชิก</option>
          {candidates.map((member) => (
            <option key={member.id} value={member.id}>
              {member.full_name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="วันที่มีผล" htmlFor={`replace-date-${assignment.id}`} required>
        <Input
          id={`replace-date-${assignment.id}`}
          name="effective_from"
          type="date"
          defaultValue={todayInput()}
          min={todayInput()}
          required
        />
      </Field>
      <Field label="เหตุผล" htmlFor={`replace-reason-${assignment.id}`} required>
        <Textarea id={`replace-reason-${assignment.id}`} name="reason" rows={3} required minLength={5} />
      </Field>
    </ActionModal>
  );
}

export function RankDefinitionForm({
  rank,
  trigger,
}: {
  rank?: SpecialRankDefinition;
  trigger?: string;
}) {
  const editing = Boolean(rank);
  const [active, setActive] = useState(rank?.is_active ?? true);

  return (
    <ActionModal
      action={saveRankDefinition}
      title={editing ? "แก้ไขประเภทตำแหน่ง" : "เพิ่มประเภทตำแหน่งพิเศษ"}
      description="ตำแหน่งใหม่ต้องมี Rank Level ตั้งแต่ 4 ขึ้นไป และห้ามลบตำแหน่งที่มีประวัติ — ใช้การปิดใช้งานแทน"
      trigger={trigger ?? (editing ? "แก้ไข" : "เพิ่มตำแหน่ง")}
      triggerVariant={editing ? "ghost" : "primary"}
      triggerSize="sm"
      triggerIcon={editing ? undefined : <Medal className="size-4" />}
      submitLabel="บันทึกตำแหน่ง"
      size="md"
    >
      {editing ? <input type="hidden" name="rank_id" value={rank!.id} /> : null}
      <input type="hidden" name="is_active" value={String(active)} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="รหัสตำแหน่ง"
          htmlFor={`rank-code-${rank?.id ?? "new"}`}
          required
          hint={editing ? "รหัสใช้อ้างอิงภายในและแก้ไขไม่ได้" : "A-Z, 0-9, _ เช่น EVENT_LEAD"}
        >
          <Input
            id={`rank-code-${rank?.id ?? "new"}`}
            name="code"
            defaultValue={rank?.code ?? ""}
            readOnly={editing}
            required
            pattern="[A-Za-z0-9_]{2,32}"
          />
        </Field>
        <Field label="ชื่อตำแหน่ง" htmlFor={`rank-name-${rank?.id ?? "new"}`} required>
          <Input id={`rank-name-${rank?.id ?? "new"}`} name="name" defaultValue={rank?.name ?? ""} required minLength={2} />
        </Field>
        <Field
          label="Rank Level"
          htmlFor={`rank-level-${rank?.id ?? "new"}`}
          required
          hint="เลขน้อย = อำนาจสูงกว่า · ตำแหน่งใหม่ขั้นต่ำ 4"
        >
          <Input
            id={`rank-level-${rank?.id ?? "new"}`}
            name="rank_level"
            type="number"
            min={rank?.is_system ? rank.rank_level : 4}
            max={99}
            defaultValue={rank?.rank_level ?? 5}
            readOnly={rank?.is_system}
            required
          />
        </Field>
        <Field label="จำนวนผู้ดำรงตำแหน่งสูงสุด" htmlFor={`rank-max-${rank?.id ?? "new"}`} hint="เว้นว่าง = ไม่จำกัด">
          <Input
            id={`rank-max-${rank?.id ?? "new"}`}
            name="max_holders"
            type="number"
            min={1}
            max={99}
            defaultValue={rank?.max_holders ?? ""}
            readOnly={rank?.is_system}
          />
        </Field>
      </div>
      <Field label="คำอธิบาย" htmlFor={`rank-desc-${rank?.id ?? "new"}`}>
        <Textarea id={`rank-desc-${rank?.id ?? "new"}`} name="description" rows={2} defaultValue={rank?.description ?? ""} />
      </Field>
      <div className="grid grid-cols-2 gap-2">
        {[true, false].map((value) => (
          <button
            key={String(value)}
            type="button"
            onClick={() => setActive(value)}
            className={cn(
              "rounded-xl border px-3 py-2 text-sm font-semibold transition",
              active === value
                ? "border-brand bg-brand-soft text-brand"
                : "border-line bg-white text-ink-soft hover:border-brand/30",
            )}
          >
            {value ? "เปิดใช้งาน" : "ปิดใช้งาน"}
          </button>
        ))}
      </div>
      {rank?.is_system ? (
        <p className="rounded-xl bg-canvas p-3 text-xs leading-5 text-muted">
          <Award className="mr-1 inline size-3.5" />
          ตำแหน่งระบบ: แก้ได้เฉพาะชื่อและคำอธิบาย ส่วน Rank Level และจำนวนสูงสุดถูกล็อกตามกฎความปลอดภัย
        </p>
      ) : null}
    </ActionModal>
  );
}

