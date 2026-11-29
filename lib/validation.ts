import type {
  AssignmentStatus,
  AttendanceStatus,
  CalendarEventCategory,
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
  return value === "admin" || value === "teacher" || value === "student";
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
