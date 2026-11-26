# CLASSROOM HUB

ระบบจัดการงานและข้อมูลสถานศึกษา (Education Management System) แบบหลายบทบาท
สร้างด้วย **Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS 4 + Supabase**
ข้อมูลทั้งหมดอ่าน/เขียนจากฐานข้อมูลจริง (PostgreSQL + Row Level Security) ไม่มี mock data
ในเส้นทางการใช้งานหลัก

---

## 1. คุณสมบัติหลัก

| โมดูล | รายละเอียด |
| --- | --- |
| Authentication | เข้าสู่ระบบ / สมัครสมาชิกด้วยอีเมลและรหัสผ่าน (Supabase Auth + SSR cookies) พร้อม proxy ต่ออายุเซสชัน |
| แดชบอร์ด | แยกตามบทบาท (นักเรียน / ครู / ผู้ดูแลระบบ) ใช้ข้อมูลจริง: งานค้าง กำหนดส่ง ตารางเรียนวันนี้ ความคืบหน้า กิจกรรมล่าสุด |
| งานที่ได้รับมอบหมาย | CRUD ครบ + เปลี่ยนสถานะ (ยังไม่เริ่ม / กำลังทำ / เสร็จแล้ว) บันทึกลง `assignment_progress` ทันที + ค้นหา/กรอง/แบ่งหน้า + ความคืบหน้ารายบุคคลสำหรับครู |
| รายวิชา | CRUD วิชา ผูกห้องเรียนและครูผู้สอน สีประจำวิชา หน้ารายละเอียดพร้อมงานและคาบเรียน |
| ตารางเรียน | ตารางรายสัปดาห์ (จันทร์–อาทิตย์) เพิ่ม/แก้ไข/ลบคาบเรียน พร้อมตรวจการซ้อนทับ 3 ระดับ (ห้องเรียน / ครู / ห้องทางกายภาพ) ทั้งในแอปและ trigger ของฐานข้อมูล |
| ห้องเรียน | CRUD ห้องเรียน ครูประจำชั้น จำนวนสมาชิก/วิชา/งาน หน้ารายละเอียดรายชื่อสมาชิก |
| สมาชิก (Admin) | ค้นหา/กรองตามบทบาท ห้องเรียน สถานะ, แก้ไขบทบาท/ห้อง/สถานะ, เปิด-ปิดบัญชี, สร้างบัญชีใหม่ผ่าน Edge Function, ลบบัญชี, หน้ารายละเอียดความคืบหน้า |
| โปรไฟล์ | แก้ชื่อ/รูปโปรไฟล์ เปลี่ยนรหัสผ่าน (ตรวจรหัสเดิม) ออกจากระบบ |
| การแจ้งเตือน | งานใหม่ งานถูกแก้ไข งานใกล้ครบกำหนด (สร้างอัตโนมัติแบบ idempotent) ตารางเรียนเปลี่ยนแปลง ประกาศ แจ้งเตือนบัญชี + อ่าน/อ่านทั้งหมด/ลบ |
| ค้นหา | ค้นหางาน วิชา และสมาชิก (ขอบเขตตามสิทธิ์) |
| ผู้ดูแลระบบ | ศูนย์ควบคุมภาพรวมทั้งสถานศึกษา, ภาพรวมห้องเรียน, กิจกรรมล่าสุด, ส่งประกาศ, บันทึกกิจกรรมพร้อมตัวกรอง |

---

## 2. บัญชีทดลองใช้งาน

| บทบาท | อีเมล | รหัสผ่าน |
| --- | --- | --- |
| ผู้ดูแลระบบ | `admin@classroomhub.app` | `Admin@1234` |
| ครูผู้สอน (ครูประจำชั้น ม.1/1, ม.1/2) | `teacher@classroomhub.app` | `Teacher@1234` |
| ครูผู้สอน (ครูประจำชั้น ม.2/1) | `teacher2@classroomhub.app` | `Teacher@1234` |
| นักเรียน (ม.1/1) | `student1@classroomhub.app` | `Student@1234` |
| นักเรียน (ม.1/2, ม.2/1) | `student5@classroomhub.app` … `student8@classroomhub.app` | `Student@1234` |

หน้าล็อกอินมีปุ่มกรอกบัญชีทดลองอัตโนมัติ (ผู้ดูแลระบบ / ครู / นักเรียน)
ข้อมูลตัวอย่าง: 3 ห้องเรียน, 8 วิชา, 8 งาน, 20 คาบเรียน, 11 บัญชี, การแจ้งเตือน และบันทึกกิจกรรม

---

