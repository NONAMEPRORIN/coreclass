export type UserRole = "admin" | "teacher" | "student";
export type AccountStatus = "pending" | "active" | "inactive";
export type RegistrationStatus = "pending" | "approved" | "rejected";
export type AssignmentStatus = "pending" | "in_progress" | "completed";
export type NotificationType =
  | "assignment_new"
  | "assignment_updated"
  | "assignment_due_soon"
  | "timetable_update"
  | "announcement"
  | "account"
  | "registration"
  | "event"
  | "poll"
  | "attendance"
  | "resource";

export type AttendanceStatus = "present" | "absent" | "late" | "excused";

export type CalendarEventCategory = "school" | "class" | "exam" | "meeting" | "activity" | "other";

export type CalendarEvent = {
  id: string;
  title: string;
  description: string | null;
  category: CalendarEventCategory;
  starts_at: string;
  ends_at: string;
  all_day: boolean;
  location: string | null;
  class_id: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  creator: { id: string; full_name: string; avatar_url: string | null } | null;
  class: { id: string; name: string } | null;
};

export type ResourceCategory = "document" | "image" | "link" | "other";

export type ClassResource = {
  id: string;
  title: string;
  description: string | null;
  category: ResourceCategory;
  class_id: string | null;
  subject_id: string | null;
  file_path: string | null;
  external_url: string | null;
  file_name: string | null;
  mime_type: string | null;
  file_size: number | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  creator: { id: string; full_name: string; avatar_url: string | null } | null;
  class: { id: string; name: string } | null;
  subject: { id: string; name: string; code: string } | null;
};

export type ClassroomPoll = {
  id: string;
  class_id: string;
  title: string;
  description: string | null;
  closes_at: string;
  is_anonymous: boolean;
  closed_at: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  creator: { id: string; full_name: string; avatar_url: string | null } | null;
  class: { id: string; name: string } | null;
};

export type ClassroomPollOption = {
  id: string;
  label: string;
  position: number;
  votes: number;
};

export type ClassroomPollResult = {
  ok: boolean;
  message?: string;
  poll?: {
    id: string;
    class_id: string;
    title: string;
    description: string | null;
    closes_at: string;
    closed_at: string | null;
    is_anonymous: boolean;
    is_closed: boolean;
    created_by: string;
  };
  has_voted?: boolean;
  total_votes?: number;
  options?: ClassroomPollOption[];
};

export type AttendanceRecord = {
  id: string;
  class_id: string;
  student_id: string;
  attendance_date: string;
  status: AttendanceStatus;
  note: string | null;
  recorded_by: string | null;
  created_at: string;
  updated_at: string;
};

export type AttendanceStudentRow = {
  student: { id: string; full_name: string; avatar_url: string | null; email: string };
  status: AttendanceStatus;
  note: string | null;
  recorded_by: string | null;
};

export type Profile = {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  role: UserRole;
  status: AccountStatus;
  class_id: string | null;
  created_at: string;
  updated_at: string;
};

export type ClassRoom = {
  id: string;
  name: string;
  grade_level: string;
  room: string | null;
  description: string | null;
  homeroom_teacher_id: string | null;
  created_at: string;
  updated_at: string;
};

export type Subject = {
  id: string;
  name: string;
  code: string;
  description: string | null;
  teacher_id: string | null;
  class_id: string | null;
  color: string;
  created_at: string;
  updated_at: string;
};

export type Assignment = {
  id: string;
  title: string;
  description: string | null;
  subject_id: string;
  class_id: string;
  created_by: string | null;
  due_date: string;
  created_at: string;
  updated_at: string;
};

export type AssignmentProgress = {
  assignment_id: string;
  user_id: string;
  status: AssignmentStatus;
  updated_at: string;
  completed_at: string | null;
};

export type TimetableEntry = {
  id: string;
  class_id: string;
  subject_id: string;
  teacher_id: string | null;
  day_of_week: number;
  start_time: string;
  end_time: string;
  room: string | null;
  created_at: string;
  updated_at: string;
};

export type Notification = {
  id: string;
  user_id: string;
  title: string;
  body: string | null;
  type: NotificationType;
  link: string | null;
  entity_type: string | null;
  entity_id: string | null;
  read_at: string | null;
  created_at: string;
};

export type AnnouncementCategory = "general" | "academic" | "activity" | "finance" | "event";
export type AnnouncementPriority = "normal" | "important" | "urgent";
export type AnnouncementStatus = "draft" | "published" | "archived";

export type Announcement = {
  id: string;
  title: string;
  summary: string | null;
  body: string;
  cover_url: string | null;
  category: AnnouncementCategory;
  priority: AnnouncementPriority;
  status: AnnouncementStatus;
  publish_at: string;
  expires_at: string | null;
  class_id: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  author: { id: string; full_name: string; avatar_url: string | null; role: UserRole } | null;
  class: { id: string; name: string } | null;
};

export type ActivityLog = {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  summary: string;
  created_at: string;
};

/** Profile shape joined from Supabase selects. */
export type ProfileRef = Pick<Profile, "id" | "full_name" | "avatar_url" | "email" | "role">;

export type AssignmentRow = Assignment & {
  subject: { id: string; name: string; code: string; color: string } | null;
  class: { id: string; name: string; grade_level: string } | null;
  creator: { id: string; full_name: string; avatar_url: string | null } | null;
  my_status: AssignmentStatus;
  progress: { status: AssignmentStatus; user_id: string }[];
};

export type SubjectRow = Subject & {
  teacher: { id: string; full_name: string; avatar_url: string | null } | null;
  class: { id: string; name: string } | null;
  assignment_count: number;
};

export type TimetableRow = TimetableEntry & {
  subject: { id: string; name: string; code: string; color: string } | null;
  teacher: { id: string; full_name: string } | null;
  class: { id: string; name: string } | null;
};

export type MemberRow = Profile & {
  class: { id: string; name: string; grade_level: string } | null;
  assignment_count?: number;
};

export type RegistrationRequest = {
  id: string;
  profile_id: string | null;
  applicant_name: string;
  applicant_email: string;
  requested_class_id: string | null;
  requested_class_name: string | null;
  status: RegistrationStatus;
  decided_by: string | null;
  decided_by_name: string | null;
  decided_at: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
  applicant: {
    id: string;
    full_name: string;
    email: string;
    avatar_url: string | null;
    role: UserRole;
    status: AccountStatus;
    class_id: string | null;
  } | null;
  requested_class: { id: string; name: string } | null;
  reviewer: { id: string; full_name: string; avatar_url: string | null } | null;
};

export type ActionResult<T = undefined> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; message: string; fieldErrors?: Record<string, string> };
