import type {
  AccountStatus,
  Announcement,
  AnnouncementCategory,
  AnnouncementPriority,
  AnnouncementStatus,
  AssignmentStatus,
  NotificationType,
  RegistrationStatus,
  UserRole,
} from "@/types";

export const APP_TIMEZONE = process.env.NEXT_PUBLIC_APP_TIMEZONE ?? "Asia/Bangkok";

export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export function formatDate(value: string | Date) {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: APP_TIMEZONE,
  }).format(date);
}

export function formatDateTime(value: string | Date) {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: APP_TIMEZONE,
  }).format(date);
}

export function formatTime(value: string | Date) {
  if (typeof value === "string" && /^\d{2}:\d{2}/.test(value)) {
    return value.slice(0, 5);
  }
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("th-TH", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: APP_TIMEZONE,
  }).format(date);
}

export function formatFullDate(value: Date = new Date()) {
  return new Intl.DateTimeFormat("th-TH", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: APP_TIMEZONE,
  }).format(value);
}

export function formatRelative(value: string) {
  const diff = new Date(value).getTime() - Date.now();
  const minutes = Math.round(diff / 60000);
  const formatter = new Intl.RelativeTimeFormat("th", { numeric: "auto" });
  const abs = Math.abs(minutes);
  if (abs < 60) return formatter.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return formatter.format(hours, "hour");
  const days = Math.round(hours / 24);
  if (Math.abs(days) < 30) return formatter.format(days, "day");
  return formatDate(value);
}

export function dueMeta(dueDate: string) {
  const now = Date.now();
  const due = new Date(dueDate).getTime();
  const diffDays = Math.ceil((due - now) / 86400000);
  if (due < now) return { label: "เลยกำหนดแล้ว", tone: "danger" as const, diffDays };
  if (diffDays <= 1) return { label: "ครบกำหนดวันนี้/พรุ่งนี้", tone: "danger" as const, diffDays };
  if (diffDays <= 3) return { label: `อีก ${diffDays} วัน`, tone: "warning" as const, diffDays };
  return { label: `อีก ${diffDays} วัน`, tone: "neutral" as const, diffDays };
}

export function isDueSoon(dueDate: string) {
  const diff = new Date(dueDate).getTime() - Date.now();
  return diff > 0 && diff <= 3 * 86400000;
}

export const ASSIGNMENT_STATUS_META: Record<
  AssignmentStatus,
  { label: string; tone: "warning" | "info" | "success"; dot: string }
> = {
  pending: { label: "ยังไม่เริ่ม", tone: "warning", dot: "bg-amber-500" },
  in_progress: { label: "กำลังทำ", tone: "info", dot: "bg-sky-500" },
  completed: { label: "เสร็จแล้ว", tone: "success", dot: "bg-emerald-500" },
};

export const ROLE_META: Record<UserRole, { label: string; tone: "danger" | "info" | "neutral" }> = {
  admin: { label: "ผู้ดูแลระบบ", tone: "danger" },
  teacher: { label: "ครูผู้สอน", tone: "info" },
  student: { label: "นักเรียน", tone: "neutral" },
};

export const ACCOUNT_STATUS_META: Record<
  AccountStatus,
  { label: string; tone: "success" | "warning" | "neutral" | "danger"; dot: string }
> = {
  pending: { label: "รออนุมัติ", tone: "warning", dot: "bg-accent" },
  active: { label: "ใช้งาน", tone: "success", dot: "bg-ink" },
  inactive: { label: "ปิดใช้งาน", tone: "neutral", dot: "bg-white" },
};

export const REGISTRATION_STATUS_META: Record<
  RegistrationStatus,
  { label: string; tone: "success" | "warning" | "danger"; dot: string }
> = {
  pending: { label: "รออนุมัติ", tone: "warning", dot: "bg-accent" },
  approved: { label: "อนุมัติแล้ว", tone: "success", dot: "bg-ink" },
  rejected: { label: "ไม่อนุมัติ", tone: "danger", dot: "bg-coral" },
};

export const NOTIFICATION_META: Record<NotificationType, { label: string }> = {
  assignment_new: { label: "งานใหม่" },
  assignment_updated: { label: "งานถูกแก้ไข" },
  assignment_due_soon: { label: "ใกล้ถึงกำหนด" },
  timetable_update: { label: "ตารางเรียน" },
  announcement: { label: "ประกาศ" },
  account: { label: "บัญชีผู้ใช้" },
  registration: { label: "คำขอลงทะเบียน" },
};