## 3. การติดตั้งและรัน

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
npm start          # production server
npm run lint       # ESLint (flat config)
npm run typecheck  # next typegen + tsc --noEmit
```

> ใช้ VS Code: โฟลเดอร์ `.vscode/` มี settings ปิดคำเตือน `Unknown at rule` ของ CSS
> (เพราะ Tailwind v4 ใช้ `@theme` / `@utility`) และตั้งค่า ESLint flat config ให้อัตโนมัติ
> จึงไม่มีปัญหาค้างในแท็บ Problems

สร้างไฟล์ `.env.local` (ดูตัวอย่างใน `example.env`):

```env
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-or-publishable-key>
NEXT_PUBLIC_APP_TIMEZONE=Asia/Bangkok
```

> โปรเจกต์นี้เชื่อมกับ Supabase project ที่มีสคีมาและข้อมูลตัวอย่างพร้อมใช้งานแล้ว
> (ตาราง, RLS, ฟังก์ชัน, trigger และ Edge Functions ถูกติดตั้งบนโปรเจกต์นั้น)
>
> migration ที่ใช้: `classroom_hub_core_schema`, `classroom_hub_seed_users_and_data`,
> `fix_profile_guard_service_context`, `grant_service_role_privileges`, `allow_teacher_directory_visibility`
> พร้อม Edge Functions `admin-create-member` และ `admin-delete-member`

### การ deploy ขึ้น Vercel (production)

ลิงก์ใช้งานจริง: **https://classroom-hub-delta.vercel.app**

- โปรเจกต์ Vercel: `rinzone/classroom-hub` (ตั้งค่า env ครบ 3 ตัวสำหรับ Production + Preview แล้ว)
- `vercel.json` กำหนด `buildCommand: "next build"` เพื่อ override build command เดิมที่ค้างมาจากเทมเพลต v0
  (`node .v0/inject-built-with-v0.mjs && next build`) ซึ่งทำให้ build บน Vercel ล้มเหลว
- deploy ซ้ำ: `npm run deploy` หรือ `npx vercel@latest deploy --prod`
- ทุกครั้งที่เปลี่ยนโดเมน ต้องอัปเดต **Supabase → Authentication → URL Configuration**
  (Site URL + Redirect URLs) ให้ชี้โดเมน Vercel ใหม่

---


## 4. โครงสร้างโปรเจกต์

```
app/
├─ (auth)/                     # layout แบบ split-screen + login / register
├─ (hub)/                      # พื้นที่หลังเข้าสู่ระบบ (sidebar + topbar)
│  ├─ dashboard/               # แดชบอร์ด 3 บทบาท
│  ├─ assignments/[id]/        # รายการ + รายละเอียดงาน
│  ├─ subjects/[id]/           # รายวิชา + รายละเอียด
│  ├─ timetable/               # ตารางเรียนรายสัปดาห์
│  ├─ classes/[id]/            # ห้องเรียน + สมาชิก
│  ├─ members/[id]/            # สมาชิก (admin/teacher)
│  ├─ admin/activity/          # บันทึกกิจกรรม
│  ├─ admin/ranks/             # Role & Rank Management (หัวข้อ 8)
│  ├─ treasury/                # กองทุนห้องเรียน (ดูหัวข้อ 7)
│  │  ├─ fees/                 # บอร์ดการชำระเงินรายสัปดาห์ของนักเรียน
│  │  ├─ collections/          # แดชบอร์ดเก็บเงิน + export CSV
│  │  ├─ expenses/[id]/        # คำขอเบิก + โหวต + ยืนยันจ่ายจริง
│  │  ├─ rates/ officers/ ledger/ reconcile/
│  ├─ notifications/ profile/ search/
├─ auth/signout/route.ts       # ออกจากระบบ (GET)
├─ error.tsx  not-found.tsx
components/
├─ ui/                         # design system (button, card, modal, toast, filters, …)
├─ layout/                     # app shell + sidebar + nav ตามบทบาท
├─ assignments|subjects|timetable|classes|members|dashboard|profile|admin/
├─ treasury/                   # action-form, ฟอร์มกองทุน, badge สถานะ, ตารางเก็บเงิน, การ์ดความโปร่งใส
├─ ranks/                      # ฟอร์มแต่งตั้ง/ถอดถอน/เปลี่ยนตัว/จัดการประเภทตำแหน่ง
lib/
├─ supabase/                   # browser / server / proxy clients (@supabase/ssr)
├─ auth.ts                     # Data Access Layer: getCurrentUser / requireUser / requireRole
├─ permissions.ts              # กติกาสิทธิ์ฝั่งเซิร์ฟเวอร์
├─ validation.ts  utils.ts
├─ queries/                    # ชั้นอ่านข้อมูล (RLS-scoped)
└─ actions/                    # Server Actions (validation + permission + revalidate)
types/                         # โดเมนไทป์ทั้งหมด
proxy.ts                       # ต่ออายุเซสชัน + redirect ผู้ที่ยังไม่ล็อกอิน
```

---

## 5. บทบาทและสิทธิ์ (บังคับใช้ที่ฐานข้อมูล)

| การทำงาน | Admin | Teacher | Student |
| --- | --- | --- | --- |
| ดูแดชบอร์ดของตน | ✅ | ✅ | ✅ |
| ดูงาน | ทั้งหมด | เฉพาะห้อง/วิชาที่ดูแล | เฉพาะห้องของตน |
| สร้าง/แก้ไข/ลบงาน | ✅ | ✅ (วิชาที่ตนสอน) | ❌ |
| เปลี่ยนสถานะงาน | ✅ (ทุกคน) | ดูความคืบหน้า | ✅ ของตนเองเท่านั้น |
| จัดการวิชา | ✅ | ✅ (วิชาของตน) | ❌ |
| จัดการตารางเรียน | ✅ | ✅ (คาบของตน) | ❌ |
| จัดการห้องเรียน | ✅ | ดู | ดูห้องของตน |
| จัดการสมาชิก | ✅ | ดูเฉพาะห้องที่ดูแล | ❌ |
| ประกาศ / บันทึกกิจกรรม | ✅ | ❌ | ❌ |
| จัดการตำแหน่ง (Role & Rank Management) | ✅ ทุกห้อง | ✅ เฉพาะห้องที่ตนเป็นครูที่ปรึกษา | ✅ เฉพาะหัวหน้าห้อง (แต่งตั้งระดับ 4 ขึ้นไป) |
| เปลี่ยน System Role ของสมาชิก | ✅ เท่านั้น (ห้ามเปลี่ยนบัญชีตนเอง) | ❌ | ❌ |
| แต่งตั้ง/ถอดถอนตำแหน่ง | ระดับ 3 ขึ้นไป | ระดับ 3 ขึ้นไป (ห้องตน) | ระดับ 4 ขึ้นไป (ห้องตน) |
| ดูภาพรวม/บัญชี/คำขอเบิกของห้อง | ✅ | ✅ (ห้องที่ดูแล) | ✅ (ห้องของตน) |
| บอร์ดการชำระเงินรายสัปดาห์ | ✅ (ทุกคน) | ✅ (ห้องที่ดูแล) | ✅ เฉพาะของตนเอง |
| บันทึกการรับเงิน / เก็บเงิน / ยืนยันจ่ายจริง / กระทบยอด | ❌ (ไม่ใช่เหรัญญิกอัตโนมัติ) | ❌ (ไม่ใช่เหรัญญิกอัตโนมัติ) | เฉพาะผู้ดำรงตำแหน่ง Treasurer |
| สร้างคำขอเบิก / ลงคะแนนผู้ดูแล | ❌ | ❌ | เฉพาะผู้ดำรงตำแหน่ง Treasurer |
| ยกเว้น/ปรับยอด/กลับรายการบัญชี | ❌ | ❌ | เฉพาะผู้ดำรงตำแหน่ง Treasurer |
| โหวตนักเรียน (รายจ่าย > 500) | — | — | ✅ ตาม snapshot ผู้มีสิทธิ์ |
| แก้ไขโปรไฟล์ / รหัสผ่าน | ✅ | ✅ | ✅ |

การบังคับใช้มี 3 ชั้น: UI (ซ่อนเมนู/ปุ่ม) → Server Actions (`requireUser` / `requireRole` + ตรวจเจ้าของข้อมูล) → PostgreSQL RLS + trigger
ดังนั้นการยิงคำขอตรงไปยัง API ก็ยังถูกบล็อก (ทดสอบแล้ว)

---

## 6. โครงสร้างฐานข้อมูล (public schema)

| ตาราง | หน้าที่ |
| --- | --- |
| `profiles` | โปรไฟล์ผู้ใช้ ผูก `auth.users` (role: admin/teacher/student, status, class_id) |
| `classes` | ห้องเรียน + ครูประจำชั้น |
| `subjects` | วิชา (code ไม่ซ้ำ, สี, ครู, ห้อง) |
| `assignments` | งานที่มอบหมาย (วิชา, ห้อง, ผู้สร้าง, กำหนดส่ง) |
| `assignment_progress` | สถานะงานรายบุคคล (PK: assignment_id + user_id, completed_at) |
| `timetable_entries` | คาบเรียน (วัน, เวลาเริ่ม/สิ้นสุด, ห้อง, ครู) |
| `notifications` | การแจ้งเตือน + `dedupe_key` กันซ้ำ |
| `activity_logs` | บันทึกกิจกรรมทั้งหมด |
| `treasury_settings` | ยอดยกมา อัตราเริ่มต้น นโยบายจ่ายบางส่วน ต่อห้องเรียน |
| `special_rank_definitions` | ประเภทตำแหน่งพิเศษ (code, ชื่อ, Rank Level, จำนวนสูงสุด, เปิด/ปิด, system flag) |
| `special_rank_assignments` | ประวัติการดำรงตำแหน่ง (ผู้ได้รับ, ผู้แต่งตั้ง, เหตุผล, วันที่มีผล, ผู้ถอดถอน, เหตุผลสิ้นสุด) |
| `special_rank_current` (view) | ตำแหน่งที่ยังมีผล ณ วันนี้ + ชื่อตำแหน่ง (กรองด้วย `can_access_class`) |
| `system_role_changes` | ประวัติเปลี่ยน System Role (ผู้ดำเนินการ ผู้ถูกเปลี่ยน บทบาทเดิม→ใหม่ เหตุผล เวลา) — append-only |
| `treasury_reconciliation_public` (view) | สรุปการกระทบยอดที่เปิดเผยให้นักเรียนเห็น (ไม่มีบันทึกภายใน) |
| `treasury_officers` / `treasury_officer_requests` | วาระผู้ดูแลการเงิน (≤3, มีวันที่มีผล) + คำขอเปลี่ยนตัวที่ต้องอนุมัติ |
| `treasury_fee_rate_proposals` / `_votes` / `treasury_fee_rates` | ข้อเสนออัตราค่าใช้จ่าย + คะแนน 2/3 + ประวัติอัตราที่มีผล |
| `treasury_fee_weeks` / `_charges` / `_payments` / `_allocations` / `_adjustments` | รอบสัปดาห์ ภาระรายคน การรับเงินจริง การจัดสรรรายสัปดาห์ และประวัติปรับยอด |
| `treasury_expense_requests` | คำขอเบิก: สถานะ, snapshot ผู้มีสิทธิ์, ตัวนับคะแนน, กำหนดเวลา |
| `treasury_expense_treasurer_votes` / `_student_votes` / `_eligible_voters` | คะแนนผู้ดูแล, คะแนนนักเรียน (อ่านได้เฉพาะของตน), ผู้มีสิทธิ์ ณ เปิดโหวต |
| `treasury_expense_payments` | ยืนยันการจ่ายจริง (จำนวน/วันที่/ผู้ทำ/หลักฐาน) — 1 ครั้งต่อคำขอ |
| `treasury_ledger_entries` | INCOME / EXPENSE / ADJUSTMENT / REVERSAL (ลบ/แก้ไม่ได้) |
| `treasury_reconciliations` | ตรวจนับเงินสดเทียบยอดระบบ + ส่วนต่าง + การแก้ไข |

องค์ประกอบความปลอดภัย/ความถูกต้อง:

- **RLS เปิดทุกตาราง** พร้อม policy แยก select/insert/update/delete
- ฟังก์ชันช่วยเหลือ `security definer`: `is_admin()`, `is_staff()`, `my_class_id()`, `can_access_class()`, `teacher_can_notify()`
- Trigger `guard_profile_update` ป้องกันการยกระดับสิทธิ์/ย้ายห้องโดยไม่ใช่ admin
- Trigger `validate_timetable_entry` กันการซ้อนทับของห้องเรียน/ครู/ห้องกายภาพ
- Trigger `handle_new_user` สร้างโปรไฟล์อัตโนมัติ (ผู้ใช้คนแรกของระบบเป็น admin)
- ฟังก์ชัน `sync_due_soon_notifications()` สร้างแจ้งเตือนงานใกล้ครบกำหนดแบบ idempotent (เฉพาะของผู้เรียก)
- Index trigram (`pg_trgm`) สำหรับค้นหาชื่องาน/วิชา/สมาชิก

### Edge Functions (Deno, ตรวจสิทธิ์ admin ภายในฟังก์ชัน)

- `admin-create-member` — สร้างบัญชีด้วย service role + กำหนดบทบาท/ห้องเรียน
- `admin-delete-member` — ลบบัญชี (cascade ข้อมูลที่เกี่ยวข้อง)

---

## 7. ระบบการเงินห้องเรียน (CLASS TREASURY)

ระบบกองทุนห้องเรียนถูกออกแบบแบบ **DB-first**: กฎทุกข้อถูกบังคับที่ PostgreSQL (RLS + trigger + ฟังก์ชัน `security definer`) ไม่ใช่แค่ที่ UI
ตารางทั้งหมดขึ้นต้นด้วย `treasury_` และ **ไม่อนุญาตให้ client เขียนตรง** — ต้องเรียก RPC เท่านั้น (`grant select` อย่างเดียว)

### เส้นทางในแอป

| เส้นทาง | ใครเห็น | หน้าที่ |
| --- | --- | --- |
| `/treasury` | ทุกบทบาท | ภาพรวมกองทุน + การ์ดความโปร่งใส (กระทบยอด/โหวตที่เปิด/รายรับ–รายจ่ายรายเดือน) + ผู้ดูแล 3 ที่นั่ง |
| `/treasury/fees` | นักเรียน (ของตนเอง) / ครู (เลือกดูรายคน) | บอร์ดการชำระรายสัปดาห์ + สรุปยอด |
| `/treasury/collections` | เฉพาะผู้ดำรงตำแหน่ง Treasurer | แดชบอร์ดเก็บเงิน เลือกสัปดาห์ บันทึกรับเงินหลายสัปดาห์ + export CSV |
| `/treasury/expenses`, `/treasury/expenses/[id]` | ทุกบทบาท | คำขอเบิก คะแนน 2/3 หรือ 3/3 + โหวตนักเรียน + ยืนยันจ่ายจริง |
| `/treasury/rates` | ทุกบทบาท (เสนอ/โหวตเฉพาะ Treasurer) | เปลี่ยนอัตราค่าใช้จ่าย 2/3 พร้อมวันที่มีผล |
| `/treasury/officers` | ทุกบทบาท (อ่านอย่างเดียว) | ประวัติวาระผู้ดูแล — การแต่งตั้ง/ถอดถอนทำที่ `/admin/ranks` |
| `/treasury/ledger` | ทุกบทบาท (รายละเอียดเต็มเฉพาะ Treasurer) | บัญชี + รายงานรายเดือน + กลับรายการ |
| `/treasury/reconcile` | เฉพาะผู้ดำรงตำแหน่ง Treasurer | กระทบยอดเงินสด + แจ้งเตือนรายการเบิกที่เกี่ยวข้อง |
| `/admin/ranks` | Admin / Teacher (ห้องที่ปรึกษา) / Head | Role & Rank Management: เปลี่ยน System Role (Admin), สมาชิก ตำแหน่ง แต่งตั้ง ถอดถอน เปลี่ยนตัว ประวัติ (หัวข้อ 8) |

### กฎที่บังคับใช้และตำแหน่งที่บังคับ

| ข้อ | กฎ | กลไก |
| --- | --- | --- |
| C1 | เหรัญญิก ≤ 3 คน ไม่มีลำดับชั้น ห้ามแต่งตั้งตัวเอง เก็บวันที่มีผลและประวัติ | แต่งตั้งผ่าน `/admin/ranks` → RPC `special_rank_appoint` (ตรวจ Rank Hierarchy) → trigger `treasury_guard_officer_term` + partial unique index (กันคนที่ 4 ที่ระดับ DB) |
| C2 | ≤500 บาท อนุมัติ 2/3 · >500 บาท 3/3 + นักเรียน >50% ของสมาชิกที่มีสิทธิ์ | RPC `treasury_vote_expense_treasurer` / `treasury_vote_expense_student` นับจากตารางคะแนน + `membership_snapshot` + `treasury_expense_eligible_voters` |
| C2 | ลงคะแนนได้คนละครั้ง บันทึกเวลา/ผล · ผลรายบุคคลเป็นความลับ | unique(request_id, voter_id), RLS ของ `treasury_expense_student_votes` = `voter_id = auth.uid()` |
| C2 | หมดเวลาไม่ถึงเกณฑ์ → ปฏิเสธ | `treasury_settle_expense` (ตรวจ `treasurer_deadline` / `student_vote_deadline`) |
| C3 | อนุมัติ ≠ จ่ายเงิน ต้องยืนยันแยกพร้อมหลักฐาน | `treasury_confirm_expense_payment` (ต้อง status = approved) → สร้าง ledger EXPENSE |
| C4 | 10 บาท/คน/สัปดาห์, ภาระรายคน, จ่ายหลายสัปดาห์, บางส่วนได้ตามนโยบาย, กันบันทึกซ้ำ | `treasury_ensure_weeks` + `treasury_record_fee_payment` (dedupe_key unique, ตรวจ `allow_partial_payment`) |
| C4 | นักเรียนห้ามยืนยันการชำระเงินของตนเอง | constraint `received_by <> student_id` + ตรวจใน RPC |
| C5 | นักเรียนเห็นเฉพาะของตน · PAID ต้องมาจาก allocation จริง · WAIVED มีผู้อนุมัติ · OVERDUE จากวันครบกำหนด | RLS charges/payments + ฟังก์ชัน `treasury_student_board` + สถานะคำนวณจาก due_on |
| C6 | ค้นหา/กรอง/เก็บเงิน/ประวัติ/แก้ไขผ่าน audit/export ตามสิทธิ์ | `treasury_collection_board`, RPC waive/adjust (Treasurer เท่านั้น) + `/treasury/collections/export` (ตรวจสิทธิ์ซ้ำ) |
| C7 | เสนอราคาใหม่ + เหตุผล + วันที่มีผล, 2/3, ไม่ย้อนหลัง, เก็บประวัติ | `treasury_propose_fee_rate` / `treasury_vote_fee_rate` + unique(class_id, effective_from) |
| C8 | Opening + Income − Expense ± Adjustments, ห้ามลบ/แก้รายการที่ post | `treasury_balance`, trigger `treasury_guard_ledger_update`, `treasury_reverse_ledger_entry` (REVERSAL + รายการทดแทน) |
| C9 | โปร่งใส: ยอดคงเหลือ รายรับ/รายจ่าย วัตถุประสงค์ ผลรวมโหวต อัตราเก็บเงิน รายงานรายเดือน | `treasury_class_summary`, view `treasury_ledger_public` (ไม่มีหลักฐาน/ผู้บันทึก) + หน้ารายงานรายเดือน |
| C10 | กระทบยอดเงินสด + แจ้งเตือนรายการเบิกที่อาจเกี่ยวข้อง (นักเรียนเห็นได้) | `treasury_record_reconciliation` (Treasurer) + view `treasury_reconciliation_public` + `treasury_expense_alerts` (ตรวจ `can_access_class`; วันเดียวกัน/ผู้ขอเดิม/วัตถุประสงค์ใกล้เคียงด้วย pg_trgm/จำนวนใกล้เคียง) |
| C10 | ผลการตรวจสอบที่เปิดเผยได้ | การ์ด "ความโปร่งใส: การกระทบยอดเงินสด" บน `/treasury` แสดงยอดระบบ/เงินสด/ส่วนต่าง/สถานะ/บันทึกที่เปิดเผย + รายการที่ควรตรวจสอบ โดยไม่เปิดเผยบันทึกภายใน |

> หมายเหตุ: `treasury_expense_alerts` เป็นเพียงสัญญาณให้ตรวจสอบ ไม่ได้สรุปว่าทุจริต และการอนุมัติไม่ถือเป็นการจ่ายเงิน

### ตัวอย่างการทดสอบด้วย SQL (จำลองสิทธิ์จริง)

```sql
begin;
select set_config('request.jwt.claims',
  json_build_object('sub', (select id from public.profiles where email = 'student4@classroomhub.app'),
                    'role', 'authenticated', 'aud', 'authenticated')::text, true);
