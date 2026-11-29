"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Pencil, Plus, TriangleAlert, Trash2 } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { SubmitButton } from "@/components/ui/submit-button";
import { useToast } from "@/components/ui/toast";
import { saveAnnouncement } from "@/lib/actions/announcements";
import {
  ANNOUNCEMENT_CATEGORY_META,
  ANNOUNCEMENT_PRIORITY_META,
  ANNOUNCEMENT_STATUS_META,
  cn,
  formatDateTime,
  parseDateTimeInput,
  ROLE_META,
  toDateTimeInput,
  truncate,
} from "@/lib/utils";
import type {
  ActionResult,
  Announcement,
  AnnouncementCategory,
  AnnouncementPriority,
  AnnouncementStatus,
  UserRole,
} from "@/types";

type AnnouncementFormProps = {
  classes: { id: string; name: string }[];
  announcement?: Announcement;
  author: { fullName: string; role: UserRole };
  isAdmin: boolean;
  triggerLabel?: string;
  variant?: "primary" | "secondary" | "ghost" | "soft" | "dark";
  size?: "sm" | "md" | "lg" | "icon";
  iconOnly?: boolean;
};

type FormValues = {
  title: string;
  summary: string;
  body: string;
  category: AnnouncementCategory;
  priority: AnnouncementPriority;
  status: AnnouncementStatus;
  publish_at: string;
  expires_at: string;
  class_id: string;
};

function initialValues(
  announcement: Announcement | undefined,
  classes: { id: string; name: string }[],
  isAdmin: boolean,
): FormValues {
  return {
    title: announcement?.title ?? "",
    summary: announcement?.summary ?? "",
    body: announcement?.body ?? "",
    category: announcement?.category ?? "general",
    priority: announcement?.priority ?? "normal",
    status: announcement?.status ?? "draft",
    publish_at: toDateTimeInput(announcement?.publish_at ?? new Date()),
    expires_at: announcement?.expires_at ? toDateTimeInput(announcement.expires_at) : "",
    class_id: announcement?.class_id ?? (!isAdmin && classes.length === 1 ? classes[0].id : ""),
  };
}

