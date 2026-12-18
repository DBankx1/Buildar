import { supabase } from "@/infrastructure/supabase";

export type Teammate = { id: string; name: string; colour: string; roles: { role: string; project: string }[] };

/** Everyone else on this person's projects, once each, with their role on each project. Throws the Supabase error. */
export async function listTeam(me: string): Promise<Teammate[]> {
  const { data, error } = await supabase.from("membership")
    .select("role, project(name), person:profile(id, name, avatar_colour)").is("ended_at", null);
  if (error) throw error;
  const byPerson = new Map<string, Teammate>();
  for (const m of data) {
    if (!m.person || m.person.id === me) continue;
    const t = byPerson.get(m.person.id) ?? { id: m.person.id, name: m.person.name ?? "", colour: m.person.avatar_colour, roles: [] };
    t.roles.push({ role: m.role, project: m.project?.name ?? "" });
    byPerson.set(m.person.id, t);
  }
  return [...byPerson.values()].sort((a, b) => a.name.localeCompare(b.name));
}
