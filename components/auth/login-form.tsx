"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Eye, EyeOff, Loader2, LockKeyhole, Mail, TriangleAlert } from "lucide-react";
import { signIn } from "@/lib/actions/auth";
import type { ActionResult } from "@/types";

const DEMO_ACCOUNTS = [
  { label: "ผู้ดูแลระบบ", email: "admin@classroomhub.app", password: "Admin@1234" },
  { label: "ครูผู้สอน", email: "teacher@classroomhub.app", password: "Teacher@1234" },
  { label: "นักเรียน", email: "student1@classroomhub.app", password: "Student@1234" },
];

export function LoginForm({ next, initialError }: { next: string; initialError?: string }) {
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(signIn, null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="animate-fade-up">
      <h2 className="text-2xl font-bold tracking-tight text-ink">ยินดีต้อนรับกลับมา</h2>
      <p className="mt-1.5 text-sm text-muted">เข้าสู่ระบบเพื่อดูงานและความคืบหน้าของคุณ</p>

      {initialError === "inactive" ? (
        <div className="mt-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          บัญชีนี้ถูกปิดการใช้งาน กรุณาติดต่อผู้ดูแลระบบ
        </div>
      ) : null}

      {state && !state.ok ? (
        <div className="mt-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          {state.message}
        </div>
      ) : null}

      <form action={formAction} className="mt-6 space-y-4">
        <input type="hidden" name="next" value={next} />
        <div className="space-y-1.5">
          <label htmlFor="email" className="text-[13px] font-semibold text-ink-soft">
            อีเมล
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@school.ac.th"
              className="h-11 w-full rounded-xl border border-line bg-white pl-10 pr-3 text-sm shadow-sm outline-none transition placeholder:text-muted/70 focus:border-brand focus:ring-4 focus:ring-brand/10"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="password" className="text-[13px] font-semibold text-ink-soft">
            รหัสผ่าน
          </label>
          <div className="relative">
            <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
              className="h-11 w-full rounded-xl border border-line bg-white pl-10 pr-10 text-sm shadow-sm outline-none transition placeholder:text-muted/70 focus:border-brand focus:ring-4 focus:ring-brand/10"
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-muted transition hover:bg-canvas hover:text-ink"
              aria-label={showPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={pending}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand text-sm font-semibold text-white shadow-brand transition hover:bg-brand-dark disabled:opacity-60"
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : null}
          {pending ? "กำลังเข้าสู่ระบบ…" : "เข้าสู่ระบบ"}
        </button>
      </form>

      <div className="mt-6 rounded-2xl border border-line bg-white p-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">บัญชีทดลองใช้งาน</p>
        <div className="mt-2.5 grid gap-1.5">
          {DEMO_ACCOUNTS.map((account) => (
            <button
              key={account.email}
              type="button"
              onClick={() => {
                setEmail(account.email);
                setPassword(account.password);
              }}
              className="flex items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition hover:bg-canvas"
            >
              <span className="font-semibold text-ink-soft">{account.label}</span>
              <span className="text-muted">{account.email}</span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-muted">คลิกเพื่อกรอกข้อมูลอัตโนมัติ (รหัสผ่านแสดงในเอกสาร README)</p>
      </div>

      <p className="mt-6 text-center text-sm text-muted">
        ยังไม่มีบัญชี?{" "}
        <Link href="/register" className="font-semibold text-brand hover:underline">
          สมัครสมาชิก
        </Link>
      </p>
    </div>
  );
}
