import { createClient } from "@/lib/supabase/server";
import type { VolunteerEvent } from "@/types";

export async function listVolunteerEvents(options: { status?: string; q?: string } = {}) {
  const supabase = await createClient();
  let query = supabase
    .from("volunteer_events")
    .select(
      `*, location:campus_locations (id, name),
       creator:profiles!volunteer_events_created_by_fkey (id, full_name, avatar_url)`,
    )
    .order("starts_at", { ascending: true, nullsFirst: false })
    .limit(100);
  if (options.status) query = query.eq("status", options.status);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  let rows = (data ?? []) as unknown as VolunteerEvent[];
  const search = options.q?.trim().toLowerCase();
  if (search) {
    rows = rows.filter((event) =>
      `${event.title} ${event.description} ${event.organizer ?? ""} ${event.location?.name ?? ""} ${event.location_text ?? ""}`
        .toLowerCase()
        .includes(search),
    );
  }
  return rows;
}

export async function getMyVolunteerRegistrationIds(studentId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("volunteer_registrations")
    .select("event_id, status")
    .eq("student_id", studentId);
  return new Map((data ?? []).map((row) => [row.event_id as string, row.status as string]));
}

export async function listEventRegistrations(eventId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("volunteer_registrations")
    .select(
      `event_id, student_id, status, note, registered_at, updated_at,
       student:profiles!volunteer_registrations_student_id_fkey (id, full_name, avatar_url)`,
    )
    .eq("event_id", eventId)
    .order("registered_at");
  if (error) throw new Error(error.message);
  return data ?? [];
}