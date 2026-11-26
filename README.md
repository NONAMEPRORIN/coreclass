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
├─ treasury/                   # action-form, ฟอร์มกองทุน, badge สถานะ, ตารางเก็บเงิน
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
| ดูภาพรวม/บัญชี/คำขอเบิกของห้อง | ✅ | ✅ (ห้องที่ดูแล) | ✅ (ห้องของตน) |
| บอร์ดการชำระเงินรายสัปดาห์ | ✅ (ทุกคน) | ✅ (ห้องที่ดูแล) | ✅ เฉพาะของตนเอง |
| บันทึก/แก้ไขการรับเงิน, เก็บเงิน | ✅ | ✅ (ห้องที่ดูแล) | เฉพาะผู้ดูแลการเงินของห้อง |
| ยกเว้น/ปรับยอดค่าบำรุง | ✅ | ✅ (ครูที่ปรึกษา) | ❌ |
| สร้างคำขอเบิก / ลงคะแนนผู้ดูแล | ✅ | ✅ (ห้องที่ดูแล) | เฉพาะผู้ดูแลการเงิน |
| โหวตนักเรียน (รายจ่าย > 500) | — | — | ✅ ตาม snapshot ผู้มีสิทธิ์ |
| ยืนยันการจ่ายเงินจริง / กลับรายการ / กระทบยอด | ✅ | ✅ (ครูที่ปรึกษา) | เฉพาะผู้ดูแลการเงิน (ไม่ใช่การกลับรายการ) |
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
| `/treasury` | ทุกบทบาท | ภาพรวมกองทุน ความโปร่งใส ผู้ดูแล 3 ที่นั่ง บัญชีล่าสุด |
| `/treasury/fees` | นักเรียน (ของตนเอง) / ครู (เลือกดูรายคน) | บอร์ดการชำระรายสัปดาห์ + สรุปยอด |
| `/treasury/collections` | ผู้ดูแลการเงิน/ครูที่ปรึกษา/แอดมิน | แดชบอร์ดเก็บเงิน เลือกสัปดาห์ บันทึกรับเงินหลายสัปดาห์ + export CSV |
| `/treasury/expenses`, `/treasury/expenses/[id]` | ทุกบทบาท | คำขอเบิก คะแนน 2/3 หรือ 3/3 + โหวตนักเรียน + ยืนยันจ่ายจริง |
| `/treasury/rates` | ทุกบทบาท (เสนอ/โหวตเฉพาะผู้ดูแล) | เปลี่ยนอัตราค่าใช้จ่าย 2/3 พร้อมวันที่มีผล |
| `/treasury/officers` | ทุกบทบาท (เสนอ/อนุมัติตามสิทธิ์) | วาระผู้ดูแล 3 คน + ประวัติการแต่งตั้ง |
| `/treasury/ledger` | ทุกบทบาท (รายละเอียดเต็มเฉพาะผู้ดูแล/ครู) | บัญชี + รายงานรายเดือน + กลับรายการ |
| `/treasury/reconcile` | ผู้ดูแลการเงิน/ครูที่ปรึกษา/แอดมิน | กระทบยอดเงินสด + แจ้งเตือนรายการเบิกที่เกี่ยวข้อง |

### กฎที่บังคับใช้และตำแหน่งที่บังคับ

