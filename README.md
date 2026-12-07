# CLASSROOM HUB

ระบบจัดการงานและข้อมูลสถานศึกษา (Education Management System) แบบหลายบทบาท
สร้างด้วย **Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS 4 + Supabase**
ข้อมูลทั้งหมดอ่าน/เขียนจากฐานข้อมูลจริง (PostgreSQL + Row Level Security) ไม่มี mock data
ในเส้นทางการใช้งานหลัก และมี **Campus Hub** สำหรับของหาย/ของที่พบ แจ้งปัญหาสถานที่ กิจกรรมอาสา
โรงอาหาร ตลาดนักเรียน แกลเลอรีกิจกรรม บัตรนักเรียน QR และพอร์ตโฟลิโอนักเรียน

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
| โปรไฟล์ | แก้ชื่อ/รูปโปรไฟล์ เปลี่ยนรหัสผ่าน (ตรวจรหัสเดิม) ออกจากระบบ พร้อมแสดงยศพิเศษของตนเอง |
| สมาชิกในห้อง | ทำเนียบเพื่อนร่วมห้อง (ชื่อ รูป บทบาท) + ยศพิเศษที่ยังมีผล เปิดเผยต่อสมาชิกห้องเดียวกัน พร้อมค้นหา/กรองตามยศ และโปรไฟล์ที่เปิดเผยได้ |
| การเงิน – Financial Ledger | Dashboard ความโปร่งใส: ยอดคงเหลือ รายรับ–รายจ่าย อัตราเก็บเงิน อัตราค่าห้อง กราฟรายเดือน/ยอดคงเหลือ/แนวโน้มเก็บเงิน สรุปคำขอใช้เงิน โหวต การกระทบยอด และ My Payment Status ของผู้ใช้เอง + หน้ารายละเอียดแยก (ธุรกรรม/คำขอใช้เงิน/โหวต/ตรวจสอบ/ประวัติการชำระของฉัน) |
| การเงิน – Class Treasury | พื้นที่ปฏิบัติงานของ Treasurer เท่านั้น: Weekly Fee Board (ทั้งห้อง + รายคน), Collection Desk, Expense Management, Weekly Fee Rate และ Reconciliation & Controls |
| ประกาศ | Announcement Showcase บนแดชบอร์ด (carousel, swipe, auto-slide แบบหยุดเมื่อมี interaction) + หน้าประกาศ พร้อม CRUD, ฉบับร่าง/เผยแพร่/เก็บถาวร, ตั้งเวลาเผยแพร่และวันหมดอายุ, ระดับความสำคัญ, รูปภาพประกอบ, Preview และการแจ้งเตือนอัตโนมัติเมื่อเผยแพร่ (RLS แยกสิทธิ์ Admin/Teacher/Student) |
| การแจ้งเตือน | งานใหม่ งานถูกแก้ไข งานใกล้ครบกำหนด (สร้างอัตโนมัติแบบ idempotent) ตารางเรียนเปลี่ยนแปลง ประกาศ แจ้งเตือนบัญชี + อ่าน/อ่านทั้งหมด/ลบ |
| ค้นหา | ค้นหางาน วิชา และสมาชิก (ขอบเขตตามสิทธิ์) |
| ผู้ดูแลระบบ | ศูนย์ควบคุมภาพรวมทั้งสถานศึกษา, ภาพรวมห้องเรียน, กิจกรรมล่าสุด, จัดการประกาศ, บันทึกกิจกรรมพร้อมตัวกรอง |
| Campus – Lost & Found | ประกาศของหาย/ของที่พบพร้อมรูป ค้นหา/กรองตามชนิดและสถานที่ ส่งคำขอรับคืน อนุมัติ/ปฏิเสธ/ส่งคืน ประวัติสถานะทุกครั้ง และแจ้งเตือนผู้เกี่ยวข้อง |
| Campus – Report | แจ้งปัญหาสถานที่/สิ่งอำนวยความสะดวก เลข ticket หมวดและความสำคัญ มอบหมายผู้รับผิดชอบ อัปเดตสถานะ/บันทึกภายใน และรูปประกอบก่อน–หลังแก้ไข |
| Campus – Volunteer | กิจกรรมอาสาภายในและภายนอก รับสมัครตามความจุ ยกเลิก/เช็คชื่อเข้าร่วม และลิงก์กิจกรรมต้นทาง |
| Campus – Canteen | ร้าน เมนู และรอบรับอาหาร สั่งจองล่วงหน้าแบบกันสั่งซ้ำ (idempotency key) ติดตามสถานะออเดอร์ และหน้าจัดการสำหรับเจ้าของร้าน/ผู้มีสิทธิ์ |
| Campus – Marketplace | ประกาศซื้อ–ขายของนักเรียน สถานะ/วันหมดอายุ การแสดงความสนใจ รายงานประกาศ และขั้นตอน moderation |
| Campus – Moments | อัลบั้มภาพกิจกรรม ร่าง/รอตรวจ/เผยแพร่/เก็บถาวร รายงานภาพ และกำหนดการมองเห็นภายในโรงเรียนหรือสาธารณะ |
| Student ID & QR | เลขบัตรนักเรียนที่ผู้ดูแลกำหนด, QR เฉพาะบุคคลที่หมดอายุ/เพิกถอนได้, ค้นหาด้วยรหัสนักเรียนและยืนยัน QR ตามสิทธิ์ |
| Portfolio | พอร์ตโฟลิโอผลงาน/รางวัล/กิจกรรมของนักเรียน กำหนดการมองเห็น private/school/public และลิงก์แชร์สาธารณะ |
| Campus locations | อาคาร/ชั้น/ห้อง/พื้นที่ใช้สอย ใช้ร่วมกันในของหาย รายงานปัญหา โรงอาหาร และกิจกรรมอาสา พร้อมเปิดระบบจองสถานที่ภายนอกผ่าน `app_settings` |
| Staff permissions | ให้สิทธิ์งาน campus เพิ่มเติมแก่ครู/เจ้าหน้าที่โรงเรียนผ่าน `staff_permissions` (เช่น ตรวจของหาย ตรวจ QR ดูแลร้านอาหาร) |

---

## 2. บัญชีผู้ดูแลระบบ

| บทบาท | อีเมล |
| --- | --- |
| ผู้ดูแลระบบหลัก | `admin@classroomhub.app` |

- บัญชีนี้ยังใช้งานอยู่และมี System Role เป็น `admin` พร้อมสิทธิ์ผู้ดูแลระบบครบถ้วน
- ตรวจฐานข้อมูล production ล่าสุดเมื่อ **7 ธ.ค. 2026** พบ 8 โปรไฟล์ แยกเป็น Admin ที่ใช้งาน 3 บัญชี, Student ที่ใช้งาน 4 บัญชี และ Student ที่ปิดใช้งาน 1 บัญชี พร้อมห้องเรียน 2 ห้อง
  (ไม่แสดงอีเมลของบัญชีอื่นในเอกสารนี้)
- รหัสผ่านไม่ได้เก็บไว้ในเอกสารนี้ ใช้รหัสผ่านเดิมของบัญชี หรือรีเซ็ตผ่าน Supabase Dashboard
- ระบบไม่สร้างบัญชี ห้องเรียน งาน ประกาศ ข้อมูลการเงิน หรือเนื้อหา campus ตัวอย่างโดยอัตโนมัติ
  ผู้ดูแลสามารถเพิ่ม Admin/Teacher และกำหนดสิทธิ์เพิ่มเติมได้ที่ `/admin/ranks` และ `/admin/permissions`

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

