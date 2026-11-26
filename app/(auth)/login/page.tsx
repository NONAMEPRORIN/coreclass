import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "เข้าสู่ระบบ" };

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-8 w-52" />
          <Skeleton className="h-4 w-72" />
          <Skeleton className="h-72 w-full" />
        </div>
      }
    >
      <LoginView searchParams={searchParams} />
    </Suspense>
  );
}

async function LoginView({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const nextParam = params.next;
  const next = typeof nextParam === "string" && nextParam.startsWith("/") ? nextParam : "/dashboard";
  const errorParam = params.error;
  const error = typeof errorParam === "string" ? errorParam : undefined;
  return <LoginForm next={next} initialError={error} />;
}
