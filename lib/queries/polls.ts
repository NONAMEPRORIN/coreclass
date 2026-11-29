import { createClient } from "@/lib/supabase/server";
import type { SessionUser } from "@/lib/auth";
import type { ClassroomPoll, ClassroomPollResult } from "@/types";

export type PollListRow = {
  poll: ClassroomPoll;
  result: ClassroomPollResult;
};

export type PollListResult = {
  rows: PollListRow[];
  counts: { all: number; open: number; closed: number };
  classes: { id: string; name: string; grade_level: string }[];
};

export async function listPolls(
  user: SessionUser,
  options: { q?: string; status?: string; classId?: string } = {},
): Promise<PollListResult> {
  const supabase = await createClient();
  const { data: classRows } = await supabase.from("classes").select("id, name, grade_level").order("name");
  const classes = (classRows ?? []) as { id: string; name: string; grade_level: string }[];

  let selectedClassId = options.classId ?? null;
  if (user.role === "student") selectedClassId = user.classId;
  if (selectedClassId && !classes.some((room) => room.id === selectedClassId)) selectedClassId = null;

  let query = supabase
    .from("classroom_polls")
    .select(
      `id, class_id, title, description, closes_at, is_anonymous, closed_at, created_by, created_at, updated_at,
       creator:profiles!classroom_polls_created_by_fkey (id, full_name, avatar_url),
       class:classes (id, name)`,
    )
    .order("created_at", { ascending: false })
    .limit(80);

  if (selectedClassId) query = query.eq("class_id", selectedClassId);

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  let polls = (data ?? []) as unknown as ClassroomPoll[];
  const search = options.q?.trim().toLowerCase();
  if (search) {
    polls = polls.filter((poll) =>
      `${poll.title} ${poll.description ?? ""} ${poll.class?.name ?? ""}`.toLowerCase().includes(search),
    );
  }

  const now = Date.now();
  const isOpen = (poll: ClassroomPoll) => !poll.closed_at && new Date(poll.closes_at).getTime() > now;
  const counts = {
    all: polls.length,
    open: polls.filter(isOpen).length,
    closed: polls.filter((poll) => !isOpen(poll)).length,
  };

  if (options.status === "open") polls = polls.filter(isOpen);
  if (options.status === "closed") polls = polls.filter((poll) => !isOpen(poll));

  const rows = await Promise.all(
    polls.map(async (poll) => {
      const { data: result, error: resultError } = await supabase.rpc("classroom_poll_results", { p_poll: poll.id });
      if (resultError) {
        return {
          poll,
          result: { ok: false, message: resultError.message, options: [], total_votes: 0, has_voted: false },
        };
      }
      return { poll, result: result as unknown as ClassroomPollResult };
    }),
  );

  return { rows, counts, classes };
}