| ข้อ | กฎ | กลไก |
| --- | --- | --- |
| C1 | ผู้ดูแล ≤ 3 คน ไม่มีลำดับชั้น ห้ามแต่งตั้งตัวเอง เปลี่ยนตัวต้องอนุมัติ เก็บวันที่มีผล | partial unique index + trigger `treasury_guard_officer_term` + RPC `treasury_request_officer_change` / `treasury_decide_officer_change` (ผู้อนุมัติต้องไม่ใช่ผู้เสนอ) |
| C2 | ≤500 บาท อนุมัติ 2/3 · >500 บาท 3/3 + นักเรียน >50% ของสมาชิกที่มีสิทธิ์ | RPC `treasury_vote_expense_treasurer` / `treasury_vote_expense_student` นับจากตารางคะแนน + `membership_snapshot` + `treasury_expense_eligible_voters` |
| C2 | ลงคะแนนได้คนละครั้ง บันทึกเวลา/ผล · ผลรายบุคคลเป็นความลับ | unique(request_id, voter_id), RLS ของ `treasury_expense_student_votes` = `voter_id = auth.uid()` |
| C2 | หมดเวลาไม่ถึงเกณฑ์ → ปฏิเสธ | `treasury_settle_expense` (ตรวจ `treasurer_deadline` / `student_vote_deadline`) |
| C3 | อนุมัติ ≠ จ่ายเงิน ต้องยืนยันแยกพร้อมหลักฐาน | `treasury_confirm_expense_payment` (ต้อง status = approved) → สร้าง ledger EXPENSE |
| C4 | 10 บาท/คน/สัปดาห์, ภาระรายคน, จ่ายหลายสัปดาห์, บางส่วนได้ตามนโยบาย, กันบันทึกซ้ำ | `treasury_ensure_weeks` + `treasury_record_fee_payment` (dedupe_key unique, ตรวจ `allow_partial_payment`) |
| C4 | นักเรียนห้ามยืนยันการชำระเงินของตนเอง | constraint `received_by <> student_id` + ตรวจใน RPC |
| C5 | นักเรียนเห็นเฉพาะของตน · PAID ต้องมาจาก allocation จริง · WAIVED มีผู้อนุมัติ · OVERDUE จากวันครบกำหนด | RLS charges/payments + ฟังก์ชัน `treasury_student_board` + สถานะคำนวณจาก due_on |
| C6 | ค้นหา/กรอง/เก็บเงิน/ประวัติ/แก้ไขผ่าน audit/export ตามสิทธิ์ | `treasury_collection_board`, RPC waive/adjust (authority) + `/treasury/collections/export` (ตรวจสิทธิ์ซ้ำ) |
| C7 | เสนอราคาใหม่ + เหตุผล + วันที่มีผล, 2/3, ไม่ย้อนหลัง, เก็บประวัติ | `treasury_propose_fee_rate` / `treasury_vote_fee_rate` + unique(class_id, effective_from) |
| C8 | Opening + Income − Expense ± Adjustments, ห้ามลบ/แก้รายการที่ post | `treasury_balance`, trigger `treasury_guard_ledger_update`, `treasury_reverse_ledger_entry` (REVERSAL + รายการทดแทน) |
| C9 | โปร่งใส: ยอดคงเหลือ รายรับ/รายจ่าย วัตถุประสงค์ ผลรวมโหวต อัตราเก็บเงิน รายงานรายเดือน | `treasury_class_summary`, view `treasury_ledger_public` (ไม่มีหลักฐาน/ผู้บันทึก) + หน้ารายงานรายเดือน |
| C10 | กระทบยอดเงินสด + แจ้งเตือนรายการเบิกที่อาจเกี่ยวข้อง | `treasury_record_reconciliation` + `treasury_expense_alerts` (วันเดียวกัน/ผู้ขอเดิม/วัตถุประสงค์ใกล้เคียงด้วย pg_trgm/จำนวนใกล้เคียง) |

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

## 8. การตรวจสอบที่ทำแล้ว (Production build)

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

- ทั้ง 8 หน้า `/treasury/**` ตอบ 200 และแสดงภาษาไทยสำหรับ admin/ครู/นักเรียน โดยไม่มี error page
- RLS: นักเรียนเห็นภาระการชำระเงินของตน 6 แถวและของเพื่อน 0 แถว, ไม่เห็นหลักฐานใน ledger, ไม่เห็นคะแนนโหวตของผู้อื่น
- การเขียนตรงถูกบล็อก (403 `permission denied`) ทั้ง `treasury_fee_payments` และ `treasury_ledger_entries`; RPC ที่ไม่ใช่ผู้ดูแลถูกปฏิเสธด้วยข้อความไทย
- ตรวจกฎตัวเลข: 2/4 ยังไม่ผ่าน (ต้อง >50%), 3/4 ผ่าน; รายจ่าย ≤500 ผ่านที่ 2/3 โดยไม่ต้องโหวตนักเรียน
- ตรวจลำดับขั้น: ยืนยันจ่ายเงินก่อนอนุมัติ → ปฏิเสธ; แต่งตั้งผู้ดูแลคนที่ 4 → ปฏิเสธ; บันทึกรับเงินซ้ำสัปดาห์เดิม → ปฏิเสธ; บันทึกแทนตัวเอง → ปฏิเสธ
- ตรวจบัญชี: กลับรายการ 30 บาททำให้ยอดคงเหลือ 495 → 465 (ไม่หักซ้ำ) และรายการเดิมยังถูกเก็บไว้
- Export CSV ทำงาน (UTF-8 BOM, หัวตารางไทย) เฉพาะผู้ดูแล/ครูของห้อง; นักเรียนได้ 403
- `/treasury/collections` และ `/treasury/reconcile` สำหรับนักเรียนที่ไม่ใช่ผู้ดูแล → streaming redirect ไป `/treasury?error=forbidden`

---

## 9. หมายเหตุและการตัดสินใจ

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
- การยกเว้น/ปรับยอดค่าบำรุงจำกัดที่ครูที่ปรึกษาหรือผู้ดูแลระบบ พร้อมเหตุผลและบันทึกใน `activity_logs`
- หลักฐานการจ่ายใช้ URL/ข้อความ (ยังไม่มี file storage) — หากต้องการอัปโหลดไฟล์จริงสามารถต่อ Supabase Storage และเก็บ path ใน `proof_url`
