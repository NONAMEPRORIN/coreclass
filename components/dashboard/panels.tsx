import Link from "next/link";
import { ArrowRight, Bell, ClipboardList } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { EmptyState } from "@/components/ui/empty-state";
import { AssignmentStatusMeta } from "@/components/dashboard/status-meta";
import { NOTIFICATION_META } from "@/lib/utils";
import type { AssignmentListItem } from "@/lib/queries/assignments";
import type { Notification } from "@/types";

export function UpcomingAssignments({
  rows,
  title = "งานที่ต้องทำต่อ",
  description,
  href = "/assignments",
  showProgress = false,
}: {
  rows: AssignmentListItem[];
  title?: string;
  description?: string;
  href?: string;
  showProgress?: boolean;
}) {
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>{title}</CardTitle>
          {description ? <p className="mt-1 text-sm text-muted">{description}</p> : null}
        </div>
        <Link href={href} className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
          ดูทั้งหมด <ArrowRight className="size-3.5" />
        </Link>
      </CardHeader>
      <CardContent className="pt-4">
        {rows.length === 0 ? (
          <EmptyState
            icon={<ClipboardList className="size-6" />}
            title="ไม่มีงานค้าง"
            description="เยี่ยมมาก! คุณจัดการงานทั้งหมดเรียบร้อยแล้ว"
          />
        ) : (
          <div className="divide-y divide-line/70">
            {rows.map((row) => {
              const summary = row.progress_summary;
              const rate = summary.total ? Math.round((summary.completed / summary.total) * 100) : 0;
              return (
                <Link key={row.id} href={`/assignments/${row.id}`} className="flex items-center gap-3 py-3 transition hover:bg-canvas/60">
                  <span
                    className="flex size-10 shrink-0 items-center justify-center rounded-xl text-[10px] font-bold"
                    style={{
                      backgroundColor: `${row.subject?.color ?? "#6366f1"}18`,
                      color: row.subject?.color ?? "#6366f1",
                    }}
                  >
                    {row.subject?.code.slice(0, 4) ?? "งาน"}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">{row.title}</p>
                    <p className="text-[11px] text-muted">
                      {row.subject?.name} • {row.class?.name}
                    </p>
                    {showProgress ? (
                      <div className="mt-1.5 flex items-center gap-2">
                        <Progress value={rate} tone={rate >= 70 ? "emerald" : rate >= 30 ? "sky" : "amber"} className="h-1.5" />
                        <span className="shrink-0 text-[10px] text-muted">
                          {summary.completed}/{summary.total}
                        </span>
                      </div>
                    ) : null}
                  </div>
                  <AssignmentStatusMeta status={row.my_status} dueDate={row.due_date} />
                </Link>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function NotificationsPanel({ items }: { items: Notification[] }) {
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>การแจ้งเตือนล่าสุด</CardTitle>
          <p className="mt-1 text-sm text-muted">อัปเดตงานและประกาศจากสถานศึกษา</p>
        </div>
        <Link href="/notifications" className="text-xs font-semibold text-brand hover:underline">
          ดูทั้งหมด
        </Link>
      </CardHeader>
      <CardContent className="pt-4">
        {items.length === 0 ? (
          <EmptyState icon={<Bell className="size-6" />} title="ยังไม่มีการแจ้งเตือน" description="เมื่อมีงานใหม่หรือประกาศ จะแสดงที่นี่" />
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <Link
                key={item.id}
                href={item.link ?? "/notifications"}
                className="flex items-start gap-2.5 rounded-xl p-2 transition hover:bg-canvas/70"
              >
                <span className="text-base">{NOTIFICATION_META[item.type].emoji}</span>
                <div className="min-w-0 flex-1">
                  <p className={`truncate text-[13px] ${item.read_at ? "font-medium text-ink-soft" : "font-semibold text-ink"}`}>
                    {item.title}
                  </p>
                  <p className="text-[11px] text-muted">{NOTIFICATION_META[item.type].label}</p>
                </div>
                {!item.read_at ? <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand" /> : null}
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
