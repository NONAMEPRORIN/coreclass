import {
  AlarmClock,
  CalendarDays,
  CalendarRange,
  ClipboardCheck,
  ClipboardPen,
  ClipboardPlus,
  FolderOpen,
  HeartHandshake,
  Images,
  Megaphone,
  PackageSearch,
  QrCode,
  Store,
  Utensils,
  UserCheck,
  UserRound,
  Vote,
} from "lucide-react";
import type { NotificationType } from "@/types";

const ICONS = {
  assignment_new: ClipboardPlus,
  assignment_updated: ClipboardPen,
  assignment_due_soon: AlarmClock,
  timetable_update: CalendarDays,
  announcement: Megaphone,
  account: UserRound,
  registration: ClipboardCheck,
  event: CalendarRange,
  poll: Vote,
  attendance: UserCheck,
  resource: FolderOpen,
  lost_found: PackageSearch,
  campus_report: QrCode,
  canteen: Utensils,
  volunteer: HeartHandshake,
  portfolio: ClipboardCheck,
  campus_moment: Images,
  campus_moments: Images,
  marketplace: Store,
} satisfies Record<NotificationType, typeof ClipboardPlus>;

export function NotificationIcon({
  type,
  className,
}: {
  type: NotificationType;
  className?: string;
}) {
  const Icon = ICONS[type];
  return <Icon className={className} aria-hidden />;
}