> โปรเจกต์นี้เชื่อมกับ Supabase project ที่มีสคีมา, RLS, ฟังก์ชัน, trigger และ Edge Functions ติดตั้งแล้ว
> ฐานข้อมูล production ไม่มีเนื้อหา campus หรือข้อมูลตัวอย่างสำหรับสาธิต (ดูสถานะข้อมูลล่าสุดในหัวข้อ 6.1)
> ระบบจะแสดง empty state จนกว่าจะเพิ่มข้อมูลจริง
>
> migration หลักที่ใช้สร้างสคีมา: `classroom_hub_core_schema`, `fix_profile_guard_service_context`,
> `grant_service_role_privileges`, `allow_teacher_directory_visibility`, `announcements_showcase`,
> `announcement_service_role_grants`, `classroom_attendance`, `unified_calendar`, `classroom_polls`,
> `resource_center`
>
> ส่วน Campus Hub ใช้ migration ชุด `coreclass_expansion_*` (roles/enums, identity & permissions,
> lost & found + campus report, canteen, portfolio + volunteer, moments + marketplace, RLS hardening)
> และ migration แก้ไข/กระชับสิทธิ์ล่าสุด:
> `campus_feature_rls_and_rpc_fixes`, `canteen_manage_member_assignment_policy`,
> `lost_found_manage_visibility`, `lost_found_claim_guards`, `volunteer_registration_capacity_guard`,
> `permission_definitions_rls`, `cleanup_student_identity_on_role_change`,
> `drop_redundant_lost_found_pending_trigger`, `fix_feature_notification_links`,
> `grant_campus_feature_table_privileges`, `harden_campus_location_code_search_path`
>
> พร้อม Edge Functions `admin-create-member` และ `admin-delete-member`
> (migration `classroom_hub_seed_users_and_data` เป็นประวัติการติดตั้งเดิม ข้อมูลตัวอย่างที่สร้างถูกลบออกจาก production แล้ว)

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
│  ├─ attendance/              # เช็คชื่อรายวัน + ประวัตินักเรียน
│  ├─ calendar/                # ปฏิทินรวมกิจกรรม/กำหนดส่ง/ตารางเรียน
│  ├─ polls/                   # โพลห้องเรียน (แยกจากโหวตการเงิน)
│  ├─ resources/               # แหล่งเรียนรู้ + signed download
│  ├─ classes/[id]/            # ห้องเรียน + สมาชิก
│  ├─ members/[id]/            # สมาชิก (admin/teacher)
│  ├─ admin/activity/          # บันทึกกิจกรรม
│  ├─ admin/ranks/             # Role & Rank Management (หัวข้อ 8)
│  ├─ financial-ledger/        # Dashboard + transactions/expenses/voting/reconciliation/my-payments
│  ├─ classmates/              # ทำเนียบสมาชิกในห้อง + ยศพิเศษ (ทุกบทบาท)
│  ├─ treasury/                # Class Treasury (Treasurer เท่านั้น)
│  │  ├─ fees/[studentId]/     # Weekly Fee Board + ประวัติรายคน
│  │  ├─ collections/          # Collection Desk + export CSV
│  │  ├─ expenses/             # Expense Management (รายละเอียดอยู่ที่ financial-ledger)
│  │  ├─ rates/ officers/ reconcile/
│  ├─ announcements/           # ประกาศ + showcase
│  ├─ registrations/           # คำขอสมัคร/อนุมัติบัญชี
│  ├─ campus-locations/        # ข้อมูลอาคาร/ชั้น/ห้อง
│  ├─ campus-report/           # แจ้งปัญหา + ติดตามสถานะ
│  ├─ lost-found/              # ของหาย/ของที่พบ + คำขอรับคืน
│  ├─ volunteer/               # กิจกรรมอาสา + การรับสมัคร
│  ├─ canteen/                 # ร้าน/เมนู/สั่งจอง + manage/orders/[id]
│  ├─ marketplace/             # ตลาดนักเรียน + moderation
│  ├─ moments/                 # แกลเลอรีกิจกรรม
│  ├─ portfolio/               # พอร์ตโฟลิโอนักเรียน
│  ├─ student-id/              # บัตรนักเรียน + QR
│  ├─ facility-booking/        # ลิงก์ระบบจองสถานที่ภายนอก
│  ├─ notifications/ profile/ search/
├─ p/[slug]/                   # หน้า portfolio สาธารณะ (อ่านอย่างเดียว)
├─ media/[...path]/route.ts    # signed URL สำหรับ campus-media
├─ auth/signout/route.ts       # ออกจากระบบ (GET)
├─ error.tsx  not-found.tsx
components/
├─ ui/                         # design system (button, card, modal, toast, filters, …)
├─ layout/                     # app shell + sidebar + nav ตามบทบาท
├─ assignments|subjects|timetable|classes|members|dashboard|profile|admin/
├─ attendance|calendar|polls|resources/  # UI ของฟีเจอร์ห้องเรียนใหม่
├─ campus/                     # UI ของ lost & found, report, volunteer, canteen, marketplace, moments, portfolio, QR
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

### System Role

| Role | ใช้ทำอะไร |
| --- | --- |
| `admin` | ผู้ดูแลระบบ เห็นและจัดการได้ทั้งสถานศึกษา รวมการกำหนดสิทธิ์/บทบาท |
| `teacher` | ครู เห็นห้อง/วิชาที่ดูแล และจัดการงาน campus ที่อนุญาตตาม RLS |
| `student` | นักเรียน เห็นข้อมูลห้องของตน ใช้ฟีเจอร์นักเรียน (สั่งอาหาร แจ้งของหาย ฯลฯ) |
| `school_staff` | เจ้าหน้าที่โรงเรียน ใช้สิทธิ์ campus ที่ได้รับผ่าน `staff_permissions` (ไม่ใช่ admin โดยอัตโนมัติ) |
| `canteen_vendor` | ผู้ประกอบการโรงอาหาร เห็นเฉพาะร้านที่ตนเป็นสมาชิกใน `canteen_shop_members` |

> `school_staff` และ `canteen_vendor` เป็นบทบาทเพิ่มเติมจาก 3 บทบาทเดิม
> และไม่ได้รับสิทธิ์ admin โดยอัตโนมัติ สิทธิ์งาน campus ตรวจจาก `has_permission()` + RLS ทุกครั้ง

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
| ดูภาพรวม/บัญชี/คำขอเบิกของห้อง (Financial Ledger) | ✅ | ✅ (ห้องที่ดูแล) | ✅ (ห้องของตน) |
| ดูยอดรวมของห้องโดยไม่ระบุรายคน | ✅ | ✅ | ✅ |
| ดูสถานะการชำระเงินของตนเอง | — | — | ✅ เฉพาะของตนเอง |
| ดูรายชื่อ/ยอดค้างของผู้ชำระทั้งห้อง (Weekly Fee Board) | ❌ | ❌ | เฉพาะผู้ดำรงตำแหน่ง Treasurer |
| บันทึกการรับเงิน / เก็บเงิน / ยืนยันจ่ายจริง / กระทบยอด / ตั้งค่ากองทุน | ❌ (ไม่ใช่เหรัญญิกอัตโนมัติ) | ❌ (ไม่ใช่เหรัญญิกอัตโนมัติ) | เฉพาะผู้ดำรงตำแหน่ง Treasurer |
| ดูทำเนียบสมาชิกในห้อง + ยศพิเศษที่เปิดเผยได้ | ✅ | ✅ (ห้องที่ปรึกษา) | ✅ เฉพาะห้องของตน |
| สร้างคำขอเบิก / ลงคะแนนผู้ดูแล | ❌ | ❌ | เฉพาะผู้ดำรงตำแหน่ง Treasurer |
| ยกเว้น/ปรับยอด/กลับรายการบัญชี | ❌ | ❌ | เฉพาะผู้ดำรงตำแหน่ง Treasurer |
| โหวตนักเรียน (รายจ่าย > 500) | — | — | ✅ ตาม snapshot ผู้มีสิทธิ์ |
| แก้ไขโปรไฟล์ / รหัสผ่าน | ✅ | ✅ | ✅ |

