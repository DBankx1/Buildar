import type { Point } from "@/features/site/utils/site-geo";
import { supabase } from "@/infrastructure/supabase";

// The site pin's data (DATA_MODEL DM35, DM43). Each function throws the Supabase error.

export type Site = {
  name: string;
  address: string | null;
  addressPoint: Point | null; // Google's point for the owner's address; null on projects made before the address step
  pin: Point | null; // the exact site, once the contractor has marked it
  role: string;
  markedBy: string | null; // who last marked it
};

const pointOf = (lat: number | null, lng: number | null) => (lat === null || lng === null ? null : { lat, lng });

/** The project's address point and site pin, and this person's role on it. */
export async function loadSite(projectId: string, me: string): Promise<Site> {
  const [project, member, marked] = await Promise.all([
    supabase.from("project").select("name, address, address_lat, address_lng, site_lat, site_lng").eq("id", projectId).single(),
    supabase.from("membership").select("role").eq("project_id", projectId).eq("user_id", me).is("ended_at", null).maybeSingle(),
    supabase.from("activity_event").select("actor:profile!activity_event_actor_id_fkey(name)")
      .eq("project_id", projectId).eq("type", "site_pinned").order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  if (project.error) throw project.error;
  if (member.error) throw member.error;
  if (marked.error) throw marked.error;
  const p = project.data;
  return {
    name: p.name, address: p.address,
    addressPoint: pointOf(p.address_lat, p.address_lng),
    pin: pointOf(p.site_lat, p.site_lng),
    role: member.data?.role ?? "viewer",
    markedBy: marked.data?.actor?.name ?? null,
  };
}

/** Marks the site. The database allows only the contractor, within 500 m of the owner's address (migration 17). */
export async function pinSite(projectId: string, at: Point) {
  const { error } = await supabase.rpc("pin_site", { p_project: projectId, p_lat: at.lat, p_lng: at.lng });
  if (error) throw error;
}

/** True when the database refused the pin for being too far from the address. */
export const isTooFar = (e: unknown) => (e as { code?: string } | null)?.code === "23514";
