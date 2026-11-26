import {
  Award,
  Banknote,
  Bell,
  BookOpen,
  CalendarDays,
  ClipboardList,
  HandCoins,
  History,
  LayoutDashboard,
  ReceiptText,
  Scale,
  School,
  ShieldCheck,
  SlidersHorizontal,
  UserCog,
  UserRound,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { UserRole } from "@/types";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  roles: UserRole[];
  match?: string;
  /** แสดงเฉพาะผู้ดูแลการเงิน/ครูที่ปรึกษา/ผู้ดูแลระบบ */
  treasurerOnly?: boolean;
  /** แสดงเฉพาะผู้มีอำนาจแต่งตั้งตำแหน่ง (Admin/Teacher/Head) */
  ranksOnly?: boolean;
};

export type NavSection = { title: string; items: NavItem[] };

export type NavAccess = {
  /** ดำรงตำแหน่งเหรัญญิกที่ยังมีผล (หรือเป็นผู้มีอำนาจจัดการกองทุนเดิม) */
  treasurer?: boolean;
  /** มีสิทธิ์เข้าถึง Role & Rank Management */
  ranks?: boolean;
};


export const NAV_SECTIONS: NavSection[] = [
  {
    title: "ภาพรวม",
    items: [
      { label: "แดชบอร์ด", href: "/dashboard", icon: LayoutDashboard, roles: ["admin", "teacher", "student"] },
      { label: "งานที่ได้รับมอบหมาย", href: "/assignments", icon: ClipboardList, roles: ["admin", "teacher", "student"] },
    ],
  },
  {
    title: "การเรียนการสอน",
    items: [
      { label: "รายวิชา", href: "/subjects", icon: BookOpen, roles: ["admin", "teacher", "student"] },
      { label: "ตารางเรียน", href: "/timetable", icon: CalendarDays, roles: ["admin", "teacher", "student"] },
      { label: "ห้องเรียน", href: "/classes", icon: School, roles: ["admin", "teacher", "student"] },
    ],
  },
  {
    title: "การเงินห้องเรียน",
    items: [
      { label: "กองทุนห้องเรียน", href: "/treasury", icon: Wallet, roles: ["admin", "teacher", "student"] },
      { label: "บอร์ดการชำระเงิน", href: "/treasury/fees", icon: HandCoins, roles: ["admin", "teacher", "student"] },
      { label: "คำขอเบิกจ่าย", href: "/treasury/expenses", icon: ReceiptText, roles: ["admin", "teacher", "student"] },
      { label: "สมุดบัญชี", href: "/treasury/ledger", icon: BookOpen, roles: ["admin", "teacher", "student"] },
      { label: "อัตราค่าใช้จ่าย", href: "/treasury/rates", icon: SlidersHorizontal, roles: ["admin", "teacher", "student"] },
      { label: "ประวัติผู้ดูแลการเงิน", href: "/treasury/officers", icon: UserCog, roles: ["admin", "teacher", "student"] },
      {
        label: "แดชบอร์ดเก็บเงิน",
        href: "/treasury/collections",
        icon: Banknote,
        roles: ["admin", "teacher", "student"],
        treasurerOnly: true,
      },
      {
        label: "กระทบยอดเงินสด",
        href: "/treasury/reconcile",
        icon: Scale,
        roles: ["admin", "teacher", "student"],
        treasurerOnly: true,
      },
    ],
  },
  {
    title: "บุคลากร",
    items: [
      { label: "สมาชิก", href: "/members", icon: Users, roles: ["admin", "teacher"] },
      { label: "โปรไฟล์ของฉัน", href: "/profile", icon: UserRound, roles: ["admin", "teacher", "student"] },
      { label: "การแจ้งเตือน", href: "/notifications", icon: Bell, roles: ["admin", "teacher", "student"] },
    ],
  },
  {
    title: "ตำแหน่งและสิทธิ์",
    items: [
      {
        label: "ตำแหน่งและลำดับอำนาจ",
        href: "/admin/ranks",
        icon: Award,
        roles: ["admin", "teacher", "student"],
        ranksOnly: true,
      },
    ],
  },
  {
    title: "ผู้ดูแลระบบ",
    items: [
      { label: "ศูนย์ควบคุม", href: "/admin", icon: ShieldCheck, roles: ["admin"] },
      { label: "บันทึกกิจกรรม", href: "/admin/activity", icon: History, roles: ["admin"] },
    ],
  },
];

export function navForRole(role: UserRole, access: NavAccess = {}) {
  return NAV_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter(
      (item) =>
        item.roles.includes(role) &&
        (!item.treasurerOnly || access.treasurer) &&
        (!item.ranksOnly || access.ranks),
    ),
  })).filter((section) => section.items.length > 0);
}