### สิทธิ์ Campus Hub โดยสรุป

| งาน | Admin | Teacher | Student | `school_staff` | `canteen_vendor` |
| --- | --- | --- | --- | --- | --- |
| ประกาศของหาย/ของที่พบ | ✅ ทุกประกาศ | ✅ ตรวจ/จัดการ | ✅ สร้างของตน + ส่งคำขอรับคืน | ตาม `lost_found.*` | ❌ |
| แจ้งปัญหาสถานที่ | ✅ ทุกเรื่อง | ✅ รับเรื่อง/อัปเดต | ✅ แจ้งของตน | ตาม `campus_report.*` | ❌ |
| กิจกรรมอาสา | ✅ | ✅ สร้าง/จัดการ | ✅ ดู + สมัครกิจกรรมภายใน | ตาม `volunteer_events.*` | ❌ |
| โรงอาหาร – สั่งจอง | — | — | ✅ | — | ❌ |
| โรงอาหาร – จัดการร้าน/ออเดอร์ | ✅ | ตาม `canteen.manage` | ❌ | ตาม `canteen.manage` | ✅ เฉพาะร้านที่ตนเป็นสมาชิก |
| ตลาดนักเรียน | ✅ ตรวจ/ลบ | ตาม `marketplace.moderate` | ✅ ประกาศ/สนใจ/รายงาน | ตาม `marketplace.moderate` | ❌ |
| แกลเลอรีกิจกรรม | ✅ | ✅ สร้าง/ส่งตรวจ | ✅ ดูที่เผยแพร่ + รายงานภาพ | ตาม `campus_moments.*` | ❌ |
| บัตรนักเรียน QR | ✅ ออกเลข/ยืนยัน | ✅ ยืนยัน (ตามสิทธิ์) | ✅ สร้าง QR ของตนเอง | ตาม `student_id.verify` / `students.search_id` | ❌ |
| พอร์ตโฟลิโอ | ✅ ดูตามสิทธิ์ | ✅ ดูตามสิทธิ์ | ✅ จัดการของตน + ตั้ง visibility | ❌ | ❌ |

> ตารางนี้เป็นสรุปเชิงหน้าที่ สิทธิ์จริงถูกบังคับที่ RLS/RPC และอาจแคบกว่าที่แสดง
> (เช่น ครูเห็นเฉพาะข้อมูลที่เกี่ยวกับห้อง/งานที่ตนดูแล) การซ่อนเมนูไม่ถือเป็นการรักษาความปลอดภัย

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
| `attendance_records` | การเข้าเรียนรายคนต่อวัน (present/absent/late/excused) + ผู้บันทึก/หมายเหตุ, 1 แถวต่อคนต่อวัน |
| `calendar_events` | กิจกรรม/สอบ/ประชุม (รายห้องหรือทั้งสถานศึกษา) พร้อมช่วงเวลาและสถานที่ |
| `classroom_polls` / `_options` / `_votes` | โพลทั่วไปในห้องเรียน + ตัวเลือก + คะแนนหนึ่งเสียงต่อคน (โหวตผ่าน RPC เท่านั้น) |
| `resources` | แหล่งเรียนรู้ (ไฟล์ private หรือลิงก์) ผูกห้อง/วิชา พร้อม metadata |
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

### ตาราง Campus Hub และข้อมูลนักเรียน

| กลุ่ม | ตาราง | หน้าที่ / ข้อมูลที่เก็บ |
| --- | --- | --- |
| พื้นที่กลาง | `campus_locations` | อาคาร/ชั้น/ห้อง/พื้นที่ (ชื่อ, `location_type`, เลขอาคาร/ชั้น/ห้อง, `parent_id`, เปิด–ปิด) ใช้ร่วมกันทุกโมดูล |
| ตั้งค่า | `app_settings` | ค่าตั้งระดับระบบ เช่น `facility_booking_enabled`, `facility_booking_url`, `facility_booking_description` |
| ตัวตนนักเรียน | `student_identities` | เลขบัตรนักเรียน (`student_id` ไม่ซ้ำ) ผูก 1:1 กับโปรไฟล์นักเรียน |
| QR | `student_qr_tokens` | SHA-256 hash ของ token, `expires_at`, `revoked_at` — ไม่เก็บ token ดิบ |
| สิทธิ์เจ้าหน้าที่ | `permission_definitions` / `staff_permissions` | รายการสิทธิ์ campus 12 รายการ และสิทธิ์ที่ admin มอบให้ครู/เจ้าหน้าที่ (`profile_id`, `permission`, `granted_by`) |
| ของหาย/ของที่พบ | `lost_found_posts` | ชนิด `lost`/`found`, ชื่อสิ่งของ, หมวด, สี, สถานที่, เวลาที่เกิด, รูป, สถานะ `open`/`found`/`claim_pending`/`verified`/`returned`/`expired`/`rejected` |
| คำขอรับคืน | `lost_found_claims` | ผู้ขอ, ข้อความ, หลักฐาน, สถานะ `pending`/`approved`/`rejected`/`returned`/`cancelled`, ผู้ตรวจ, เวลาส่งคืน — 1 คำขอต่อผู้ใช้ต่อประกาศ |
| ประวัติของหาย | `lost_found_status_history` | บันทึกการเปลี่ยนสถานะทุกครั้งพร้อมผู้เปลี่ยนและหมายเหตุ |
| รายงานปัญหา | `campus_reports` | เลข ticket, ผู้แจ้ง, หมวด, ความสำคัญ `low`/`medium`/`high`/`critical`, สถานะ 8 ขั้น (`submitted` → `reviewing` → `assigned` → `in_progress` → `resolved`/`closed`/`reopened`/`rejected`), ผู้รับผิดชอบ, รูปก่อน–หลัง |
| อัปเดตรายงาน | `campus_report_updates` | ประวัติการเปลี่ยนสถานะ/ความสำคัญ, บันทึกสาธารณะหรือ `is_internal`, รูปประกอบ |
| กิจกรรมอาสา | `volunteer_events` | กิจกรรม `internal`/`external`, ช่วงเวลา, ความจุ, สถานที่, ผู้จัด, ลิงก์ต้นทาง, สถานะ `draft`/`published`/`closed`/`cancelled` |
| ลงทะเบียนอาสา | `volunteer_registrations` | ผู้สมัคร, สถานะ `registered`/`cancelled`/`attended`, หมายเหตุ — 1 แถวต่อคนต่อกิจกรรม |
| ร้านอาหาร | `canteen_shops` | ชื่อร้าน, เลขร้าน, สถานที่, ประเภทอาหาร, เบอร์ติดต่อ, สถานะ `pending`/`active`/`suspended`/`closed`, เปิดรับออเดอร์, นาทีก่อนตัดรอบ |
| คำขอเปิดร้าน | `canteen_shop_applications` | คำขอของผู้ประกอบการ, สถานะ `pending`/`approved`/`rejected`, ผู้ตรวจ, ร้านที่อนุมัติ |
| สมาชิกร้าน | `canteen_shop_members` | เจ้าของ/พนักงานของแต่ละร้าน (`owner`/`staff`) ใช้กำหนดขอบเขตการจัดการ |
| เมนู/รอบรับ | `canteen_menu_items` / `canteen_pickup_slots` | เมนู ราคา รูป สถานะขายดี/หมด และรอบรับอาหารรายวันพร้อมจำนวนออเดอร์สูงสุด |
| คำสั่งซื้อ | `canteen_orders` | เลขที่ออเดอร์, ร้าน, นักเรียน, รอบรับ, ยอดรวม, `idempotency_key` กันสั่งซ้ำ, สถานะ `pending`/`accepted`/`preparing`/`ready`/`completed`/`cancelled`/`rejected` |
| รายการในออเดอร์ | `canteen_order_items` | snapshot ชื่อเมนู/ราคาต่อหน่วย/จำนวน/ยอดบรรทัด (แก้เมนูภายหลังไม่กระทบประวัติ) |
| ประวัติออเดอร์ | `canteen_order_status_history` | การเปลี่ยนสถานะทุกครั้งพร้อมผู้เปลี่ยนและหมายเหตุ |
| ตลาดนักเรียน | `marketplace_listings` | ผู้ขาย, ชื่อ, รายละเอียด, หมวด, ราคา, สภาพ, รูป, ช่องทางติดต่อ, สถานะ `available`/`reserved`/`sold`/`expired`/`removed`, `moderation_status` และ `expires_at` |
| ความสนใจ/รายงาน | `marketplace_interests` / `marketplace_reports` | ข้อความสนใจของผู้ซื้อ และรายงานประกาศพร้อมสถานะตรวจสอบ |
| แกลเลอรีกิจกรรม | `campus_moment_albums` / `campus_moment_photos` / `campus_moment_reports` | อัลบั้ม/ภาพกิจกรรม, `visibility` (`school`/`public`), สถานะ `draft`/`pending`/`published`/`rejected`/`archived`, รายงานภาพ |
| พอร์ตโฟลิโอ | `student_portfolios` / `portfolio_items` | คำโปรย, แนะนำตัว, ความสนใจ, ทักษะ, `visibility` (`private`/`school`/`public`), `share_slug` และผลงาน/รางวัล/กิจกรรม |
| ประกาศ/สมัคร | `announcements` / `registration_requests` | ประกาศและคำขอสมัครบัญชีที่ต้องอนุมัติ — ใช้ข้อมูลจริง ไม่มี mock |

