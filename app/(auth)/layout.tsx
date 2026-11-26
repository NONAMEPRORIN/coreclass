import Link from "next/link";
import type { ReactNode } from "react";
import { CalendarCheck2, GraduationCap, ShieldCheck, Sparkles } from "lucide-react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen bg-canvas">
      <div className="relative hidden w-[46%] flex-col justify-between overflow-hidden p-10 text-white lg:flex xl:w-[48%]">
        <div className="hero-grid absolute inset-0" />
        <div className="absolute -left-24 top-1/3 size-72 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -right-16 bottom-0 size-80 rounded-full bg-violet-400/20 blur-3xl" />

        <div className="relative">
          <Link href="/" className="inline-flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-white/15 text-base font-black backdrop-blur">
              CH
            </span>
            <span>
              <span className="block text-sm font-bold tracking-[0.18em]">CLASSROOM HUB</span>
              <span className="block text-xs text-indigo-100">ระบบจัดการงานและข้อมูลสถานศึกษา</span>
            </span>
          </Link>
        </div>

        <div className="relative max-w-lg">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-indigo-100 ring-1 ring-inset ring-white/20">
            <Sparkles className="size-3.5" /> ระบบจัดการงานและข้อมูลสถานศึกษา
          </span>
          <h1 className="mt-5 text-4xl font-bold leading-[1.25] tracking-tight">
            งาน วิชา ตารางเรียน
            <br />
            รวมไว้ในที่เดียว
          </h1>
          <p className="mt-4 text-sm leading-7 text-indigo-100/90">
            ติดตามงานที่ได้รับมอบหมาย ตรวจสอบกำหนดส่ง และอัปเดตสถานะได้แบบเรียลไทม์
            พร้อมเครื่องมือสำหรับครูและผู้ดูแลระบบในการจัดการข้อมูลสถานศึกษาอย่างเป็นระบบ
          </p>

          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {[
              { icon: CalendarCheck2, title: "ตารางเรียนชัดเจน", desc: "ตรวจสอบคาบเรียนและห้องเรียนได้ทันที" },
              { icon: GraduationCap, title: "ติดตามความคืบหน้า", desc: "เห็นสถานะงานของตนเองแบบละเอียด" },
              { icon: ShieldCheck, title: "สิทธิ์ตามบทบาท", desc: "แยกสิทธิ์ผู้ดูแล ครู และนักเรียน" },
            ].map((item) => (
              <div key={item.title} className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
                <item.icon className="size-5 text-indigo-200" />
                <p className="mt-2.5 text-sm font-semibold">{item.title}</p>
                <p className="mt-1 text-xs leading-5 text-indigo-100/80">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-xs text-indigo-200/80">
          © {new Date().getFullYear() + 543} CLASSROOM HUB · ระบบจัดการงานและข้อมูลสถานศึกษา
        </p>
      </div>

      <div className="flex flex-1 flex-col justify-center px-5 py-10 sm:px-10 lg:px-14">
        <div className="mx-auto w-full max-w-md">
          <Link href="/" className="mb-8 inline-flex items-center gap-3 lg:hidden">
            <span className="flex size-10 items-center justify-center rounded-xl bg-brand text-sm font-black text-white shadow-brand">
              CH
            </span>
            <span className="text-sm font-bold tracking-[0.16em] text-ink">CLASSROOM HUB</span>
          </Link>
          {children}
        </div>
      </div>
    </div>
  );
}
