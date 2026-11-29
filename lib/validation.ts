import type {
  AssignmentStatus,
  AttendanceStatus,
  CalendarEventCategory,
  CampusLocationType,
  CampusReportCategory,
  CampusReportPriority,
  CampusReportStatus,
  CanteenOrderStatus,
  LostFoundKind,
  LostFoundStatus,
  PortfolioVisibility,
  ResourceCategory,
  UserRole,
} from "@/types";

export type FieldErrors = Record<string, string>;

export function requireText(value: FormDataEntryValue | null, field: string, label: string, min = 2, max = 200) {
  const text = typeof value === "string" ? value.trim() : "";
  if (text.length < min) return { error: `${label}ต้องมีอย่างน้อย ${min} ตัวอักษร`, text };
  if (text.length > max) return { error: `${label}ต้องไม่เกิน ${max} ตัวอักษร`, text };
  return { error: null, text };
}

export function optionalText(value: FormDataEntryValue | null, max = 4000) {
  const text = typeof value === "string" ? value.trim() : "";
  return text.length > max ? text.slice(0, max) : text;
}

export function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function isStrongPassword(value: string) {
  return value.length >= 8 && /[A-Za-z]/.test(value) && /\d/.test(value);
}

export function isRole(value: string): value is UserRole {
  return ["admin", "teacher", "student", "school_staff", "canteen_vendor"].includes(value);
}

export function isAssignmentStatus(value: string): value is AssignmentStatus {
  return value === "pending" || value === "in_progress" || value === "completed";
}

export function isAttendanceStatus(value: string): value is AttendanceStatus {
  return value === "present" || value === "absent" || value === "late" || value === "excused";
}

export function isCalendarCategory(value: string): value is CalendarEventCategory {
  return ["school", "class", "exam", "meeting", "activity", "other"].includes(value);
}

export function isResourceCategory(value: string): value is ResourceCategory {
  return value === "document" || value === "image" || value === "link" || value === "other";
}

export function isHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/** รหัสนักเรียนเก็บเป็นข้อความเพื่อรักษาศูนย์นำหน้า (เช่น 26001001) */
export function isValidStudentId(value: string) {
  return /^[0-9A-Za-z-]{4,20}$/.test(value);
}

export function isCampusLocationType(value: string): value is CampusLocationType {
  return ["building", "room", "canteen", "field", "parking", "restroom", "other"].includes(value);
}

export function isLostFoundKind(value: string): value is LostFoundKind {
  return value === "lost" || value === "found";
}

export function isLostFoundStatus(value: string): value is LostFoundStatus {
  return ["open", "found", "claim_pending", "verified", "returned", "expired", "rejected"].includes(value);
}

export function isCampusReportCategory(value: string): value is CampusReportCategory {
  return ["electrical", "plumbing", "furniture", "cleanliness", "safety", "network", "other"].includes(value);
}

export function isCampusReportPriority(value: string): value is CampusReportPriority {
  return ["low", "medium", "high", "critical"].includes(value);
}

export function isCampusReportStatus(value: string): value is CampusReportStatus {
  return [
    "submitted",
    "reviewing",
    "assigned",
    "in_progress",
    "resolved",
    "closed",
    "reopened",
    "rejected",
  ].includes(value);
}

export function isCanteenOrderStatus(value: string): value is CanteenOrderStatus {
  return ["pending", "accepted", "preparing", "ready", "completed", "cancelled", "rejected"].includes(value);
}

export function isPortfolioVisibility(value: string): value is PortfolioVisibility {
  return value === "private" || value === "school" || value === "public";
}

export function isMomentVisibility(value: string) {
  return value === "school" || value === "public";
}

export function isMomentStatus(value: string) {
  return ["draft", "pending", "published", "rejected", "archived"].includes(value);
}

export function isVolunteerEventStatus(value: string) {
  return ["draft", "published", "closed", "cancelled"].includes(value);
}

export function isMarketplaceStatus(value: string) {
  return ["available", "reserved", "sold", "expired", "removed"].includes(value);
}

export function isMarketplaceModerationStatus(value: string) {
  return ["pending", "approved", "rejected"].includes(value);
}

export function isPortfolioItemType(value: string) {
  return ["project", "certificate", "award", "activity", "skill"].includes(value);
}

export function isMarketplaceCondition(value: string) {
  return ["new", "like_new", "used", "fair"].includes(value);
}

export function parseAmount(value: FormDataEntryValue | null) {
  const raw = typeof value === "string" ? value.trim() : "";
  if (!raw) return null;
  const amount = Number(raw);
  if (!Number.isFinite(amount) || amount < 0) return null;
  return Math.round(amount * 100) / 100;
}

export function parseTime(value: string) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) return null;
  return match[0];
}

export function messageFromError(error: unknown) {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "string") return error;
  return "เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง";
}

export function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
