import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth";
import { getDashboardData } from "@/lib/queries/dashboard";
import { getDashboardAnnouncements } from "@/lib/queries/announcements";
import { StudentDashboardView } from "@/components/dashboard/student-dashboard";
import { TeacherDashboardView } from "@/components/dashboard/teacher-dashboard";
import { AdminDashboardView } from "@/components/dashboard/admin-dashboard";

export const metadata: Metadata = { title: "แดชบอร์ด" };

export default function DashboardPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <DashboardView />
    </Suspense>
  );
}

async function DashboardView() {
  const user = await requireUser();
  const [data, announcements] = await Promise.all([
    getDashboardData(user),
    getDashboardAnnouncements(6),
  ]);

  if (data.role === "student") return <StudentDashboardView data={data} announcements={announcements} />;
  if (data.role === "teacher") return <TeacherDashboardView data={data} announcements={announcements} />;
  return <AdminDashboardView data={data} announcements={announcements} />;
}