**สถานะที่ถูกบังคับด้วย CHECK constraint** จึงไม่สามารถส่งค่าที่ไม่รู้จักจาก client ได้
และตารางประวัติ (`lost_found_status_history`, `campus_report_updates`, `canteen_order_status_history`) ถูกเขียนโดย trigger/RPC หรือ Server Action ที่ตรวจสิทธิ์
เพื่อให้การเปลี่ยนสถานะทุกครั้งมีร่องรอยตรวจสอบ

### 6.1 สถานะข้อมูล production (ตรวจล่าสุด 7 ธ.ค. 2026)

| รายการ | จำนวน / สถานะ |
| --- | --- |
| ตารางใน `public` | 66 ตาราง เปิด RLS ครบ 66 ตาราง |
| โปรไฟล์ | 8 บัญชี: Admin ใช้งาน 3, Student ใช้งาน 4, Student ปิดใช้งาน 1 |
| ห้องเรียน | 2 ห้อง |
| วิชา / งาน / ประกาศ / แหล่งเรียนรู้ / ปฏิทิน / โพล | 0 รายการ |
| ข้อมูลการเงิน (ledger) | 0 รายการ |
| `campus_locations` | 2 พื้นที่ (โรงอาหาร และ อาคาร 2 ชั้น 4 ห้อง 3) |
| `student_identities` | 5 รายการ |
| ของหาย, รายงานปัญหา, อาสา, โรงอาหาร, ตลาด, Moments, Portfolio | 0 รายการ (แสดง empty state) |
| ไฟล์ใน `campus-media` | 0 object |
| การแจ้งเตือน / activity log / คำขอสมัคร | 68 / 17 / 4 รายการ (ข้อมูลปฏิบัติการจริง ไม่ใช่ข้อมูลตัวอย่าง) |

> ตัวเลขนี้เป็น snapshot เพื่อบอกสถานะ production ไม่ใช่ seed data
> เมื่อมีผู้ใช้งานจริง ตัวเลขจะเปลี่ยนและไม่ต้องแก้ README ตามทุกครั้ง

### 6.2 การเก็บไฟล์ การมองเห็น และการลบข้อมูล

- **รูปภาพ campus** อัปโหลดเข้า bucket `campus-media` ซึ่งเป็น **private**, รับเฉพาะ JPG/PNG/WEBP/GIF และจำกัด 10 MB
  path ต้องเริ่มด้วย user id ของผู้อัปโหลด (`<uid>/<folder>/<uuid>.<ext>`) ตาม Storage RLS
- แอปอ่านรูปผ่าน route `/media/[...path]` ซึ่งตรวจเซสชันแล้วออก **signed URL อายุ 120 วินาที**
  ผู้อ่านต้องผ่าน Storage policy เช่นเดียวกับการอ่านข้อมูลในฐานข้อมูล
- **QR บัตรนักเรียน** สร้างจาก token สุ่ม 32 bytes, เก็บเฉพาะ SHA-256 hash, อายุ 365 วัน
  และการออก QR ใหม่จะเพิกถอน (`revoked_at`) QR เดิมทันที; การยืนยันต้องมีสิทธิ์ `student_id.verify` หรือเป็น admin/teacher
- **พอร์ตโฟลิโอสาธารณะ** เปิดผ่าน `/p/[slug]` เฉพาะเมื่อ `visibility = 'public'` และเจ้าของเป็นนักเรียนที่ใช้งานอยู่
  หน้าแชร์ไม่แสดงอีเมล เลขบัตรนักเรียน ข้อมูลการเงิน หรือข้อมูลห้องอื่น
- **ตลาดนักเรียน** ใช้ `expires_at` กำหนดอายุประกาศ และแยก `status` ออกจาก `moderation_status`
  เพื่อไม่ให้ประกาศที่รอตรวจถูกตีความเป็น "ขายแล้ว"
- **การลบบัญชี** ทำผ่าน Edge Function `admin-delete-member`; แถวที่ผูกด้วย FK จะถูกลบตาม (`ON DELETE CASCADE`)
  หรือถูกตั้งเป็น `NULL` ตามที่ constraint กำหนด และมี `activity_logs` เป็นร่องรอยการดำเนินการ
- **ยังไม่มี scheduled retention/purge job** สำหรับเนื้อหาเก่า (ของหาย ปิดงานแล้ว ประกาศหมดอายุ ฯลฯ)
  การล้างข้อมูลทำโดยผู้ดูแลผ่าน UI/Edge Function หรือ SQL ที่ตรวจสอบแล้วเท่านั้น

องค์ประกอบความปลอดภัย/ความถูกต้อง:

- **RLS เปิดทุกตาราง (66/66)** พร้อม policy แยก select/insert/update/delete และ `authenticated` มี DML grant ครบทุกตารางที่ต้องใช้งาน
  (ตารางประวัติ/สิทธิ์บางตารางให้เฉพาะ SELECT; ตรวจแล้วว่าไม่มีตารางที่เปิด RLS แต่ client เขียนไม่ได้โดยไม่มีสาเหตุ)
- ฟังก์ชันช่วยเหลือ `security definer`: `is_admin()`, `is_staff()`, `my_class_id()`, `can_access_class()`, `teacher_can_notify()`,
  `has_permission()`, `is_active_account()`, `is_shop_member()`, `is_canteen_vendor()`, `can_manage_campus_report()`, `can_manage_campus_moments()`
