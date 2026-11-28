import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BookOpen, ClipboardList, Search, Users } from "lucide-react";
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
      <PageHeader title="ค้นหา" eyebrow="Search" description="ค้นหางาน วิชา และสมาชิกจากทุกส่วนของระบบ" />

      <div className="border-[3px] border-ink bg-surface p-4 shadow-[2px_2px_0_#111111]">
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
                <Badge tone="neutral">Assignments</Badge>
              </CardHeader>
              <CardContent className="divide-y divide-line/70 pt-2">
                {results.assignments.map((assignment) => {
                  const meta = ASSIGNMENT_STATUS_META[assignment.status];
                  const due = dueMeta(assignment.due_date);
                  return (
                    <Link key={assignment.id} href={`/assignments/${assignment.id}`} className="flex items-center gap-3 py-3 transition hover:bg-surface-muted">
                      <span
                        className="flex size-9 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold"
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
                <Badge tone="neutral">Subjects</Badge>
              </CardHeader>
              <CardContent className="grid gap-2 pt-4 sm:grid-cols-2">
                {results.subjects.map((subject) => (
                  <Link
                    key={subject.id}
                    href={`/subjects/${subject.id}`}
                    className="flex items-center gap-3 border border-line p-3 transition hover:border-ink"
                  >
                    <span
                      className="flex size-9 items-center justify-center rounded-lg text-[10px] font-bold"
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

          {results.members.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>สมาชิก ({results.members.length})</CardTitle>
                <Badge tone="neutral">Members</Badge>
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
