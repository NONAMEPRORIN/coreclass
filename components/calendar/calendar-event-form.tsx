"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarPlus, Pencil, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { SubmitButton } from "@/components/ui/submit-button";
import { useToast } from "@/components/ui/toast";
import { saveCalendarEvent } from "@/lib/actions/calendar";
import { CALENDAR_CATEGORY_META, toDateTimeInput } from "@/lib/utils";
import type { ActionResult, CalendarEvent, CalendarEventCategory } from "@/types";

type FormValues = {
  title: string;
  description: string;
  category: CalendarEventCategory;
  starts_at: string;
  ends_at: string;
  location: string;
  class_id: string;
  all_day: boolean;
};

function initialValues(event: CalendarEvent | undefined, classes: { id: string; name: string }[], isAdmin: boolean): FormValues {
  const start = event?.starts_at ?? new Date(Date.now() + 3600000).toISOString();
  const end = event?.ends_at ?? new Date(Date.now() + 7200000).toISOString();
  return {
    title: event?.title ?? "",
    description: event?.description ?? "",
    category: event?.category ?? "class",
    starts_at: toDateTimeInput(start),
    ends_at: toDateTimeInput(end),
    location: event?.location ?? "",
    class_id: event?.class_id ?? (!isAdmin && classes.length === 1 ? classes[0].id : ""),
    all_day: event?.all_day ?? false,
  };
}

export function CalendarEventForm({
  classes,
  event,
  isAdmin,
  defaultDate,
}: {
  classes: { id: string; name: string }[];
  event?: CalendarEvent;
  isAdmin: boolean;
  defaultDate?: string;
}) {
  const [open, setOpen] = useState(false);
  const [nonce, setNonce] = useState(0);
  const [values, setValues] = useState<FormValues>(() => initialValues(event, classes, isAdmin));
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(saveCalendarEvent, null);
  const toast = useToast();
  const router = useRouter();

  useEffect(() => {
    if (state?.ok) {
      toast.success(state.message ?? "บันทึกกิจกรรมแล้ว");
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

  const openForm = () => {
    const next = initialValues(event, classes, isAdmin);
    if (!event && defaultDate) {
      next.starts_at = `${defaultDate}T09:00`;
      next.ends_at = `${defaultDate}T10:00`;
    }
    setValues(next);
    setNonce((value) => value + 1);
    setOpen(true);
  };

  return (
    <>
      <Button type="button" variant={event ? "secondary" : "primary"} size={event ? "sm" : "md"} onClick={openForm}>
        {event ? <Pencil className="size-4" /> : <CalendarPlus className="size-4" />}
        {event ? "แก้ไข" : "สร้างกิจกรรม"}
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={event ? "แก้ไขกิจกรรม" : "สร้างกิจกรรมใหม่"}
        description="กิจกรรมจะแสดงในปฏิทินร่วมกับกำหนดส่งงานและตารางเรียน"
        size="lg"
      >
        <form key={nonce} action={formAction} className="space-y-4">
          {event ? <input type="hidden" name="id" value={event.id} /> : null}
          <Field label="ชื่อกิจกรรม" htmlFor="calendar-title" required error={state && !state.ok ? state.fieldErrors?.title : undefined}>
            <Input
              id="calendar-title"
              name="title"
              value={values.title}
              onChange={(event) => setField("title", event.target.value)}
              placeholder="เช่น ประชุมผู้ปกครอง / สอบกลางภาค"
              maxLength={160}
              required
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="หมวดกิจกรรม" htmlFor="calendar-category" error={state && !state.ok ? state.fieldErrors?.category : undefined}>
              <Select
                id="calendar-category"
                name="category"
                value={values.category}
                onChange={(event) => setField("category", event.target.value as CalendarEventCategory)}
              >
                {Object.entries(CALENDAR_CATEGORY_META).map(([value, meta]) => (
                  <option key={value} value={value} disabled={!isAdmin && value === "school"}>
                    {meta.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="ห้องเรียน" htmlFor="calendar-class" error={state && !state.ok ? state.fieldErrors?.class_id : undefined}>
              <Select
                id="calendar-class"
                name="class_id"
                value={values.class_id}
                onChange={(event) => setField("class_id", event.target.value)}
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
            <Field label="เริ่ม" htmlFor="calendar-starts" required error={state && !state.ok ? state.fieldErrors?.starts_at : undefined}>
              <Input
                id="calendar-starts"
                name="starts_at"
                type="datetime-local"
                value={values.starts_at}
                onChange={(event) => setField("starts_at", event.target.value)}
                required
              />
            </Field>
            <Field label="สิ้นสุด" htmlFor="calendar-ends" required error={state && !state.ok ? state.fieldErrors?.ends_at : undefined}>
              <Input
                id="calendar-ends"
                name="ends_at"
                type="datetime-local"
                value={values.ends_at}
                onChange={(event) => setField("ends_at", event.target.value)}
                required
              />
            </Field>
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold text-ink-soft">
            <input
              type="checkbox"
              name="all_day"
              value="1"
              checked={values.all_day}
              onChange={(event) => setField("all_day", event.target.checked)}
              className="size-4 accent-[#111111]"
            />
            กิจกรรมตลอดวัน
          </label>

          <Field label="สถานที่" htmlFor="calendar-location">
            <Input
              id="calendar-location"
              name="location"
              value={values.location}
              onChange={(event) => setField("location", event.target.value)}
              placeholder="เช่น ห้องประชุม 1 / Google Meet"
              maxLength={200}
            />
          </Field>

          <Field label="รายละเอียด" htmlFor="calendar-description">
            <Textarea
              id="calendar-description"
              name="description"
              rows={4}
              value={values.description}
              onChange={(event) => setField("description", event.target.value)}
              placeholder="รายละเอียดกำหนดการ สิ่งที่ต้องเตรียม หรือลิงก์ที่เกี่ยวข้อง"
              maxLength={4000}
            />
          </Field>

          {state && !state.ok ? (
            <div className="flex items-start gap-2 border-2 border-coral bg-coral-soft p-3 text-xs text-rose-700">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" /> {state.message}
            </div>
          ) : null}

          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)} disabled={pending}>
              ยกเลิก
            </Button>
            <SubmitButton pendingText="กำลังบันทึก…">{event ? "บันทึกการแก้ไข" : "สร้างกิจกรรม"}</SubmitButton>
          </div>
        </form>
      </Modal>
    </>
  );
}

