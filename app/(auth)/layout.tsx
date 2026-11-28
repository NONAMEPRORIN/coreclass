import Link from "next/link";
import type { ReactNode } from "react";
import { CalendarCheck2, GraduationCap, ShieldCheck } from "lucide-react";

const FEATURES = [
  { icon: CalendarCheck2, title: "ตารางเรียนชัดเจน", desc: "ตรวจสอบคาบเรียนและห้องเรียนได้ทันที" },
  { icon: GraduationCap, title: "ติดตามความคืบหน้า", desc: "เห็นสถานะงานของตนเองแบบละเอียด" },
  { icon: ShieldCheck, title: "สิทธิ์ตามบทบาท", desc: "แยกสิทธิ์ผู้ดูแล ครู และนักเรียน" },
];

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen bg-canvas">
      <aside className="relative hidden w-[45%] flex-col justify-between border-r-[3px] border-ink bg-brand p-8 text-ink lg:flex xl:w-[47%] xl:p-10">
        <Link href="/" className="inline-flex items-center gap-3 self-start">
          <span className="flex size-11 items-center justify-center border-[3px] border-ink bg-ink text-sm font-bold text-[#FFF8E8]">
            CH
          </span>
          <span>
            <span className="block text-[13px] font-bold tracking-[0.16em]">CLASSROOM HUB</span>
            <span className="block text-[10.5px] font-medium text-ink/65">ระบบจัดการงานและข้อมูลสถานศึกษา</span>
          </span>
        </Link>

        <div className="max-w-lg">
          <p className="inline-flex border-2 border-ink bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.16em]">
            School workspace
          </p>
          <h1 className="mt-5 text-[42px] font-bold leading-[1.08] tracking-[-0.055em]">
            งาน วิชา ตารางเรียน
            <br />
            รวมไว้ในที่เดียว
          </h1>
          <p className="mt-5 max-w-md text-[13px] leading-6 text-ink/70">
            ติดตามงานที่ได้รับมอบหมาย ตรวจสอบกำหนดส่ง และอัปเดตสถานะได้แบบเรียลไทม์
            พร้อมเครื่องมือสำหรับครูและผู้ดูแลระบบในการจัดการข้อมูลสถานศึกษา
          </p>

          <ul className="mt-8 border-t-2 border-ink">
            {FEATURES.map((item, index) => (
              <li key={item.title} className="flex gap-3 border-b-2 border-ink/25 py-3.5">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center border-2 border-ink bg-white">
                  <item.icon className="size-4" />
                </span>
                <div>
                  <p className="text-[13px] font-bold">
                    <span className="mr-2 text-ink/45">0{index + 1}</span>
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-[11.5px] leading-5 text-ink/65">{item.desc}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-[10.5px] font-medium text-ink/60">
          © {new Date().getFullYear() + 543} CLASSROOM HUB · ระบบจัดการงานและข้อมูลสถานศึกษา
        </p>
      </aside>

      <div className="flex flex-1 flex-col justify-center px-5 py-10 sm:px-10 lg:px-14">
        <div className="mx-auto w-full max-w-[420px]">
          <Link href="/" className="mb-8 inline-flex items-center gap-3 lg:hidden">
            <span className="flex size-10 items-center justify-center border-2 border-ink bg-ink text-sm font-bold text-[#FFF8E8]">
              CH
            </span>
            <span className="text-[12px] font-bold tracking-[0.16em] text-ink">CLASSROOM HUB</span>
          </Link>
          {children}
        </div>
      </div>
    </div>
  );
}
