import { CalendarDays, MapPin, UserRound } from "lucide-react";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { MediaImage } from "@/components/campus/media-image";
import { ActionForm } from "@/components/campus/action-form";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { updateCampusReport } from "@/lib/actions/campus-report";
import { formatDateTime } from "@/lib/utils";
import type { CampusReport, CampusReportPriority, CampusReportStatus } from "@/types";

const STATUS_LABEL: Record<CampusReportStatus, string> = {
  submitted: "ส่งเรื่อง",
  reviewing: "กำลังตรวจสอบ",
  assigned: "มอบหมายแล้ว",
  in_progress: "กำลังดำเนินการ",
  resolved: "แก้ไขแล้ว",
  closed: "ปิดเรื่อง",
  reopened: "เปิดใหม่",
  rejected: "ปฏิเสธ",
};

const STATUS_TONE: Record<CampusReportStatus, BadgeTone> = {
  submitted: "warning",
  reviewing: "info",
  assigned: "brand",
  in_progress: "brand",
  resolved: "success",
  closed: "neutral",
  reopened: "danger",
  rejected: "danger",
};

const PRIORITY_LABEL: Record<CampusReportPriority, string> = {
  low: "ต่ำ",
  medium: "ปานกลาง",
  high: "สูง",
  critical: "เร่งด่วนมาก",
};

const CATEGORY_LABEL: Record<string, string> = {
  electrical: "ไฟฟ้า",
  plumbing: "ประปา",
  furniture: "ครุภัณฑ์",
  cleanliness: "ความสะอาด",
  safety: "ความปลอดภัย",
  network: "เครือข่าย",
  other: "อื่น ๆ",
};

export function CampusReportCard({
  report,
  canManage,
  assignees = [],
}: {
  report: CampusReport;
  canManage: boolean;
  assignees?: { id: string; full_name: string; role: string }[];
}) {
  return (
    <article className="space-y-4 rounded-md border-2 border-ink/20 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="neutral">{report.ticket_no}</Badge>
            <Badge tone={STATUS_TONE[report.status]}>{STATUS_LABEL[report.status]}</Badge>
            <Badge tone={report.priority === "critical" || report.priority === "high" ? "danger" : "neutral"}>
              {PRIORITY_LABEL[report.priority]}
            </Badge>
          </div>
          <h3 className="mt-1.5 text-[15px] font-bold text-ink">{report.title}</h3>
          <p className="text-xs text-muted">{CATEGORY_LABEL[report.category] ?? report.category}</p>
        </div>
        <div className="grid size-20 place-items-center overflow-hidden rounded border-2 border-ink/20 bg-surface-muted">
          <MediaImage path={report.image_path} alt={report.title} fallback={<span className="text-[10px] text-muted">ไม่มีรูป</span>} />
        </div>
      </div>

      <p className="whitespace-pre-line text-[13px] leading-6 text-ink-soft">{report.description}</p>

      <div className="flex flex-wrap gap-3 text-[11px] text-muted">
        <span className="inline-flex items-center gap-1">
          <MapPin className="size-3.5" /> {report.location?.name ?? "ไม่ระบุสถานที่"}
        </span>
        <span className="inline-flex items-center gap-1">
          <CalendarDays className="size-3.5" /> {formatDateTime(report.created_at)}
        </span>
        <span className="inline-flex items-center gap-1">
          <UserRound className="size-3.5" /> {report.reporter?.full_name ?? "ไม่ทราบผู้แจ้ง"}
        </span>
        {report.assignee ? (
          <span className="inline-flex items-center gap-1">
            <UserRound className="size-3.5" /> ผู้รับผิดชอบ: {report.assignee.full_name}
          </span>
        ) : null}
      </div>

      {report.resolution_note ? (
        <div className="rounded border border-line bg-surface-muted/60 p-3 text-xs leading-5 text-ink-soft">
          <strong className="text-ink">ผลการแก้ไข:</strong> {report.resolution_note}
        </div>
      ) : null}

      {report.updates?.length ? (
        <details className="rounded border border-line p-3">
          <summary className="cursor-pointer text-xs font-bold text-ink">ประวัติการดำเนินการ ({report.updates.length})</summary>
          <ol className="mt-2 space-y-2">
            {report.updates.map((update) => (
              <li key={update.id} className="border-l-2 border-brand pl-3 text-xs text-ink-soft">
                <p className="font-semibold text-ink">
                  {update.status_to ? STATUS_LABEL[update.status_to] ?? update.status_to : "อัปเดต"}
                </p>
                {update.note ? <p className="leading-5">{update.note}</p> : null}
                <p className="text-[10px] text-muted">
                  {update.author?.full_name ?? "ระบบ"} · {formatDateTime(update.created_at)}
                </p>
              </li>
            ))}
          </ol>
        </details>
      ) : null}
      {canManage ? <ManageForm report={report} assignees={assignees} /> : null}
    </article>
  );
}

function ManageForm({
  report,
  assignees,
}: {
  report: CampusReport;
  assignees: { id: string; full_name: string; role: string }[];
}) {
  return (
    <details className="rounded border border-line bg-surface-muted/40 p-3">
      <summary className="cursor-pointer text-xs font-bold text-ink">อัปเดตเรื่องนี้</summary>
      <ActionForm action={updateCampusReport} submitLabel="บันทึกการอัปเดต" className="mt-3 space-y-3">
        <input type="hidden" name="report_id" value={report.id} />
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="สถานะใหม่" htmlFor={`status-${report.id}`}>
            <Select id={`status-${report.id}`} name="status" defaultValue={report.status}>
              {Object.entries(STATUS_LABEL).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="ความเร่งด่วน" htmlFor={`priority-${report.id}`}>
            <Select id={`priority-${report.id}`} name="priority" defaultValue={report.priority}>
              {Object.entries(PRIORITY_LABEL).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        {assignees.length ? (
          <Field label="ผู้รับผิดชอบ" htmlFor={`assignee-${report.id}`}>
            <Select id={`assignee-${report.id}`} name="assigned_to" defaultValue={report.assigned_to ?? ""}>
              <option value="">ยังไม่มอบหมาย</option>
              {assignees.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.full_name} · {person.role === "teacher" ? "ครู" : "เจ้าหน้าที่"}
                </option>
              ))}
            </Select>
          </Field>
        ) : null}
        <Field label="บันทึกความคืบหน้า" htmlFor={`note-${report.id}`}>
          <Textarea id={`note-${report.id}`} name="note" rows={2} maxLength={2000} />
        </Field>
        <Field label="ผลการแก้ไข" htmlFor={`resolution-${report.id}`}>
          <Textarea id={`resolution-${report.id}`} name="resolution_note" rows={2} maxLength={2000} />
        </Field>
        <Field label="รูปผลการแก้ไข" htmlFor={`resolution-image-${report.id}`}>
          <Input id={`resolution-image-${report.id}`} name="image" type="file" accept="image/*" />
        </Field>
        <label className="flex items-center gap-2 text-xs font-medium text-ink">
          <input type="checkbox" name="is_internal" className="size-4 accent-[#111111]" />
          บันทึกภายใน (ไม่แจ้งผู้แจ้ง)
        </label>
      </ActionForm>
    </details>
  );
}