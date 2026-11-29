export type UserRole = "admin" | "teacher" | "student" | "school_staff" | "canteen_vendor";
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
  | "resource"
  | "lost_found"
  | "campus_report"
  | "canteen"
  | "volunteer"
  | "portfolio"
  | "campus_moment"
  | "campus_moments"
  | "marketplace";

export type PermissionKey =
  | "students.search_id"
  | "student_id.verify"
  | "lost_found.review"
  | "lost_found.manage"
  | "campus_report.view"
  | "campus_report.manage"
  | "canteen.manage"
  | "volunteer_events.view"
  | "volunteer_events.manage"
  | "campus_moments.view"
  | "campus_moments.manage"
  | "marketplace.moderate";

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

export type CampusLocationType =
  | "building"
  | "room"
  | "canteen"
  | "field"
  | "parking"
  | "restroom"
  | "other";

export type CampusLocation = {
  id: string;
  name: string;
  location_type: CampusLocationType;
  building_no: number | null;
  floor_no: number | null;
  room_no: number | null;
  parent_id: string | null;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type LostFoundKind = "lost" | "found";
export type LostFoundStatus =
  | "open"
  | "found"
  | "claim_pending"
  | "verified"
  | "returned"
  | "expired"
  | "rejected";

export type LostFoundPost = {
  id: string;
  reporter_id: string;
  kind: LostFoundKind;
  item_name: string;
  category: string;
  color: string | null;
  description: string | null;
  location_id: string | null;
  occurred_at: string | null;
  image_path: string | null;
  status: LostFoundStatus;
  review_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
  reporter: { id: string; full_name: string; avatar_url: string | null } | null;
  location: { id: string; name: string } | null;
  claims?: LostFoundClaim[];
};

export type LostFoundClaim = {
  id: string;
  post_id: string;
  claimant_id: string;
  message: string;
  proof: string | null;
  status: "pending" | "approved" | "rejected" | "returned";
  reviewed_by: string | null;
  review_note: string | null;
  reviewed_at: string | null;
  returned_at: string | null;
  created_at: string;
  updated_at: string;
  claimant?: { id: string; full_name: string; avatar_url: string | null } | null;
};

export type CampusReportCategory =
  | "electrical"
  | "plumbing"
  | "furniture"
  | "cleanliness"
  | "safety"
  | "network"
  | "other";
export type CampusReportPriority = "low" | "medium" | "high" | "critical";
export type CampusReportStatus =
  | "submitted"
  | "reviewing"
  | "assigned"
  | "in_progress"
  | "resolved"
  | "closed"
  | "reopened"
  | "rejected";

export type CampusReport = {
  id: string;
  ticket_no: string;
  reporter_id: string;
  title: string;
  description: string;
  category: CampusReportCategory;
  location_id: string | null;
  priority: CampusReportPriority;
  status: CampusReportStatus;
  assigned_to: string | null;
  image_path: string | null;
  resolution_note: string | null;
  resolution_image_path: string | null;
  closed_at: string | null;
  created_at: string;
  updated_at: string;
  reporter: { id: string; full_name: string; avatar_url: string | null } | null;
  location: { id: string; name: string } | null;
  assignee: { id: string; full_name: string; avatar_url: string | null } | null;
  updates?: CampusReportUpdate[];
};

export type CampusReportUpdate = {
  id: string;
  report_id: string;
  author_id: string | null;
  status_from: CampusReportStatus | null;
  status_to: CampusReportStatus | null;
  note: string;
  image_path: string | null;
  is_internal: boolean;
  created_at: string;
  author?: { id: string; full_name: string; avatar_url: string | null } | null;
};

export type CanteenShop = {
  id: string;
  name: string;
  shop_no: string;
  location_id: string | null;
  location_note: string | null;
  food_type: string | null;
  description: string | null;
  image_path: string | null;
  contact_phone: string | null;
  status: "pending" | "active" | "suspended" | "closed";
  accepting_orders: boolean;
  order_cutoff_minutes: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  location?: { id: string; name: string } | null;
};

export type CanteenMenuItem = {
  id: string;
  shop_id: string;
  name: string;
  description: string | null;
  category: string | null;
  price: number;
  image_path: string | null;
  is_available: boolean;
  is_sold_out: boolean;
  max_orders_per_slot: number;
  created_at: string;
  updated_at: string;
};

export type CanteenPickupSlot = {
  id: string;
  shop_id: string;
  slot_date: string;
  start_time: string;
  end_time: string;
  max_orders: number;
  is_active: boolean;
  created_at: string;
};

export type CanteenOrderStatus =
  | "pending"
  | "accepted"
  | "preparing"
  | "ready"
  | "completed"
  | "cancelled"
  | "rejected";

export type CanteenOrder = {
  id: string;
  order_no: string;
  shop_id: string;
  student_id: string;
  slot_id: string;
  status: CanteenOrderStatus;
  total_amount: number;
  note: string | null;
  idempotency_key: string | null;
  cancellation_reason: string | null;
  cancelled_by: string | null;
  created_at: string;
  updated_at: string;
  shop?: { id: string; name: string; shop_no: string; contact_phone?: string | null } | null;
  slot?: CanteenPickupSlot | null;
  student?: { id: string; full_name: string; avatar_url: string | null } | null;
  items?: CanteenOrderItem[];
};

export type CanteenOrderItem = {
  id: string;
  order_id: string;
  menu_item_id: string | null;
  name_snapshot: string;
  unit_price: number;
  quantity: number;
  line_total: number;
};

export type PortfolioVisibility = "private" | "school" | "public";

export type StudentPortfolio = {
  profile_id: string;
  headline: string | null;
  bio: string | null;
  interests: string[];
  skills: string[];
  visibility: PortfolioVisibility;
  share_slug: string | null;
  created_at: string;
  updated_at: string;
  profile?: { id: string; full_name: string; avatar_url: string | null; class_id: string | null } | null;
  items?: PortfolioItem[];
};

export type PortfolioItem = {
  id: string;
  profile_id: string;
  title: string;
  description: string | null;
  item_type: string;
  media_path: string | null;
  external_url: string | null;
  issued_on: string | null;
  position: number;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
};

export type VolunteerEventStatus = "draft" | "published" | "closed" | "cancelled";

export type VolunteerEvent = {
  id: string;
  title: string;
  description: string;
  event_type: string;
  location_id: string | null;
  location_text: string | null;
  starts_at: string | null;
  ends_at: string | null;
  capacity: number | null;
  cover_path: string | null;
  source_url: string | null;
  organizer: string | null;
  status: VolunteerEventStatus;
  created_by: string;
  created_at: string;
  updated_at: string;
  location?: { id: string; name: string } | null;
  creator?: { id: string; full_name: string; avatar_url: string | null } | null;
  registered_count?: number;
  my_registration?: { status: string } | null;
};

export type MomentVisibility = "school" | "public";

export type CampusMomentAlbum = {
  id: string;
  title: string;
  description: string | null;
  event_date: string;
  cover_path: string | null;
  visibility: MomentVisibility;
  status: "draft" | "pending" | "published" | "archived" | "rejected";
  created_by: string;
  reviewed_by: string | null;
  review_note: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  creator?: { id: string; full_name: string; avatar_url: string | null } | null;
  photos?: CampusMomentPhoto[];
};

export type CampusMomentPhoto = {
  id: string;
  album_id: string;
  storage_path: string;
  caption: string | null;
  position: number;
  created_by: string | null;
  created_at: string;
};

export type MarketplaceListing = {
  id: string;
  seller_id: string;
  title: string;
  description: string;
  category: string;
  price: number;
  condition: string | null;
  image_path: string | null;
  contact_note: string | null;
  status: "available" | "reserved" | "sold" | "expired" | "removed";
  moderation_status: "pending" | "approved" | "rejected";
  moderation_note: string | null;
  reviewed_by: string | null;
  expires_at: string;
  created_at: string;
  updated_at: string;
  seller?: { id: string; full_name: string; avatar_url: string | null } | null;
};
