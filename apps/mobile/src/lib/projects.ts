import type { Place } from "@/lib/places";
import { supabase } from "@/lib/supabase";

// Projects and memberships. Each function throws the Supabase error; show it with authMessage.

/** Projects this person is on now, as any role. */
export async function countProjects() {
  const { count, error } = await supabase.from("membership").select("id", { count: "exact", head: true }).is("ended_at", null);
  if (error) throw error;
  return count ?? 0;
}

/** True when someone added this person to a project (invites are accepted at sign-up, DM18). */
export async function wasInvited() {
  const { count, error } = await supabase.from("membership").select("id", { count: "exact", head: true })
    .is("ended_at", null).neq("role", "owner");
  if (error) throw error;
  return !!count;
}

export type Invite = {
  role: string;
  project: { name: string; address: string | null; owner: { name: string | null; city: string | null } | null };
};

/** The earliest project this person was invited to, for the welcome screen. */
export async function loadInvite(userId: string): Promise<Invite | null> {
  const { data, error } = await supabase.from("membership").select("role, project(name, address, owner:profile(name, city))")
    .eq("user_id", userId).is("ended_at", null).neq("role", "owner").order("created_at").limit(1).maybeSingle();
  if (error) throw error;
  return data?.project ? (data as Invite) : null;
}

/** Creates the project, or updates it when `id` is given. The creator becomes owner (DM: add_owner_membership). */
export async function saveProject(id: string | null, name: string, site?: Place) {
  const values = { name: name.trim(), ...(site && { address: site.address, address_lat: site.lat, address_lng: site.lng }) };
  const { data, error } = id
    ? await supabase.from("project").update(values).eq("id", id).select("id").single()
    : await supabase.from("project").insert(values).select("id").single();
  if (error) throw error;
  return data.id;
}

/** Invites the contractor by phone (stored format, see lib/phone). The database allows it only after the owner's part of setup. */
export async function inviteContractor(projectId: string, phone: string) {
  const { error } = await supabase.from("invite").insert({ project_id: projectId, phone, role: "contractor" });
  if (error) throw error;
}