- Trigger `guard_profile_update` ป้องกันการยกระดับสิทธิ์/ย้ายห้องโดยไม่ใช่ admin
- Trigger `validate_timetable_entry` กันการซ้อนทับของห้องเรียน/ครู/ห้องกายภาพ
- RLS ของ `attendance_records`: ครู/แอดมินเขียนได้เฉพาะห้องที่เข้าถึง นักเรียนอ่านของตนเองและเขียนไม่ได้
- RLS ของ `calendar_events` / `resources`: รายการระดับห้องเห็นเฉพาะสมาชิก/ครูของห้อง; รายการทั้งสถานศึกษาเฉพาะแอดมินสร้าง
- `classroom_poll_votes` ไม่มีสิทธิ์ SELECT โดยตรง — ผลรวม/สถานะโหวตอ่านผ่าน RPC `classroom_poll_results`
- Storage bucket `class-resources` เป็น private + จำกัดชนิด/ขนาดไฟล์ และเปิดผ่าน signed URL อายุ 60 วินาที
- Storage policy อนุญาตให้ครูอัปโหลด/ย้ายไฟล์ได้เฉพาะโฟลเดอร์ห้องเรียนที่ตนเป็นครูที่ปรึกษาเท่านั้น; การย้ายไฟล์เข้า `school/` หรือห้องอื่นถูกปฏิเสธ
- Trigger `handle_new_user` สร้างโปรไฟล์อัตโนมัติ (ผู้ใช้คนแรกของระบบเป็น admin)
- ฟังก์ชัน `sync_due_soon_notifications()` สร้างแจ้งเตือนงานใกล้ครบกำหนดแบบ idempotent (เฉพาะของผู้เรียก)
- Index trigram (`pg_trgm`) สำหรับค้นหาชื่องาน/วิชา/สมาชิก
- **Campus media**: bucket `campus-media` เป็น private, จำกัดรูปภาพ ≤10 MB, path เริ่มด้วย uid และอ่านผ่าน signed URL 120 วินาที
- **QR**: เก็บเฉพาะ hash, QR เก่าถูก revoke เมื่อออกใหม่, การค้นหาด้วยเลขบัตร/ยืนยัน QR ตรวจสิทธิ์ใน RPC
- **Canteen**: การสร้าง/เปลี่ยนสถานะ/ยกเลิกออร์เดอร์เป็น RPC `security definer`; `canteen_create_order` ตรวจความจุเมนูต่อรอบ,
  ตัดรอบตาม `order_cutoff_minutes`, ใช้ `idempotency_key` กันสั่งซ้ำ และบันทึก snapshot ราคาลง `canteen_order_items`
- **Lost & Found**: 1 คำขอต่อผู้ใช้ต่อประกาศ (`UNIQUE(post_id, claimant_id)`), การอนุมัติ/ส่งคืนเปลี่ยนสถานะพร้อมบันทึกประวัติ
  และการปฏิเสธจะไม่เปิดประกาศกลับเป็น `open` โดยอัตโนมัติ (rollback อยู่ใน server action)
- **Campus Report**: `campus_report_updates` เก็บทั้งสถานะ/ความสำคัญและ `is_internal`; ผู้แจ้งเห็นเฉพาะบันทึกที่ไม่ใช่ internal
- **สิทธิ์เจ้าหน้าที่**: `permission_definitions` มี 12 สิทธิ์ campus และ `staff_permissions` จำกัดเฉพาะ teacher/school_staff ที่ admin มอบให้
- **ประกาศ/แจ้งเตือน**: ลิงก์แจ้งเตือนของ campus ชี้ base path ที่มีอยู่จริง (`/lost-found`, `/campus-report`, `/canteen/orders/...`)
  และใช้ `dedupe_key` เพื่อไม่ให้เกิดแจ้งเตือนซ้ำต่อเหตุการณ์

### Edge Functions (Deno, ตรวจสิทธิ์ admin ภายในฟังก์ชัน)

- `admin-create-member` — สร้างบัญชีด้วย service role + กำหนดบทบาท/ห้องเรียน
- `admin-delete-member` — ลบบัญชี (cascade ข้อมูลที่เกี่ยวข้อง)

---

## 7. ระบบการเงินห้องเรียน (FINANCIAL LEDGER + CLASS TREASURY)

ระบบกองทุนห้องเรียนถูกออกแบบแบบ **DB-first**: กฎทุกข้อถูกบังคับที่ PostgreSQL (RLS + trigger + ฟังก์ชัน `security definer`) ไม่ใช่แค่ที่ UI
ตารางทั้งหมดขึ้นต้นด้วย `treasury_` และ **ไม่อนุญาตให้ client เขียนตรง** — ต้องเรียก RPC เท่านั้น (`grant select` อย่างเดียว)

### เส้นทางในแอป

**Sidebar มีเมนูการเงินเพียง 2 เมนู**: `Financial Ledger` (ทุกบทบาท) และ `Class Treasury` (เฉพาะผู้ดำรงตำแหน่ง Treasurer)
ส่วนที่เหลือเป็นหน้ารายละเอียด/หน้าปฏิบัติงานที่เข้าถึงจาก Dashboard หรือปุ่มในหน้า ไม่เพิ่มเป็นเมนูหลัก

| เส้นทาง | ใครเห็น | หน้าที่ |
| --- | --- | --- |
| `/financial-ledger` | ทุกบทบาท | Dashboard: Current Balance, Total Income/Expenses, Collection Rate, Current Weekly Fee, Last Updated, กราฟรายเดือน/ยอดคงเหลือ/แนวโน้มเก็บเงิน, สรุปคำขอใช้เงิน, โหวตที่เปิด, ผลกระทบยอดล่าสุด และ My Payment Status ของผู้ใช้เอง |
| `/financial-ledger/transactions` | ทุกบทบาท | ประวัติธุรกรรมทั้งหมด + ตัวกรองประเภท/ช่วงวันที่ + สรุปรายเดือน (มุมมองสาธารณะ ไม่มีหลักฐาน/ผู้บันทึก) |
| `/financial-ledger/expenses` | ทุกบทบาท | รายละเอียดคำขอใช้เงินและสถานะการอนุมัติ/โหวต (ไม่รวมคะแนนรายบุคคล) |
| `/financial-ledger/expenses/[id]` | ทุกบทบาท | รายละเอียดคำขอ + ขั้นตอน + ลงคะแนนนักเรียน; ปุ่มอนุมัติ/ยืนยันจ่ายแสดงเฉพาะ Treasurer |
| `/financial-ledger/voting` | ทุกบทบาท | รายการโหวตที่เปิด/ปิดแล้ว พร้อมผลรวม เกณฑ์ผ่าน และสถานะการโหวตของผู้ใช้ |
| `/financial-ledger/reconciliation` | ทุกบทบาท | สรุปและประวัติการกระทบยอดที่เปิดเผยได้ (ไม่มีบันทึกภายใน/ข้อมูลผู้ตรวจ) |
| `/financial-ledger/my-payments` | นักเรียน (ของตนเอง) | ประวัติการชำระเงินส่วนตัว + การจัดสรรเงินรายสัปดาห์ (ครู/แอดมินเห็นเฉพาะยอดรวมของห้อง) |
| `/treasury` | เฉพาะ Treasurer | ศูนย์ปฏิบัติการ: สรุปยอด + ทางลัด 5 ส่วน + ผู้ดูแล 3 ที่นั่ง + ตั้งค่ากองทุน |
| `/treasury/fees` | เฉพาะ Treasurer | Weekly Fee Board: สมาชิกทั้งห้อง, expected/collected/outstanding, paid/unpaid, ค้นหา/กรอง/เลือกสัปดาห์ |
| `/treasury/fees/[studentId]` | เฉพาะ Treasurer | ประวัติการชำระรายบุคคล + การจัดสรรเงิน + บันทึกรับเงิน |
| `/treasury/collections` | เฉพาะ Treasurer | Collection Desk: เลือกนักเรียน/หลายสัปดาห์/จำนวนเงินจริง + export CSV |
| `/treasury/expenses` | เฉพาะ Treasurer | Expense Management: สร้างคำขอ อนุมัติ 2/3 หรือ 3/3 และยืนยันจ่ายจริง |
| `/treasury/rates` | เฉพาะ Treasurer | Weekly Fee Rate: เสนออัตราใหม่ 2/3 พร้อมวันที่มีผลและประวัติ |
| `/treasury/reconcile` | เฉพาะ Treasurer | Reconciliation & Controls: ตรวจนับเงินสด ผลต่าง และการติดตามแก้ไข |
| `/treasury/officers` | เฉพาะ Treasurer | ประวัติวาระผู้ดูแล (อ่านอย่างเดียว) — แต่งตั้ง/ถอดถอนที่ `/admin/ranks` |
| `/treasury/ledger` | — | redirect ไป `/financial-ledger/transactions` (รักษาลิงก์เดิม) |
| `/classmates`, `/classmates/[id]` | สมาชิกห้องเดียวกัน | ทำเนียบสมาชิก + ยศพิเศษที่เปิดเผยได้ และโปรไฟล์ที่ไม่มีข้อมูลส่วนบุคคล/การเงิน |
| `/attendance` | ทุกบทบาท | ครู/แอดมินเช็คชื่อรายห้อง/วันที่ + แก้ไขย้อนหลัง; นักเรียนดูประวัติและอัตราการเข้าเรียนของตนเอง |
| `/calendar` | ทุกบทบาท | ปฏิทินเดือน/สัปดาห์/รายการ รวมกิจกรรม กำหนดส่งงาน และตารางเรียน; ครูสร้างกิจกรรมรายห้อง |
| `/polls` | ทุกบทบาท | โพลห้องเรียน 2–8 ตัวเลือก กำหนดปิด โหวตครั้งเดียว ไม่เปิดเผยผู้โหวต |
| `/resources` | ทุกบทบาท | ศูนย์แหล่งเรียนรู้ ค้นหา/กรอง/อัปโหลด/ลิงก์ + ดาวน์โหลดผ่าน signed URL |
| `/admin/ranks` | Admin / Teacher (ห้องที่ปรึกษา) / Head | Role & Rank Management (หัวข้อ 8) |