export const ANNOUNCEMENT_CATEGORY_META: Record<AnnouncementCategory, { label: string }> = {
  general: { label: "ประกาศทั่วไป" },
  academic: { label: "วิชาการ" },
  activity: { label: "กิจกรรม" },
  finance: { label: "การเงิน" },
  event: { label: "กิจกรรมพิเศษ" },
};

export const ANNOUNCEMENT_PRIORITY_META: Record<AnnouncementPriority, { label: string }> = {
  normal: { label: "ปกติ" },
  important: { label: "สำคัญ" },
  urgent: { label: "ด่วน" },
};

export const ANNOUNCEMENT_STATUS_META: Record<AnnouncementStatus, { label: string; dot: string }> = {
  draft: { label: "ฉบับร่าง", dot: "bg-surface-muted" },
  published: { label: "เผยแพร่แล้ว", dot: "bg-brand" },
  archived: { label: "เก็บถาวร", dot: "bg-line" },
};

export function announcementIsScheduled(announcement: Pick<Announcement, "status" | "publish_at">) {
  return announcement.status === "published" && new Date(announcement.publish_at).getTime() > Date.now();
}

export function announcementStatusMeta(announcement: Pick<Announcement, "status" | "publish_at">) {
  if (announcementIsScheduled(announcement)) return { label: "กำหนดเผยแพร่", dot: "bg-accent" };
  return ANNOUNCEMENT_STATUS_META[announcement.status];
}

export function announcementSummary(announcement: Pick<Announcement, "summary" | "body">) {
  return announcement.summary?.trim() || truncate(announcement.body.replace(/\s+/g, " "), 180);
}

export const DAY_NAMES = ["", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์", "อาทิตย์"];
export const DAY_SHORT = ["", "จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส.", "อา."];

export function todayDayOfWeek() {
  const weekday = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    timeZone: APP_TIMEZONE,
  }).format(new Date());
  const map: Record<string, number> = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };
  return map[weekday] ?? 1;
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((part) => part.charAt(0)).join("").toUpperCase() || "CH";
}

const AVATAR_TONES = [
  "bg-brand text-ink",
  "bg-accent text-white",
  "bg-coral text-ink",
  "bg-ink text-[#FFF8E8]",
  "bg-brand-soft text-ink",
  "bg-surface-muted text-ink",
];

const SUBJECT_COLOR_ALIASES: Record<string, string> = {
  "#6366f1": "#111111",
  "#4f46e5": "#111111",
  "#818cf8": "#111111",
  "#10b981": "#111111",
  "#059669": "#111111",
  "#14b8a6": "#111111",
  "#0d9488": "#111111",
  "#f59e0b": "#E0B400",
  "#d97706": "#E0B400",
  "#fbbf24": "#E0B400",
  "#3b82f6": "#4D77FF",
  "#2563eb": "#304FB0",
  "#0ea5e9": "#4D77FF",
  "#a855f7": "#4D77FF",
  "#8b5cf6": "#4D77FF",
  "#ec4899": "#FF6B6B",
  "#db2777": "#B83D3D",
  "#ef4444": "#FF6B6B",
  "#dc2626": "#B83D3D",
};

/** Maps legacy subject accents onto the CLASSROOM HUB palette without touching stored data. */
export function subjectColor(color?: string | null) {
  if (!color) return "#111111";
  return SUBJECT_COLOR_ALIASES[color.toLowerCase()] ?? color;
}

export function avatarTone(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) % 997;
  return AVATAR_TONES[hash % AVATAR_TONES.length];
}

/** Converts an ISO date to a value usable by <input type="datetime-local"> in the app timezone. */
export function toDateTimeInput(value: string | Date) {
  const date = typeof value === "string" ? new Date(value) : value;
  const parts = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: APP_TIMEZONE,
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour") === "24" ? "00" : get("hour")}:${get("minute")}`;
}

export function parseDateTimeInput(value: string) {
  // Interpret the datetime-local value as Asia/Bangkok time (UTC+7).
  if (!value) return new Date(Number.NaN);
  return new Date(`${value}:00+07:00`);
}

export function percent(part: number, total: number) {
  if (!total) return 0;
  return Math.round((part / total) * 100);
}

export function truncate(value: string, length = 120) {
  return value.length > length ? `${value.slice(0, length).trimEnd()}…` : value;
}
