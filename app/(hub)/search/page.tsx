import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BookOpen, CalendarRange, ClipboardList, FolderOpen, Search, Users, Vote } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { SearchInput } from "@/components/ui/filters";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth";
import { searchAll } from "@/lib/queries/search";
import { ASSIGNMENT_STATUS_META, dueMeta, formatDateTime, ROLE_META, subjectColor } from "@/lib/utils";
import type { UserRole } from "@/types";

export const metadata: Metadata = { title: "ค้นหา" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SearchView searchParams={searchParams} />
    </Suspense>
  );
}

async function SearchView({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : "";
  const results = await searchAll(user, q);

  return (
    <div className="space-y-6">
      <PageHeader title="ค้นหา" eyebrow="Search" description="ค้นหางาน วิชา สมาชิก แหล่งเรียนรู้ โพล และกิจกรรมจากทุกส่วนของระบบ" />

      <div className="border-2 border-ink bg-surface p-4">
        <SearchInput placeholder="พิมพ์อย่างน้อย 2 ตัวอักษร เช่น 'คณิต' หรือ 'สมการ'…" className="w-full" />
        <p className="mt-2 text-xs text-muted">
          {q.length >= 2 ? `ผลการค้นหาสำหรับ “${q}” ทั้งหมด ${results.total} รายการ` : "พิมพ์อย่างน้อย 2 ตัวอักษรเพื่อเริ่มค้นหา"}
        </p>
      </div>

      {q.length < 2 ? (
        <Card>
          <CardContent className="grid gap-3 pt-5 sm:grid-cols-3">
            {[
              { href: "/assignments", label: "งานที่ได้รับมอบหมาย", icon: ClipboardList },
              { href: "/subjects", label: "รายวิชา", icon: BookOpen },
              { href: "/calendar", label: "ปฏิทิน", icon: CalendarRange },
              { href: "/resources", label: "แหล่งเรียนรู้", icon: FolderOpen },
              { href: "/polls", label: "โพลห้องเรียน", icon: Vote },
              ...(user.role === "student" ? [] : [{ href: "/members", label: "สมาชิก", icon: Users }]),
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-3 border border-line p-4 text-sm font-semibold text-ink-soft transition hover:border-ink hover:bg-brand-soft/40"
              >
                <item.icon className="size-5 text-brand" /> {item.label}
                <span className="ml-auto text-xs text-muted">ไป →</span>
              </Link>
            ))}
          </CardContent>
        </Card>
      ) : results.total === 0 ? (
        <Card>
          <EmptyState
            icon={<Search className="size-6" />}
            title="ไม่พบผลลัพธ์"
            description="ลองใช้คำค้นหาที่สั้นลง หรือค้นหาด้วยรหัสวิชา/ชื่อห้องเรียน"
          />
        </Card>
      ) : (
        <div className="space-y-5">
          {results.assignments.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>งาน ({results.assignments.length})</CardTitle>
              </CardHeader>
              <CardContent className="divide-y divide-line/70 pt-2">
                {results.assignments.map((assignment) => {
                  const meta = ASSIGNMENT_STATUS_META[assignment.status];
                  const due = dueMeta(assignment.due_date);
                  return (
                    <Link key={assignment.id} href={`/assignments/${assignment.id}`} className="flex items-center gap-3 py-3 transition hover:bg-surface-muted">
                      <span
                        className="flex size-9 shrink-0 items-center justify-center rounded text-[10px] font-bold"
                        style={{
                          backgroundColor: `${subjectColor(assignment.subject?.color)}18`,
                          color: "#111111",
                        }}
                      >
                        {assignment.subject?.code.slice(0, 4) ?? "งาน"}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-ink">{assignment.title}</p>
                        <p className="text-[11px] text-muted">
                          {assignment.subject?.name} • {assignment.class_name} • กำหนดส่ง {formatDateTime(assignment.due_date)}
                        </p>
                      </div>
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                      <span className="hidden text-[11px] text-muted sm:block">{due.label}</span>
                    </Link>
                  );
                })}
              </CardContent>
            </Card>
          ) : null}

          {results.subjects.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>รายวิชา ({results.subjects.length})</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-2 pt-4 sm:grid-cols-2">
                {results.subjects.map((subject) => (
                  <Link
                    key={subject.id}
                    href={`/subjects/${subject.id}`}
                    className="flex items-center gap-3 border border-line p-3 transition hover:border-ink"
                  >
                    <span
                      className="flex size-9 items-center justify-center rounded text-[10px] font-bold"
                      style={{ backgroundColor: `${subjectColor(subject.color)}18`, color: "#111111" }}
                    >
                      {subject.code.slice(0, 4)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{subject.name}</p>
                      <p className="text-[11px] text-muted">
                        {subject.code} • {subject.class_name ?? "ไม่ระบุห้อง"}
                      </p>
                    </div>
                  </Link>
                ))}
              </CardContent>
            </Card>
          ) : null}

          {results.resources.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>แหล่งเรียนรู้ ({results.resources.length})</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-2 pt-4 sm:grid-cols-2">
                {results.resources.map((resource) => (
                  <Link
                    key={resource.id}
                    href="/resources"
                    className="flex items-center gap-3 border border-line p-3 transition hover:border-ink"
                  >
                    <span className="flex size-9 items-center justify-center border border-ink/20 bg-brand-soft">
                      <FolderOpen className="size-4 text-ink" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{resource.title}</p>
                      <p className="text-[11px] text-muted">
                        {resource.category} • {resource.class_name ?? "ทั้งสถานศึกษา"}
                      </p>
                    </div>
                  </Link>
                ))}
              </CardContent>
            </Card>
          ) : null}

          {results.polls.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>โพลห้องเรียน ({results.polls.length})</CardTitle>
              </CardHeader>
              <CardContent className="divide-y divide-line/70 pt-2">
                {results.polls.map((poll) => (
                  <Link key={poll.id} href="/polls" className="flex items-center gap-3 py-3 transition hover:bg-surface-muted">
                    <span className="flex size-9 items-center justify-center border border-ink/20 bg-brand-soft">
                      <Vote className="size-4 text-ink" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{poll.title}</p>
                      <p className="text-[11px] text-muted">
                        {poll.class_name ?? "ห้องเรียน"} • ปิด {formatDateTime(poll.closed_at ?? poll.closes_at)}
                      </p>
                    </div>
                    <Badge tone={poll.closed_at ? "neutral" : "brand"}>{poll.closed_at ? "ปิดแล้ว" : "เปิดอยู่"}</Badge>
                  </Link>
                ))}
              </CardContent>
            </Card>
          ) : null}

          {results.events.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>กิจกรรม ({results.events.length})</CardTitle>
              </CardHeader>
              <CardContent className="divide-y divide-line/70 pt-2">
                {results.events.map((event) => (
                  <Link key={event.id} href="/calendar" className="flex items-center gap-3 py-3 transition hover:bg-surface-muted">
                    <span className="flex size-9 items-center justify-center border border-ink/20 bg-brand-soft">
                      <CalendarRange className="size-4 text-ink" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{event.title}</p>
                      <p className="text-[11px] text-muted">
                        {event.class_name ?? "ทั้งสถานศึกษา"} • {formatDateTime(event.starts_at)}
                      </p>
                    </div>
                    <Badge tone="neutral">{event.category}</Badge>
                  </Link>
                ))}
              </CardContent>
            </Card>
          ) : null}

          {results.members.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>สมาชิก ({results.members.length})</CardTitle>
              </CardHeader>
              <CardContent className="divide-y divide-line/70 pt-2">
                {results.members.map((member) => (
                  <Link key={member.id} href={`/members/${member.id}`} className="flex items-center gap-3 py-3 transition hover:bg-surface-muted">
                    <Avatar name={member.full_name} src={member.avatar_url} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{member.full_name}</p>
                      <p className="truncate text-[11px] text-muted">{member.email}</p>
                    </div>
                    <Badge tone={ROLE_META[member.role as UserRole]?.tone ?? "neutral"}>
                      {ROLE_META[member.role as UserRole]?.label ?? member.role}
                    </Badge>
                    <span className="hidden text-[11px] text-muted sm:block">{member.class_name ?? "—"}</span>
                  </Link>
                ))}
              </CardContent>
            </Card>
          ) : null}
        </div>
      )}
    </div>
  );
}
