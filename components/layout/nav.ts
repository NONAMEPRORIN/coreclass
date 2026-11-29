import {
  Award,
  Banknote,
  Bell,
  BookOpen,
  Building2,
  CalendarDays,
  CalendarRange,
  Camera,
  ClipboardCheck,
  ClipboardList,
  ExternalLink,
  FolderOpen,
  HeartHandshake,
  History,
  LayoutDashboard,
  MapPin,
  Megaphone,
  School,
  Search,
  ShieldCheck,
  ShoppingBag,
  Store,
  TriangleAlert,
  UserCheck,
  UserRound,
  Users,
  Utensils,
  Vote,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { PermissionKey, UserRole } from "@/types";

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
  /** แสดงเมื่อมีสิทธิ์ใดสิทธิ์หนึ่งในรายการนี้ (admin ผ่านทุกสิทธิ์) */
  permissions?: PermissionKey[];
  /** true = ลิงก์ออกนอกระบบ เปิดแท็บใหม่ */
  external?: boolean;
};

export type NavSection = { title: string; items: NavItem[] };

export type NavAccess = {
  /** ดำรงตำแหน่งเหรัญญิกที่ยังมีผล (หรือเป็นผู้มีอำนาจจัดการกองทุนเดิม) */
  treasurer?: boolean;
  /** มีสิทธิ์เข้าถึง Role & Rank Management */
  ranks?: boolean;
  /** สิทธิ์ของเจ้าหน้าที่โรงเรียนที่โหลดจาก staff_permissions */
  permissions?: string[];
};

const ALL_ROLES: UserRole[] = ["admin", "teacher", "student", "school_staff", "canteen_vendor"];


export const NAV_SECTIONS: NavSection[] = [
  {
    title: "ภาพรวม",
    items: [
      { label: "แดชบอร์ด", href: "/dashboard", icon: LayoutDashboard, roles: ALL_ROLES },
      { label: "ประกาศ", href: "/announcements", icon: Megaphone, roles: ALL_ROLES },
      { label: "งานที่ได้รับมอบหมาย", href: "/assignments", icon: ClipboardList, roles: ["admin", "teacher", "student"] },
      { label: "ปฏิทิน", href: "/calendar", icon: CalendarRange, roles: ALL_ROLES },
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
    title: "ชีวิตในโรงเรียน",
    items: [
      { label: "ของหาย/ของที่พบ", href: "/lost-found", icon: Search, roles: ALL_ROLES },
      { label: "รายงานปัญหา campus", href: "/campus-report", icon: TriangleAlert, roles: ALL_ROLES },
      { label: "กิจกรรมอาสา", href: "/volunteer", icon: HeartHandshake, roles: ALL_ROLES },
      { label: "ความทรงจำในโรงเรียน", href: "/moments", icon: Camera, roles: ALL_ROLES },
      { label: "ตลาดนักเรียน", href: "/marketplace", icon: Store, roles: ALL_ROLES },
      { label: "พอร์ตโฟลิโอ", href: "/portfolio", icon: Award, roles: ALL_ROLES },
      { label: "รหัสนักเรียน / QR", href: "/student-id", icon: ShieldCheck, roles: ALL_ROLES },
      { label: "สถานที่ในโรงเรียน", href: "/campus-locations", icon: MapPin, roles: ALL_ROLES },
      {
        label: "จองสถานที่ (ภายนอก)",
        href: "/facility-booking",
        icon: ExternalLink,
        roles: ALL_ROLES,
        external: false,
      },
    ],
  },
  {
    title: "โรงอาหาร",
    items: [
      { label: "Canteen Hub", href: "/canteen", icon: Utensils, roles: ALL_ROLES },
      { label: "คำสั่งซื้อของฉัน", href: "/canteen/orders", icon: ShoppingBag, roles: ["student"] },
      {
        label: "จัดการร้านค้า",
        href: "/canteen/manage",
        icon: Store,
        roles: ["admin", "school_staff", "canteen_vendor"],
        permissions: ["canteen.manage"],
      },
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
      { label: "โปรไฟล์ของฉัน", href: "/profile", icon: UserRound, roles: ALL_ROLES },
      { label: "การแจ้งเตือน", href: "/notifications", icon: Bell, roles: ALL_ROLES },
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
      { label: "สิทธิ์เจ้าหน้าที่", href: "/admin/permissions", icon: ShieldCheck, roles: ["admin"] },
      { label: "สถานที่และตั้งค่า", href: "/admin/campus-settings", icon: Building2, roles: ["admin"] },
      { label: "บันทึกกิจกรรม", href: "/admin/activity", icon: History, roles: ["admin"] },
    ],
  },
];

export function navForRole(role: UserRole, access: NavAccess = {}) {
  const permissions = access.permissions ?? [];
  return NAV_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter(
      (item) =>
        item.roles.includes(role) &&
        (!item.treasurerOnly || access.treasurer) &&
        (!item.ranksOnly || access.ranks) &&
        (!item.permissions?.length ||
          role === "admin" ||
          role === "canteen_vendor" ||
          item.permissions.some((permission) => permissions.includes(permission))),
    ),
  })).filter((section) => section.items.length > 0);
}
