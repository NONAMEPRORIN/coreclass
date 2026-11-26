import type { AssignmentStatus, NotificationType, UserRole } from "@/types";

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

export const NOTIFICATION_META: Record<NotificationType, { label: string; emoji: string }> = {
  assignment_new: { label: "งานใหม่", emoji: "📌" },
  assignment_updated: { label: "งานถูกแก้ไข", emoji: "✏️" },
  assignment_due_soon: { label: "ใกล้ถึงกำหนด", emoji: "⏰" },
  timetable_update: { label: "ตารางเรียน", emoji: "🗓️" },
  announcement: { label: "ประกาศ", emoji: "📢" },
  account: { label: "บัญชีผู้ใช้", emoji: "👤" },
};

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

const AVATAR_GRADIENTS = [
  "from-indigo-500 to-violet-500",
  "from-sky-500 to-cyan-500",
  "from-emerald-500 to-teal-500",
  "from-amber-500 to-orange-500",
  "from-rose-500 to-pink-500",
  "from-fuchsia-500 to-purple-500",
];

export function avatarGradient(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) % 997;
  return AVATAR_GRADIENTS[hash % AVATAR_GRADIENTS.length];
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
