import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Bell, BellRing, CheckCheck, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ActionButton } from "@/components/ui/action-button";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth";
import { getNotifications, syncDueSoonNotifications } from "@/lib/queries/notifications";
import { deleteNotification, markAllNotificationsRead, markNotificationRead } from "@/lib/actions/notifications";
import { formatDateTime, formatRelative, NOTIFICATION_META } from "@/lib/utils";

export const metadata: Metadata = { title: "การแจ้งเตือน" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function NotificationsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NotificationsView searchParams={searchParams} />
    </Suspense>
  );
}

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

async function NotificationsView({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  await syncDueSoonNotifications();

  const unreadOnly = first(params.unread) === "1";
  const result = await getNotifications(user.id, {
    unreadOnly,
    type: first(params.type),
    page: Number(first(params.page) ?? 1) || 1,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="การแจ้งเตือน"
        eyebrow="Notifications"
        description="งานใหม่ งานที่ถูกแก้ไข กำหนดส่งที่ใกล้ถึง และประกาศจากสถานศึกษา"
        actions={
          result.unread > 0 ? (
            <ActionButton
              action={markAllNotificationsRead}
              variant="secondary"
              size="md"
              icon={<CheckCheck className="size-4" />}
              successMessage="อ่านการแจ้งเตือนทั้งหมดแล้ว"
            >
              อ่านทั้งหมด ({result.unread})
            </ActionButton>
          ) : null
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/notifications"
          className={`inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-sm font-semibold transition ${
            !unreadOnly ? "bg-brand text-white shadow-brand" : "border border-line bg-white text-ink-soft hover:text-brand"
          }`}
        >
          <Bell className="size-4" /> ทั้งหมด
        </Link>
        <Link
          href="/notifications?unread=1"
          className={`inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-sm font-semibold transition ${
            unreadOnly ? "bg-brand text-white shadow-brand" : "border border-line bg-white text-ink-soft hover:text-brand"
          }`}
        >
          <BellRing className="size-4" /> ยังไม่อ่าน {result.unread > 0 ? `(${result.unread})` : ""}
        </Link>
        <form action="/notifications" method="get" className="ml-auto flex items-center gap-2">
          {unreadOnly ? <input type="hidden" name="unread" value="1" /> : null}
          <select
            name="type"
            defaultValue={first(params.type) ?? ""}
            className="h-10 rounded-xl border border-line bg-white px-3 text-sm text-ink-soft"
            aria-label="กรองตามประเภท"
          >
            <option value="">ทุกประเภท</option>
            {Object.entries(NOTIFICATION_META).map(([value, meta]) => (
              <option key={value} value={value}>
                {meta.label}
              </option>
            ))}
          </select>
          <button type="submit" className="h-10 rounded-xl bg-navy px-4 text-xs font-semibold text-white">
            กรอง
          </button>
        </form>
      </div>

      <Card>
        {result.rows.length === 0 ? (
          <EmptyState
            icon={<Bell className="size-6" />}
            title={unreadOnly ? "ไม่มีการแจ้งเตือนที่ยังไม่อ่าน" : "ยังไม่มีการแจ้งเตือน"}
            description="เมื่อมีงานใหม่หรือประกาศจากสถานศึกษา การแจ้งเตือนจะปรากฏที่นี่"
          />
        ) : (
          <div className="divide-y divide-line/70">
            {result.rows.map((notification) => {
              const meta = NOTIFICATION_META[notification.type];
              const unread = !notification.read_at;
              return (
                <div
                  key={notification.id}
                  className={`flex gap-3 p-4 transition sm:p-5 ${unread ? "bg-brand-soft/40" : "hover:bg-canvas/50"}`}
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-lg shadow-sm ring-1 ring-line">
                    {meta.emoji}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {notification.link ? (
                        <Link href={notification.link} className="text-sm font-semibold text-ink hover:text-brand">
                          {notification.title}
                        </Link>
                      ) : (
                        <p className="text-sm font-semibold text-ink">{notification.title}</p>
                      )}
                      {unread ? <span className="size-2 rounded-full bg-brand" aria-label="ยังไม่อ่าน" /> : null}
                      <Badge tone="neutral">{meta.label}</Badge>
                    </div>
                    {notification.body ? <p className="mt-1 text-[13px] leading-6 text-muted">{notification.body}</p> : null}
                    <p className="mt-1.5 text-[11px] text-muted" title={formatDateTime(notification.created_at)}>
                      {formatRelative(notification.created_at)} · {formatDateTime(notification.created_at)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-start gap-1">
                    {unread ? (
                      <ActionButton
                        action={markNotificationRead}
                        payload={{ id: notification.id }}
                        variant="ghost"
                        size="icon"
                        className="text-muted hover:text-brand"
                        icon={<CheckCheck className="size-4" />}
                        successMessage="อ่านแล้ว"
                      >
                        <span className="sr-only">อ่านแล้ว</span>
                      </ActionButton>
                    ) : null}
                    <ActionButton
                      action={deleteNotification}
                      payload={{ id: notification.id }}
                      variant="ghost"
                      size="icon"
                      className="text-muted hover:bg-rose-50 hover:text-rose-600"
                      icon={<Trash2 className="size-4" />}
                      successMessage="ลบการแจ้งเตือนแล้ว"
                    >
                      <span className="sr-only">ลบ</span>
                    </ActionButton>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <Pagination
          page={result.page}
          pageCount={result.pageCount}
          basePath="/notifications"
          params={{ unread: unreadOnly ? "1" : undefined, type: first(params.type) }}
        />
      </Card>
    </div>
  );
}