set local role authenticated;
-- เห็นเฉพาะภาระการชำระเงินของตนเอง
select count(*) from public.treasury_fee_charges where student_id = auth.uid();
select count(*) from public.treasury_fee_charges where student_id <> auth.uid(); -- 0
rollback;
```

ผลทดสอบจริงของโปรเจกต์นี้: นักเรียนที่ไม่ใช่ผู้ดูแลเห็นค่าบริการของตนเอง 6/6 สัปดาห์ แต่เห็นของเพื่อน 0 แถว, เขียนตารางตรง ๆ ได้ 403,
เรียก RPC รับเงินถูกปฏิเสธด้วยข้อความ "เฉพาะผู้ดูแลการเงินเท่านั้นที่บันทึกการรับเงินได้", แต่งตั้งผู้ดูแลคนที่ 4 ถูกปฏิเสธ,
โหวต 2/4 ยังไม่ผ่าน (ต้อง >50%) และ 3/4 ผ่าน, ยืนยันจ่ายเงินก่อนอนุมัติถูกปฏิเสธ

### ข้อมูลตัวอย่าง

ห้อง ม.1/1 มีผู้ดูแล 3 คน (กิตติภพ, ปุณยวีร์, ธัญญารัตน์), 6 รอบสัปดาห์, การชำระจริงบางส่วน, คำขอเบิก 4 สถานะ
(จ่ายแล้ว/รอโหวตนักเรียน/รอผู้ดูแล/ถูกปฏิเสธ), ประวัติอัตรา 10 → 15 บาท และข้อเสนอ 20 บาทที่รอลงคะแนน, พร้อมผลกระทบยอดที่พบเงินขาด 15 บาท

---

## 8. ตำแหน่งและลำดับอำนาจ (ROLE & RANK MANAGEMENT)

แยก **System Role** (`profiles.role` = admin / teacher / student) ออกจาก **Special Rank** อย่างชัดเจน
การแต่งตั้งตำแหน่ง **ไม่แก้ `profiles.role`** และการเป็น Admin/Teacher/Head **ไม่ได้ทำให้เป็นเหรัญญิกอัตโนมัติ**

### ลำดับอำนาจ (เลขน้อย = สูงกว่า)

| Rank Level | ตำแหน่ง | ประเภท | จำนวนสูงสุด |
| --- | --- | --- | --- |
| 1 | Admin | System Role | — |
| 2 | Teacher (ครูที่ปรึกษาของห้องนั้น) | System Role | — |
| 3 | Head (หัวหน้าห้อง) | Special Rank | 1 |
| 4 | Treasurer (เหรัญญิก) | Special Rank | 3 |
| 5+ | Special Rank อื่น ๆ | Special Rank | กำหนดได้ |

### กฎที่บังคับที่ฐานข้อมูล

| กฎ | กลไก |
| --- | --- |
| ผู้แต่งตั้งต้องมีอำนาจสูงกว่าตำแหน่งเป้าหมาย (`target_level > actor_level`) | `special_rank_appoint` เทียบจาก `rank_level_of()` |
| ห้ามแต่งตั้งตัวเอง | ตรวจ `p_user = auth.uid()` |
| แต่งตั้งได้เฉพาะนักเรียนที่ใช้งานอยู่ในห้องเดียวกัน และไม่เปลี่ยน System Role | ตรวจ `profiles.role = 'student'`, `class_id`, `status` |
| กันตำแหน่งซ้ำ / เกินจำนวน | partial unique index `(class_id, user_id, rank_id) where ended_at is null` + ตรวจ `max_holders` |
| Treasurer ≤ 3 คน | `special_rank_appoint` → `treasury_officers` → trigger `treasury_guard_officer_term` (บังคับซ้ำที่ระดับ DB) |
| ถอดถอนต้องมีอำนาจสูงกว่า และห้ามถอดของตนเอง | `special_rank_revoke` |
| ตำแหน่งระบบแก้ Rank Level/จำนวนไม่ได้ | `special_rank_upsert` (Head = 3/1, Treasurer = 4/3 ล็อก) |
| ห้ามลบตำแหน่งที่มีประวัติ | ไม่มี RPC ลบ; ใช้ `is_active = false` และปฏิเสธถ้ายังมีผู้ดำรงตำแหน่ง |
| Client เขียนตารางตรงไม่ได้ | `revoke all` + `grant select` เฉพาะ `authenticated`; RLS select ตาม `can_access_class` |
| เก็บประวัติทุกครั้ง | `special_rank_assignments` (ผู้ได้รับ/ผู้แต่งตั้ง/เหตุผล/วันที่มีผล/ผู้ถอดถอน/เหตุผลสิ้นสุด) + `activity_logs` |

### System Role Management (Admin เท่านั้น)

การเปลี่ยนบทบาทหลัก **ไม่ใช่การแต่งตั้งยศ** และไม่แตะ `special_rank_assignments` เลย

| กฎ | กลไก |
| --- | --- |
| เปลี่ยน System Role ได้เฉพาะ Admin | RPC `admin_set_system_role` (ตรวจ `is_admin()`) + trigger `guard_system_role_change` |
| Admin ห้ามเปลี่ยนบทบาทของบัญชีตนเอง | RPC ตรวจ `p_user = auth.uid()` เพื่อกันการล็อกตัวเองออกโดยไม่ตั้งใจ |
| ต้องมี Admin ที่ใช้งานอยู่อย่างน้อย 1 คนเสมอ | trigger นับ Admin ที่เหลือ (ยกเว้นเป้าหมาย) และบล็อกทั้งการลด Role และการปิดใช้งานบัญชี Admin คนสุดท้าย |
| Teacher/Student เปลี่ยน Role หรือสถานะเองไม่ได้ | RLS `profiles_update` + trigger `guard_profile_update` + RPC ที่ตรวจสิทธิ์ซ้ำ |
| การเปลี่ยนต้องมีเหตุผลและเก็บประวัติ | `system_role_changes` (actor, target, old→new, reason, created_at) แบบ append-only และ `activity_logs` |
| RLS ของประวัติ | Admin เห็นทั้งหมด · ผู้ใช้อ่านได้เฉพาะประวัติของตนเอง · ไม่มี policy insert/update/delete สำหรับ client |
| การเปลี่ยน Role ไม่เปลี่ยน Special Rank | RPC อัปเดตเฉพาะ `profiles.role`; สิทธิ์การเงินยังอิงตำแหน่ง TREASURER ที่ยังมีผล |

### หน้า `/admin/ranks`

- **สมาชิกและตำแหน่งปัจจุบัน** — ค้นหา แสดง System Role คู่กับ Special Rank สถานะบัญชี วันที่เข้าร่วม
- **จัดการ System Role (Admin)** — ปุ่มต่อสมาชิก เปิด modal เลือกบทบาทใหม่ + เหตุผล (ปิดปุ่มสำหรับบัญชีตนเองและ Admin คนสุดท้าย)
- **ผู้ดูแลระบบและครู** — รวมบุคลากรนอกห้องเรียน เพื่อแต่งตั้ง Admin คนใหม่/ปรับบทบาทครูได้จากหน้าเดียว
- **ประวัติการเปลี่ยน System Role** — แสดงผู้ดำเนินการ ผู้ถูกเปลี่ยน บทบาทเดิม→ใหม่ เหตุผล และวันเวลา (Admin เท่านั้น)
- **แต่งตั้งตำแหน่ง** — เลือกได้เฉพาะตำแหน่งที่ Rank Level ต่ำกว่าผู้ใช้ (กรองจาก `rank_level_of`) พร้อมเหตุผลและวันที่มีผล
- **ถอดถอน / เปลี่ยนผู้ดำรงตำแหน่ง** — แสดงเฉพาะตำแหน่งที่ผู้ใช้มีอำนาจเหนือกว่า และเก็บประวัติเดิม
- **ประเภทตำแหน่งพิเศษ** — Admin เพิ่ม/แก้ชื่อ/คำอธิบาย/Level (≥ 4)/จำนวนสูงสุด/เปิด-ปิด
- **ประวัติการแต่งตั้งและถอดถอน** — ตารางเดียวทั้งประวัติและตำแหน่งที่ยังมีผล

### การเชื่อมกับกองทุน

- ตำแหน่ง `TREASURER` ถูก sync สองทางกับ `treasury_officers` ด้วย trigger `treasury_officers_sync_rank`
  (ข้อมูลเดิมถูก backfill เข้า `special_rank_assignments` แล้ว) จึงไม่ต้องมีตารางซ้ำและสิทธิ์การเงินเดิมยังทำงาน
- `treasury_is_officer()` / `treasury_active_officer_count()` ใช้ `effective_to` แบบ **ไม่รวมวันสิ้นสุด** → ถอดถอนแล้วหมดสิทธิ์ทันที
- งานปฏิบัติการเงินทุกตัว (รับเงิน/สร้างคำขอ/ยืนยันจ่าย/กระทบยอด/ปรับ/กลับรายการ) ตรวจ `treasury_is_officer` เท่านั้น
  ครูที่ปรึกษาและผู้ดูแลระบบยังอ่านข้อมูลเพื่อกำกับดูแลได้ แต่เรียก RPC เงินจะถูกปฏิเสธ
- `/treasury/officers` เหลือไว้เป็นประวัติอ่านอย่างเดียว และชี้ไปหน้าจัดการตำแหน่ง

---

## 9. การตรวจสอบที่ทำแล้ว (Production build)

- `npm run build` ผ่าน (TypeScript + Turbopack)
- `npm run lint` ผ่าน (ไม่มี error/warning)
- เรนเดอร์หน้าได้ 200 ทุกเส้นทางสำหรับทั้ง 3 บทบาท และบันทึกเซิร์ฟเวอร์ไม่มี error
- RLS ทดสอบด้วยคำขอ REST จริง:
  - นักเรียนเห็นงาน 7/8 รายการ (เฉพาะห้องตน), โปรไฟล์ 4 คน (เพื่อนร่วมห้อง + ครู), ห้องเรียน 1 ห้อง, วิชา 6 วิชา
  - นักเรียนแก้ `role` ของตนเอง → ถูกบล็อกที่ trigger
  - นักเรียนสร้างงาน → 403 (RLS)
  - ครูสร้างคาบเรียนซ้อน → ถูกบล็อกพร้อมข้อความไทย
  - ครูแจ้งเตือนนักเรียนต่างห้อง → 403, นักเรียนห้องตน → 201
  - ครู/นักเรียนเข้า `/members` หรือ `/admin` → redirect `/dashboard?error=forbidden`
- Edge Function: admin สร้าง/ลบบัญชีสำเร็จ (ชื่อไทย, บทบาท, ห้องเรียนถูกต้อง) และผู้ใช้ที่ไม่ใช่ admin ถูกปฏิเสธ 403
- หน้ารายละเอียดงาน/วิชา/ห้องเรียนแสดงข้อมูลจริง (ชื่อครู, ความคืบหน้า, รายชื่อนักเรียน)

ระบบการเงิน (ทดสอบกับฐานข้อมูลจริง + เซิร์ฟเวอร์ production build):

- หน้า `/treasury/**` แสดงภาษาไทยครบทุกบทบาทตามสิทธิ์: หน้าภาพรวม/บอร์ด/คำขอ/อัตรา/บัญชี/ประวัติผู้ดูแลเปิดให้ทุกคน,
  ส่วน `/treasury/collections` และ `/treasury/reconcile` เปิดเฉพาะผู้ดำรงตำแหน่ง Treasurer
- RLS: นักเรียนเห็นภาระการชำระเงินของตน 6 แถวและของเพื่อน 0 แถว, ไม่เห็นหลักฐานใน ledger, ไม่เห็นคะแนนโหวตของผู้อื่น
- การเขียนตรงถูกบล็อก (403 `permission denied`) ทั้ง `treasury_fee_payments` และ `treasury_ledger_entries`; RPC ที่ไม่ใช่ผู้ดูแลถูกปฏิเสธด้วยข้อความไทย
- ตรวจกฎตัวเลข: 2/4 ยังไม่ผ่าน (ต้อง >50%), 3/4 ผ่าน; รายจ่าย ≤500 ผ่านที่ 2/3 โดยไม่ต้องโหวตนักเรียน
- ตรวจลำดับขั้น: ยืนยันจ่ายเงินก่อนอนุมัติ → ปฏิเสธ; แต่งตั้งผู้ดูแลคนที่ 4 → ปฏิเสธ; บันทึกรับเงินซ้ำสัปดาห์เดิม → ปฏิเสธ; บันทึกแทนตัวเอง → ปฏิเสธ
- ตรวจบัญชี: กลับรายการ 30 บาททำให้ยอดคงเหลือ 495 → 465 (ไม่หักซ้ำ) และรายการเดิมยังถูกเก็บไว้
- Export CSV ทำงาน (UTF-8 BOM, หัวตารางไทย) เฉพาะผู้ดำรงตำแหน่ง Treasurer ของห้อง; ผู้ใช้ที่ไม่ใช่เหรัญญิกได้ 403
- `/treasury/collections` และ `/treasury/reconcile` สำหรับผู้ใช้ที่ไม่ใช่เหรัญญิก (รวม admin/ครู/หัวหน้าห้อง) → redirect ไป `/treasury?error=forbidden`

ตำแหน่งและความโปร่งใส (ทดสอบ HTTP/REST จริงกับ production build ล่าสุด):

- `npx tsc --noEmit` = 0 error, `npx eslint .` = 0 error/warning, `npm run build` ผ่าน
- RLS/REST (บัญชีนักเรียน): อ่าน `special_rank_assignments` ได้ 5 แถวของห้องตน และ 0 แถวของห้องอื่น,
  อ่าน `special_rank_definitions` 4 แถว, อ่าน `treasury_reconciliation_public` ได้,
  `POST /special_rank_assignments` → 403, `PATCH /special_rank_definitions` → 403 (แก้ Rank Level จาก client ไม่ได้)
- RPC แต่งตั้ง: admin → Head สำเร็จ (200), Head → ตำแหน่งระดับ 6 สำเร็จ, Head → Head ถูกปฏิเสธ 400
  (“ไม่สามารถแต่งตั้งตำแหน่งระดับ 3 ได้…”), แต่งตั้งเหรัญญิกคนที่ 4 ถูกปฏิเสธ 400 (“มีผู้ดำรงตำแหน่งครบ 3 คนแล้ว”)
- ถอดถอน: revoke คืน 204 → `special_rank_my_level` = 100 ทันที, หน้า `/admin/ranks` ถูกปฏิเสธในรอบถัดไป,
  และจำนวน assignment ที่ยังมีผลกลับไปเท่าข้อมูลตั้งต้น (3 = เหรัญญิก 3 คน)
- หน้าเว็บ: `/admin/ranks` = 200 สำหรับ Admin/Teacher/Head และถูกปฏิเสธสำหรับนักเรียนทั่วไป/เหรัญญิก,
  `/treasury/collections` = 200 เฉพาะเหรัญญิก, และหน้าภาพรวมแสดงการ์ด “ความโปร่งใส: การกระทบยอดเงินสด”,
  “โหวตที่เปิดอยู่” และ “รายรับ–รายจ่ายรายเดือน” สำหรับทุกบทบาท
- ครูเรียก RPC เงิน (`treasury_create_expense`, `treasury_record_reconciliation`, `treasury_post_adjustment`) → ถูกปฏิเสธ
  ด้วยข้อความ “เฉพาะผู้ดูแลการเงิน (Treasurer) เท่านั้น…”, ขณะที่เหรัญญิกเรียกได้

การจัดการ System Role (ทดสอบ REST/RPC จริงกับฐานข้อมูลโครงการนี้ — 16/16 PASS):

- `teacher` / `student` เรียก RPC `admin_set_system_role` → 400 “เฉพาะผู้ดูแลระบบเท่านั้น…”
- Admin เปลี่ยน student4 → Teacher → Admin → Student สำเร็จ และ `rank_level_of` ของผู้ที่ได้เป็น Admin = 1 ทันที
- Admin เปลี่ยน Role ของบัญชีตนเอง → 400 “ไม่สามารถเปลี่ยน System Role ของตนเองได้…”
- ยิง `PATCH /profiles` ตรงในฐานะ Admin เพื่อลด Role ตนเอง (Admin คนสุดท้าย) → 400 “ต้องมีผู้ดูแลระบบที่ใช้งานอยู่อย่างน้อย 1 คน…” และ Role ยังเป็น admin
- ครูยิง `PATCH /profiles` เปลี่ยน Role ตนเองเป็น admin → 400 จาก trigger; เปลี่ยน Role นักเรียน → 200 แต่ 0 แถว (RLS) และค่าจริงไม่เปลี่ยน
- `system_role_changes` บันทึก 3 รายการ (student→teacher, teacher→admin, admin→student) พร้อมผู้ดำเนินการและเหตุผล
- ครูอ่าน `system_role_changes` ได้ 0 แถว; นักเรียนเห็นเฉพาะประวัติของตนเอง 3 แถว
- การเปลี่ยน Role ไม่กระทบ assignment ที่ยังมีผล (3 = เหรัญญิก 3 คน) และข้อมูลทดสอบถูกล้างกลับ baseline (Admin 1 คน)
- `npx tsc --noEmit` = 0, `npx eslint` (ไฟล์ที่แก้) = 0, `npm run build` ผ่าน

---

## 10. หมายเหตุและการตัดสินใจ

- **ปิด `cacheComponents` / `partialPrefetching`** ใน `next.config.ts`: แอปนี้เป็น authenticated CRUD ที่ต้องอ่านข้อมูลสดทุกคำขอ การเปิดฟีเจอร์ดังกล่าวทำให้ Next พยายาม prerender ค่าที่ขึ้นกับเวลาปัจจุบัน (`Date.now`) และเกิด warning ซ้ำ ๆ โดยไม่เพิ่มประโยชน์ จึงเลือกโหมด dynamic SSR มาตรฐาน (ยังคงใช้ Suspense, Server Actions และ revalidate ตามปกติ)
- **การสมัครสมาชิกสาธารณะเป็นบทบาทนักเรียนเสมอ** เพื่อป้องกันการยกระดับสิทธิ์ด้วยตนเอง ครู/ผู้ดูแลสร้างได้จากเมนูสมาชิก (Edge Function)
- **ลบห้องเรียน** ถูกบล็อกเมื่อยังมีสมาชิก งาน หรือวิชาอยู่; **ลบวิชา** ถูกบล็อกเมื่อยังมีงาน
- **รายการงาน** โหลดสูงสุด 500 รายการต่อการเรียก แล้วกรอง/แบ่งหน้าในหน่วยความจำ (เหมาะกับขนาดโรงเรียน) หากข้อมูลโตมากควรย้ายการแบ่งหน้าไปที่ฐานข้อมูล
- **แจ้งเตือนงานใกล้ครบกำหนด** ถูกสร้างเมื่อผู้ใช้เปิดแดชบอร์ด/หน้าการแจ้งเตือน (idempotent ด้วย `dedupe_key`)
- ภาษาไทยเป็นภาษาหลักของ UI, เขตเวลา `Asia/Bangkok`, ปฏิทินแบบ พ.ศ.
- ไม่มีระบบอัปโหลดไฟล์/รูป (ใช้ URL รูปโปรไฟล์) และไม่มีการส่งอีเมลจริง (การยืนยันอีเมลจัดการที่ฝั่ง Supabase)

ระบบการเงิน:

- **ทุกธุรกรรมเงินเป็น RPC** (`security definer`) เพื่อให้ตรวจสิทธิ์และกฎได้ในทรานแซกชันเดียว; ตาราง `treasury_*` ให้สิทธิ์เพียง `select` แก่ `authenticated`
- **จำนวนผู้มีสิทธิ์ถูกตรึงเป็น snapshot** ทั้งตอนสร้างรอบสัปดาห์และตอนเปิดโหวตคำขอเบิก เพื่อไม่ให้การเพิ่ม/ลดสมาชิกภายหลังเปลี่ยนผลโหวต
- **ผลโหวตนักเรียนรายบุคคลถูกซ่อนด้วย RLS** (`voter_id = auth.uid()`) และเผยแพร่เฉพาะตัวนับผลรวมบนคำขอ
- **รายการบัญชีเป็น immutable**: trigger อนุญาตเฉพาะการเปลี่ยนสถานะ `posted → reversed`; การแก้ไขต้องสร้าง REVERSAL (และรายการทดแทน) ทำให้ยอดคงเหลือสุทธิถูกต้องโดยไม่ลบประวัติ
- **ค่าบำรุงที่ยังไม่ชำระไม่ถูกนับเป็นรายรับ** และคำขอที่อนุมัติแล้วแต่ยังไม่จ่ายไม่ถูกนับเป็นรายจ่าย จนกว่าจะยืนยันการจ่ายจริง
- การยกเว้น/ปรับยอด/กลับรายการบัญชีจำกัดที่ผู้ดำรงตำแหน่ง Treasurer เท่านั้น พร้อมเหตุผลและบันทึกใน `activity_logs`
- หลักฐานการจ่ายใช้ URL/ข้อความ (ยังไม่มี file storage) — หากต้องการอัปโหลดไฟล์จริงสามารถต่อ Supabase Storage และเก็บ path ใน `proof_url`

การออกแบบระบบตำแหน่ง:

- **ไม่สร้างตารางซ้ำ**: System Role ยังอยู่ที่ `profiles.role` ส่วนตำแหน่งพิเศษใช้ `special_rank_definitions` + `special_rank_assignments`
  และตำแหน่ง TREASURER ถูก sync กับ `treasury_officers` (ตารางเดิม) ด้วย trigger สองทาง จึงรักษาประวัติและสิทธิ์การเงินเดิมไว้ทั้งหมด
- **System Role กับ Special Rank แยกกันโดยสิ้นเชิง**: การเปลี่ยน Role ใช้ RPC `admin_set_system_role` + trigger `guard_system_role_change`
  (ห้ามเปลี่ยนบัญชีตนเอง, กัน Admin คนสุดท้าย, บันทึกลง `system_role_changes` แบบ append-only) และไม่แตะตารางตำแหน่งเลย
  ทำให้การถูกถอดจาก Admin ไม่ทำให้เสียยศ Treasurer และการได้ยศไม่ทำให้มีสิทธิ์แก้ System Role
- **ประวัติย้อนหลังย้อนกลับได้**: การถอดถอนไม่ลบแถว แต่ปิดด้วย `ended_at/ended_on/ended_by/end_reason` และห้ามแก้ Rank Level ของตำแหน่งระบบ
- **ครูมีสิทธิ์เฉพาะห้องที่ตนเป็นครูที่ปรึกษา** (`classes.homeroom_teacher_id = auth.uid()`) ส่วน Admin ครอบทุกห้อง และ Head ครอบเฉพาะห้องของตน — ตรวจที่ `rank_level_of()` ไม่ใช่ค่าจาก client
- **วันสิ้นสุดสิทธิ์เป็นแบบ exclusive**: `treasury_is_officer()` ใช้ `effective_to > current_date` ทำให้การถอดถอนมีผลทันทีในวันเดียวกัน
- **การแจ้งเตือนรายการเบิกที่เกี่ยวข้อง** เปิดให้นักเรียนในห้องเห็นผ่าน `can_access_class` แต่ยังไม่เปิดเผยผู้ขอหรือผู้มีส่วนได้ส่วนเสีย และคงถ้อยคำแบบไม่กล่าวหา
