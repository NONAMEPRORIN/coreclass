import type { Metadata } from "next";
import { Suspense } from "react";
import { CalendarDays, Clock3, ShieldCheck, Sparkles } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { FilterSelect } from "@/components/ui/filters";
import { PageSkeleton } from "@/components/ui/skeleton";
import { TimetableGrid } from "@/components/timetable/timetable-grid";
import { TimetableForm } from "@/components/timetable/timetable-form";
import { requireUser } from "@/lib/auth";
import { getTimetable } from "@/lib/queries/timetable";
import { isStaff } from "@/lib/permissions";
import { DAY_NAMES, formatTime, todayDayOfWeek } from "@/lib/utils";

export const metadata: Metadata = { title: "ตารางเรียน" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function TimetablePage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <TimetableView searchParams={searchParams} />
    </Suspense>
  );
}

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

async function TimetableView({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const data = await getTimetable(user, { classId: first(params.class) });

  const today = todayDayOfWeek();
  const todayRows = data.rows.filter((row) => row.day_of_week === today);
  const subjectCount = new Set(data.rows.map((row) => row.subject_id)).size;
  const totalMinutes = data.rows.reduce((sum, row) => {
    const [sh, sm] = row.start_time.split(":").map(Number);
    const [eh, em] = row.end_time.split(":").map(Number);
    return sum + (eh * 60 + em - (sh * 60 + sm));
  }, 0);

  const selectedClass = data.classes.find((room) => room.id === data.selectedClassId);

  return (
    <div className="space-y-6">
      <PageHeader
        title="ตารางเรียน"
        eyebrow="Timetable"
        description={
          user.role === "student"
            ? `ตารางเรียนของห้อง ${user.className ?? "—"} ภาคเรียนที่ 1/2569`
            : user.role === "teacher"
              ? "ตารางสอนทั้งหมดของคุณ พร้อมตรวจสอบห้องเรียนและวิชาที่รับผิดชอบ"
              : "จัดการตารางเรียนทุกห้องเรียน พร้อมการตรวจสอบการซ้อนทับอัตโนมัติ"
        }
        actions={
          isStaff(user) && data.classes.length > 0 ? (
            <TimetableForm
              classes={data.classes.map((room) => ({ id: room.id, name: room.name }))}
              subjects={data.subjects}
            />
          ) : null
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="คาบเรียนทั้งหมด"
          value={data.rows.length}
          icon={<CalendarDays className="size-5" />}
          hint={selectedClass ? `ห้อง ${selectedClass.name}` : "ทุกห้องเรียนที่เข้าถึงได้"}
        />
        <StatCard
          label="คาบเรียนวันนี้"
          value={todayRows.length}
          icon={<Clock3 className="size-5" />}
          tone="sky"
          hint={`วัน${DAY_NAMES[today]}`}
        />
        <StatCard label="วิชาที่เรียน" value={subjectCount} icon={<Sparkles className="size-5" />} tone="violet" hint="รายวิชาในตาราง" />
        <StatCard
          label="ชั่วโมงเรียน/สัปดาห์"
          value={`${Math.round((totalMinutes / 60) * 10) / 10} ชม.`}
          icon={<ShieldCheck className="size-5" />}
          tone="emerald"
          hint="รวมทุกคาบในตาราง"
        />
      </div>

      <Card>
        <CardHeader className="flex-col items-start gap-3 sm:flex-row sm:items-center">
          <div>
            <CardTitle>ตารางเรียนรายสัปดาห์</CardTitle>
            <p className="mt-1 text-sm text-muted">
              {user.role === "admin"
                ? "เลือกห้องเรียนเพื่อดูตาราง และแก้ไขคาบเรียนได้จากในการ์ด"
                : "คลิกที่การ์ดเพื่อแก้ไขหรือลบคาบเรียน (ตามสิทธิ์ของคุณ)"}
            </p>
          </div>
          {user.role === "admin" && data.classes.length > 0 ? (
            <FilterSelect
              param="class"
              label="ทุกห้องเรียน"
              options={data.classes.map((room) => ({ value: room.id, label: room.name }))}
            />
          ) : null}
        </CardHeader>
        <CardContent className="pt-4">
          <TimetableGrid
            rows={data.rows}
            classes={data.classes.map((room) => ({ id: room.id, name: room.name }))}
            subjects={data.subjects}
            canManageAll={user.role === "admin"}
            userId={user.id}
            showClass={user.role !== "student"}
          />
        </CardContent>
      </Card>

      <Card>
        <CardContent className="grid gap-4 pt-5 sm:grid-cols-3">
          {[
            { title: "ห้องเรียนซ้อนทับ", desc: "ระบบป้องกันการจัดสองวิชาในห้องเดียวกันเวลาเดียวกัน" },
            { title: "ครูผู้สอนซ้อนทับ", desc: "ครูหนึ่งคนไม่สามารถสอนสองห้องพร้อมกันได้" },
            { title: "ห้องเรียนทางกายภาพ", desc: "ตรวจสอบห้อง 101, Lab 1 และห้องอื่น ๆ ไม่ให้ชนกัน" },
          ].map((item) => (
            <div key={item.title} className="rounded-xl border border-line bg-canvas/60 p-4">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                <ShieldCheck className="size-4 text-emerald-500" /> {item.title}
              </p>
              <p className="mt-1 text-xs leading-5 text-muted">{item.desc}</p>
            </div>
          ))}
        </CardContent>
      </Card>

      <p className="text-center text-[11px] text-muted">
        เวลาทำการ {formatTime("08:30")}–{formatTime("16:30")} · เขตเวลา Asia/Bangkok
      </p>
    </div>
  );
}
