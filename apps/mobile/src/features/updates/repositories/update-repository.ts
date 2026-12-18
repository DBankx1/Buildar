import { toUpdates, type FeedEvent } from "@/features/updates/utils/updates";
import { supabase } from "@/infrastructure/supabase";

const LIMIT = 60; // shortcut: newest 60 events across projects, no paging; add a cursor when feeds get long

type Payload = FeedEvent["payload"] & { stage_id?: string; submission_id?: string; name?: string };

/** The Updates tab: what happened on every site this person can see, newest first, each line marked unread or not.
 * Throws the Supabase error. */
export async function listUpdates(me: string) {
  const [{ data, error }, read, mine] = await Promise.all([
    // updates_feed(): the events someone else (or nobody) caused; your own never show (DM38).
    // Keep created_at selected: PostgREST can only order an embedded RPC result by a selected column.
    supabase.rpc("updates_feed")
      .select("id, type, created_at, project_id, actor_id, payload, actor:profile!activity_event_actor_id_fkey(name), project(name)")
      .order("created_at", { ascending: false }).limit(LIMIT),
    supabase.from("updates_read").select("read_at").maybeSingle(),
    supabase.from("membership").select("project_id, role").eq("user_id", me).is("ended_at", null),
  ]);
  if (error) throw error;
  if (read.error) throw read.error;
  if (mine.error) throw mine.error;
  if (!data.length) return [];

  // Events carry ids, so look up stage names once; a decision points at its submission, not its stage.
  const payloads = data.map((e) => e.payload as Payload);
  const submissionIds = payloads.flatMap((p) => p.submission_id ?? []);
  const [stages, submissions] = await Promise.all([
    supabase.from("stage").select("id, name").in("project_id", [...new Set(data.map((e) => e.project_id))]),
    submissionIds.length ? supabase.from("submission").select("id, stage_id").in("id", submissionIds) : { data: [], error: null },
  ]);
  if (stages.error) throw stages.error;
  if (submissions.error) throw submissions.error;
  const stageName = new Map(stages.data.map((s) => [s.id, s.name]));
  const stageOfSubmission = new Map(submissions.data.map((s) => [s.id, s.stage_id]));

  return toUpdates(data.map((e, i): FeedEvent => {
    const p = payloads[i];
    const stageId = p.stage_id ?? (p.submission_id ? stageOfSubmission.get(p.submission_id) : undefined);
    return {
      id: e.id, type: e.type, at: e.created_at, projectId: e.project_id, project: e.project?.name ?? "",
      actor: e.actor?.name ?? null, actorId: e.actor_id,
      stage: e.type === "stage_started" ? p.name ?? null : stageId ? stageName.get(stageId) ?? null : null,
      payload: p,
    };
  }), { me, readAt: read.data?.read_at ?? null, roles: Object.fromEntries(mine.data.map((m) => [m.project_id, m.role])) });
}

/** How many updates this person hasn't read, or null when the count failed. */
export async function countUnread() {
  const { data, error } = await supabase.rpc("unread_updates");
  return error ? null : data;
}

/** Marks updates read up to this time. True when it saved. */
export async function markReadUpTo(at: string) {
  const { error } = await supabase.rpc("mark_updates_read", { p_at: at });
  return !error;
}

/** Calls back when any activity event lands. Returns the unsubscribe. */
export function onNewUpdate(me: string, callback: () => void) {
  const channel = supabase.channel(`updates:${me}`)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "activity_event" }, callback)
    .subscribe();
  return () => { supabase.removeChannel(channel); };
}