> Route เดิม `/treasury/expenses/[id]` redirect ไป `/financial-ledger/expenses/[id]` เพื่อให้ทุกบทบาทใช้หน้ารายละเอียดเดียวกัน
> โดยการกระทำที่เขียนข้อมูลยังถูกตรวจสิทธิ์ที่ RPC/RLS ไม่ใช่การซ่อนปุ่ม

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
| C6 | ค้นหา/กรอง/เก็บเงิน/ประวัติ/แก้ไขผ่าน audit/export ตามสิทธิ์ | `treasury_collection_board`, RPC waive/adjust (Treasurer เท่านั้น) + `/treasury/collections/export` (ตรวจ `treasury_officers` ซ้ำ — ไม่มีข้อยกเว้นให้ admin/ครู) |
| C7 | เสนอราคาใหม่ + เหตุผล + วันที่มีผล, 2/3, ไม่ย้อนหลัง, เก็บประวัติ | `treasury_propose_fee_rate` / `treasury_vote_fee_rate` + unique(class_id, effective_from) |
| C8 | Opening + Income − Expense ± Adjustments, ห้ามลบ/แก้รายการที่ post | `treasury_balance`, trigger `treasury_guard_ledger_update`, `treasury_reverse_ledger_entry` (REVERSAL + รายการทดแทน) |
| C9 | โปร่งใส: ยอดคงเหลือ รายรับ/รายจ่าย วัตถุประสงค์ ผลรวมโหวต อัตราเก็บเงิน รายงานรายเดือน | `treasury_class_summary`, view `treasury_ledger_public` (ไม่มีหลักฐาน/ผู้บันทึก) + หน้ารายงานรายเดือน |
| C10 | กระทบยอดเงินสด + แจ้งเตือนรายการเบิกที่อาจเกี่ยวข้อง (นักเรียนเห็นได้) | `treasury_record_reconciliation` (Treasurer) + view `treasury_reconciliation_public` + `treasury_expense_alerts` (ตรวจ `can_access_class`; วันเดียวกัน/ผู้ขอเดิม/วัตถุประสงค์ใกล้เคียงด้วย pg_trgm/จำนวนใกล้เคียง) |
| C10 | ผลการตรวจสอบที่เปิดเผยได้ | การ์ด Reconciliation Summary บน `/financial-ledger` + หน้า `/financial-ledger/reconciliation` แสดงยอดระบบ/เงินสด/ส่วนต่าง/สถานะ/บันทึกที่เปิดเผย โดยไม่เปิดเผยบันทึกภายใน |
| C11 | ครู/แอดมินเห็นยอดรวมของห้อง แต่เห็นรายชื่อ/ยอดค้างรายคนไม่ได้ | RLS `treasury_fee_charges` / `treasury_fee_payments` / `treasury_fee_payment_allocations` = เจ้าของข้อมูล หรือ `treasury_is_officer(class_id)` เท่านั้น; `treasury_student_board` ตรวจซ้ำแบบเดียวกัน |
| C12 | ตั้งค่ากองทุนเป็นงานของ Treasurer | RPC `treasury_update_settings` ตรวจ `treasury_is_officer` (เดิมเปิดให้ admin/ครูที่ปรึกษา — เปลี่ยนเพื่อให้ Class Treasury เป็นพื้นที่ของเหรัญญิกจริง) |
| C13 | ซ่อนเมนูไม่ใช่การรักษาความปลอดภัย | ทุกหน้า `/treasury/**` ตรวจ `context.canManage` ฝั่ง Server Component และ redirect; RPC/RLS ตรวจสิทธิ์ซ้ำทุกคำสั่ง |

> หมายเหตุ: `treasury_expense_alerts` เป็นเพียงสัญญาณให้ตรวจสอบ ไม่ได้สรุปว่าทุจริต และการอนุมัติไม่ถือเป็นการจ่ายเงิน

### ตัวอย่างการทดสอบสิทธิ์ด้วย SQL

```sql
begin;
select set_config('request.jwt.claims',
  json_build_object('sub', auth.uid(), 'role', 'authenticated', 'aud', 'authenticated')::text, true);
set local role authenticated;
-- ผู้ใช้ทั่วไปเห็นเฉพาะภาระการชำระเงินของตนเอง
select count(*) from public.treasury_fee_charges where student_id = auth.uid();
rollback;
```

> ฐานข้อมูล production ไม่มีบัญชีทดลองหรือข้อมูลการเงินตัวอย่างแล้ว ให้ทดสอบด้วยบัญชีจริงที่สร้างผ่านระบบ
> หรือใช้ Supabase Dashboard / SQL โดยไม่สร้างข้อมูลตัวอย่างถาวร

### การเปลี่ยนแปลงฐานข้อมูลในรอบนี้ (Financial Ledger + Class Treasury)

| Migration (live project) | สิ่งที่เปลี่ยน |
| --- | --- |
| `finance_visibility_and_treasurer_scope` | กระชับ RLS ของ `treasury_fee_charges`, `treasury_fee_payments`, `treasury_fee_payment_allocations` ให้เห็นเฉพาะเจ้าของข้อมูลหรือเหรัญญิกของห้อง (ตัดสิทธิ์ครู/แอดมินออกจาก roster) และแก้ `treasury_student_board` ให้ตรวจสิทธิ์แบบเดียวกัน |
| `treasury_settings_officer_only` | `treasury_update_settings` เปิดให้เฉพาะ `treasury_is_officer` เพื่อให้ Class Treasury ตั้งยอดยกมา/นโยบายจ่ายบางส่วนได้เอง โดยไม่ต้องพึ่ง admin/ครู |

> หมายเหตุ: รีโปมี `supabase/migrations/` สำหรับฟีเจอร์ประกาศ การสมัคร การเข้าเรียน ปฏิทิน โพล และแหล่งเรียนรู้
> แต่ migration ฐานราก (core/treasury/ranks) และ migration ชุด Campus Hub ถูก apply กับโปรเจกต์จริงและยังไม่มีไฟล์ SQL ครบทุกตัวในรีโป
> หากต้องการทำ version control ของ schema ทั้งหมด ควร `supabase link` + `supabase db pull` เพื่อเก็บ baseline ก่อนเพิ่ม migration ใหม่
> และควรเก็บ migration ของ campus ให้ครบก่อนเปิดใช้งานจริงในสภาพแวดล้อมใหม่