export function AnnouncementForm({
  classes,
  announcement,
  author,
  isAdmin,
  triggerLabel = "สร้างประกาศ",
  variant = "primary",
  size = "md",
  iconOnly = false,
}: AnnouncementFormProps) {
  const [open, setOpen] = useState(false);
  const [nonce, setNonce] = useState(0);
  const [values, setValues] = useState<FormValues>(() => initialValues(announcement, classes, isAdmin));
  const [coverPreview, setCoverPreview] = useState<string | null>(announcement?.cover_url ?? null);
  const [removeCover, setRemoveCover] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(saveAnnouncement, null);
  const fileRef = useRef<HTMLInputElement>(null);
  const objectUrl = useRef<string | null>(null);
  const toast = useToast();
  const router = useRouter();

  useEffect(
    () => () => {
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    },
    [],
  );

  useEffect(() => {
    if (state?.ok) {
      toast.success(state.message ?? "บันทึกประกาศแล้ว");
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setOpen(false);
      router.refresh();
    } else if (state && !state.ok) {
      toast.error(state.message);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const setField = <K extends keyof FormValues>(key: K, value: FormValues[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
  };

  const clearObjectUrl = () => {
    if (objectUrl.current) {
      URL.revokeObjectURL(objectUrl.current);
      objectUrl.current = null;
    }
  };

  const openForm = () => {
    clearObjectUrl();
    setValues(initialValues(announcement, classes, isAdmin));
    setCoverPreview(announcement?.cover_url ?? null);
    setRemoveCover(false);
    setShowPreview(false);
    setNonce((value) => value + 1);
    setOpen(true);
  };

  const pickCover = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("กรุณาเลือกไฟล์รูปภาพ");
      if (fileRef.current) fileRef.current.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("รูปภาพต้องมีขนาดไม่เกิน 5 MB");
      if (fileRef.current) fileRef.current.value = "";
      return;
    }
    clearObjectUrl();
    const url = URL.createObjectURL(file);
    objectUrl.current = url;
    setCoverPreview(url);
    setRemoveCover(false);
  };

  const dropCover = () => {
    clearObjectUrl();
    if (fileRef.current) fileRef.current.value = "";
    setCoverPreview(null);
    setRemoveCover(Boolean(announcement?.cover_url));
  };

  const previewBody = values.summary.trim() || truncate(values.body.replace(/\s+/g, " "), 180);
  const parsedPublishAt = values.publish_at ? parseDateTimeInput(values.publish_at) : null;
  const publishLabel =
    parsedPublishAt && !Number.isNaN(parsedPublishAt.getTime())
      ? formatDateTime(parsedPublishAt)
      : "ยังไม่กำหนด";
  const previewStatus = ANNOUNCEMENT_STATUS_META[values.status];

  return (
    <>
      <Button type="button" variant={variant} size={size} onClick={openForm} title={triggerLabel}>
        {announcement ? <Pencil className="size-4" /> : <Plus className="size-4" />}
        {iconOnly ? <span className="sr-only">{triggerLabel}</span> : triggerLabel}
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={announcement ? "แก้ไขประกาศ" : "สร้างประกาศใหม่"}
        description="กำหนดเนื้อหา กลุ่มผู้รับ เวลาเผยแพร่ และรูปภาพประกอบ"
        size="lg"
      >
        <form key={nonce} action={formAction} className="space-y-4">
          {announcement ? <input type="hidden" name="id" value={announcement.id} /> : null}
          {removeCover ? <input type="hidden" name="remove_cover" value="1" /> : null}

          <div className={cn("space-y-4", showPreview && "hidden")}>
            <Field
              label="หัวข้อประกาศ"
              htmlFor="announcement-title"
              required
              error={state && !state.ok ? state.fieldErrors?.title : undefined}
            >
              <Input
                id="announcement-title"
                name="title"
                value={values.title}
                onChange={(event) => setField("title", event.target.value)}
                placeholder="เช่น กำหนดการสอบกลางภาค ภาคเรียนที่ 2"
                maxLength={160}
                required
              />
            </Field>

            <Field
              label="คำโปรย"
              htmlFor="announcement-summary"
              hint="ข้อความสั้นที่แสดงบนการ์ดประกาศ (ไม่เกิน 280 ตัวอักษร)"
              error={state && !state.ok ? state.fieldErrors?.summary : undefined}
            >
              <Textarea
                id="announcement-summary"
                name="summary"
                rows={2}
                value={values.summary}
                onChange={(event) => setField("summary", event.target.value)}
                maxLength={280}
                placeholder="สรุปสาระสำคัญของประกาศ"
              />
            </Field>

            <Field
              label="เนื้อหาประกาศ"
              htmlFor="announcement-body"
              required
              error={state && !state.ok ? state.fieldErrors?.body : undefined}
            >
              <Textarea
                id="announcement-body"
                name="body"
                rows={8}
                value={values.body}
                onChange={(event) => setField("body", event.target.value)}
                placeholder={"รายละเอียดของประกาศ…\n\nสามารถขึ้นย่อหน้าใหม่ได้"}
                required
              />
            </Field>


            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="หมวดประกาศ" htmlFor="announcement-category">
                <Select
                  id="announcement-category"
                  name="category"
                  value={values.category}
                  onChange={(event) => setField("category", event.target.value as AnnouncementCategory)}
                >
                  {Object.entries(ANNOUNCEMENT_CATEGORY_META).map(([value, meta]) => (
                    <option key={value} value={value}>
                      {meta.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="ระดับความสำคัญ" htmlFor="announcement-priority">
                <Select
                  id="announcement-priority"
                  name="priority"
                  value={values.priority}
                  onChange={(event) => setField("priority", event.target.value as AnnouncementPriority)}
                >
                  {Object.entries(ANNOUNCEMENT_PRIORITY_META).map(([value, meta]) => (
                    <option key={value} value={value}>
                      {meta.label}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="สถานะ" htmlFor="announcement-status">
                <Select
                  id="announcement-status"
                  name="status"
                  value={values.status}
                  onChange={(event) => setField("status", event.target.value as AnnouncementStatus)}
                >
                  {Object.entries(ANNOUNCEMENT_STATUS_META).map(([value, meta]) => (
                    <option key={value} value={value}>
                      {meta.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field
                label="กลุ่มผู้รับ"
                htmlFor="announcement-class"
                required={!isAdmin}
                error={state && !state.ok ? state.fieldErrors?.class_id : undefined}
              >
                <Select
                  id="announcement-class"
                  name="class_id"
                  value={values.class_id}
                  onChange={(event) => setField("class_id", event.target.value)}
                  required={!isAdmin}
                >
                  {isAdmin ? <option value="">ทั้งสถานศึกษา</option> : null}
                  {classes.map((room) => (
                    <option key={room.id} value={room.id}>
                      {room.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>


            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="วันและเวลาเผยแพร่"
                htmlFor="announcement-publish-at"
                hint="ถ้าเป็นเวลาในอนาคต ระบบจะแสดงเป็นประกาศกำหนดเผยแพร่"
                error={state && !state.ok ? state.fieldErrors?.publish_at : undefined}
              >
                <Input
                  id="announcement-publish-at"
                  name="publish_at"
                  type="datetime-local"
                  value={values.publish_at}
                  onChange={(event) => setField("publish_at", event.target.value)}
                  required
                />
              </Field>
              <Field
                label="วันหมดอายุ (ไม่บังคับ)"
                htmlFor="announcement-expires-at"
                hint="เมื่อพ้นกำหนด ประกาศจะไม่แสดงต่อผู้ใช้ทั่วไป"
                error={state && !state.ok ? state.fieldErrors?.expires_at : undefined}
              >
                <Input
                  id="announcement-expires-at"
                  name="expires_at"
                  type="datetime-local"
                  value={values.expires_at}
                  onChange={(event) => setField("expires_at", event.target.value)}
                />
              </Field>
            </div>

            <Field
              label="รูปภาพประกอบ (ไม่บังคับ)"
              htmlFor="announcement-cover"
              hint="JPG, PNG, WEBP หรือ GIF ขนาดไม่เกิน 5 MB"
            >
              <div className="space-y-3">
                {coverPreview ? (
                  <div className="relative overflow-hidden rounded-md border-2 border-ink">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={coverPreview}
                      alt="ตัวอย่างรูปภาพประกาศ"
                      className="aspect-[16/7] w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={dropCover}
                      className="absolute right-2 top-2 inline-flex items-center gap-1.5 rounded border border-ink bg-white px-2 py-1 text-[10.5px] font-bold text-ink shadow-[2px_2px_0_#111111] transition hover:bg-coral-soft"
                    >
                      <Trash2 className="size-3" /> ลบรูป
                    </button>
                  </div>
                ) : null}
                <div className="flex cursor-pointer items-center justify-between gap-3 rounded-md border-2 border-dashed border-ink/30 bg-surface-muted px-3 py-3 text-[12px] font-semibold text-ink-soft transition hover:border-ink hover:bg-brand-soft/40">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="inline-flex items-center gap-2 text-left"
                  >
                    <ImagePlus className="size-4" /> {coverPreview ? "เปลี่ยนรูปภาพ" : "เลือกไฟล์รูปภาพ"}
                  </button>
                  <span className="text-[10px] font-medium text-muted">สูงสุด 5 MB</span>
                  <input
                    ref={fileRef}
                    id="announcement-cover"
                    name="cover"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="sr-only"
                    onChange={(event) => pickCover(event.target.files?.[0])}
                  />
                </div>
              </div>
            </Field>
          </div>

          {showPreview ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">ตัวอย่างประกาศ</p>
                <span className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold text-ink">
                  <span className={cn("size-1.5 border border-ink", previewStatus.dot)} />
                  {previewStatus.label}
                </span>
              </div>

              <div className="overflow-hidden rounded-lg border-2 border-ink">
                {coverPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={coverPreview} alt="ตัวอย่างรูปภาพประกาศ" className="aspect-[16/7] w-full object-cover" />
                ) : null}
                <div className={cn("p-5 sm:p-6", coverPreview ? "bg-surface" : "bg-brand")}>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-ink/65">
                    <span>{ANNOUNCEMENT_CATEGORY_META[values.category].label}</span>
                    <span className="normal-case tracking-normal">
                      {values.class_id
                        ? classes.find((room) => room.id === values.class_id)?.name ?? "ห้องเรียน"
                        : "ทั้งสถานศึกษา"}
                    </span>
                    {values.priority !== "normal" ? (
                      <span className="inline-flex items-center gap-1.5 normal-case tracking-normal text-ink">
                        <span
                          className={cn(
                            "size-1.5 border border-ink",
                            values.priority === "urgent" ? "bg-coral" : "bg-brand",
                          )}
                        />
                        {ANNOUNCEMENT_PRIORITY_META[values.priority].label}
                      </span>
                    ) : null}
                  </div>

                  <h3 className="mt-3 text-[24px] font-bold leading-[1.16] tracking-[-0.04em] text-ink">
                    {values.title.trim() || "หัวข้อประกาศ"}
                  </h3>
                  <p className="mt-2 line-clamp-3 text-[13px] leading-6 text-ink/75">
                    {previewBody || "คำโปรยหรือเนื้อหาประกาศจะแสดงที่นี่"}
                  </p>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-ink/15 pt-4">
                    <div className="flex items-center gap-2">
                      <Avatar name={author.fullName} size="xs" />
                      <div>
                        <p className="text-[12px] font-semibold text-ink">{author.fullName}</p>
                        <p className="text-[10.5px] text-ink/60">{ROLE_META[author.role].label}</p>
                      </div>
                    </div>
                    <p className="text-[10.5px] text-ink/65">{publishLabel}</p>
                  </div>
                </div>
              </div>

              {values.body.trim() ? (
                <div className="whitespace-pre-line border border-line bg-surface-muted p-3 text-[12px] leading-6 text-ink-soft">
                  {values.body}
                </div>
              ) : null}

              <p className="text-[11px] leading-5 text-muted">
                ตรวจสอบข้อความและกลุ่มผู้รับก่อนกดบันทึก ประกาศฉบับร่างจะไม่แสดงต่อนักเรียน
              </p>
            </div>
          ) : null}

          {state && !state.ok ? (
            <div className="flex items-start gap-2 border-2 border-coral bg-coral-soft p-3 text-xs text-rose-700">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" />
              {state.message}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
            <Button type="button" variant="ghost" onClick={() => setShowPreview((value) => !value)} disabled={pending}>
              {showPreview ? "กลับไปแก้ไข" : "ดูตัวอย่างก่อนบันทึก"}
            </Button>
            <div className="flex items-center gap-2">
              <Button type="button" variant="secondary" onClick={() => setOpen(false)} disabled={pending}>
                ยกเลิก
              </Button>
              <SubmitButton
                pendingText="กำลังบันทึก…"
                formNoValidate={showPreview}
              >
                {announcement ? "บันทึกการแก้ไข" : "บันทึกประกาศ"}
              </SubmitButton>
            </div>
          </div>
        </form>
      </Modal>
    </>
  );
}
