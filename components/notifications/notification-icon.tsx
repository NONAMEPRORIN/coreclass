import {
  AlarmClock,
  CalendarDays,
  CalendarRange,
  ClipboardCheck,
  ClipboardPen,
  ClipboardPlus,
  FolderOpen,
  Megaphone,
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
