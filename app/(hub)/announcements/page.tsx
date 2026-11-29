import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CalendarDays, Megaphone, Pin } from "lucide-react";
import { AnnouncementActions } from "@/components/announcements/announcement-actions";
import { AnnouncementForm } from "@/components/announcements/announcement-form";
import { AnnouncementReadButton } from "@/components/announcements/announcement-read-button";
import { Avatar } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterSelect, SearchInput } from "@/components/ui/filters";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { PageSkeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth";
import { listAnnouncements, getAnnouncementClassOptions } from "@/lib/queries/announcements";
import { canCreateAnnouncement, canManageAnnouncement, isAdmin } from "@/lib/permissions";
import {
  ANNOUNCEMENT_CATEGORY_META,
  ANNOUNCEMENT_PRIORITY_META,
  announcementStatusMeta,
  announcementSummary,
  cn,
  formatDateTime,
  ROLE_META,
} from "@/lib/utils";

export const metadata: Metadata = { title: "ประกาศ" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function AnnouncementsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AnnouncementsView searchParams={searchParams} />
    </Suspense>
  );
}

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

async function AnnouncementsView({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const canManage = canCreateAnnouncement(user);
  const admin = isAdmin(user);

  const [result, classes] = await Promise.all([
    listAnnouncements(user, {
      q: first(params.q),
      status: canManage ? first(params.status) : undefined,
      page: Number(first(params.page) ?? 1) || 1,
    }),
    canManage ? getAnnouncementClassOptions(user) : Promise.resolve([]),
  ]);

  const openId = first(params.open);
  const canCreate = canManage && (admin || classes.length > 0);
  const author = { fullName: user.fullName, role: user.role };

  return (
    <div className="space-y-6">
      <PageHeader
        title="ประกาศ"
        eyebrow="Announcements"
        description={
          user.role === "student"
            ? "ประกาศที่เผยแพร่แล้วสำหรับคุณและห้องเรียนของคุณ — เปิดอ่านรายละเอียดได้ทันที"
            : "ศูนย์รวมประกาศของสถานศึกษาและห้องเรียน สร้าง ตั้งเวลา เผยแพร่ และเก็บประกาศอย่างเป็นระบบ"
        }
        actions={
          canCreate ? (
            <AnnouncementForm classes={classes} author={author} isAdmin={admin} />
          ) : canManage ? (
            <p className="max-w-xs border-2 border-ink/20 bg-brand-soft px-3 py-2 text-[11px] font-semibold leading-5 text-ink">
              ยังไม่มีห้องเรียนที่คุณดูแล — ต้องมีห้องเรียนก่อนจึงจะสร้างประกาศได้
            </p>
          ) : null
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center">
          <SearchInput placeholder="ค้นหาหัวข้อหรือเนื้อหาประกาศ…" className="sm:max-w-sm" />
          <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
            {canManage ? (
              <FilterSelect
                param="status"
                label="ทุกสถานะ"
                options={[
                  { value: "draft", label: "ฉบับร่าง" },
                  { value: "published", label: "เผยแพร่แล้ว" },
                  { value: "archived", label: "เก็บถาวร" },
                ]}
              />
            ) : null}
            <p className="text-[11px] font-semibold text-muted">
              {result.total} รายการ
              {canManage
                ? ` · ฉบับร่าง ${result.counts.draft} · เผยแพร่ ${result.counts.published} · เก็บถาวร ${result.counts.archived}`
                : ""}
            </p>
          </div>
        </div>

        {result.rows.length === 0 ? (
          <EmptyState
            icon={<Megaphone className="size-6" />}
            title={first(params.q) || first(params.status) ? "ไม่พบประกาศที่ตรงกับเงื่อนไข" : "ยังไม่มีประกาศ"}
            description={
              first(params.q) || first(params.status)
                ? "ลองล้างตัวกรองหรือใช้คำค้นหาอื่น"
                : user.role === "student"
                  ? "เมื่อครูหรือผู้ดูแลระบบเผยแพร่ประกาศ จะปรากฏที่นี่"
                  : "เริ่มต้นด้วยการสร้างประกาศแรกให้สมาชิกในสถานศึกษา"
            }
            action={
              canCreate ? (
                <AnnouncementForm
                  classes={classes}
                  author={author}
                  isAdmin={admin}
                  triggerLabel="สร้างประกาศแรก"
                />
              ) : null
            }
          />
        ) : (
          <div>
            {result.rows.map((announcement) => {
              const status = announcementStatusMeta(announcement);
              const manageable = canManage && canManageAnnouncement(user, announcement);
              const roleLabel = announcement.author?.role
                ? ROLE_META[announcement.author.role].label
                : "สถานศึกษา";

              return (
                <article
                  key={announcement.id}
                  id={`announcement-${announcement.id}`}
                  className="grid gap-4 border-b border-line/80 p-4 transition last:border-b-0 hover:bg-surface-muted/60 sm:grid-cols-[172px_minmax(0,1fr)] sm:p-5"
                >
                  <div className="overflow-hidden rounded-md border-2 border-ink/20 bg-brand-soft">
                    {announcement.cover_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={announcement.cover_url}
                        alt={announcement.title}
                        className="aspect-[16/9] h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex aspect-[16/9] items-center justify-center text-ink">
                        <Megaphone className="size-7" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[10px] font-bold uppercase tracking-[0.13em] text-muted">
                      <span className="inline-flex items-center gap-1.5 normal-case tracking-normal text-ink">
                        <span className={cn("size-1.5 border border-ink", status.dot)} />
                        {status.label}
                      </span>
                      <span>{ANNOUNCEMENT_CATEGORY_META[announcement.category].label}</span>
                      <span className="normal-case tracking-normal">
                        {announcement.class?.name ?? "ทั้งสถานศึกษา"}
                      </span>
                      {announcement.priority !== "normal" ? (
                        <span className="inline-flex items-center gap-1 normal-case tracking-normal text-ink">
                          <Pin className="size-3" />
                          {ANNOUNCEMENT_PRIORITY_META[announcement.priority].label}
                        </span>
                      ) : null}
                    </div>

                    <h2 className="mt-2 text-[18px] font-bold leading-6 tracking-[-0.03em] text-ink">
                      {announcement.title}
                    </h2>
                    <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-6 text-muted">
                      {announcementSummary(announcement)}
                    </p>


                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                      <div className="flex items-center gap-2">
                        <Avatar
                          name={announcement.author?.full_name ?? "สถานศึกษา"}
                          src={announcement.author?.avatar_url}
                          size="xs"
                        />
                        <div>
                          <p className="text-[11.5px] font-semibold text-ink">
                            {announcement.author?.full_name ?? "สถานศึกษา"}
                          </p>
                          <p className="text-[10px] text-muted">{roleLabel}</p>
                        </div>
                      </div>
                      <p className="inline-flex items-center gap-1 text-[10.5px] text-muted">
                        <CalendarDays className="size-3.5" /> {formatDateTime(announcement.publish_at)}
                      </p>
                      {announcement.expires_at ? (
                        <p className="text-[10.5px] text-muted">
                          ถึง {formatDateTime(announcement.expires_at)}
                        </p>
                      ) : null}
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <AnnouncementReadButton
                        announcement={announcement}
                        defaultOpen={openId === announcement.id}
                        label={announcement.status === "published" ? "อ่านรายละเอียด" : "ดูตัวอย่าง"}
                      />
                      {manageable ? (
                        <AnnouncementActions
                          announcement={announcement}
                          classes={classes}
                          author={author}
                          isAdmin={admin}
                        />
                      ) : null}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <Pagination
          page={result.page}
          pageCount={result.pageCount}
          basePath="/announcements"
          params={{
            q: first(params.q),
            status: canManage ? first(params.status) : undefined,
          }}
        />
      </Card>

      {user.role === "student" ? (
        <p className="text-[11px] leading-5 text-muted">
          ประกาศฉบับร่าง ประกาศที่ตั้งเวลาไว้ และประกาศที่เก็บถาวรจะไม่แสดงต่อนักเรียน —{" "}
          <Link href="/notifications" className="font-semibold text-ink underline-offset-4 hover:underline">
            ดูการแจ้งเตือน
          </Link>
        </p>
      ) : null}
    </div>
  );
}
