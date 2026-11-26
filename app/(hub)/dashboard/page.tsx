import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth";
import { getDashboardData } from "@/lib/queries/dashboard";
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
  const data = await getDashboardData(user);

  if (data.role === "student") return <StudentDashboardView data={data} user={user} />;
  if (data.role === "teacher") return <TeacherDashboardView data={data} user={user} />;
  return <AdminDashboardView data={data} user={user} />;
}
