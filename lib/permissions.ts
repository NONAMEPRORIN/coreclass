import type { Announcement, Assignment, PermissionKey, Subject, TimetableEntry, UserRole } from "@/types";

export type Actor = {
  id: string;
  role: UserRole;
  classId: string | null;
  permissions?: string[];
};

export function isAdmin(actor: Actor) {
  return actor.role === "admin";
}

export function isStaff(actor: Actor) {
  return actor.role === "admin" || actor.role === "teacher";
}

export function isSchoolStaff(actor: Actor) {
  return isStaff(actor) || actor.role === "school_staff";
}

export function isVendor(actor: Actor) {
  return actor.role === "canteen_vendor";
}

export function isStudent(actor: Actor) {
  return actor.role === "student";
}

/** Admin implicitly holds every permission; everyone else must have an explicit grant. */
export function hasPermission(actor: Actor, permission: PermissionKey | string) {
  return isAdmin(actor) || Boolean(actor.permissions?.includes(permission));
}

export function canCreateAssignment(actor: Actor) {
  return isStaff(actor);
}

export function canManageAssignment(actor: Actor, assignment: Pick<Assignment, "created_by">) {
  return isAdmin(actor) || assignment.created_by === actor.id;
}

export function canManageSubject(actor: Actor, subject: Pick<Subject, "teacher_id">) {
  return isAdmin(actor) || (actor.role === "teacher" && subject.teacher_id === actor.id);
}

export function canManageTimetable(actor: Actor, entry: Pick<TimetableEntry, "teacher_id">) {
  return isAdmin(actor) || (actor.role === "teacher" && entry.teacher_id === actor.id);
}

export function canManageMembers(actor: Actor) {
  return isAdmin(actor);
}

export function canManageClasses(actor: Actor) {
  return isAdmin(actor);
}

export function canChangeStatus(actor: Actor, assignment: Pick<Assignment, "class_id">) {
  return isAdmin(actor) || actor.classId === assignment.class_id || actor.role === "teacher";
}

export function canCreateAnnouncement(actor: Actor) {
  return isStaff(actor);
}

export function canManageAnnouncement(actor: Actor, announcement: Pick<Announcement, "created_by">) {
  return isAdmin(actor) || (actor.role === "teacher" && announcement.created_by === actor.id);
}
