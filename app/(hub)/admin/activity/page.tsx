import type { Metadata } from "next";
import { Suspense } from "react";
import { History } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { SearchInput, FilterSelect } from "@/components/ui/filters";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { requireAdmin } from "@/lib/auth";
import { listActivity } from "@/lib/queries/admin";
import { formatDateTime, formatRelative, ROLE_META } from "@/lib/utils";
import type { UserRole } from "@/types";

export const metadata: Metadata = { title: "บันทึกกิจกรรม" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function ActivityPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ActivityView searchParams={searchParams} />
    </Suspense>
  );
}

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

async function ActivityView({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin();
  const params = await searchParams;
  const result = await listActivity({
    q: first(params.q),
    action: first(params.action),
    entity: first(params.entity),
    category: first(params.category),
    from: first(params.from),
    to: first(params.to),
    page: Number(first(params.page) ?? 1) || 1,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="บันทึกกิจกรรม"
        eyebrow="Activity log"
        description="ประวัติการเปลี่ยนแปลงทั้งหมดในระบบ พร้อมผู้ดำเนินการและเวลาที่เกิดเหตุการณ์"
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center">
          <SearchInput placeholder="ค้นหากิจกรรมหรือผู้ดำเนินการ…" className="lg:max-w-xs" />
          <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
            <FilterSelect
              param="category"
              label="ทุกหมวด"
              options={result.categories.map((category) => ({
                value: category,
                label: category,
              }))}
            />
            <FilterSelect
              param="entity"
              label="ทุกประเภทข้อมูล"
              options={result.entities.map((entity) => ({ value: entity, label: entity }))}
            />
            <FilterSelect
              param="action"
              label="ทุกกิจกรรม"
              options={result.actions.map((action) => ({ value: action, label: action }))}
            />
          </div>
          <form action="/admin/activity" method="get" className="flex flex-wrap items-center gap-2">
            {first(params.q) ? <input type="hidden" name="q" value={first(params.q)} /> : null}
            {first(params.action) ? <input type="hidden" name="action" value={first(params.action)} /> : null}
            {first(params.category) ? <input type="hidden" name="category" value={first(params.category)} /> : null}
            {first(params.entity) ? <input type="hidden" name="entity" value={first(params.entity)} /> : null}
            <label className="sr-only" htmlFor="activity-from">จากวันที่</label>
            <input
              id="activity-from"
              type="date"
              name="from"
              defaultValue={first(params.from) ?? ""}
              className="h-10 rounded-md border-2 border-ink/55 bg-white px-2.5 text-xs text-ink"
            />
            <span className="text-xs text-muted">–</span>
            <label className="sr-only" htmlFor="activity-to">ถึงวันที่</label>
            <input
              id="activity-to"
              type="date"
              name="to"
              defaultValue={first(params.to) ?? ""}
              className="h-10 rounded-md border-2 border-ink/55 bg-white px-2.5 text-xs text-ink"
            />
            <button type="submit" className="h-10 rounded-md border-2 border-ink bg-ink px-3 text-[11px] font-bold text-[#FFF8E8] transition hover:bg-[#2b2b2b]">
              กรองวันที่
            </button>
          </form>
          <p className="text-xs font-medium text-muted">ทั้งหมด {result.total} รายการ</p>
        </div>

        {result.rows.length === 0 ? (
          <EmptyState
            icon={<History className="size-6" />}
            title="ไม่พบบันทึกกิจกรรม"
            description="ลองปรับตัวกรองหรือล้างคำค้นหา กิจกรรมจะถูกบันทึกเมื่อมีการสร้างหรือแก้ไขข้อมูล"
          />
        ) : (
          <div className="divide-y divide-line/70">
            {result.rows.map((log) => (
              <div key={log.id} className="flex items-start gap-3 p-4 sm:p-5">
                <Avatar
                  name={log.actor?.full_name ?? "ระบบ"}
                  src={log.actor?.avatar_url}
                  size="sm"
                  className="mt-0.5"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm leading-6 text-ink">{log.summary}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted">
                    <span className="font-medium text-ink-soft">{log.actor?.full_name ?? "ระบบ"}</span>
                    {log.actor ? (
                      <Badge tone={ROLE_META[log.actor.role as UserRole]?.tone ?? "neutral"}>
                        {ROLE_META[log.actor.role as UserRole]?.label ?? log.actor.role}
                      </Badge>
                    ) : null}
                    <Badge tone="neutral">{log.action}</Badge>
                    <span>·</span>
                    <span title={formatDateTime(log.created_at)}>
                      {formatRelative(log.created_at)} · {formatDateTime(log.created_at)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <Pagination
          page={result.page}
          pageCount={result.pageCount}
          basePath="/admin/activity"
          params={{
            q: first(params.q),
            action: first(params.action),
            category: first(params.category),
            entity: first(params.entity),
            from: first(params.from),
            to: first(params.to),
          }}
        />
      </Card>
    </div>
  );
}