### สถานะข้อมูล

production ไม่มีเนื้อหาตัวอย่างสำหรับสาธิต (ของหาย รายงาน อาสา โรงอาหาร ตลาด Moments Portfolio และรายการทางการเงินเป็น 0)
ข้อมูลบัญชี/ห้องเรียน/พื้นที่/เลขบัตรที่มีอยู่เป็นข้อมูลจริงสำหรับใช้งาน ไม่ใช่ seed data
ทุกหน้ารองรับ empty state และจะแสดงข้อมูลจริงทันทีเมื่อผู้ดูแลเพิ่มข้อมูลผ่านระบบ — ดู snapshot ล่าสุดในหัวข้อ 6.1

---

## 8. ตำแหน่งและลำดับอำนาจ (ROLE & RANK MANAGEMENT)

แยก **System Role** (`profiles.role` = admin / teacher / student / school_staff / canteen_vendor) ออกจาก **Special Rank** อย่างชัดเจน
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
- งานปฏิบัติการเงินทุกตัว (รับเงิน/สร้างคำขอ/ยืนยันจ่าย/กระทบยอด/ปรับ/กลับรายการ/ตั้งค่ากองทุน) ตรวจ `treasury_is_officer` เท่านั้น
  ครูที่ปรึกษาและผู้ดูแลระบบเห็นเฉพาะยอดรวมของห้องผ่าน Financial Ledger (RLS ของ charges/payments ถูกจำกัดเป็นเจ้าของข้อมูลหรือเหรัญญิกแล้ว)
- `/treasury` และหน้าปฏิบัติงานทั้งหมด (รวม `/treasury/officers`) เป็นพื้นที่ของเหรัญญิก; ผู้ใช้บทบาทอื่นถูก redirect ไป `/financial-ledger`
  ส่วนการแต่งตั้ง/ถอดถอนยังทำที่ `/admin/ranks` ตามลำดับอำนาจ

---

## 9. การตรวจสอบที่ทำแล้ว (Production build)

### รอบล่าสุด: Campus Hub (7 ธ.ค. 2026)

- `npx tsc --noEmit --pretty false` ผ่าน
- `npm run lint` ผ่าน (ไม่มี error/warning)
- `npm run build` ผ่าน และสร้าง route ครบ **56 route** (Next.js 16.4.6)
- Deploy production บน Vercel สำเร็จที่ **https://classroom-hub-delta.vercel.app**
  (`/login` = 200, `/` = 200 และ redirect ไป `/login` เมื่อยังไม่ล็อกอิน) โดยไม่ต้องใช้ service-role key ฝั่ง Vercel
- ตรวจสิทธิ์ฐานข้อมูล: พบและแก้ปัญหา `authenticated` ไม่มี DML grant บนตาราง campus 26 ตาราง
  (apply migration `grant_campus_feature_table_privileges`), ตรวจซ้ำได้ **0 ตารางที่เปิด RLS แล้วขาด SELECT** และ **0 ตารางที่ไม่เปิด RLS**
- SQL simulation (transaction + rollback) ผ่าน:
  Lost & Found claim → approve → returned/verified (แจ้งเตือน 1 ครั้งต่อ entity, ลิงก์ `/lost-found`),
  Campus Report เปลี่ยนสถานะ + ความสำคัญ (ได้ history 2 แถวและแจ้งเตือนผู้แจ้ง 1 ครั้ง),
  Volunteer ปฏิเสธเมื่อเต็มความจุ, Canteen `canteen_create_order` คำนวณยอด 2 × 25 = 50 ถูกต้อง
- ตรวจชื่อ FK constraint ที่ PostgREST ใช้ join แล้ว (`canteen_orders_student_id_fkey` ฯลฯ)
- **ยังไม่ได้ทดสอบ UI จริงแบบแยกบทบาท** สำหรับ `school_staff` / `canteen_vendor` เพราะ production ยังไม่มีบัญชีสองบทบาทนี้
  (พฤติกรรมยืนยันด้วย SQL/RLS simulation แทน) เมื่อมีบัญชีจริงควรทดสอบ issue → verify QR, lifecycle ออเดอร์ครบวงจร,
  marketplace moderation และ `/p/[slug]` แบบไม่ล็อกอินอีกครั้ง

### ประวัติการทดสอบก่อนหน้า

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

ระบบการเงิน (Financial Ledger + Class Treasury — ทดสอบกับฐานข้อมูลจริงและ dev server ล่าสุด: 46/46 PASS):

> ผลทดสอบด้านล่างเป็นบันทึกการทดสอบบนชุดข้อมูลตัวอย่างก่อนการล้างข้อมูล production
> ตัวเลขและชื่อบัญชีที่ปรากฏเป็นการทดสอบในอดีต ปัจจุบัน production มี 8 โปรไฟล์ 2 ห้องเรียน
> และไม่มีเนื้อหา campus/การเงินตัวอย่าง (ดู snapshot ล่าสุดในหัวข้อ 6.1)

- Sidebar การเงินเหลือ 2 เมนู: `Financial Ledger` (ทุกบทบาท) และ `Class Treasury` (เฉพาะ Treasurer)
- หน้า `/financial-ledger` = 200 และแสดง Current Balance/Total Income/Collection Rate/My Payment Status สำหรับ Admin, ครู, เหรัญญิก และนักเรียน
- Admin/ครู/นักเรียนทั่วไปเข้า `/treasury` และ `/treasury/fees` ไม่ได้ → redirect ไป `/financial-ledger?denied=treasury` (นักเรียนที่เข้า `/treasury/fees` ถูกพาไป `/financial-ledger/my-payments`)
- Treasurer เปิดได้ 200: `/treasury`, `/treasury/fees`, `/treasury/fees/[studentId]`, `/treasury/collections`, `/treasury/rates`, `/treasury/reconcile` พร้อมตัวเลขจริงทั้งห้อง (expected/collected/outstanding, paid/unpaid)
- หน้ารายละเอียดใหม่ 200: `/financial-ledger/transactions`, `/financial-ledger/expenses`, `/financial-ledger/expenses/[id]`, `/financial-ledger/voting`, `/financial-ledger/reconciliation`, `/financial-ledger/my-payments`
- RLS: นักเรียนเห็นภาระการชำระของตน 6 แถว ของเพื่อน 0 แถว และเห็นประวัติการจ่ายเฉพาะของตน; ครูเห็น charges/payments 0 แถว (อ่านยอดรวมได้ผ่าน RPC)
- RPC: ครูเรียก `treasury_student_board` ของนักเรียน → ถูกปฏิเสธ; ครู/นักเรียนเรียก `treasury_update_settings` → ถูกปฏิเสธ; เหรัญญิกเรียกได้ทั้งคู่
- หน้ารายละเอียดคำขอใช้เงินแสดงเฉพาะผลรวมโหวต + สถานะของคุณเอง (RLS ของ `treasury_expense_student_votes` = `voter_id = auth.uid()`)
- Redirect เดิมยังทำงาน: `/treasury/ledger` → `/financial-ledger/transactions`, `/treasury/expenses/[id]` → `/financial-ledger/expenses/[id]`
- `npx tsc --noEmit` = 0, `npx eslint .` = 0 error/warning, `npm run build` ผ่านในรอบนั้น (สร้าง 35 route รวมหน้าภายใต้ `/financial-ledger` และ `/classmates`)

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
  `/treasury` = 200 เฉพาะเหรัญญิก, `/financial-ledger` = 200 ทุกบทบาท และแสดงการ์ด Expense Transparency / Voting /
  Reconciliation Summary / My Payment Status ตามสิทธิ์
- หน้าสมาชิกในห้อง: `/classmates` = 200 และแสดงยศ “เหรัญญิก”, `/classmates/[id]` ของสมาชิกต่างห้อง/นอกขอบเขตครู = 404,
  `/profile` แสดงการ์ด “ยศและตำแหน่งของฉัน” พร้อมยศพิเศษของผู้ใช้เอง
