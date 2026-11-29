import {
  Award,
  Banknote,
  Bell,
  BookOpen,
  CalendarDays,
  CalendarRange,
  ClipboardCheck,
  ClipboardList,
  FolderOpen,
  History,
  LayoutDashboard,
  Megaphone,
  School,
  ShieldCheck,
  UserCheck,
  UserRound,
  Users,
  Vote,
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
      { label: "ประกาศ", href: "/announcements", icon: Megaphone, roles: ["admin", "teacher", "student"] },
      { label: "งานที่ได้รับมอบหมาย", href: "/assignments", icon: ClipboardList, roles: ["admin", "teacher", "student"] },
      { label: "ปฏิทิน", href: "/calendar", icon: CalendarRange, roles: ["admin", "teacher", "student"] },
    ],
  },
  {
    title: "การเรียนการสอน",
    items: [
      { label: "รายวิชา", href: "/subjects", icon: BookOpen, roles: ["admin", "teacher", "student"] },
      { label: "ตารางเรียน", href: "/timetable", icon: CalendarDays, roles: ["admin", "teacher", "student"] },
      { label: "การเข้าเรียน", href: "/attendance", icon: UserCheck, roles: ["admin", "teacher", "student"] },
      { label: "โพลห้องเรียน", href: "/polls", icon: Vote, roles: ["admin", "teacher", "student"] },
      { label: "แหล่งเรียนรู้", href: "/resources", icon: FolderOpen, roles: ["admin", "teacher", "student"] },
      { label: "ห้องเรียน", href: "/classes", icon: School, roles: ["admin", "teacher", "student"] },
      { label: "สมาชิกในห้อง", href: "/classmates", icon: Users, roles: ["admin", "teacher", "student"] },
    ],
  },
  {
    title: "การเงินห้องเรียน",
    items: [
      { label: "Financial Ledger", href: "/financial-ledger", icon: Wallet, roles: ["admin", "teacher", "student"] },
      {
        label: "Class Treasury",
        href: "/treasury",
        icon: Banknote,
        roles: ["admin", "teacher", "student"],
        treasurerOnly: true,
      },
    ],
  },
  {
    title: "บุคลากร",
    items: [
      { label: "คำขอลงทะเบียน", href: "/registrations", icon: ClipboardCheck, roles: ["admin", "teacher"] },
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