- ครูเรียก RPC เงิน (`treasury_create_expense`, `treasury_record_reconciliation`, `treasury_post_adjustment`) → ถูกปฏิเสธ
  ด้วยข้อความ “เฉพาะผู้ดูแลการเงิน (Treasurer) เท่านั้น…”, ขณะที่เหรัญญิกเรียกได้

การจัดการ System Role (ทดสอบ REST/RPC จริงกับฐานข้อมูลโครงการนี้ — 16/16 PASS):

- `teacher` / `student` เรียก RPC `admin_set_system_role` → 400 “เฉพาะผู้ดูแลระบบเท่านั้น…”
- Admin เปลี่ยนบัญชีนักเรียนทดสอบ → Teacher → Admin → Student สำเร็จ และ `rank_level_of` ของผู้ที่ได้เป็น Admin = 1 ทันที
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
- รูปโปรไฟล์ยังใช้ URL; ฟีเจอร์ campus อัปโหลดรูปเข้า private bucket `campus-media` ผ่าน `/media/[...path]`
  และไม่มีการส่งอีเมลจริง (การยืนยันอีเมลจัดการที่ฝั่ง Supabase)

Campus Hub:

- **Side effect ของสถานะอยู่ในฐานข้อมูล/Server Action ไม่ใช่ client**: trigger/RPC เขียน status history และแจ้งเตือน
  พร้อม `dedupe_key`; client ไม่สามารถ "ข้ามขั้น" เพื่อสร้างประวัติปลอมได้
- **โรงอาหารเป็น RPC-first**: `canteen_create_order` / `canteen_transition_order` / `canteen_cancel_my_order`
  ตรวจสิทธิ์ ความจุ ตัดรอบ และ idempotency ในทรานแซกชันเดียว; ตาราง `canteen_*` ไม่ได้เปิดให้ client เขียนตรงแบบอิสระ
- **ของหาย/ของที่พบมี state machine ชัดเจน**: `open → claim_pending → verified → returned` (หรือ rejected/expired)
  และ 1 ผู้ใช้ส่งได้ 1 คำขอต่อประกาศ; การ reject คำขอไม่ทำให้ประกาศที่ปิดแล้วกลับมาเปิดเอง
- **QR เป็น bearer token ที่เก็บแบบ hash**: แสดง token ดิบเฉพาะตอนออกบัตร, QR ใหม่ออกแล้วของเก่าใช้ไม่ได้ทันที
  และการค้นหาด้วยเลขบัตรไม่เปิดเผยเลขบัตรให้ผู้ไม่มีสิทธิ์
- **พอร์ตโฟลิโอสาธารณะเป็น opt-in**: ต้องตั้ง `visibility = 'public'` และใช้ `share_slug` สุ่ม; หน้า `/p/[slug]`
  เรียก `get_shared_portfolio` ซึ่งกรองเฉพาะนักเรียนที่ใช้งานและไม่ส่งข้อมูลส่วนตัว/การเงิน
- **เพิ่มบทบาท `school_staff` / `canteen_vendor` โดยไม่ให้สิทธิ์ admin อัตโนมัติ**: สิทธิ์เสริมมาจาก `staff_permissions`
  และขอบเขตโรงอาหารมาจาก `canteen_shop_members`; Admin ยังเป็นผู้ให้สิทธิ์และตรวจสอบผ่าน `/admin/permissions`
- **ไม่สร้างเนื้อหา campus ตัวอย่าง**: production แสดง empty state จนกว่าจะมีข้อมูลจริง และตัวเลข snapshot อยู่ในหัวข้อ 6.1

ระบบการเงิน:

- **ทุกธุรกรรมเงินเป็น RPC** (`security definer`) เพื่อให้ตรวจสิทธิ์และกฎได้ในทรานแซกชันเดียว; ตาราง `treasury_*` ให้สิทธิ์เพียง `select` แก่ `authenticated`
- **จำนวนผู้มีสิทธิ์ถูกตรึงเป็น snapshot** ทั้งตอนสร้างรอบสัปดาห์และตอนเปิดโหวตคำขอเบิก เพื่อไม่ให้การเพิ่ม/ลดสมาชิกภายหลังเปลี่ยนผลโหวต
- **ผลโหวตนักเรียนรายบุคคลถูกซ่อนด้วย RLS** (`voter_id = auth.uid()`) และเผยแพร่เฉพาะตัวนับผลรวมบนคำขอ
- **รายการบัญชีเป็น immutable**: trigger อนุญาตเฉพาะการเปลี่ยนสถานะ `posted → reversed`; การแก้ไขต้องสร้าง REVERSAL (และรายการทดแทน) ทำให้ยอดคงเหลือสุทธิถูกต้องโดยไม่ลบประวัติ
- **ค่าบำรุงที่ยังไม่ชำระไม่ถูกนับเป็นรายรับ** และคำขอที่อนุมัติแล้วแต่ยังไม่จ่ายไม่ถูกนับเป็นรายจ่าย จนกว่าจะยืนยันการจ่ายจริง
- การยกเว้น/ปรับยอด/กลับรายการบัญชีจำกัดที่ผู้ดำรงตำแหน่ง Treasurer เท่านั้น พร้อมเหตุผลและบันทึกใน `activity_logs`
- หลักฐานการจ่ายใช้ URL/ข้อความ (ยังไม่มี file storage) — หากต้องการอัปโหลดไฟล์จริงสามารถต่อ Supabase Storage และเก็บ path ใน `proof_url`

การปรับโครงสร้างหน้า Financial Ledger / Class Treasury:

- **“การเงินมี 2 เมนู” หมายถึง Sidebar มี 2 เมนูหลักเท่านั้น** ไม่ได้ยัดทุกอย่างไว้หน้าเดียว: Dashboard เก็บเฉพาะ summary/charts/ข้อมูลที่ต้องเห็นเร็ว
  ส่วนข้อมูลจำนวนมากหรือประวัติย้อนหลังแยกเป็น route (`transactions`, `expenses/[id]`, `voting`, `reconciliation`, `my-payments`) และเข้าถึงผ่านปุ่ม/การ์ด
- **Class Treasury เป็นพื้นที่ทำงานของ Treasurer จริง**: ทุกหน้ายึด `context.canManage` (ซ้ำกับ `treasury_is_officer` ที่ RPC/RLS) และ redirect ผู้ใช้บทบาทอื่น
  ทำให้ Admin ไม่ได้สิทธิ์อัตโนมัติ แม้จะดูแลระบบอยู่
- **ข้อมูลการชำระรายบุคคลไม่ถูกส่งไปยัง client ของผู้ไม่มีสิทธิ์**: RLS ถูกจำกัดที่ฐานข้อมูล (เจ้าของหรือเหรัญญิก) ไม่ใช่แค่ซ่อนด้วย CSS
  และ Financial Ledger ของนักเรียนเรียก `treasury_student_board(auth.uid())` เท่านั้น
- **กราฟทุกตัวมาจาก Posted Ledger จริง**: คำนวณยอดคงเหลือสะสมจาก Opening Balance + รายการก่อนช่วงเวลา + รายการในช่วงเวลา; ถ้าไม่มีข้อมูลในช่วงที่เลือกจะแสดง Empty State ไม่สร้างตัวเลขสมมติ
- **ยศพิเศษเป็นข้อมูลที่เปิดเผยได้ภายในห้อง**: `/classmates` และ `/classmates/[id]` แสดงเฉพาะชื่อ รูป บทบาท ยศ และวันที่ได้รับ
  ไม่มีอีเมล/ข้อมูลการเงิน/คะแนนโหวต และโปรไฟล์ของสมาชิกต่างห้องจะถูกปฏิเสธที่ RLS (404)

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
